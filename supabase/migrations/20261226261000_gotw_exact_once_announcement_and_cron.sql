-- Phase 05: Guarantee exact-once GOTW Discord announcement and eliminate race with pg_cron.
-- 1. Add discord_announced_at column to gotw_weeks.
ALTER TABLE public.gotw_weeks
  ADD COLUMN IF NOT EXISTS discord_announced_at timestamptz;

-- 2. Backfill existing weeks so we do not re-announce the already-live week (e.g. 2026-W52).
UPDATE public.gotw_weeks
SET discord_announced_at = COALESCE(discord_announced_at, now())
WHERE discord_announced_at IS NULL;

-- 3. Update rollover_gotw_week() so it returns needs_announcement and full podium payload
--    even if pg_cron closed/created the week before GitHub Actions ran.
CREATE OR REPLACE FUNCTION public.rollover_gotw_week()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    IF v_existing.discord_announced_at IS NULL THEN
      SELECT slug, title INTO v_new_game FROM public.games WHERE id = v_existing.active_game_id;
      SELECT * INTO v_prev
      FROM public.gotw_weeks
      WHERE status = 'closed' AND id IS DISTINCT FROM v_existing.id
      ORDER BY starts_at DESC
      LIMIT 1;

      IF v_prev.id IS NOT NULL THEN
        SELECT COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'rank', r.rank,
              'user_id', r.user_id,
              'username', COALESCE(p.username, 'Player'),
              'score', r.score,
              'reward_ap', r.reward_ap,
              'medal', r.medal_id
            ) ORDER BY r.rank ASC
          ),
          '[]'::jsonb
        ) INTO v_winners
        FROM public.gotw_results r
        LEFT JOIN public.profiles p ON p.id = r.user_id
        WHERE r.week_id = v_prev.id AND r.rank <= 3;
      END IF;

      RETURN jsonb_build_object(
        'ok', true,
        'already_active', true,
        'needs_announcement', true,
        'iso_week', v_cur_iso,
        'week_id', v_existing.id,
        'closed_week', CASE WHEN v_prev.id IS NOT NULL THEN v_prev.iso_week ELSE NULL END,
        'winners', v_winners,
        'new_week', jsonb_build_object(
          'iso_week', v_cur_iso,
          'game_slug', COALESCE(v_new_game.slug, ''),
          'game_title', COALESCE(v_new_game.title, 'Arcade'),
          'ends_at', v_existing.ends_at
        )
      );
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'already_active', true,
      'needs_announcement', false,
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
    'already_active', false,
    'needs_announcement', true,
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
$function$;

REVOKE ALL ON FUNCTION public.rollover_gotw_week() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollover_gotw_week() TO service_role;

-- 4. Service-role-only helper to mark a week's Discord announcement as sent.
CREATE OR REPLACE FUNCTION public.mark_gotw_week_announced(p_week_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_updated uuid;
BEGIN
  UPDATE public.gotw_weeks
  SET discord_announced_at = COALESCE(discord_announced_at, now())
  WHERE id = p_week_id
  RETURNING id INTO v_updated;

  RETURN jsonb_build_object('ok', v_updated IS NOT NULL, 'week_id', v_updated);
END;
$function$;

REVOKE ALL ON FUNCTION public.mark_gotw_week_announced(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_gotw_week_announced(uuid) TO service_role;

-- 5. Move pg_cron balddog-gotw-rollover from 1 0 * * 1 to 30 0 * * 1 (Monday 00:30 UTC)
--    so GitHub Actions (00:00 UTC) runs first and pg_cron acts as a guaranteed safety net.
DO $$
DECLARE
  v_job_id bigint;
BEGIN
  SELECT jobid INTO v_job_id FROM cron.job WHERE jobname = 'balddog-gotw-rollover' LIMIT 1;
  IF v_job_id IS NOT NULL THEN
    PERFORM cron.alter_job(v_job_id, schedule => '30 0 * * 1');
  END IF;
END $$;
