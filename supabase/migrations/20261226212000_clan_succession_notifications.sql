-- Phase 16: Emit internal notifications and structured payload on inactive clan leader succession

CREATE OR REPLACE FUNCTION public.auto_succeed_inactive_leaders_detailed()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_clan record;
  v_next_leader uuid;
  v_prev_username text;
  v_next_username text;
  v_events jsonb := '[]'::jsonb;
  v_count integer := 0;
BEGIN
  FOR v_clan IN
    SELECT * FROM public.clans WHERE leader_last_active_at < now() - interval '30 days'
  LOOP
    SELECT user_id INTO v_next_leader
    FROM public.clan_members
    WHERE clan_id = v_clan.id AND user_id <> v_clan.leader_id
    ORDER BY CASE WHEN role = 'officer' THEN 0 ELSE 1 END, joined_at ASC
    LIMIT 1;

    IF v_next_leader IS NOT NULL THEN
      SELECT username INTO v_prev_username FROM public.profiles WHERE id = v_clan.leader_id;
      SELECT username INTO v_next_username FROM public.profiles WHERE id = v_next_leader;

      UPDATE public.clan_members SET role = 'member' WHERE clan_id = v_clan.id AND user_id = v_clan.leader_id;
      UPDATE public.clan_members SET role = 'leader' WHERE clan_id = v_clan.id AND user_id = v_next_leader;
      UPDATE public.clans SET leader_id = v_next_leader, leader_last_active_at = now() WHERE id = v_clan.id;

      -- Notify new leader (locale-neutral href)
      INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
      VALUES (
        v_next_leader,
        'clan_succession',
        'Nuevo líder de [' || v_clan.tag || '] ' || v_clan.name,
        'El liderazgo fue transferido automáticamente tras 30 días de inactividad del líder anterior.',
        '/clan/' || v_clan.slug || '/',
        v_prev_username,
        jsonb_build_object('clan_id', v_clan.id, 'role', 'leader')
      );

      -- Notify previous leader (locale-neutral href)
      INSERT INTO public.notifications (user_id, type, title, body, href, actor_username, metadata)
      VALUES (
        v_clan.leader_id,
        'clan_succession',
        'Liderazgo transferido en [' || v_clan.tag || ']',
        'Tras 30 días de inactividad, @' || COALESCE(v_next_username, 'member') || ' asumió el liderazgo.',
        '/clan/' || v_clan.slug || '/',
        v_next_username,
        jsonb_build_object('clan_id', v_clan.id, 'role', 'member')
      );

      v_events := v_events || jsonb_build_array(
        jsonb_build_object(
          'clan_id', v_clan.id,
          'clan_slug', v_clan.slug,
          'clan_name', v_clan.name,
          'clan_tag', v_clan.tag,
          'previous_leader_username', COALESCE(v_prev_username, 'member'),
          'new_leader_username', COALESCE(v_next_username, 'member')
        )
      );
      v_count := v_count + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object('succeeded_count', v_count, 'events', v_events);
END;
$function$;

CREATE OR REPLACE FUNCTION public.auto_succeed_inactive_leaders()
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE((public.auto_succeed_inactive_leaders_detailed()->>'succeeded_count')::integer, 0);
$function$;
