-- Phase 13: Upgrade get_arcade_pulse(p_scope) with:
-- 1. Full p_scope filtering (global | following | clan) on recent_1cc, recent_plays, recent_medals, recent_ranks
-- 2. Unified recent_medals (UNION ALL of GOTW medals + settled bounties + 1CC milestones)
-- 3. New recent_ranks array derived from profiles + high_scores (no new tables)
-- 4. recent_downloads ordered by last_downloaded_at DESC NULLS LAST, download_count DESC

CREATE OR REPLACE FUNCTION public.get_arcade_pulse(p_scope text DEFAULT 'global'::text)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'scope', COALESCE(p_scope, 'global'),
    'gotw_active', (
      SELECT jsonb_build_object(
        'iso_week', w.iso_week,
        'ends_at', w.ends_at,
        'game_slug', g.slug,
        'game_title', g.title,
        'url_icon', g.url_icon,
        'cover_url', g.cover_url
      )
      FROM public.gotw_weeks w
      JOIN public.games g ON g.id = w.active_game_id
      WHERE w.status = 'active'
      ORDER BY w.starts_at DESC
      LIMIT 1
    ),
    'recent_1cc', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', hs.id,
        'title', g.title,
        'slug', g.slug,
        'username', p.username,
        'clan_tag', c.tag,
        'score', hs.score,
        'url_icon', g.url_icon,
        'cover_url', g.cover_url
      ))
      FROM (
        SELECT h.id, h.game_id, h.user_id, h.score
        FROM public.high_scores h
        WHERE (
          COALESCE(p_scope, 'global') = 'global'
          OR (p_scope = 'following' AND h.user_id IN (SELECT following_id FROM public.user_follows WHERE follower_id = auth.uid()))
          OR (p_scope = 'clan' AND h.user_id IN (
            SELECT m2.user_id FROM public.clan_members m1
            JOIN public.clan_members m2 ON m2.clan_id = m1.clan_id
            WHERE m1.user_id = auth.uid()
          ))
        )
        ORDER BY h.updated_at DESC
        LIMIT 4
      ) hs
      JOIN public.games g ON g.id = hs.game_id
      JOIN public.profiles p ON p.id = hs.user_id
      LEFT JOIN public.clan_members cm ON cm.user_id = p.id
      LEFT JOIN public.clans c ON c.id = cm.clan_id
    ), '[]'::jsonb),
    'hot_bounties', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', b.id,
        'title', g.title,
        'slug', g.slug,
        'pot_ap', b.total_pot,
        'url_icon', g.url_icon,
        'cover_url', g.cover_url
      ))
      FROM (
        SELECT id, game_id, total_pot
        FROM public.bounties
        WHERE status = 'active'
        ORDER BY total_pot DESC
        LIMIT 3
      ) b
      JOIN public.games g ON g.id = b.game_id
    ), '[]'::jsonb),
    'recent_medals', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', rm.id,
        'label', rm.label,
        'username', rm.username,
        'kind', rm.kind,
        'event_at', rm.event_at
      ))
      FROM (
        SELECT *
        FROM (
          SELECT
            'gotw:' || gr.week_id::text || ':' || gr.user_id::text AS id,
            CASE
              WHEN gr.medal_id = 'gotw_gold' THEN 'GOTW Oro'
              WHEN gr.medal_id = 'gotw_silver' THEN 'GOTW Plata'
              WHEN gr.medal_id = 'gotw_bronze' THEN 'GOTW Bronce'
              ELSE 'GOTW Top'
            END AS label,
            COALESCE(p.username, 'player') AS username,
            'gotw' AS kind,
            COALESCE(w.ends_at, now()) AS event_at,
            gr.user_id AS target_user_id
          FROM public.gotw_results gr
          LEFT JOIN public.gotw_weeks w ON w.id = gr.week_id
          LEFT JOIN public.profiles p ON p.id = gr.user_id
          WHERE COALESCE(p.is_private, false) = false

          UNION ALL

          SELECT
            'bounty:' || b.id::text AS id,
            'Bounty ' || b.total_pot::text || ' AP' AS label,
            COALESCE(p.username, 'player') AS username,
            'bounty' AS kind,
            COALESCE(b.settled_at, now()) AS event_at,
            b.winner_id AS target_user_id
          FROM public.bounties b
          LEFT JOIN public.profiles p ON p.id = b.winner_id
          WHERE b.status = 'settled'
            AND b.winner_id IS NOT NULL
            AND COALESCE(p.is_private, false) = false

          UNION ALL

          SELECT
            '1cc:' || hs.id::text AS id,
            '1CC · ' || LEFT(g.title, 18) AS label,
            COALESCE(p.username, 'player') AS username,
            '1cc' AS kind,
            COALESCE(hs.updated_at, now()) AS event_at,
            hs.user_id AS target_user_id
          FROM public.high_scores hs
          JOIN public.games g ON g.id = hs.game_id
          LEFT JOIN public.profiles p ON p.id = hs.user_id
          WHERE COALESCE(p.is_private, false) = false
        ) combined
        WHERE (
          COALESCE(p_scope, 'global') = 'global'
          OR (p_scope = 'following' AND combined.target_user_id IN (SELECT following_id FROM public.user_follows WHERE follower_id = auth.uid()))
          OR (p_scope = 'clan' AND combined.target_user_id IN (
            SELECT m2.user_id FROM public.clan_members m1
            JOIN public.clan_members m2 ON m2.clan_id = m1.clan_id
            WHERE m1.user_id = auth.uid()
          ))
        )
        ORDER BY combined.event_at DESC
        LIMIT 6
      ) rm
    ), '[]'::jsonb),
    'recent_ranks', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'user_id', rr.user_id,
        'username', rr.username,
        'avatar_seed', rr.avatar_seed,
        'clan_tag', rr.clan_tag,
        'global_points', rr.global_points,
        'achieved_at', rr.achieved_at
      ))
      FROM (
        SELECT
          p.id AS user_id,
          p.username,
          p.avatar_seed,
          c.tag AS clan_tag,
          COALESCE(s.global_points, 0) AS global_points,
          MAX(hs.updated_at) AS achieved_at
        FROM public._compute_user_global_stats() s
        JOIN public.profiles p ON p.id = s.user_id
        JOIN public.high_scores hs ON hs.user_id = p.id
        LEFT JOIN public.clan_members cm ON cm.user_id = p.id
        LEFT JOIN public.clans c ON c.id = cm.clan_id
        WHERE COALESCE(p.is_private, false) = false
          AND p.username IS NOT NULL
          AND COALESCE(s.global_points, 0) > 0
          AND (
            COALESCE(p_scope, 'global') = 'global'
            OR (p_scope = 'following' AND p.id IN (SELECT following_id FROM public.user_follows WHERE follower_id = auth.uid()))
            OR (p_scope = 'clan' AND p.id IN (
              SELECT m2.user_id FROM public.clan_members m1
              JOIN public.clan_members m2 ON m2.clan_id = m1.clan_id
              WHERE m1.user_id = auth.uid()
            ))
          )
        GROUP BY p.id, p.username, p.avatar_seed, c.tag, s.global_points
        ORDER BY MAX(hs.updated_at) DESC
        LIMIT 4
      ) rr
    ), '[]'::jsonb),
    'recent_plays', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', mh.id,
        'title', g.title,
        'slug', g.slug,
        'url_icon', g.url_icon,
        'cover_url', g.cover_url,
        'duration_seconds', COALESCE(mh.duration_seconds, 0),
        'username', COALESCE(p.username, 'player')
      ))
      FROM (
        SELECT id, game_id, participant_ids, duration_seconds, ended_at
        FROM public.match_history
        WHERE COALESCE(is_private, false) = false
          AND (
            COALESCE(p_scope, 'global') = 'global'
            OR (p_scope = 'following' AND participant_ids[1] IN (SELECT following_id FROM public.user_follows WHERE follower_id = auth.uid()))
            OR (p_scope = 'clan' AND participant_ids[1] IN (
              SELECT m2.user_id FROM public.clan_members m1
              JOIN public.clan_members m2 ON m2.clan_id = m1.clan_id
              WHERE m1.user_id = auth.uid()
            ))
          )
        ORDER BY ended_at DESC
        LIMIT 4
      ) mh
      JOIN public.games g ON g.id = mh.game_id
      LEFT JOIN public.profiles p ON p.id = mh.participant_ids[1]
    ), '[]'::jsonb),
    'recent_downloads', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', slug,
        'title', title,
        'system', system,
        'url_icon', url_icon,
        'cover_url', cover_url,
        'download_count', COALESCE(download_count, 0),
        'last_downloaded_at', last_downloaded_at
      ))
      FROM (
        SELECT slug, title, system, url_icon, cover_url, download_count, last_downloaded_at
        FROM public.games
        ORDER BY last_downloaded_at DESC NULLS LAST, COALESCE(download_count, 0) DESC
        LIMIT 4
      ) dl
    ), '[]'::jsonb),
    'new_games', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'slug', slug,
        'title', title,
        'system', system,
        'url_icon', url_icon,
        'cover_url', cover_url
      ))
      FROM (
        SELECT slug, title, system, url_icon, cover_url
        FROM public.games
        ORDER BY created_at DESC
        LIMIT 4
      ) ng
    ), '[]'::jsonb),
    'new_players', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'username', np.username,
        'tag', np.tag,
        'avatar_seed', np.avatar_seed
      ))
      FROM (
        SELECT p.username, c.tag, p.avatar_seed
        FROM public.profiles p
        LEFT JOIN public.clan_members cm ON cm.user_id = p.id
        LEFT JOIN public.clans c ON c.id = cm.clan_id
        WHERE COALESCE(p.is_private, false) = false AND p.username IS NOT NULL
        ORDER BY p.created_at DESC
        LIMIT 6
      ) np
    ), '[]'::jsonb)
  );
$function$;
