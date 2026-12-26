-- Phase 02: Notify clan leader and officers when a join request is submitted

CREATE OR REPLACE FUNCTION public.join_or_request_clan(p_clan_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_clan public.clans;
  v_applicant_name text;
  v_recipient record;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF EXISTS (SELECT 1 FROM public.clan_members WHERE user_id = v_uid) THEN RAISE EXCEPTION 'ALREADY_IN_CLAN'; END IF;

  SELECT * INTO v_clan FROM public.clans WHERE id = p_clan_id;
  IF v_clan.id IS NULL THEN RAISE EXCEPTION 'CLAN_NOT_FOUND'; END IF;

  IF v_clan.join_policy = 'open' THEN
    INSERT INTO public.clan_members (clan_id, user_id, role) VALUES (p_clan_id, v_uid, 'member');
    RETURN jsonb_build_object('ok', true, 'joined', true);
  END IF;

  INSERT INTO public.clan_join_requests (clan_id, user_id, status)
  VALUES (p_clan_id, v_uid, 'pending')
  ON CONFLICT (clan_id, user_id) DO UPDATE SET status = 'pending';

  SELECT username INTO v_applicant_name FROM public.profiles WHERE id = v_uid;

  FOR v_recipient IN
    SELECT user_id
    FROM public.clan_members
    WHERE clan_id = p_clan_id AND role IN ('leader', 'officer')
  LOOP
    INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
    VALUES (
      v_recipient.user_id,
      'clan_join_request',
      'Nueva solicitud en [' || COALESCE(v_clan.tag, 'CLAN') || ']',
      '@' || COALESCE(v_applicant_name, 'player') || ' solicita unirse a ' || COALESCE(v_clan.name, 'tu clan') || '.',
      '/clan/' || COALESCE(v_clan.slug, '') || '/',
      v_applicant_name,
      jsonb_build_object('clan_id', p_clan_id, 'applicant_id', v_uid)
    );
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'joined', false, 'requested', true);
END;
$function$;
