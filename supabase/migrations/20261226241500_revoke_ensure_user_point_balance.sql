-- Phase 04: Revoke direct anon/authenticated execute on internal _ensure_user_point_balance(uuid)

REVOKE ALL ON FUNCTION public._ensure_user_point_balance(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public._ensure_user_point_balance(uuid) TO service_role;
