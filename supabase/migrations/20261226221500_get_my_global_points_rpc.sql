-- Phase 04: Add public.get_my_global_points() RPC backed by _compute_user_global_stats()
-- Used by LiveGamePlayerModal to detect real rank-ups for milestone_rank webhooks.

CREATE OR REPLACE FUNCTION public.get_my_global_points()
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE(
    (SELECT s.global_points FROM public._compute_user_global_stats() s WHERE s.user_id = auth.uid()),
    0
  )::bigint;
$function$;

GRANT EXECUTE ON FUNCTION public.get_my_global_points() TO authenticated;
