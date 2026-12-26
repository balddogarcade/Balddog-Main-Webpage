-- Migration: Curated Collections, Multi-Category Game Reviews & Self-Moderating Reports
-- Block F (docs/CATALOG_CURATION.md)

CREATE TABLE IF NOT EXISTS public.collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  is_official boolean NOT NULL DEFAULT false,
  is_public boolean NOT NULL DEFAULT true,
  icon_name text NOT NULL DEFAULT 'star-medal',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.collection_items (
  collection_id uuid NOT NULL REFERENCES public.collections(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  note text,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (collection_id, game_id)
);

CREATE TABLE IF NOT EXISTS public.game_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gameplay smallint NOT NULL CHECK (gameplay BETWEEN 1 AND 5),
  art_sound smallint NOT NULL CHECK (art_sound BETWEEN 1 AND 5),
  difficulty_1cc smallint NOT NULL CHECK (difficulty_1cc BETWEEN 1 AND 5),
  addiction smallint NOT NULL CHECK (addiction BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 500),
  has_verified_1cc boolean NOT NULL DEFAULT false,
  helpful_count integer NOT NULL DEFAULT 0 CHECK (helpful_count >= 0),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (game_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.game_review_votes (
  review_id uuid NOT NULL REFERENCES public.game_reviews(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (review_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type text NOT NULL CHECK (target_type IN ('game_review', 'replay_comment')),
  target_id uuid NOT NULL,
  reporter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 3 AND 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (target_type, target_id, reporter_id)
);

ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_review_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public collections readable" ON public.collections;
CREATE POLICY "Public collections readable"
  ON public.collections FOR SELECT USING (is_public = true OR owner_id = auth.uid());

DROP POLICY IF EXISTS "Owner manages collections" ON public.collections;
CREATE POLICY "Owner manages collections"
  ON public.collections FOR ALL TO authenticated USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

DROP POLICY IF EXISTS "Collection items readable" ON public.collection_items;
CREATE POLICY "Collection items readable"
  ON public.collection_items FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND (c.is_public = true OR c.owner_id = auth.uid()))
  );

DROP POLICY IF EXISTS "Owner manages collection items" ON public.collection_items;
CREATE POLICY "Owner manages collection items"
  ON public.collection_items FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM public.collections c WHERE c.id = collection_id AND c.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Visible reviews readable" ON public.game_reviews;
CREATE POLICY "Visible reviews readable"
  ON public.game_reviews FOR SELECT USING (is_hidden = false OR user_id = auth.uid());

DROP POLICY IF EXISTS "Users manage own reports" ON public.content_reports;
CREATE POLICY "Users manage own reports"
  ON public.content_reports FOR INSERT TO authenticated WITH CHECK (reporter_id = auth.uid());

-- Self-moderating report RPC (auto-hides content at 3 unique reports)
CREATE OR REPLACE FUNCTION public.report_content(
  p_target_type text,
  p_target_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'report_count', v_count,
    'auto_hidden', v_auto_hidden
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.report_content(text, uuid, text) TO authenticated;

-- Official seed collections (idempotent)
INSERT INTO public.collections (slug, title, description, is_official, is_public, icon_name)
VALUES
  ('1cc-para-empezar', '1CC para Empezar', 'Títulos clásicos ideales para lograr tu primer One Credit Clear.', true, true, 'trophy-cup'),
  ('clasicos-neogeo', 'Clásicos NeoGeo', 'Joyas imprescindibles del catálogo SNK NeoGeo.', true, true, 'joystick'),
  ('joyas-pgm', 'Joyas Ocultas PGM', 'Beat em ups y shooters espectaculares de PolyGame Master.', true, true, 'dragon-head')
ON CONFLICT (slug) DO NOTHING;
