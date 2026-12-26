-- Phase 01: Fix weekly_gotw_entry and weekly_three_games progress calculations in get_my_mission_progress()
-- - weekly_gotw_entry requires BOTH a vote this week AND a score/match played in the active GOTW game this week.
-- - weekly_three_games counts DISTINCT game_id across the UNION of high_scores and match_history this week.

CREATE OR REPLACE FUNCTION public.get_my_mission_progress(p_utc_date text, p_iso_week text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
  v_day date := p_utc_date::date;
  v_day_start timestamptz := (p_utc_date::date)::timestamptz AT TIME ZONE 'UTC';
  v_week_start timestamptz := date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  v_active_gotw_game_id uuid;
BEGIN
  IF v_uid IS NULL THEN RETURN '{}'::jsonb; END IF;
  SELECT lower(username) INTO v_username FROM public.profiles WHERE id = v_uid;

  SELECT active_game_id INTO v_active_gotw_game_id
  FROM public.gotw_weeks
  WHERE status = 'active'
  ORDER BY starts_at DESC
  LIMIT 1;

  RETURN jsonb_build_object(
    'daily_play_3min', CASE WHEN EXISTS (
      SELECT 1 FROM public.user_mission_events
      WHERE user_id = v_uid AND event_type = 'play_session_3min' AND event_day = v_day
    ) OR EXISTS (
      SELECT 1 FROM public.match_history
      WHERE v_uid = ANY(participant_ids)
        AND COALESCE(duration_seconds, 0) >= 180
        AND ended_at >= v_day_start
    ) THEN 1 ELSE 0 END,
    'daily_try_1cc', CASE WHEN EXISTS (
      SELECT 1 FROM public.high_scores WHERE user_id = v_uid AND updated_at >= v_day_start
    ) THEN 1 ELSE 0 END,
    'daily_react_replay', CASE WHEN EXISTS (
      SELECT 1 FROM public.replay_reactions WHERE user_id = v_uid AND created_at >= v_day_start
    ) THEN 1 ELSE 0 END,
    'daily_share_link', CASE WHEN EXISTS (
      SELECT 1 FROM public.user_mission_events
      WHERE user_id = v_uid AND event_type = 'share_link' AND event_day = v_day
    ) THEN 1 ELSE 0 END,
    'daily_roulette_spin', CASE WHEN EXISTS (
      SELECT 1 FROM public.user_mission_events
      WHERE user_id = v_uid AND event_type = 'roulette_spin' AND event_day = v_day
    ) THEN 1 ELSE 0 END,
    'weekly_gotw_entry', CASE WHEN
      EXISTS (
        SELECT 1 FROM public.gotw_votes WHERE user_id = v_uid AND updated_at >= v_week_start
      )
      AND v_active_gotw_game_id IS NOT NULL
      AND (
        EXISTS (
          SELECT 1 FROM public.high_scores
          WHERE user_id = v_uid AND game_id = v_active_gotw_game_id AND updated_at >= v_week_start
        )
        OR EXISTS (
          SELECT 1 FROM public.match_history
          WHERE v_uid = ANY(participant_ids) AND game_id = v_active_gotw_game_id AND ended_at >= v_week_start
        )
      )
    THEN 1 ELSE 0 END,
    'weekly_review_game', CASE WHEN EXISTS (
      SELECT 1 FROM public.game_reviews WHERE user_id = v_uid AND updated_at >= v_week_start
    ) THEN 1 ELSE 0 END,
    'weekly_three_games', LEAST(3, (
      SELECT COUNT(DISTINCT game_id)::integer
      FROM (
        SELECT game_id FROM public.high_scores
        WHERE user_id = v_uid AND updated_at >= v_week_start
        UNION
        SELECT game_id FROM public.match_history
        WHERE v_uid = ANY(participant_ids) AND ended_at >= v_week_start
      ) played_games
    )),
    'weekly_viral_visitor', CASE WHEN v_username IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.referral_visits
      WHERE referrer_username = v_username AND created_at >= v_week_start
    ) THEN 1 ELSE 0 END
  );
END;
$function$;
