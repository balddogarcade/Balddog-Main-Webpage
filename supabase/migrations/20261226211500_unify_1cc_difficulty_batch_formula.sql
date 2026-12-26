-- Phase 12: Unify get_games_1cc_difficulty_batch() formula with get_game_1cc_difficulty()
-- Ensures identical 1CC estimated difficulty score between catalog cards and game detail pages.

CREATE OR REPLACE FUNCTION public.get_games_1cc_difficulty_batch(p_game_ids uuid[])
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH ids AS (
    SELECT DISTINCT unnest(p_game_ids) AS game_id
  ),
  stats AS (
    SELECT
      i.game_id,
      COALESCE((SELECT COUNT(*) FROM public.high_scores hs WHERE hs.game_id = i.game_id), 0) AS clears_1cc,
      COALESCE(g.total_play_seconds, 0) AS total_sec,
      (SELECT AVG(r.difficulty_1cc)::numeric FROM public.game_reviews r WHERE r.game_id = i.game_id AND r.is_hidden = false) AS rev_avg
    FROM ids i
    LEFT JOIN public.games g ON g.id = i.game_id
  ),
  scored AS (
    SELECT
      game_id,
      CASE
        WHEN rev_avg IS NOT NULL AND clears_1cc >= 3 THEN
          round((GREATEST(1.0, LEAST(5.0, 5.0 - LEAST(1.0, clears_1cc::numeric / GREATEST(10, total_sec::numeric / 600)) * 4.0)) * 0.6 + rev_avg * 0.4), 1)
        WHEN rev_avg IS NOT NULL THEN
          round(rev_avg, 1)
        WHEN clears_1cc >= 3 THEN
          round(GREATEST(1.0, LEAST(5.0, 5.0 - LEAST(1.0, clears_1cc::numeric / GREATEST(10, total_sec::numeric / 600)) * 4.0)), 1)
        ELSE NULL
      END AS estimated_score
    FROM stats
  )
  SELECT COALESCE(
    jsonb_object_agg(game_id::text, estimated_score) FILTER (WHERE estimated_score IS NOT NULL),
    '{}'::jsonb
  )
  FROM scored;
$function$;
