-- Migration: Phase 16 - Batch 1CC difficulty RPC for catalog pages (zero N+1)

CREATE OR REPLACE FUNCTION public.get_games_1cc_difficulty_batch(p_game_ids uuid[])
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH ids AS (
    SELECT DISTINCT unnest(p_game_ids) AS game_id
  ),
  rev_agg AS (
    SELECT
      r.game_id,
      AVG(r.difficulty_1cc)::numeric AS avg_rev_diff,
      COUNT(*)::integer AS rev_count
    FROM public.game_reviews r
    JOIN ids i ON i.game_id = r.game_id
    WHERE r.is_hidden = false
    GROUP BY r.game_id
  ),
  score_agg AS (
    SELECT
      hs.game_id,
      COUNT(*)::integer AS total_scores,
      COUNT(*) FILTER (WHERE COALESCE(hs.credits_used, 1) = 1)::integer AS clear_1cc_count
    FROM public.high_scores hs
    JOIN ids i ON i.game_id = hs.game_id
    GROUP BY hs.game_id
  )
  SELECT COALESCE(
    jsonb_object_agg(
      i.game_id::text,
      ROUND(
        CASE
          WHEN COALESCE(ra.rev_count, 0) > 0 AND COALESCE(sa.total_scores, 0) > 0 THEN
            LEAST(5.0, GREATEST(1.0,
              (ra.avg_rev_diff * 0.65) +
              ((5.0 - LEAST(4.0, (sa.clear_1cc_count::numeric / NULLIF(sa.total_scores, 0)) * 4.0)) * 0.35)
            ))
          WHEN COALESCE(ra.rev_count, 0) > 0 THEN
            ra.avg_rev_diff
          WHEN COALESCE(sa.total_scores, 0) > 0 THEN
            GREATEST(1.0, 5.0 - (sa.clear_1cc_count::numeric / NULLIF(sa.total_scores, 0)) * 3.5)
          ELSE NULL
        END,
        1
      )
    ) FILTER (WHERE COALESCE(ra.rev_count, 0) > 0 OR COALESCE(sa.total_scores, 0) > 0),
    '{}'::jsonb
  )
  FROM ids i
  LEFT JOIN rev_agg ra ON ra.game_id = i.game_id
  LEFT JOIN score_agg sa ON sa.game_id = i.game_id;
$$;

GRANT EXECUTE ON FUNCTION public.get_games_1cc_difficulty_batch(uuid[]) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
