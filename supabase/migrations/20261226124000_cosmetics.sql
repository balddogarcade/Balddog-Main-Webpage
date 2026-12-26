-- Migration: Non-Pay-to-Win Profile Cosmetics Catalog & Unlocks
-- Block L (docs/ARCADE_POINTS_ECONOMY.md)

CREATE TABLE IF NOT EXISTS public.cosmetics_catalog (
  id text PRIMARY KEY,
  slot text NOT NULL CHECK (slot IN ('avatar_frame', 'profile_title', 'profile_banner', 'profile_theme')),
  label_es text NOT NULL,
  label_en text NOT NULL,
  unlock_type text NOT NULL CHECK (unlock_type IN ('milestone', 'burn_ap')),
  ap_cost bigint NOT NULL DEFAULT 0 CHECK (ap_cost >= 0),
  milestone_key text,
  css_token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_cosmetics (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  cosmetic_id text NOT NULL REFERENCES public.cosmetics_catalog(id) ON DELETE CASCADE,
  equipped boolean NOT NULL DEFAULT false,
  unlocked_via text NOT NULL,
  unlocked_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, cosmetic_id)
);

ALTER TABLE public.cosmetics_catalog ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_cosmetics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Cosmetics catalog public read" ON public.cosmetics_catalog;
CREATE POLICY "Cosmetics catalog public read" ON public.cosmetics_catalog FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users read own unlocked cosmetics" ON public.user_cosmetics;
CREATE POLICY "Users read own unlocked cosmetics"
  ON public.user_cosmetics FOR SELECT TO authenticated USING (user_id = auth.uid());

INSERT INTO public.cosmetics_catalog (id, slot, label_es, label_en, unlock_type, ap_cost, milestone_key, css_token)
VALUES
  ('frame-crt-phosphor', 'avatar_frame', 'Marco Fósforo CRT', 'CRT Phosphor Frame', 'burn_ap', 120, NULL, 'ring-2 ring-arcade-cyan'),
  ('frame-arcade-gold', 'avatar_frame', 'Marco Oro Arcade', 'Arcade Gold Frame', 'milestone', 0, 'gotw_gold', 'ring-2 ring-arcade-amber'),
  ('frame-cyber-magenta', 'avatar_frame', 'Marco Cyber Magenta', 'Cyber Magenta Frame', 'burn_ap', 150, NULL, 'ring-2 ring-arcade-magenta'),
  ('title-1cc-hunter', 'profile_title', 'Cazador de 1CC', '1CC Hunter', 'milestone', 0, 'total_1cc_10', 'text-arcade-amber'),
  ('title-bounty-hunter', 'profile_title', 'Cazarrecompensas', 'Bounty Hunter', 'burn_ap', 100, NULL, 'text-arcade-magenta'),
  ('title-mecha-pilot', 'profile_title', 'Piloto de Mecha', 'Mecha Pilot', 'burn_ap', 80, NULL, 'text-arcade-cyan'),
  ('theme-neogeo-amber', 'profile_theme', 'Tema NeoGeo Ámbar', 'NeoGeo Amber Theme', 'burn_ap', 200, NULL, '--profile-accent:#FF8A00')
ON CONFLICT (id) DO NOTHING;
