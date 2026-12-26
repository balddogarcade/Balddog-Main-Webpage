-- Phase 01: Allow solo clan leader (1/50) to disband the clan via leave_clan()

CREATE OR REPLACE FUNCTION public.leave_clan()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_member public.clan_members;
  v_member_count integer;
BEGIN
  SELECT * INTO v_member FROM public.clan_members WHERE user_id = v_uid;
  IF v_member.user_id IS NULL THEN RAISE EXCEPTION 'NOT_IN_CLAN'; END IF;

  IF v_member.role = 'leader' THEN
    SELECT COUNT(*)::integer INTO v_member_count
    FROM public.clan_members
    WHERE clan_id = v_member.clan_id;

    IF v_member_count > 1 THEN
      RAISE EXCEPTION 'TRANSFER_LEADERSHIP_FIRST';
    END IF;

    DELETE FROM public.clans WHERE id = v_member.clan_id;
    RETURN jsonb_build_object('ok', true, 'disbanded', true);
  END IF;

  DELETE FROM public.clan_members WHERE user_id = v_uid;
  RETURN jsonb_build_object('ok', true, 'disbanded', false);
END;
$function$;
