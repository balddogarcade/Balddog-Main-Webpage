-- Phase 03: Revoke direct anon/authenticated execute on public.auto_succeed_inactive_leaders_detailed()

REVOKE ALL ON FUNCTION public.auto_succeed_inactive_leaders_detailed() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auto_succeed_inactive_leaders_detailed() TO service_role;
