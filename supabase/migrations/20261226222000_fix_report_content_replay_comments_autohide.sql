-- Phase 05: Auto-hide replay_comments at 3 unique community reports in public.report_content()

CREATE OR REPLACE FUNCTION public.report_content(p_target_type text, p_target_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_count integer;
  v_auto_hidden boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  INSERT INTO public.content_reports (target_type, target_id, reporter_id, reason)
  VALUES (p_target_type, p_target_id, v_uid, left(trim(p_reason), 300))
  ON CONFLICT (target_type, target_id, reporter_id) DO NOTHING;

  SELECT COUNT(*)::integer INTO v_count
  FROM public.content_reports
  WHERE target_type = p_target_type AND target_id = p_target_id;

  IF v_count >= 3 AND p_target_type = 'game_review' THEN
    UPDATE public.game_reviews SET is_hidden = true WHERE id = p_target_id;
    v_auto_hidden := true;
  ELSIF v_count >= 3 AND p_target_type = 'replay_comment' THEN
    UPDATE public.replay_comments SET is_hidden = true WHERE id = p_target_id;
    v_auto_hidden := true;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'report_count', v_count,
    'auto_hidden', v_auto_hidden
  );
END;
$function$;
