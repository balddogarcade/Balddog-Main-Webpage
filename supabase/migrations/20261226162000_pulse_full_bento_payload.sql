-- Migration: Phase 09 - Full Arcade Pulse payload with recent_medals, recent_plays, recent_downloads, url_icon and cover_url

CREATE OR REPLACE FUNCTION public.get_arcade_pulse(p_scope text DEFAULT 'global')
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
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
      SELECT jsonb_agg(to_jsonb(rm))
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
          1 AS sort_ord
        FROM public.gotw_results gr
        LEFT JOIN public.profiles p ON p.id = gr.user_id
        WHERE COALESCE(p.is_private, false) = false
        ORDER BY gr.rank ASC
        LIMIT 3
      ) rm
    ), COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', 'bounty:' || b.id::text,
        'label', 'Bounty ' || b.total_pot::text || ' AP',
        'username', COALESCE(p.username, 'player')
      ))
      FROM (
        SELECT id, winner_id, total_pot, settled_at
        FROM public.bounties
        WHERE status = 'settled' AND winner_id IS NOT NULL
        ORDER BY settled_at DESC
        LIMIT 3
      ) b
      LEFT JOIN public.profiles p ON p.id = b.winner_id
    ), COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id', '1cc:' || hs.id::text,
        'label', '1CC · ' || LEFT(g.title, 18),
        'username', COALESCE(p.username, 'player')
      ))
      FROM (
        SELECT id, user_id, game_id, updated_at
        FROM public.high_scores
        ORDER BY updated_at DESC
        LIMIT 3
      ) hs
      JOIN public.games g ON g.id = hs.game_id
      LEFT JOIN public.profiles p ON p.id = hs.user_id
    ), '[]'::jsonb))),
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
        'download_count', COALESCE(download_count, 0)
      ))
      FROM (
        SELECT slug, title, system, url_icon, cover_url, download_count
        FROM public.games
        ORDER BY COALESCE(download_count, 0) DESC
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
$$;

GRANT EXECUTE ON FUNCTION public.get_arcade_pulse(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
