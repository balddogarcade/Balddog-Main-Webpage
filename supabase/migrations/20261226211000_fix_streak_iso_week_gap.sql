-- Phase 03: Compute exact ISO-week gap before consuming freeze tokens in record_weekly_activity()
-- Each freeze token saves exactly 1 missed ISO week (max 2 tokens accumulated).

CREATE OR REPLACE FUNCTION public.iso_week_monday(p_iso_week text)
RETURNS date
LANGUAGE plpgsql
IMMUTABLE
AS $function$
BEGIN
  IF p_iso_week IS NULL OR p_iso_week !~ '^[0-9]{4}-W[0-9]{2}$' THEN
    RETURN NULL;
  END IF;
  RETURN to_date(p_iso_week || '-1', 'IYYY-"W"IW-ID');
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.record_weekly_activity(p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_cur_week text := to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW');
  v_cur_monday date := public.iso_week_monday(v_cur_week);
  v_last_monday date;
  v_week_gap integer := 0;
  v_missed integer := 0;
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

  -- Always refresh clan leadership activity timestamp so active leaders are never succeeded
  UPDATE public.clans
  SET leader_last_active_at = now()
  WHERE leader_id = p_user_id;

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
  v_last_monday := public.iso_week_monday(v_streak.last_active_iso_week);

  IF v_last_monday IS NOT NULL AND v_cur_monday IS NOT NULL THEN
    v_week_gap := ((v_cur_monday - v_last_monday) / 7)::integer;
  ELSE
    v_week_gap := 0;
  END IF;

  IF v_week_gap = 1 THEN
    -- Consecutive ISO week
    v_new_weeks := v_streak.current_weeks + 1;
  ELSIF v_week_gap > 1 THEN
    v_missed := v_week_gap - 1;
    IF v_missed <= v_streak.freeze_tokens THEN
      -- Consume exactly 1 freeze token per missed ISO week
      v_new_freezes := v_streak.freeze_tokens - v_missed;
      v_new_weeks := v_streak.current_weeks + 1;
    ELSE
      v_new_weeks := 1;
    END IF;
  ELSE
    v_new_weeks := 1;
  END IF;

  v_new_best := GREATEST(v_streak.best_weeks, v_new_weeks);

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
$function$;
