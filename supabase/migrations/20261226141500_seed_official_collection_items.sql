-- Migration: Phase 18 - Seed official collection_items from live catalog

INSERT INTO public.collection_items (collection_id, game_id, position)
SELECT c.id, g.id, g.rn
FROM public.collections c
JOIN (
  SELECT id, ROW_NUMBER() OVER (ORDER BY download_count DESC NULLS LAST) AS rn
  FROM public.games
  WHERE score_config IS NOT NULL AND score_config->>'lboard' IS NOT NULL
  LIMIT 6
) g ON true
WHERE c.slug = '1cc-para-empezar'
ON CONFLICT (collection_id, game_id) DO NOTHING;

INSERT INTO public.collection_items (collection_id, game_id, position)
SELECT c.id, g.id, g.rn
FROM public.collections c
JOIN (
  SELECT id, ROW_NUMBER() OVER (ORDER BY download_count DESC NULLS LAST) AS rn
  FROM public.games
  WHERE upper(system) LIKE '%NEOGEO%'
  LIMIT 6
) g ON true
WHERE c.slug = 'clasicos-neogeo'
ON CONFLICT (collection_id, game_id) DO NOTHING;

INSERT INTO public.collection_items (collection_id, game_id, position)
SELECT c.id, g.id, g.rn
FROM public.collections c
JOIN (
  SELECT id, ROW_NUMBER() OVER (ORDER BY COALESCE(total_play_seconds, 0) ASC, download_count DESC NULLS LAST) AS rn
  FROM public.games
  WHERE upper(system) LIKE '%PGM%'
     OR upper(system) IN ('TOAPLAN', 'IREM', 'CPS2')
  LIMIT 6
) g ON true
WHERE c.slug = 'joyas-pgm'
ON CONFLICT (collection_id, game_id) DO NOTHING;
