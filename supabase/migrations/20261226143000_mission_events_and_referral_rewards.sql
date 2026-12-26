-- Migration: Phase 21 - Real mission event tracking (removes hardcoded 1s)

CREATE TABLE IF NOT EXISTS public.user_mission_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('share_link', 'roulette_spin', 'play_session_3min')),
  event_day date NOT NULL DEFAULT ((now() AT TIME ZONE 'UTC')::date),
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_type, event_day)
);

ALTER TABLE public.user_mission_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own mission events" ON public.user_mission_events;
CREATE POLICY "Users read own mission events"
  ON public.user_mission_events FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.record_mission_event(
  p_event_type text,
  p_meta jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'AUTH_REQUIRED');
  END IF;
  IF p_event_type NOT IN ('share_link', 'roulette_spin', 'play_session_3min') THEN
    RAISE EXCEPTION 'INVALID_MISSION_EVENT';
  END IF;

  INSERT INTO public.user_mission_events (user_id, event_type, event_day, meta)
  VALUES (v_uid, p_event_type, v_today, COALESCE(p_meta, '{}'::jsonb))
  ON CONFLICT (user_id, event_type, event_day) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'event_type', p_event_type, 'event_day', v_today);
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_mission_event(text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_mission_progress(p_utc_date text, p_iso_week text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_username text;
  v_day date := p_utc_date::date;
  v_day_start timestamptz := (p_utc_date::date)::timestamptz AT TIME ZONE 'UTC';
  v_week_start timestamptz := date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
BEGIN
  IF v_uid IS NULL THEN RETURN '{}'::jsonb; END IF;
  SELECT lower(username) INTO v_username FROM public.profiles WHERE id = v_uid;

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
    'weekly_gotw_entry', CASE WHEN EXISTS (
      SELECT 1 FROM public.gotw_votes WHERE user_id = v_uid AND updated_at >= v_week_start
    ) THEN 1 ELSE 0 END,
    'weekly_review_game', CASE WHEN EXISTS (
      SELECT 1 FROM public.game_reviews WHERE user_id = v_uid AND updated_at >= v_week_start
    ) THEN 1 ELSE 0 END,
    'weekly_three_games', LEAST(3, (
      SELECT COUNT(DISTINCT game_id)::integer FROM public.high_scores
      WHERE user_id = v_uid AND updated_at >= v_week_start
    )),
    'weekly_viral_visitor', CASE WHEN v_username IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.referral_visits
      WHERE referrer_username = v_username AND created_at >= v_week_start
    ) THEN 1 ELSE 0 END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_mission_progress(text, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
