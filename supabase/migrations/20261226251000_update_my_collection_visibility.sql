-- Phase 03: Allow toggling public/private visibility on non-official user collections.
-- Drop previous 3-arg overload to avoid PostgREST/PostgreSQL call ambiguity.
DROP FUNCTION IF EXISTS public.update_my_collection(uuid, text, text);

CREATE OR REPLACE FUNCTION public.update_my_collection(
  p_collection_id uuid,
  p_title text,
  p_description text DEFAULT '',
  p_is_public boolean DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_title text := trim(COALESCE(p_title, ''));
  v_desc text := trim(COALESCE(p_description, ''));
  v_updated public.collections;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF char_length(v_title) < 3 OR char_length(v_title) > 80 THEN
    RAISE EXCEPTION 'INVALID_TITLE_LENGTH';
  END IF;

  IF char_length(v_desc) > 240 THEN
    RAISE EXCEPTION 'INVALID_DESCRIPTION_LENGTH';
  END IF;

  UPDATE public.collections
  SET title = v_title,
      description = v_desc,
      is_public = COALESCE(p_is_public, is_public)
  WHERE id = p_collection_id
    AND owner_id = v_uid
    AND is_official = false
  RETURNING * INTO v_updated;

  IF v_updated.id IS NULL THEN
    RAISE EXCEPTION 'COLLECTION_NOT_EDITABLE';
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'id', v_updated.id,
    'title', v_updated.title,
    'description', v_updated.description,
    'is_public', v_updated.is_public
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.update_my_collection(uuid, text, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_my_collection(uuid, text, text, boolean) TO authenticated, service_role;
