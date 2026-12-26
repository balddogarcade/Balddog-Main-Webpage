-- Phase 02: Require real weekly match (>= 120s) or 1CC high_score inside record_my_weekly_activity()
-- Also revoke anon execute access.

REVOKE ALL ON FUNCTION public.record_my_weekly_activity() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_my_weekly_activity() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_my_weekly_activity()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_week_start timestamptz := date_trunc('week', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC';
  v_has_activity boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'AUTH_REQUIRED');
  END IF;

  SELECT (
    EXISTS (
      SELECT 1 FROM public.match_history
      WHERE v_uid = ANY(participant_ids)
        AND COALESCE(duration_seconds, 0) >= 120
        AND ended_at >= v_week_start
    )
    OR EXISTS (
      SELECT 1 FROM public.high_scores
      WHERE user_id = v_uid
        AND updated_at >= v_week_start
    )
  ) INTO v_has_activity;

  IF NOT v_has_activity THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ACTIVITY_REQUIRED');
  END IF;

  RETURN public.record_weekly_activity(v_uid);
END;
$function$;
