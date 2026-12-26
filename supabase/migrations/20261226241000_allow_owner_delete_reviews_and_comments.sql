-- Phase 03: Allow authors to delete their own game reviews and replay comments

CREATE OR REPLACE FUNCTION public.delete_my_game_review(p_review_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_deleted_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  DELETE FROM public.game_reviews
  WHERE id = p_review_id AND user_id = v_uid
  RETURNING id INTO v_deleted_id;

  IF v_deleted_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'deleted', false);
  END IF;

  RETURN jsonb_build_object('ok', true, 'deleted', true, 'id', v_deleted_id);
END;
$function$;

GRANT EXECUTE ON FUNCTION public.delete_my_game_review(uuid) TO authenticated;

DROP POLICY IF EXISTS "Users delete own replay comments" ON public.replay_comments;
CREATE POLICY "Users delete own replay comments"
  ON public.replay_comments
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
