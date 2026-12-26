-- Phase 02: Restrict public.record_referral_visit() strictly to service_role
-- Closes anonymous curl-based synthetic visitor_hash AP farming exploit.

REVOKE ALL ON FUNCTION public.record_referral_visit(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_referral_visit(text, text, text) TO service_role;
