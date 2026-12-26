-- Phase 01: Revoke direct anon/authenticated execute on public.record_weekly_activity(uuid)
-- Internal-only helper called by SECURITY DEFINER triggers and claim_mission_reward().

REVOKE ALL ON FUNCTION public.record_weekly_activity(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_weekly_activity(uuid) TO service_role;
