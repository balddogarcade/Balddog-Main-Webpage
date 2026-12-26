-- Migration: Closure Backend RPCs (Bounties settlement/expiry, Clans management, 1CC difficulty, Mission progress, Profile extras, Pulse scopes)
-- Applied to bd-android

-- 1. Settle matching bounties automatically when a verified high score is saved
CREATE OR REPLACE FUNCTION public.settle_matching_bounties(
  p_game_id uuid,
  p_winner_id uuid,
  p_score bigint
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_top_score bigint;
  v_bounty record;
  v_contrib record;
  v_winner_ap bigint;
  v_burn_ap bigint;
  v_tx_group uuid;
  v_winner_bal public.user_point_balances;
  v_new_winner_bal bigint;
  v_settled_count integer := 0;
  v_game_title text;
  v_winner_name text;
BEGIN
  SELECT MAX(score) INTO v_top_score FROM public.high_scores WHERE game_id = p_game_id;
  SELECT title INTO v_game_title FROM public.games WHERE id = p_game_id;
  SELECT username INTO v_winner_name FROM public.profiles WHERE id = p_winner_id;

  FOR v_bounty IN
    SELECT *
    FROM public.bounties
    WHERE game_id = p_game_id
      AND status = 'active'
      AND expires_at > now()
      AND (
        (bounty_type = 'target_score' AND p_score >= COALESCE(target_score, 0))
        OR (bounty_type = 'dethrone_rank1' AND p_score >= COALESCE(v_top_score, 0))
      )
    FOR UPDATE
  LOOP
    v_winner_ap := floor(v_bounty.total_pot * 0.95)::bigint;
    v_burn_ap := v_bounty.total_pot - v_winner_ap;
    v_tx_group := gen_random_uuid();

    v_winner_bal := public._ensure_user_point_balance(p_winner_id);
    v_new_winner_bal := v_winner_bal.available_balance + v_winner_ap;

    -- Balanced 3-leg double entry: escrow -> winner (95%) + burn_bounty_fee (5%)
    INSERT INTO public.points_ledger (
      tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
    ) VALUES
      (v_tx_group, 'escrow_bounty', v_bounty.id, 'bounty_payout', -v_bounty.total_pot, NULL, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':escrow', jsonb_build_object('winner_id', p_winner_id, 'score', p_score)),
      (v_tx_group, 'user', p_winner_id, 'bounty_payout', v_winner_ap, v_new_winner_bal, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':winner', jsonb_build_object('burn_fee', v_burn_ap, 'score', p_score)),
      (v_tx_group, 'burn_bounty_fee', NULL, 'bounty_payout', v_burn_ap, NULL, 'bounty', v_bounty.id::text, 'bounty_settle:' || v_bounty.id::text || ':burn', jsonb_build_object('rate', 0.05));

    UPDATE public.user_point_balances
    SET available_balance = v_new_winner_bal,
        lifetime_earned = lifetime_earned + v_winner_ap,
        updated_at = now()
    WHERE user_id = p_winner_id;

    -- Release escrow_locked from contributors
    FOR v_contrib IN
      SELECT user_id, SUM(amount_ap)::bigint AS total_amt
      FROM public.bounty_contributions
      WHERE bounty_id = v_bounty.id
      GROUP BY user_id
    LOOP
      UPDATE public.user_point_balances
      SET escrow_locked = GREATEST(0, escrow_locked - v_contrib.total_amt),
          updated_at = now()
      WHERE user_id = v_contrib.user_id;
    END LOOP;

    UPDATE public.bounties
    SET status = 'settled', winner_id = p_winner_id, settled_at = now()
    WHERE id = v_bounty.id;

    -- Notify winner and creator
    INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
    VALUES
      (
        p_winner_id,
        'bounty_won',
        '¡Bounty cobrado en ' || COALESCE(v_game_title, 'Arcade') || '!',
        'Ganaste +' || v_winner_ap::text || ' AP (95% del pozo; 5% quemado).',
        '/es/profile/?tab=points',
        v_winner_name,
        jsonb_build_object('bounty_id', v_bounty.id, 'winner_ap', v_winner_ap)
      );

    IF v_bounty.creator_id <> p_winner_id THEN
      INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
      VALUES (
        v_bounty.creator_id,
        'bounty_settled',
        'Tu bounty en ' || COALESCE(v_game_title, 'Arcade') || ' fue cobrado',
        '@' || COALESCE(v_winner_name, 'player') || ' completó el objetivo.',
        '/es/rankings/?tab=bounties',
        v_winner_name,
        jsonb_build_object('bounty_id', v_bounty.id)
      );
    END IF;

    v_settled_count := v_settled_count + 1;
  END LOOP;

  RETURN v_settled_count;
END;
$$;

REVOKE ALL ON FUNCTION public.settle_matching_bounties(uuid, uuid, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_matching_bounties(uuid, uuid, bigint) TO service_role;

-- 2. Expire overdue bounties and refund 100% to every contributor
CREATE OR REPLACE FUNCTION public.expire_overdue_bounties()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bounty record;
  v_contrib record;
  v_tx_group uuid;
  v_bal public.user_point_balances;
  v_new_bal bigint;
  v_expired_count integer := 0;
BEGIN
  FOR v_bounty IN
    SELECT * FROM public.bounties WHERE status = 'active' AND expires_at <= now() FOR UPDATE
  LOOP
    FOR v_contrib IN
      SELECT user_id, SUM(amount_ap)::bigint AS total_amt
      FROM public.bounty_contributions
      WHERE bounty_id = v_bounty.id
      GROUP BY user_id
    LOOP
      v_tx_group := gen_random_uuid();
      v_bal := public._ensure_user_point_balance(v_contrib.user_id);
      v_new_bal := v_bal.available_balance + v_contrib.total_amt;

      INSERT INTO public.points_ledger (
        tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
      ) VALUES
        (v_tx_group, 'escrow_bounty', v_bounty.id, 'bounty_refund', -v_contrib.total_amt, NULL, 'bounty', v_bounty.id::text, 'bounty_refund:' || v_bounty.id::text || ':' || v_contrib.user_id::text || ':e', '{}'::jsonb),
        (v_tx_group, 'user', v_contrib.user_id, 'bounty_refund', v_contrib.total_amt, v_new_bal, 'bounty', v_bounty.id::text, 'bounty_refund:' || v_bounty.id::text || ':' || v_contrib.user_id::text || ':u', '{}'::jsonb);

      UPDATE public.user_point_balances
      SET available_balance = v_new_bal,
          escrow_locked = GREATEST(0, escrow_locked - v_contrib.total_amt),
          updated_at = now()
      WHERE user_id = v_contrib.user_id;

      INSERT INTO public.notifications (user_id, type, title, body, href)
      VALUES (
        v_contrib.user_id,
        'bounty_refund',
        'Bounty expirado — reembolso 100%',
        'Se devolvieron ' || v_contrib.total_amt::text || ' AP a tu saldo disponible.',
        '/es/profile/?tab=points'
      );
    END LOOP;

    UPDATE public.bounties SET status = 'expired' WHERE id = v_bounty.id;
    v_expired_count := v_expired_count + 1;
  END LOOP;

  RETURN v_expired_count;
END;
$$;

REVOKE ALL ON FUNCTION public.expire_overdue_bounties() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_overdue_bounties() TO service_role;

-- Update high_scores trigger to also auto-settle matching bounties
CREATE OR REPLACE FUNCTION public.handle_high_score_rewards_and_notifications()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_rank integer;
  v_ap bigint;
  v_game_title text;
  v_game_slug text;
  v_actor_name text;
  v_overtaken record;
BEGIN
  SELECT COUNT(*)::integer + 1 INTO v_rank
  FROM public.high_scores
  WHERE game_id = NEW.game_id AND score > NEW.score;

  v_ap := CASE
    WHEN v_rank = 1 THEN 100
    WHEN v_rank BETWEEN 2 AND 3 THEN 65
    WHEN v_rank BETWEEN 4 AND 10 THEN 40
    ELSE 25
  END;

  BEGIN
    PERFORM public.ledger_mint_points(
      NEW.user_id,
      v_ap,
      'mint_1cc',
      'high_score',
      NEW.id::text || ':' || NEW.score::text,
      '1cc:' || NEW.user_id::text || ':' || NEW.game_id::text || ':' || NEW.score::text,
      jsonb_build_object('game_id', NEW.game_id, 'rank', v_rank, 'score', NEW.score)
    );
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    PERFORM public.record_weekly_activity(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  BEGIN
    PERFORM public.settle_matching_bounties(NEW.game_id, NEW.user_id, NEW.score);
  EXCEPTION WHEN OTHERS THEN NULL;
  END;

  UPDATE public.clan_members
  SET contributed_power = contributed_power + v_ap
  WHERE user_id = NEW.user_id;

  UPDATE public.clans c
  SET accumulated_power = accumulated_power + v_ap
  FROM public.clan_members m
  WHERE m.clan_id = c.id AND m.user_id = NEW.user_id;

  IF v_rank <= 10 THEN
    SELECT title, slug INTO v_game_title, v_game_slug FROM public.games WHERE id = NEW.game_id;
    SELECT username INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    FOR v_overtaken IN
      SELECT user_id, score
      FROM public.high_scores
      WHERE game_id = NEW.game_id AND user_id <> NEW.user_id AND score < NEW.score
      ORDER BY score DESC
      LIMIT 3
    LOOP
      INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
      VALUES (
        v_overtaken.user_id,
        'rank_overtaken',
        '¡Te quitaron el puesto en ' || COALESCE(v_game_title, 'Arcade') || '!',
        '@' || COALESCE(v_actor_name, 'rival') || ' acaba de superar tu marca. ¡Recupera tu puesto!',
        '/es/games/' || COALESCE(v_game_slug, '') || '/',
        v_actor_name,
        jsonb_build_object('game_id', NEW.game_id, 'new_rank', v_rank, 'new_score', NEW.score)
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- 3. Advanced Clan Management RPCs
CREATE OR REPLACE FUNCTION public.rename_clan_or_tag(
  p_clan_id uuid,
  p_new_name text,
  p_new_tag text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_tag text := upper(trim(p_new_tag));
  v_burn_res jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.clans WHERE id = p_clan_id AND leader_id = v_uid) THEN
    RAISE EXCEPTION 'LEADER_ONLY';
  END IF;
  IF v_clean_tag !~ '^[A-Z0-9]{2,4}$' THEN
    RAISE EXCEPTION 'INVALID_CLAN_TAG';
  END IF;

  v_burn_res := public.ledger_burn_points(
    v_uid,
    75,
    'burn_clan',
    'clan_rename',
    'clan',
    p_clan_id::text,
    'clan_rename:' || p_clan_id::text || ':' || gen_random_uuid()::text,
    jsonb_build_object('new_name', trim(p_new_name), 'new_tag', v_clean_tag)
  );

  UPDATE public.clans
  SET name = left(trim(p_new_name), 40),
      tag = v_clean_tag,
      leader_last_active_at = now()
  WHERE id = p_clan_id;

  RETURN jsonb_build_object('ok', true, 'tag', v_clean_tag, 'available_balance', (v_burn_res->>'available_balance')::bigint);
END;
$$;

CREATE OR REPLACE FUNCTION public.review_clan_request(p_request_id uuid, p_approve boolean)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.clan_join_requests;
BEGIN
  SELECT * INTO v_req FROM public.clan_join_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'REQUEST_NOT_FOUND'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.clan_members
    WHERE clan_id = v_req.clan_id AND user_id = v_uid AND role IN ('leader', 'officer')
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN_CLAN_ROLE';
  END IF;

  UPDATE public.clan_join_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END
  WHERE id = p_request_id;

  IF p_approve THEN
    INSERT INTO public.clan_members (clan_id, user_id, role)
    VALUES (v_req.clan_id, v_req.user_id, 'member')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN jsonb_build_object('ok', true, 'approved', p_approve);
END;
$$;

CREATE OR REPLACE FUNCTION public.kick_clan_member(p_clan_id uuid, p_target_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.clan_members
    WHERE clan_id = p_clan_id AND user_id = v_uid AND role IN ('leader', 'officer')
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN_CLAN_ROLE';
  END IF;

  IF EXISTS (SELECT 1 FROM public.clans WHERE id = p_clan_id AND leader_id = p_target_user_id) THEN
    RAISE EXCEPTION 'CANNOT_KICK_LEADER';
  END IF;

  DELETE FROM public.clan_members WHERE clan_id = p_clan_id AND user_id = p_target_user_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.transfer_clan_leadership(p_clan_id uuid, p_new_leader_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.clans WHERE id = p_clan_id AND leader_id = v_uid) THEN
    RAISE EXCEPTION 'LEADER_ONLY';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.clan_members WHERE clan_id = p_clan_id AND user_id = p_new_leader_id) THEN
    RAISE EXCEPTION 'TARGET_NOT_MEMBER';
  END IF;

  UPDATE public.clan_members SET role = 'officer' WHERE clan_id = p_clan_id AND user_id = v_uid;
  UPDATE public.clan_members SET role = 'leader' WHERE clan_id = p_clan_id AND user_id = p_new_leader_id;
  UPDATE public.clans SET leader_id = p_new_leader_id, leader_last_active_at = now() WHERE id = p_clan_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.auto_succeed_inactive_leaders()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clan record;
  v_next_leader uuid;
  v_count integer := 0;
BEGIN
  FOR v_clan IN
    SELECT * FROM public.clans WHERE leader_last_active_at < now() - interval '30 days'
  LOOP
    SELECT user_id INTO v_next_leader
    FROM public.clan_members
    WHERE clan_id = v_clan.id AND user_id <> v_clan.leader_id
    ORDER BY CASE WHEN role = 'officer' THEN 0 ELSE 1 END, joined_at ASC
    LIMIT 1;

    IF v_next_leader IS NOT NULL THEN
      UPDATE public.clan_members SET role = 'member' WHERE clan_id = v_clan.id AND user_id = v_clan.leader_id;
      UPDATE public.clan_members SET role = 'leader' WHERE clan_id = v_clan.id AND user_id = v_next_leader;
      UPDATE public.clans SET leader_id = v_next_leader, leader_last_active_at = now() WHERE id = v_clan.id;
      v_count := v_count + 1;
    END IF;
  END LOOP;
  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.rename_clan_or_tag(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_clan_request(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.kick_clan_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.transfer_clan_leadership(uuid, uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.auto_succeed_inactive_leaders() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auto_succeed_inactive_leaders() TO service_role;

-- 4. Estimated 1CC Difficulty (60% telemetry / 40% reviews)
CREATE OR REPLACE FUNCTION public.get_game_1cc_difficulty(p_game_id uuid)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH stats AS (
    SELECT
      COALESCE((SELECT COUNT(*) FROM public.high_scores WHERE game_id = p_game_id), 0) AS clears_1cc,
      COALESCE((SELECT total_play_seconds FROM public.games WHERE id = p_game_id), 0) AS total_sec,
      (SELECT AVG(difficulty_1cc)::numeric FROM public.game_reviews WHERE game_id = p_game_id AND is_hidden = false) AS rev_avg,
      (SELECT COUNT(*) FROM public.game_reviews WHERE game_id = p_game_id AND is_hidden = false) AS rev_count
  )
  SELECT jsonb_build_object(
    'clears_1cc', clears_1cc,
    'review_count', rev_count,
    'review_avg', CASE WHEN rev_avg IS NULL THEN NULL ELSE round(rev_avg, 1) END,
    'estimated_score', CASE
      WHEN rev_avg IS NOT NULL AND clears_1cc >= 3 THEN
        round((GREATEST(1.0, LEAST(5.0, 5.0 - LEAST(1.0, clears_1cc::numeric / GREATEST(10, total_sec::numeric / 600)) * 4.0)) * 0.6 + rev_avg * 0.4), 1)
      WHEN rev_avg IS NOT NULL THEN round(rev_avg, 1)
      WHEN clears_1cc >= 3 THEN round(GREATEST(1.0, LEAST(5.0, 5.0 - LEAST(1.0, clears_1cc::numeric / GREATEST(10, total_sec::numeric / 600)) * 4.0)), 1)
      ELSE NULL
    END
  )
  FROM stats;
$$;

GRANT EXECUTE ON FUNCTION public.get_game_1cc_difficulty(uuid) TO anon, authenticated;

-- 5. Real Mission Progress RPC
CREATE OR REPLACE FUNCTION public.get_my_mission_progress(p_utc_date text, p_iso_week text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
  v_day_start timestamptz := (p_utc_date::date)::timestamptz AT TIME ZONE 'UTC';
  v_week_start timestamptz := date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
BEGIN
  IF v_uid IS NULL THEN RETURN '{}'::jsonb; END IF;
  SELECT lower(username) INTO v_username FROM public.profiles WHERE id = v_uid;

  RETURN jsonb_build_object(
    'daily_play_3min', CASE WHEN EXISTS (SELECT 1 FROM public.high_scores WHERE user_id = v_uid AND updated_at >= v_day_start) THEN 1 ELSE 0 END,
    'daily_try_1cc', CASE WHEN EXISTS (SELECT 1 FROM public.high_scores WHERE user_id = v_uid AND updated_at >= v_day_start) THEN 1 ELSE 0 END,
    'daily_react_replay', CASE WHEN EXISTS (SELECT 1 FROM public.replay_reactions WHERE user_id = v_uid AND created_at >= v_day_start) THEN 1 ELSE 0 END,
    'daily_share_link', 1,
    'daily_roulette_spin', 1,
    'weekly_gotw_entry', CASE WHEN EXISTS (SELECT 1 FROM public.gotw_votes WHERE user_id = v_uid AND updated_at >= v_week_start) THEN 1 ELSE 0 END,
    'weekly_review_game', CASE WHEN EXISTS (SELECT 1 FROM public.game_reviews WHERE user_id = v_uid AND updated_at >= v_week_start) THEN 1 ELSE 0 END,
    'weekly_three_games', LEAST(3, (SELECT COUNT(DISTINCT game_id)::integer FROM public.high_scores WHERE user_id = v_uid AND updated_at >= v_week_start)),
    'weekly_viral_visitor', CASE WHEN v_username IS NOT NULL AND EXISTS (SELECT 1 FROM public.referral_visits WHERE referrer_username = v_username AND created_at >= v_week_start) THEN 1 ELSE 0 END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_mission_progress(text, text) TO authenticated;

-- 6. Public Profile Extras (Cosmetics, Clan TAG, Streak, GOTW/Bounty medals, Public collections)
CREATE OR REPLACE FUNCTION public.get_public_profile_extras(p_username text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH target AS (
    SELECT id FROM public.profiles WHERE lower(username) = lower(trim(p_username)) LIMIT 1
  )
  SELECT jsonb_build_object(
    'clan', (
      SELECT jsonb_build_object('tag', c.tag, 'name', c.name, 'slug', c.slug, 'mecha_seed', c.mecha_seed, 'accumulated_power', c.accumulated_power)
      FROM public.clan_members m
      JOIN public.clans c ON c.id = m.clan_id
      JOIN target t ON t.id = m.user_id
      LIMIT 1
    ),
    'equipped_cosmetics', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', cc.id, 'slot', cc.slot, 'label_es', cc.label_es, 'label_en', cc.label_en, 'css_token', cc.css_token))
      FROM public.user_cosmetics uc
      JOIN public.cosmetics_catalog cc ON cc.id = uc.cosmetic_id
      JOIN target t ON t.id = uc.user_id
      WHERE uc.equipped = true
    ), '[]'::jsonb),
    'streak', COALESCE((
      SELECT jsonb_build_object('current_weeks', s.current_weeks, 'best_weeks', s.best_weeks, 'last_active_iso_week', s.last_active_iso_week)
      FROM public.user_streaks s
      JOIN target t ON t.id = s.user_id
    ), jsonb_build_object('current_weeks', 0, 'best_weeks', 0, 'last_active_iso_week', NULL)),
    'collections', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', col.id, 'slug', col.slug, 'title', col.title, 'description', col.description))
      FROM public.collections col
      JOIN target t ON t.id = col.owner_id
      WHERE col.is_public = true
    ), '[]'::jsonb),
    'gotw_medals', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('week_id', gr.week_id, 'rank', gr.rank, 'medal_id', gr.medal_id))
      FROM public.gotw_results gr
      JOIN target t ON t.id = gr.user_id
    ), '[]'::jsonb),
    'bounties_won', COALESCE((
      SELECT COUNT(*)::integer FROM public.bounties b JOIN target t ON t.id = b.winner_id WHERE b.status = 'settled'
    ), 0)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_profile_extras(text) TO anon, authenticated;

-- 7. Upgraded get_arcade_pulse with real scope filtering ('global' | 'following' | 'clan') + active GOTW
CREATE OR REPLACE FUNCTION public.get_arcade_pulse(p_scope text DEFAULT 'global')
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'scope', COALESCE(p_scope, 'global'),
    'gotw_active', (
      SELECT jsonb_build_object('iso_week', w.iso_week, 'ends_at', w.ends_at, 'game_slug', g.slug, 'game_title', g.title)
      FROM public.gotw_weeks w
      JOIN public.games g ON g.id = w.active_game_id
      WHERE w.status = 'active'
      ORDER BY w.starts_at DESC
      LIMIT 1
    ),
    'recent_1cc', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', hs.id, 'title', g.title, 'slug', g.slug, 'username', p.username, 'score', hs.score))
      FROM (
        SELECT h.id, h.game_id, h.user_id, h.score
        FROM public.high_scores h
        WHERE (
          COALESCE(p_scope, 'global') = 'global'
          OR (p_scope = 'following' AND h.user_id IN (SELECT following_id FROM public.user_follows WHERE follower_id = auth.uid()))
          OR (p_scope = 'clan' AND h.user_id IN (
            SELECT m2.user_id FROM public.clan_members m1
            JOIN public.clan_members m2 ON m2.clan_id = m1.clan_id
            WHERE m1.user_id = auth.uid()
          ))
        )
        ORDER BY h.updated_at DESC
        LIMIT 4
      ) hs
      JOIN public.games g ON g.id = hs.game_id
      JOIN public.profiles p ON p.id = hs.user_id
    ), '[]'::jsonb),
    'hot_bounties', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('id', b.id, 'title', g.title, 'slug', g.slug, 'pot_ap', b.total_pot))
      FROM (
        SELECT id, game_id, total_pot
        FROM public.bounties
        WHERE status = 'active'
        ORDER BY total_pot DESC
        LIMIT 3
      ) b
      JOIN public.games g ON g.id = b.game_id
    ), '[]'::jsonb),
    'new_games', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'system', system))
      FROM (
        SELECT slug, title, system
        FROM public.games
        ORDER BY created_at DESC
        LIMIT 4
      ) ng
    ), '[]'::jsonb),
    'new_players', COALESCE((
      SELECT jsonb_agg(jsonb_build_object('username', np.username, 'tag', np.tag))
      FROM (
        SELECT p.username, c.tag
        FROM public.profiles p
        LEFT JOIN public.clan_members cm ON cm.user_id = p.id
        LEFT JOIN public.clans c ON c.id = cm.clan_id
        WHERE COALESCE(p.is_private, false) = false AND p.username IS NOT NULL
        ORDER BY p.created_at DESC
        LIMIT 6
      ) np
    ), '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_arcade_pulse(text) TO anon, authenticated;
