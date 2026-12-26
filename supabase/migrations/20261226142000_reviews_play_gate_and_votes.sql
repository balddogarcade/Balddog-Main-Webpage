-- Migration: Phase 20 - Play-gate on game reviews and helpful voting RPC

CREATE OR REPLACE FUNCTION public.upsert_game_review(
  p_game_id uuid,
  p_gameplay smallint,
  p_art_sound smallint,
  p_difficulty_1cc smallint,
  p_addiction smallint,
  p_comment text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_has_1cc boolean;
  v_has_played boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.high_scores WHERE game_id = p_game_id AND user_id = v_uid
  ) INTO v_has_1cc;

  v_has_played := v_has_1cc OR EXISTS (
    SELECT 1 FROM public.match_history
    WHERE game_id = p_game_id AND v_uid = ANY(participant_ids)
  );

  IF NOT v_has_played THEN
    RAISE EXCEPTION 'PLAY_REQUIRED';
  END IF;

  INSERT INTO public.game_reviews (
    game_id, user_id, gameplay, art_sound, difficulty_1cc, addiction, comment, has_verified_1cc, updated_at
  ) VALUES (
    p_game_id, v_uid, p_gameplay, p_art_sound, p_difficulty_1cc, p_addiction, left(trim(COALESCE(p_comment, '')), 500), v_has_1cc, now()
  )
  ON CONFLICT (game_id, user_id) DO UPDATE SET
    gameplay = EXCLUDED.gameplay,
    art_sound = EXCLUDED.art_sound,
    difficulty_1cc = EXCLUDED.difficulty_1cc,
    addiction = EXCLUDED.addiction,
    comment = EXCLUDED.comment,
    has_verified_1cc = EXCLUDED.has_verified_1cc,
    updated_at = now();

  RETURN jsonb_build_object('ok', true, 'has_verified_1cc', v_has_1cc);
END;
$$;

CREATE OR REPLACE FUNCTION public.toggle_game_review_helpful(p_review_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existed boolean;
  v_count integer;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'AUTH_REQUIRED'; END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.game_review_votes WHERE review_id = p_review_id AND user_id = v_uid
  ) INTO v_existed;

  IF v_existed THEN
    DELETE FROM public.game_review_votes WHERE review_id = p_review_id AND user_id = v_uid;
  ELSE
    INSERT INTO public.game_review_votes (review_id, user_id) VALUES (p_review_id, v_uid)
    ON CONFLICT DO NOTHING;
  END IF;

  SELECT COUNT(*)::integer INTO v_count FROM public.game_review_votes WHERE review_id = p_review_id;

  UPDATE public.game_reviews SET helpful_count = v_count WHERE id = p_review_id;

  RETURN jsonb_build_object('ok', true, 'helpful', NOT v_existed, 'helpful_count', v_count);
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_game_review(uuid, smallint, smallint, smallint, smallint, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.toggle_game_review_helpful(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
