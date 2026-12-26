-- Migration: Community Business Logic RPCs (GOTW rollover, Bounties escrow, Clans lifecycle, Reviews, Collections, Pulse)
-- Applied to bd-android

-- 1. Self-managing GOTW weekly rollover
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
BEGIN
  SELECT * INTO v_existing FROM public.gotw_weeks WHERE iso_week = v_cur_iso LIMIT 1;
  IF v_existing.id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'already_active', true, 'iso_week', v_cur_iso, 'week_id', v_existing.id);
  END IF;

  -- Close previous active week and distribute rewards
  SELECT * INTO v_prev FROM public.gotw_weeks WHERE status = 'active' ORDER BY starts_at DESC LIMIT 1;
  IF v_prev.id IS NOT NULL THEN
    IF v_prev.active_game_id IS NOT NULL THEN
      FOR v_rec IN
        SELECT user_id, MAX(score) AS best_score
        FROM public.high_scores
        WHERE game_id = v_prev.active_game_id
        GROUP BY user_id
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

  -- Draw 4 fresh candidates excluding last 16 weeks
  INSERT INTO public.gotw_candidates (week_id, game_id, slot_kind, votes_count)
  SELECT v_new_week_id, g.id, 'random', 0
  FROM (
    SELECT id
    FROM public.games
    WHERE score_config IS NOT NULL
      AND score_config->>'lboard' IS NOT NULL
      AND id IS DISTINCT FROM v_next_game_id
      AND id NOT IN (
        SELECT active_game_id
        FROM public.gotw_weeks
        WHERE active_game_id IS NOT NULL
          AND starts_at >= now() - interval '16 weeks'
      )
    ORDER BY random()
    LIMIT 4
  ) g
  ON CONFLICT (week_id, game_id) DO NOTHING;

  RETURN jsonb_build_object(
    'ok', true,
    'iso_week', v_cur_iso,
    'week_id', v_new_week_id,
    'active_game_id', v_next_game_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rollover_gotw_week() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rollover_gotw_week() TO service_role;

-- 2. Bounties escrow RPCs (create, fund, expire refund)
CREATE OR REPLACE FUNCTION public.create_bounty(
  p_game_id uuid,
  p_bounty_type text,
  p_target_score bigint,
  p_amount_ap bigint,
  p_duration_days integer DEFAULT 14
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_bounty_id uuid;
  v_tx_group uuid := gen_random_uuid();
  v_bal public.user_point_balances;
  v_new_balance bigint;
  v_days integer := LEAST(GREATEST(COALESCE(p_duration_days, 14), 3), 30);
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF p_amount_ap IS NULL OR p_amount_ap < 50 THEN RAISE EXCEPTION 'MIN_BOUNTY_50_AP'; END IF;

  v_bal := public._ensure_user_point_balance(v_uid);
  IF v_bal.available_balance < p_amount_ap THEN RAISE EXCEPTION 'INSUFFICIENT_AP_BALANCE'; END IF;

  INSERT INTO public.bounties (game_id, creator_id, bounty_type, target_score, total_pot, status, expires_at)
  VALUES (p_game_id, v_uid, p_bounty_type, p_target_score, p_amount_ap, 'active', now() + make_interval(days => v_days))
  RETURNING id INTO v_bounty_id;

  v_new_balance := v_bal.available_balance - p_amount_ap;

  INSERT INTO public.points_ledger (
    tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
  ) VALUES
    (v_tx_group, 'user', v_uid, 'bounty_lock', -p_amount_ap, v_new_balance, 'bounty', v_bounty_id::text, 'bounty_lock:' || v_bounty_id::text || ':u', jsonb_build_object('bounty_id', v_bounty_id)),
    (v_tx_group, 'escrow_bounty', v_bounty_id, 'bounty_lock', p_amount_ap, NULL, 'bounty', v_bounty_id::text, 'bounty_lock:' || v_bounty_id::text || ':e', jsonb_build_object('bounty_id', v_bounty_id));

  UPDATE public.user_point_balances
  SET available_balance = v_new_balance,
      escrow_locked = escrow_locked + p_amount_ap,
      updated_at = now()
  WHERE user_id = v_uid;

  INSERT INTO public.bounty_contributions (bounty_id, user_id, amount_ap, ledger_tx_group_id)
  VALUES (v_bounty_id, v_uid, p_amount_ap, v_tx_group);

  RETURN jsonb_build_object('ok', true, 'bounty_id', v_bounty_id, 'available_balance', v_new_balance);
END;
$$;

CREATE OR REPLACE FUNCTION public.fund_bounty(p_bounty_id uuid, p_amount_ap bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_bounty public.bounties;
  v_tx_group uuid := gen_random_uuid();
  v_bal public.user_point_balances;
  v_new_balance bigint;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF p_amount_ap IS NULL OR p_amount_ap < 10 THEN RAISE EXCEPTION 'MIN_CONTRIBUTION_10_AP'; END IF;

  SELECT * INTO v_bounty FROM public.bounties WHERE id = p_bounty_id FOR UPDATE;
  IF v_bounty.id IS NULL OR v_bounty.status <> 'active' THEN RAISE EXCEPTION 'BOUNTY_NOT_ACTIVE'; END IF;

  v_bal := public._ensure_user_point_balance(v_uid);
  IF v_bal.available_balance < p_amount_ap THEN RAISE EXCEPTION 'INSUFFICIENT_AP_BALANCE'; END IF;

  v_new_balance := v_bal.available_balance - p_amount_ap;

  INSERT INTO public.points_ledger (
    tx_group_id, account_type, account_id, entry_type, delta, balance_after, source_type, source_id, idempotency_key, metadata
  ) VALUES
    (v_tx_group, 'user', v_uid, 'bounty_lock', -p_amount_ap, v_new_balance, 'bounty', p_bounty_id::text, 'bounty_fund:' || v_tx_group::text || ':u', jsonb_build_object('bounty_id', p_bounty_id)),
    (v_tx_group, 'escrow_bounty', p_bounty_id, 'bounty_lock', p_amount_ap, NULL, 'bounty', p_bounty_id::text, 'bounty_fund:' || v_tx_group::text || ':e', jsonb_build_object('bounty_id', p_bounty_id));

  UPDATE public.user_point_balances
  SET available_balance = v_new_balance,
      escrow_locked = escrow_locked + p_amount_ap,
      updated_at = now()
  WHERE user_id = v_uid;

  UPDATE public.bounties SET total_pot = total_pot + p_amount_ap WHERE id = p_bounty_id;

  INSERT INTO public.bounty_contributions (bounty_id, user_id, amount_ap, ledger_tx_group_id)
  VALUES (p_bounty_id, v_uid, p_amount_ap, v_tx_group);

  RETURN jsonb_build_object('ok', true, 'total_pot', v_bounty.total_pot + p_amount_ap, 'available_balance', v_new_balance);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_bounty(uuid, text, bigint, bigint, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.fund_bounty(uuid, bigint) TO authenticated;

-- 3. Mecha Clans lifecycle RPCs
CREATE OR REPLACE FUNCTION public.create_clan(
  p_name text,
  p_tag text,
  p_description text DEFAULT '',
  p_mecha_seed text DEFAULT 'balddog-prime',
  p_mecha_name text DEFAULT 'RX-01 Calvo'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_tag text := upper(trim(p_tag));
  v_slug text := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'));
  v_clan_id uuid;
  v_burn_res jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_clean_tag !~ '^[A-Z0-9]{2,4}$' THEN RAISE EXCEPTION 'INVALID_CLAN_TAG'; END IF;
  IF EXISTS (SELECT 1 FROM public.clan_members WHERE user_id = v_uid) THEN RAISE EXCEPTION 'ALREADY_IN_CLAN'; END IF;

  v_burn_res := public.ledger_burn_points(
    v_uid,
    100,
    'burn_clan',
    'clan_create',
    'clan',
    v_clean_tag,
    'clan_create:' || v_uid::text || ':' || v_clean_tag,
    jsonb_build_object('tag', v_clean_tag, 'name', trim(p_name))
  );

  v_slug := trim(both '-' from v_slug) || '-' || lower(v_clean_tag);

  INSERT INTO public.clans (slug, name, tag, description, mecha_seed, mecha_name, leader_id)
  VALUES (v_slug, trim(p_name), v_clean_tag, left(trim(COALESCE(p_description, '')), 300), left(trim(p_mecha_seed), 64), left(trim(p_mecha_name), 40), v_uid)
  RETURNING id INTO v_clan_id;

  INSERT INTO public.clan_members (clan_id, user_id, role)
  VALUES (v_clan_id, v_uid, 'leader');

  RETURN jsonb_build_object('ok', true, 'clan_id', v_clan_id, 'slug', v_slug, 'tag', v_clean_tag, 'available_balance', (v_burn_res->>'available_balance')::bigint);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_clan_mecha(
  p_clan_id uuid,
  p_mecha_seed text,
  p_mecha_name text
)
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

  UPDATE public.clans
  SET mecha_seed = left(trim(p_mecha_seed), 64),
      mecha_name = left(trim(p_mecha_name), 40)
  WHERE id = p_clan_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.join_or_request_clan(p_clan_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_policy text;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF EXISTS (SELECT 1 FROM public.clan_members WHERE user_id = v_uid) THEN RAISE EXCEPTION 'ALREADY_IN_CLAN'; END IF;

  SELECT join_policy INTO v_policy FROM public.clans WHERE id = p_clan_id;
  IF v_policy IS NULL THEN RAISE EXCEPTION 'CLAN_NOT_FOUND'; END IF;

  IF v_policy = 'open' THEN
    INSERT INTO public.clan_members (clan_id, user_id, role) VALUES (p_clan_id, v_uid, 'member');
    RETURN jsonb_build_object('ok', true, 'joined', true);
  END IF;

  INSERT INTO public.clan_join_requests (clan_id, user_id, status)
  VALUES (p_clan_id, v_uid, 'pending')
  ON CONFLICT (clan_id, user_id) DO UPDATE SET status = 'pending';

  RETURN jsonb_build_object('ok', true, 'joined', false, 'requested', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.leave_clan()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member public.clan_members;
BEGIN
  SELECT * INTO v_member FROM public.clan_members WHERE user_id = v_uid;
  IF v_member.user_id IS NULL THEN RAISE EXCEPTION 'NOT_IN_CLAN'; END IF;
  IF v_member.role = 'leader' THEN RAISE EXCEPTION 'TRANSFER_LEADERSHIP_FIRST'; END IF;

  DELETE FROM public.clan_members WHERE user_id = v_uid;
  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_clan(text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_clan_mecha(uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_or_request_clan(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.leave_clan() TO authenticated;

-- 4. Multi-category game reviews & extra collections
CREATE OR REPLACE FUNCTION public.upsert_game_review(
  p_game_id uuid,
  p_gameplay smallint,
  p_art_sound smallint,
  p_difficulty_1cc smallint,
  p_addiction smallint,
  p_comment text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_has_1cc boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.high_scores WHERE game_id = p_game_id AND user_id = v_uid
  ) INTO v_has_1cc;

  INSERT INTO public.game_reviews (
    game_id, user_id, gameplay, art_sound, difficulty_1cc, addiction, comment, has_verified_1cc, updated_at
  ) VALUES (
    p_game_id, v_uid, p_gameplay, p_art_sound, p_difficulty_1cc, p_addiction, left(trim(COALESCE(p_comment, '')), 500), v_has_1cc, now()
  )
  ON CONFLICT (game_id, user_id) DO UPDATE SET
    gameplay = EXCLUDED.gameplay,
    art_sound = EXCLUDED.art_sound,
    difficulty_1cc = EXCLUDED.difficulty_1cc,
    addiction = EXCLUDED.addiction,
    comment = EXCLUDED.comment,
    has_verified_1cc = EXCLUDED.has_verified_1cc,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'has_verified_1cc', v_has_1cc);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_extra_collection(p_title text, p_description text DEFAULT '')
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
  v_slug text;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  SELECT COUNT(*)::integer INTO v_count FROM public.collections WHERE owner_id = v_uid;

  -- First list ("Mi Recreativa") is free; extra lists burn 60 AP
  IF v_count >= 1 THEN
    PERFORM public.ledger_burn_points(
      v_uid,
      60,
      'burn_collection',
      'collection_create',
      'collection',
      v_uid::text || ':' || (v_count + 1)::text,
      'collection:' || v_uid::text || ':' || gen_random_uuid()::text,
      jsonb_build_object('title', trim(p_title))
    );
  END IF;

  v_slug := lower(trim(both '-' from regexp_replace(trim(p_title), '[^a-zA-Z0-9]+', '-', 'g'))) || '-' || substr(gen_random_uuid()::text, 1, 6);
  INSERT INTO public.collections (slug, title, description, owner_id, is_official, is_public)
  VALUES (v_slug, left(trim(p_title), 60), left(trim(COALESCE(p_description, '')), 240), v_uid, false, true)
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id, 'slug', v_slug, 'burned_ap', CASE WHEN v_count >= 1 THEN 60 ELSE 0 END);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_game_review(uuid, smallint, smallint, smallint, smallint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_extra_collection(text, text) TO authenticated;

-- 5. Aggregated Arcade Pulse RPC
CREATE OR REPLACE FUNCTION public.get_arcade_pulse(p_scope text DEFAULT 'global')
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'scope', COALESCE(p_scope, 'global'),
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
      SELECT jsonb_agg(jsonb_build_object('username', username))
      FROM (
        SELECT username
        FROM public.profiles
        WHERE COALESCE(is_private, false) = false AND username IS NOT NULL
        ORDER BY created_at DESC
        LIMIT 6
      ) np
    ), '[]'::jsonb)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_arcade_pulse(text) TO anon, authenticated;
