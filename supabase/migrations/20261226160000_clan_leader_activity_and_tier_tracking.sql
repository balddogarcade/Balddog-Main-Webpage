-- Migration: Phase 01 & 02 - Keep clan leader_last_active_at updated on play/activity
-- and add lightweight get_my_clan_power() RPC for clan_tier_up Discord event detection.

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

  IF v_streak.last_active_iso_week = v_prev_week THEN
    v_new_weeks := v_streak.current_weeks + 1;
  ELSIF v_streak.last_active_iso_week IS NOT NULL AND v_streak.freeze_tokens > 0 THEN
    v_new_freezes := v_streak.freeze_tokens - 1;
    v_new_weeks := v_streak.current_weeks + 1;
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
$$;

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
  -- Keep clan leadership active when the leader records a high score
  UPDATE public.clans
  SET leader_last_active_at = now()
  WHERE leader_id = NEW.user_id;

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
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  BEGIN
    PERFORM public.record_weekly_activity(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    NULL;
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
        '/games/' || COALESCE(v_game_slug, '') || '/',
        v_actor_name,
        jsonb_build_object('game_id', NEW.game_id, 'new_rank', v_rank, 'new_score', NEW.score)
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- Lightweight RPC to inspect the caller's current clan power & metadata
CREATE OR REPLACE FUNCTION public.get_my_clan_power()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'clan_id', c.id,
    'name', c.name,
    'tag', c.tag,
    'slug', c.slug,
    'mecha_name', c.mecha_name,
    'accumulated_power', c.accumulated_power
  )
  FROM public.clan_members cm
  JOIN public.clans c ON c.id = cm.clan_id
  WHERE cm.user_id = auth.uid()
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_clan_power() TO authenticated;

NOTIFY pgrst, 'reload schema';
