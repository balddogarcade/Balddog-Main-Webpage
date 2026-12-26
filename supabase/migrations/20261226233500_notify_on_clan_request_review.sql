-- Phase 11: Emit internal notifications on clan join request approval/rejection
-- Also checks capacity < 50 before approving (backed atomically by trigger).

CREATE OR REPLACE FUNCTION public.review_clan_request(p_request_id uuid, p_approve boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_req public.clan_join_requests;
  v_clan public.clans;
  v_actor_name text;
BEGIN
  SELECT * INTO v_req FROM public.clan_join_requests WHERE id = p_request_id;
  IF v_req.id IS NULL THEN RAISE EXCEPTION 'REQUEST_NOT_FOUND'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.clan_members
    WHERE clan_id = v_req.clan_id AND user_id = v_uid AND role IN ('leader', 'officer')
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN_CLAN_ROLE';
  END IF;

  SELECT * INTO v_clan FROM public.clans WHERE id = v_req.clan_id;
  SELECT username INTO v_actor_name FROM public.profiles WHERE id = v_uid;

  IF p_approve THEN
    IF (SELECT COUNT(*) FROM public.clan_members WHERE clan_id = v_req.clan_id) >= 50 THEN
      RAISE EXCEPTION 'CLAN_FULL';
    END IF;

    INSERT INTO public.clan_members (clan_id, user_id, role)
    VALUES (v_req.clan_id, v_req.user_id, 'member')
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  UPDATE public.clan_join_requests
  SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END
  WHERE id = p_request_id;

  -- Notify applicant (locale-neutral href)
  INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
  VALUES (
    v_req.user_id,
    'clan_request_result',
    CASE
      WHEN p_approve THEN '¡Bienvenido a [' || COALESCE(v_clan.tag, 'CLAN') || '] ' || COALESCE(v_clan.name, 'Clan') || '!'
      ELSE 'Solicitud no aprobada en [' || COALESCE(v_clan.tag, 'CLAN') || ']'
    END,
    CASE
      WHEN p_approve THEN 'Tu solicitud de ingreso fue aprobada por @' || COALESCE(v_actor_name, 'officer') || '.'
      ELSE 'Un líder u oficial rechazó tu solicitud en ' || COALESCE(v_clan.name, 'el clan') || '.'
    END,
    '/clan/' || COALESCE(v_clan.slug, '') || '/',
    v_actor_name,
    jsonb_build_object('clan_id', v_req.clan_id, 'approved', p_approve)
  );

  RETURN jsonb_build_object('ok', true, 'approved', p_approve);
END;
$function$;
