-- Phase 02: Harden public.claim_mission_reward() against free-minting exploits
-- 1. Ignores client-supplied p_reward_ap completely (kept optional in signature for rolling compatibility).
-- 2. Enforces authoritative server-side mission catalog matching src/lib/missions.ts.
-- 3. Validates p_period_key against current UTC date (daily) or ISO week (weekly).
-- 4. Verifies actual progress via public.get_my_mission_progress() before minting Arcade Points.

CREATE OR REPLACE FUNCTION public.claim_mission_reward(
  p_mission_key text,
  p_period_key text,
  p_reward_ap bigint DEFAULT NULL
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_cur_day text := to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD');
  v_cur_week text := to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW');
  v_cadence text;
  v_expected_reward bigint;
  v_target integer := 1;
  v_progress jsonb;
  v_current_progress integer := 0;
  v_earned_today bigint := 0;
  v_allowed_ap bigint := 0;
  v_mint_res jsonb;
  v_tx_group uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  -- Authoritative server-side catalog (mirrors src/lib/missions.ts)
  CASE p_mission_key
    WHEN 'daily_play_3min' THEN
      v_cadence := 'daily'; v_expected_reward := 15; v_target := 1;
    WHEN 'daily_roulette_spin' THEN
      v_cadence := 'daily'; v_expected_reward := 15; v_target := 1;
    WHEN 'daily_share_link' THEN
      v_cadence := 'daily'; v_expected_reward := 10; v_target := 1;
    WHEN 'daily_react_replay' THEN
      v_cadence := 'daily'; v_expected_reward := 10; v_target := 1;
    WHEN 'daily_try_1cc' THEN
      v_cadence := 'daily'; v_expected_reward := 20; v_target := 1;
    WHEN 'weekly_gotw_entry' THEN
      v_cadence := 'weekly'; v_expected_reward := 40; v_target := 1;
    WHEN 'weekly_viral_visitor' THEN
      v_cadence := 'weekly'; v_expected_reward := 25; v_target := 1;
    WHEN 'weekly_review_game' THEN
      v_cadence := 'weekly'; v_expected_reward := 30; v_target := 1;
    WHEN 'weekly_three_games' THEN
      v_cadence := 'weekly'; v_expected_reward := 35; v_target := 3;
    ELSE
      RAISE EXCEPTION 'UNKNOWN_MISSION_KEY';
  END CASE;

  -- Validate period matches current UTC day or ISO week
  IF v_cadence = 'daily' AND COALESCE(p_period_key, '') <> v_cur_day THEN
    RAISE EXCEPTION 'INVALID_MISSION_PERIOD';
  END IF;
  IF v_cadence = 'weekly' AND COALESCE(p_period_key, '') <> v_cur_week THEN
    RAISE EXCEPTION 'INVALID_MISSION_PERIOD';
  END IF;

  -- Check if already claimed for this period
  IF EXISTS (
    SELECT 1 FROM public.user_mission_claims
    WHERE user_id = v_uid AND mission_key = p_mission_key AND period_key = p_period_key
  ) THEN
    RETURN jsonb_build_object('ok', true, 'already_claimed', true, 'reward_ap', 0);
  END IF;

  -- Verify authoritative server-side progress before minting
  v_progress := public.get_my_mission_progress(v_cur_day, v_cur_week);
  v_current_progress := COALESCE((v_progress->>p_mission_key)::integer, 0);
  IF v_current_progress < v_target THEN
    RAISE EXCEPTION 'MISSION_NOT_COMPLETED';
  END IF;

  -- Enforce 120 AP/UTC day soft cap across missions & social
  SELECT COALESCE(SUM(reward_ap), 0)::bigint INTO v_earned_today
  FROM public.user_mission_claims
  WHERE user_id = v_uid
    AND (claimed_at AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date;

  v_allowed_ap := LEAST(v_expected_reward, GREATEST(0, 120 - v_earned_today));
  IF v_allowed_ap <= 0 THEN
    RAISE EXCEPTION 'DAILY_MISSION_CAP_REACHED';
  END IF;

  v_mint_res := public.ledger_mint_points(
    v_uid,
    v_allowed_ap,
    CASE WHEN p_mission_key LIKE '%share%' OR p_mission_key LIKE '%viral%' THEN 'mint_viral_share' ELSE 'mint_mission' END,
    'mission',
    p_mission_key || ':' || p_period_key,
    'mission:' || v_uid::text || ':' || p_mission_key || ':' || p_period_key,
    jsonb_build_object('mission_key', p_mission_key, 'period_key', p_period_key)
  );

  v_tx_group := (v_mint_res->>'tx_group_id')::uuid;

  INSERT INTO public.user_mission_claims (user_id, mission_key, period_key, reward_ap, ledger_tx_group_id)
  VALUES (v_uid, p_mission_key, p_period_key, v_allowed_ap, v_tx_group);

  PERFORM public.record_weekly_activity(v_uid);

  RETURN jsonb_build_object(
    'ok', true,
    'reward_ap', v_allowed_ap,
    'available_balance', (v_mint_res->>'available_balance')::bigint
  );
END;
$function$;
