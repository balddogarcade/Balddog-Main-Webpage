-- Migration: Phase 20 - Clan join_policy support, update_clan_settings and set_clan_member_role RPCs

DROP FUNCTION IF EXISTS public.create_clan(text, text, text, text, text);
CREATE OR REPLACE FUNCTION public.create_clan(
  p_name text,
  p_tag text,
  p_description text DEFAULT '',
  p_mecha_seed text DEFAULT 'balddog-prime',
  p_mecha_name text DEFAULT 'RX-01 Calvo',
  p_join_policy text DEFAULT 'open'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_tag text := upper(trim(p_tag));
  v_slug text := lower(regexp_replace(trim(p_name), '[^a-zA-Z0-9]+', '-', 'g'));
  v_policy text := CASE WHEN lower(trim(COALESCE(p_join_policy, 'open'))) = 'approval' THEN 'approval' ELSE 'open' END;
  v_clan_id uuid;
  v_burn_res jsonb;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_clean_tag !~ '^[A-Z0-9]{2,4}$' THEN RAISE EXCEPTION 'INVALID_CLAN_TAG'; END IF;
  IF EXISTS (SELECT 1 FROM public.clan_members WHERE user_id = v_uid) THEN RAISE EXCEPTION 'ALREADY_IN_CLAN'; END IF;

  v_burn_res := public.ledger_burn_points(
    v_uid,
    100,
    'burn_clan',
    'clan_create',
    'clan',
    v_clean_tag,
    'clan_create:' || v_uid::text || ':' || v_clean_tag,
    jsonb_build_object('tag', v_clean_tag, 'name', trim(p_name))
  );

  v_slug := trim(both '-' from v_slug) || '-' || lower(v_clean_tag);

  INSERT INTO public.clans (slug, name, tag, description, mecha_seed, mecha_name, join_policy, leader_id)
  VALUES (v_slug, trim(p_name), v_clean_tag, left(trim(COALESCE(p_description, '')), 300), left(trim(p_mecha_seed), 64), left(trim(p_mecha_name), 40), v_policy, v_uid)
  RETURNING id INTO v_clan_id;

  INSERT INTO public.clan_members (clan_id, user_id, role)
  VALUES (v_clan_id, v_uid, 'leader');

  RETURN jsonb_build_object('ok', true, 'clan_id', v_clan_id, 'slug', v_slug, 'tag', v_clean_tag, 'join_policy', v_policy, 'available_balance', (v_burn_res->>'available_balance')::bigint);
END;
$$;

CREATE OR REPLACE FUNCTION public.update_clan_settings(
  p_clan_id uuid,
  p_description text,
  p_join_policy text,
  p_mecha_name text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_policy text := CASE WHEN lower(trim(COALESCE(p_join_policy, 'open'))) = 'approval' THEN 'approval' ELSE 'open' END;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.clan_members
    WHERE clan_id = p_clan_id AND user_id = v_uid AND role IN ('leader', 'officer')
  ) THEN
    RAISE EXCEPTION 'FORBIDDEN_CLAN_ROLE';
  END IF;

  UPDATE public.clans
  SET description = left(trim(COALESCE(p_description, '')), 300),
      join_policy = v_policy,
      mecha_name = left(trim(COALESCE(p_mecha_name, mecha_name)), 40)
  WHERE id = p_clan_id;

  RETURN jsonb_build_object('ok', true, 'join_policy', v_policy);
END;
$$;

CREATE OR REPLACE FUNCTION public.set_clan_member_role(
  p_clan_id uuid,
  p_target_user_id uuid,
  p_role text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_role text := lower(trim(COALESCE(p_role, 'member')));
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;
  IF v_role NOT IN ('officer', 'member') THEN RAISE EXCEPTION 'INVALID_ROLE'; END IF;
  IF v_uid = p_target_user_id THEN RAISE EXCEPTION 'CANNOT_CHANGE_OWN_ROLE'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.clan_members
    WHERE clan_id = p_clan_id AND user_id = v_uid AND role = 'leader'
  ) THEN
    RAISE EXCEPTION 'LEADER_ONLY';
  END IF;

  UPDATE public.clan_members
  SET role = v_role
  WHERE clan_id = p_clan_id AND user_id = p_target_user_id AND role <> 'leader';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'MEMBER_NOT_FOUND';
  END IF;

  RETURN jsonb_build_object('ok', true, 'role', v_role);
END;
$$;

GRANT EXECUTE ON FUNCTION public.create_clan(text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_clan_settings(uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_clan_member_role(uuid, uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
