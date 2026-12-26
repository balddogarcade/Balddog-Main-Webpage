-- Phase 01: Revoke public/anon/authenticated execute on cleanup_stale_rooms().
-- cleanup_stale_rooms() is SECURITY DEFINER and already runs via pg_cron every 5 minutes.
REVOKE ALL ON FUNCTION public.cleanup_stale_rooms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cleanup_stale_rooms() TO service_role;
