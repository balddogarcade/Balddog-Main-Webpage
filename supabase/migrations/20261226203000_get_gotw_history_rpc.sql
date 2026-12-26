-- Phase 16: Add public.get_gotw_history(p_limit int DEFAULT 8) for Past GOTW Podiums / Hall of Fame

CREATE OR REPLACE FUNCTION public.get_gotw_history(p_limit integer DEFAULT 8)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT COALESCE((
    SELECT jsonb_agg(
      jsonb_build_object(
        'week_id', w.id,
        'iso_week', w.iso_week,
        'starts_at', w.starts_at,
        'ends_at', w.ends_at,
        'game_slug', g.slug,
        'game_title', g.title,
        'cover_url', g.cover_url,
        'url_icon', g.url_icon,
        'podium', COALESCE((
          SELECT jsonb_agg(
            jsonb_build_object(
              'rank', r.rank,
              'user_id', r.user_id,
              'username', COALESCE(p.username, 'player'),
              'avatar_seed', p.avatar_seed,
              'score', r.score,
              'reward_ap', COALESCE(r.reward_ap, 0),
              'medal_id', COALESCE(r.medal_id, CASE r.rank WHEN 1 THEN 'gotw_gold' WHEN 2 THEN 'gotw_silver' WHEN 3 THEN 'gotw_bronze' ELSE 'gotw_participant' END)
            )
            ORDER BY r.rank ASC
          )
          FROM public.gotw_results r
          LEFT JOIN public.profiles p ON p.id = r.user_id
          WHERE r.week_id = w.id
            AND r.rank <= 3
            AND COALESCE(p.is_private, false) = false
        ), '[]'::jsonb)
      )
      ORDER BY w.ends_at DESC
    )
    FROM (
      SELECT id, iso_week, starts_at, ends_at, active_game_id
      FROM public.gotw_weeks
      WHERE status = 'closed'
        AND active_game_id IS NOT NULL
      ORDER BY ends_at DESC
      LIMIT LEAST(GREATEST(COALESCE(p_limit, 8), 1), 24)
    ) w
    JOIN public.games g ON g.id = w.active_game_id
  ), '[]'::jsonb);
$function$;

GRANT EXECUTE ON FUNCTION public.get_gotw_history(integer) TO anon, authenticated;
