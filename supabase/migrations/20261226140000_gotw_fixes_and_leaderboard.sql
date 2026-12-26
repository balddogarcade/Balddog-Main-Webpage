-- Migration: Phase 01 - GOTW rollover fixes (slot_kind 1 popular + 1 underplayed + 2 random,
-- weekly window scoring, winner notifications, rich webhook payload) and weekly leaderboard RPC.

CREATE OR REPLACE FUNCTION public.rollover_gotw_week()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cur_iso text := to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW');
  v_existing public.gotw_weeks;
  v_prev public.gotw_weeks;
  v_next_game_id uuid;
  v_new_week_id uuid;
  v_rec record;
  v_rank integer := 0;
  v_ap bigint;
  v_medal text;
  v_starts timestamptz := date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  v_ends timestamptz := (date_trunc('week', now() AT TIME ZONE 'UTC') + interval '7 days') AT TIME ZONE 'UTC';
  v_winners jsonb := '[]'::jsonb;
  v_new_game record;
  v_pop_id uuid;
  v_under_id uuid;
BEGIN
  SELECT * INTO v_existing FROM public.gotw_weeks WHERE iso_week = v_cur_iso LIMIT 1;
  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_active', true,
      'iso_week', v_cur_iso,
      'week_id', v_existing.id
    );
  END IF;

  -- Close previous active week and distribute rewards strictly for scores achieved within the week window
  SELECT * INTO v_prev FROM public.gotw_weeks WHERE status = 'active' ORDER BY starts_at DESC LIMIT 1;
  IF v_prev.id IS NOT NULL THEN
    IF v_prev.active_game_id IS NOT NULL THEN
      FOR v_rec IN
        SELECT
          hs.user_id,
          MAX(hs.score) AS best_score,
          p.username
        FROM public.high_scores hs
        LEFT JOIN public.profiles p ON p.id = hs.user_id
        WHERE hs.game_id = v_prev.active_game_id
          AND COALESCE(hs.achieved_at, hs.updated_at) >= v_prev.starts_at
          AND COALESCE(hs.achieved_at, hs.updated_at) < v_prev.ends_at
        GROUP BY hs.user_id, p.username
        ORDER BY best_score DESC
        LIMIT 50
      LOOP
        v_rank := v_rank + 1;
        v_ap := CASE WHEN v_rank = 1 THEN 300 WHEN v_rank = 2 THEN 175 WHEN v_rank = 3 THEN 100 ELSE 25 END;
        v_medal := CASE WHEN v_rank = 1 THEN 'gotw_gold' WHEN v_rank = 2 THEN 'gotw_silver' WHEN v_rank = 3 THEN 'gotw_bronze' ELSE 'gotw_participant' END;

        INSERT INTO public.gotw_results (week_id, user_id, rank, score, reward_ap, medal_id)
        VALUES (v_prev.id, v_rec.user_id, v_rank, v_rec.best_score, v_ap, v_medal)
        ON CONFLICT (week_id, user_id) DO NOTHING;

        PERFORM public.ledger_mint_points(
          v_rec.user_id,
          v_ap,
          'mint_gotw',
          'gotw_week',
          v_prev.iso_week,
          'gotw:' || v_prev.iso_week || ':' || v_rec.user_id::text,
          jsonb_build_object('rank', v_rank, 'medal', v_medal)
        );

        INSERT INTO public.notifications (user_id, type, title, body, href, metadata)
        VALUES (
          v_rec.user_id,
          'gotw_result',
          'GOTW ' || v_prev.iso_week || ' · #' || v_rank::text,
          'Earned +' || v_ap::text || ' AP (' || v_medal || ')!',
          '/gotw/',
          jsonb_build_object('week', v_prev.iso_week, 'rank', v_rank, 'reward_ap', v_ap, 'medal', v_medal)
        );

        IF v_rank <= 3 THEN
          v_winners := v_winners || jsonb_build_array(
            jsonb_build_object(
              'rank', v_rank,
              'user_id', v_rec.user_id,
              'username', COALESCE(v_rec.username, 'Player'),
              'score', v_rec.best_score,
              'reward_ap', v_ap,
              'medal', v_medal
            )
          );
        END IF;
      END LOOP;
    END IF;

    -- Pick highest voted candidate for the new week
    SELECT game_id INTO v_next_game_id
    FROM public.gotw_candidates
    WHERE week_id = v_prev.id
    ORDER BY votes_count DESC, random()
    LIMIT 1;

    UPDATE public.gotw_weeks SET status = 'closed' WHERE id = v_prev.id;
  END IF;

  -- Fallback if no previous candidate existed
  IF v_next_game_id IS NULL THEN
    SELECT id INTO v_next_game_id
    FROM public.games
    WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
    ORDER BY download_count DESC NULLS LAST, random()
    LIMIT 1;
  END IF;

  INSERT INTO public.gotw_weeks (iso_week, active_game_id, status, starts_at, ends_at)
  VALUES (v_cur_iso, v_next_game_id, 'active', v_starts, v_ends)
  RETURNING id INTO v_new_week_id;

  -- Draw 1 popular + 1 underplayed + 2 random candidates excluding last 8 weeks (fallback 4 weeks)
  SELECT id INTO v_pop_id
  FROM public.games
  WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
    AND id IS DISTINCT FROM v_next_game_id
    AND id NOT IN (
      SELECT active_game_id FROM public.gotw_weeks
      WHERE active_game_id IS NOT NULL AND starts_at >= now() - interval '8 weeks'
    )
  ORDER BY download_count DESC NULLS LAST, random()
  LIMIT 1;

  IF v_pop_id IS NULL THEN
    SELECT id INTO v_pop_id
    FROM public.games
    WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
      AND id IS DISTINCT FROM v_next_game_id
    ORDER BY download_count DESC NULLS LAST, random()
    LIMIT 1;
  END IF;

  IF v_pop_id IS NOT NULL THEN
    INSERT INTO public.gotw_candidates (week_id, game_id, slot_kind, votes_count)
    VALUES (v_new_week_id, v_pop_id, 'popular', 0)
    ON CONFLICT (week_id, game_id) DO NOTHING;
  END IF;

  SELECT id INTO v_under_id
  FROM public.games
  WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
    AND id IS DISTINCT FROM v_next_game_id
    AND id IS DISTINCT FROM v_pop_id
    AND id NOT IN (
      SELECT active_game_id FROM public.gotw_weeks
      WHERE active_game_id IS NOT NULL AND starts_at >= now() - interval '8 weeks'
    )
  ORDER BY COALESCE(total_play_seconds, 0) ASC, random()
  LIMIT 1;

  IF v_under_id IS NULL THEN
    SELECT id INTO v_under_id
    FROM public.games
    WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
      AND id IS DISTINCT FROM v_next_game_id
      AND id IS DISTINCT FROM v_pop_id
    ORDER BY COALESCE(total_play_seconds, 0) ASC, random()
    LIMIT 1;
  END IF;

  IF v_under_id IS NOT NULL THEN
    INSERT INTO public.gotw_candidates (week_id, game_id, slot_kind, votes_count)
    VALUES (v_new_week_id, v_under_id, 'underplayed', 0)
    ON CONFLICT (week_id, game_id) DO NOTHING;
  END IF;

  INSERT INTO public.gotw_candidates (week_id, game_id, slot_kind, votes_count)
  SELECT v_new_week_id, g.id, 'random', 0
  FROM (
    SELECT id
    FROM public.games
    WHERE score_config IS NOT NULL
      AND score_config->>'lboard' IS NOT NULL
      AND id IS DISTINCT FROM v_next_game_id
      AND id IS DISTINCT FROM v_pop_id
      AND id IS DISTINCT FROM v_under_id
      AND id NOT IN (
        SELECT active_game_id FROM public.gotw_weeks
        WHERE active_game_id IS NOT NULL AND starts_at >= now() - interval '8 weeks'
      )
    ORDER BY random()
    LIMIT 2
  ) g
  ON CONFLICT (week_id, game_id) DO NOTHING;

  SELECT slug, title INTO v_new_game FROM public.games WHERE id = v_next_game_id;

  RETURN jsonb_build_object(
    'ok', true,
    'iso_week', v_cur_iso,
    'week_id', v_new_week_id,
    'active_game_id', v_next_game_id,
    'closed_week', CASE WHEN v_prev.id IS NOT NULL THEN v_prev.iso_week ELSE NULL END,
    'winners', v_winners,
    'new_week', jsonb_build_object(
      'iso_week', v_cur_iso,
      'game_slug', COALESCE(v_new_game.slug, ''),
      'game_title', COALESCE(v_new_game.title, 'Arcade'),
      'ends_at', v_ends
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rollover_gotw_week() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollover_gotw_week() TO service_role;

-- Weekly GOTW leaderboard RPC (strictly scoped to the week window)
CREATE OR REPLACE FUNCTION public.get_gotw_weekly_leaderboard(
  p_week_id uuid,
  p_limit integer DEFAULT 10
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_week public.gotw_weeks;
  v_uid uuid := auth.uid();
  v_lim integer := LEAST(GREATEST(COALESCE(p_limit, 10), 1), 50);
  v_entries jsonb := '[]'::jsonb;
  v_my_entry jsonb := NULL;
BEGIN
  SELECT * INTO v_week FROM public.gotw_weeks WHERE id = p_week_id;
  IF v_week.id IS NULL OR v_week.active_game_id IS NULL THEN
    RETURN jsonb_build_object('entries', '[]'::jsonb, 'my_entry', NULL, 'total_players', 0);
  END IF;

  WITH ranked AS (
    SELECT
      hs.user_id,
      MAX(hs.score) AS score,
      MAX(COALESCE(hs.achieved_at, hs.updated_at)) AS achieved_at,
      ROW_NUMBER() OVER (ORDER BY MAX(hs.score) DESC, MIN(COALESCE(hs.achieved_at, hs.updated_at)) ASC) AS rnk
    FROM public.high_scores hs
    WHERE hs.game_id = v_week.active_game_id
      AND COALESCE(hs.achieved_at, hs.updated_at) >= v_week.starts_at
      AND COALESCE(hs.achieved_at, hs.updated_at) < v_week.ends_at
    GROUP BY hs.user_id
  ),
  enriched AS (
    SELECT
      r.user_id,
      COALESCE(p.username, 'Player') AS username,
      p.avatar_seed,
      c.tag AS clan_tag,
      r.score,
      r.achieved_at,
      r.rnk::integer AS rank,
      CASE
        WHEN r.rnk = 1 THEN 'gotw_gold'
        WHEN r.rnk = 2 THEN 'gotw_silver'
        WHEN r.rnk = 3 THEN 'gotw_bronze'
        ELSE 'gotw_participant'
      END AS projected_medal
    FROM ranked r
    LEFT JOIN public.profiles p ON p.id = r.user_id
    LEFT JOIN public.clan_members cm ON cm.user_id = r.user_id
    LEFT JOIN public.clans c ON c.id = cm.clan_id
    WHERE COALESCE(p.is_private, false) = false OR r.user_id = v_uid
  )
  SELECT
    COALESCE((
      SELECT jsonb_agg(to_jsonb(e) ORDER BY e.rank ASC)
      FROM (SELECT * FROM enriched ORDER BY rank ASC LIMIT v_lim) e
    ), '[]'::jsonb),
    (
      SELECT to_jsonb(e)
      FROM enriched e
      WHERE v_uid IS NOT NULL AND e.user_id = v_uid
      LIMIT 1
    )
  INTO v_entries, v_my_entry;

  RETURN jsonb_build_object(
    'entries', v_entries,
    'my_entry', v_my_entry,
    'total_players', (
      SELECT COUNT(DISTINCT hs.user_id)::integer
      FROM public.high_scores hs
      WHERE hs.game_id = v_week.active_game_id
        AND COALESCE(hs.achieved_at, hs.updated_at) >= v_week.starts_at
        AND COALESCE(hs.achieved_at, hs.updated_at) < v_week.ends_at
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_gotw_weekly_leaderboard(uuid, integer) TO anon, authenticated;

-- Upgrade current active week's candidate slot_kind labels so UI displays real categories
DO $$
DECLARE
  v_active_week uuid;
  v_pop uuid;
  v_under uuid;
BEGIN
  SELECT id INTO v_active_week FROM public.gotw_weeks WHERE status = 'active' ORDER BY starts_at DESC LIMIT 1;
  IF v_active_week IS NULL THEN RETURN; END IF;

  SELECT gc.game_id INTO v_pop
  FROM public.gotw_candidates gc
  JOIN public.games g ON g.id = gc.game_id
  WHERE gc.week_id = v_active_week
  ORDER BY g.download_count DESC NULLS LAST
  LIMIT 1;

  IF v_pop IS NOT NULL THEN
    UPDATE public.gotw_candidates SET slot_kind = 'popular' WHERE week_id = v_active_week AND game_id = v_pop;
  END IF;

  SELECT gc.game_id INTO v_under
  FROM public.gotw_candidates gc
  JOIN public.games g ON g.id = gc.game_id
  WHERE gc.week_id = v_active_week AND gc.game_id IS DISTINCT FROM v_pop
  ORDER BY COALESCE(g.total_play_seconds, 0) ASC
  LIMIT 1;

  IF v_under IS NOT NULL THEN
    UPDATE public.gotw_candidates SET slot_kind = 'underplayed' WHERE week_id = v_active_week AND game_id = v_under;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
