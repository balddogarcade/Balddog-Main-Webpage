-- Migration: Core Business Logic RPCs (Streaks, Missions, Cosmetics, 1CC Auto-Rewards & Rank-Overtaken Trigger)
-- Production-ready wiring for Blocks C, D, G, L, K

-- 1. Helper: record ISO weekly activity & streak rewards + clan power
CREATE OR REPLACE FUNCTION public.record_weekly_activity(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cur_week text := to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW');
  v_prev_week text := to_char((now() AT TIME ZONE 'UTC') - interval '7 days', 'IYYY-"W"IW');
  v_streak public.user_streaks;
  v_new_weeks integer;
  v_new_best integer;
  v_new_freezes integer;
  v_reward_ap bigint := 0;
  v_is_new_week boolean := false;
BEGIN
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  INSERT INTO public.user_streaks (user_id) VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_streak FROM public.user_streaks WHERE user_id = p_user_id FOR UPDATE;

  IF v_streak.last_active_iso_week = v_cur_week THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_recorded', true,
      'current_weeks', v_streak.current_weeks,
      'freeze_tokens', v_streak.freeze_tokens
    );
  END IF;

  v_is_new_week := true;
  v_new_freezes := v_streak.freeze_tokens;

  IF v_streak.last_active_iso_week = v_prev_week THEN
    v_new_weeks := v_streak.current_weeks + 1;
  ELSIF v_streak.last_active_iso_week IS NOT NULL AND v_streak.freeze_tokens > 0 THEN
    -- Consume 1 freeze shield to protect streak
    v_new_freezes := v_streak.freeze_tokens - 1;
    v_new_weeks := v_streak.current_weeks + 1;
  ELSE
    v_new_weeks := 1;
  END IF;

  v_new_best := GREATEST(v_streak.best_weeks, v_new_weeks);

  -- Free shield every 4 consecutive weeks (max 2 held)
  IF v_new_weeks % 4 = 0 AND v_new_freezes < 2 THEN
    v_new_freezes := v_new_freezes + 1;
  END IF;

  v_reward_ap := CASE
    WHEN v_new_weeks >= 52 THEN 100
    WHEN v_new_weeks >= 26 THEN 80
    WHEN v_new_weeks >= 12 THEN 60
    WHEN v_new_weeks >= 4 THEN 35
    ELSE 20
  END;

  UPDATE public.user_streaks
  SET current_weeks = v_new_weeks,
      best_weeks = v_new_best,
      last_active_iso_week = v_cur_week,
      freeze_tokens = v_new_freezes,
      updated_at = now()
  WHERE user_id = p_user_id;

  PERFORM public.ledger_mint_points(
    p_user_id,
    v_reward_ap,
    'mint_streak',
    'streak',
    v_cur_week,
    'streak:' || p_user_id::text || ':' || v_cur_week,
    jsonb_build_object('weeks', v_new_weeks, 'iso_week', v_cur_week)
  );

  -- Add streak power to user's clan if member
  UPDATE public.clan_members
  SET contributed_power = contributed_power + v_reward_ap
  WHERE user_id = p_user_id;

  UPDATE public.clans c
  SET accumulated_power = accumulated_power + v_reward_ap
  FROM public.clan_members m
  WHERE m.clan_id = c.id AND m.user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'new_week', v_is_new_week,
    'current_weeks', v_new_weeks,
    'freeze_tokens', v_new_freezes,
    'reward_ap', v_reward_ap
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.record_my_weekly_activity()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.record_weekly_activity(auth.uid());
$$;

GRANT EXECUTE ON FUNCTION public.record_my_weekly_activity() TO authenticated;

-- 2. Claim deterministic mission reward with 120 AP/UTC day soft cap
CREATE OR REPLACE FUNCTION public.claim_mission_reward(
  p_mission_key text,
  p_period_key text,
  p_reward_ap bigint
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_earned_today bigint := 0;
  v_allowed_ap bigint := 0;
  v_mint_res jsonb;
  v_tx_group uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF p_reward_ap IS NULL OR p_reward_ap <= 0 OR p_reward_ap > 50 THEN
    RAISE EXCEPTION 'INVALID_MISSION_REWARD';
  END IF;

  -- Check if already claimed for this period
  IF EXISTS (
    SELECT 1 FROM public.user_mission_claims
    WHERE user_id = v_uid AND mission_key = p_mission_key AND period_key = p_period_key
  ) THEN
    RETURN jsonb_build_object('ok', true, 'already_claimed', true, 'reward_ap', 0);
  END IF;

  -- Enforce 120 AP/UTC day soft cap across missions & social
  SELECT COALESCE(SUM(reward_ap), 0)::bigint INTO v_earned_today
  FROM public.user_mission_claims
  WHERE user_id = v_uid
    AND (claimed_at AT TIME ZONE 'UTC')::date = (now() AT TIME ZONE 'UTC')::date;

  v_allowed_ap := LEAST(p_reward_ap, GREATEST(0, 120 - v_earned_today));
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
$$;

GRANT EXECUTE ON FUNCTION public.claim_mission_reward(text, text, bigint) TO authenticated;

-- 3. Unlock & equip profile cosmetics
CREATE OR REPLACE FUNCTION public.unlock_cosmetic(p_cosmetic_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.cosmetics_catalog;
  v_via text := 'burn_ap';
  v_balance bigint := 0;
  v_burn_res jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT * INTO v_item FROM public.cosmetics_catalog WHERE id = p_cosmetic_id;
  IF v_item.id IS NULL THEN
    RAISE EXCEPTION 'COSMETIC_NOT_FOUND';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_cosmetics WHERE user_id = v_uid AND cosmetic_id = p_cosmetic_id
  ) THEN
    RETURN jsonb_build_object('ok', true, 'already_unlocked', true);
  END IF;

  IF v_item.unlock_type = 'milestone' THEN
    IF v_item.milestone_key = 'total_1cc_10' THEN
      IF (SELECT COUNT(*) FROM public.high_scores WHERE user_id = v_uid) < 10 THEN
        RAISE EXCEPTION 'MILESTONE_NOT_REACHED';
      END IF;
    ELSIF v_item.milestone_key = 'gotw_gold' THEN
      IF NOT EXISTS (SELECT 1 FROM public.gotw_results WHERE user_id = v_uid AND rank = 1) THEN
        RAISE EXCEPTION 'MILESTONE_NOT_REACHED';
      END IF;
    END IF;
    v_via := 'milestone:' || COALESCE(v_item.milestone_key, 'free');
  ELSE
    v_burn_res := public.ledger_burn_points(
      v_uid,
      v_item.ap_cost,
      'burn_cosmetic',
      'cosmetic_unlock',
      'cosmetic',
      v_item.id,
      'cosmetic:' || v_uid::text || ':' || v_item.id,
      jsonb_build_object('slot', v_item.slot, 'cost_ap', v_item.ap_cost)
    );
    v_balance := (v_burn_res->>'available_balance')::bigint;
  END IF;

  INSERT INTO public.user_cosmetics (user_id, cosmetic_id, equipped, unlocked_via)
  VALUES (v_uid, v_item.id, false, v_via);

  RETURN jsonb_build_object('ok', true, 'unlocked_via', v_via, 'available_balance', v_balance);
END;
$$;

CREATE OR REPLACE FUNCTION public.equip_cosmetic(p_cosmetic_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_slot text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT c.slot INTO v_slot
  FROM public.user_cosmetics uc
  JOIN public.cosmetics_catalog c ON c.id = uc.cosmetic_id
  WHERE uc.user_id = v_uid AND uc.cosmetic_id = p_cosmetic_id;

  IF v_slot IS NULL THEN
    RAISE EXCEPTION 'COSMETIC_NOT_OWNED';
  END IF;

  UPDATE public.user_cosmetics uc
  SET equipped = false
  FROM public.cosmetics_catalog c
  WHERE uc.user_id = v_uid AND uc.cosmetic_id = c.id AND c.slot = v_slot;

  UPDATE public.user_cosmetics
  SET equipped = true
  WHERE user_id = v_uid AND cosmetic_id = p_cosmetic_id;

  RETURN jsonb_build_object('ok', true, 'slot', v_slot, 'equipped_id', p_cosmetic_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.unlock_cosmetic(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.equip_cosmetic(text) TO authenticated;

-- 4. Automatic high_scores trigger: emit 1CC AP + update streak + clan power + rank-overtaken notifications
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
  -- Compute new rank for this game
  SELECT COUNT(*)::integer + 1 INTO v_rank
  FROM public.high_scores
  WHERE game_id = NEW.game_id AND score > NEW.score;

  v_ap := CASE
    WHEN v_rank = 1 THEN 100
    WHEN v_rank BETWEEN 2 AND 3 THEN 65
    WHEN v_rank BETWEEN 4 AND 10 THEN 40
    ELSE 25
  END;

  -- Idempotent AP emission (keyed by score id + achieved score so PBs earn once per milestone)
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
  EXCEPTION WHEN OTHERS THEN
    -- Never block score submission if ledger throws
    NULL;
  END;

  BEGIN
    PERFORM public.record_weekly_activity(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  -- Clan accumulated power
  UPDATE public.clan_members
  SET contributed_power = contributed_power + v_ap
  WHERE user_id = NEW.user_id;

  UPDATE public.clans c
  SET accumulated_power = accumulated_power + v_ap
  FROM public.clan_members m
  WHERE m.clan_id = c.id AND m.user_id = NEW.user_id;

  -- Notify overtaken Top 10 players
  IF v_rank <= 10 THEN
    SELECT title, slug INTO v_game_title, v_game_slug FROM public.games WHERE id = NEW.game_id;
    SELECT username INTO v_actor_name FROM public.profiles WHERE id = NEW.user_id;

    FOR v_overtaken IN
      SELECT user_id, score
      FROM public.high_scores
      WHERE game_id = NEW.game_id
        AND user_id <> NEW.user_id
        AND score < NEW.score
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

DROP TRIGGER IF EXISTS trg_high_scores_arcade_rewards ON public.high_scores;
CREATE TRIGGER trg_high_scores_arcade_rewards
AFTER INSERT OR UPDATE OF score ON public.high_scores
FOR EACH ROW
EXECUTE FUNCTION public.handle_high_score_rewards_and_notifications();
