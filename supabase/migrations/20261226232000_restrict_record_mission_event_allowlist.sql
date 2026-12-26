-- Phase 06: Remove self-reportable play_session_3min from client-callable record_mission_event()

CREATE OR REPLACE FUNCTION public.record_mission_event(p_event_type text, p_meta jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_today date := (now() AT TIME ZONE 'UTC')::date;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'AUTH_REQUIRED');
  END IF;
  IF p_event_type NOT IN ('share_link', 'roulette_spin') THEN
    RAISE EXCEPTION 'INVALID_MISSION_EVENT';
  END IF;

  INSERT INTO public.user_mission_events (user_id, event_type, event_day, meta)
  VALUES (v_uid, p_event_type, v_today, COALESCE(p_meta, '{}'::jsonb))
  ON CONFLICT (user_id, event_type, event_day) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'event_type', p_event_type, 'event_day', v_today);
END;
$function$;
