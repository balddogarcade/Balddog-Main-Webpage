-- Phase 24: Expand cosmetics_catalog with non-pay-to-win genre titles, cabinet frames and CRT themes
-- Total items after seed: 13 existing + 8 new = 21 items.

INSERT INTO public.cosmetics_catalog (id, slot, label_es, label_en, unlock_type, ap_cost, css_token)
VALUES
  ('title-shmup-specialist', 'profile_title', 'Especialista Shmup', 'Shmup Specialist', 'burn_ap', 75, 'text-arcade-cyan'),
  ('title-beatemup-master', 'profile_title', 'Maestro Beat ''em Up', 'Beat ''em Up Master', 'burn_ap', 75, 'text-arcade-amber'),
  ('title-neogeo-veteran', 'profile_title', 'Veterano NeoGeo', 'NeoGeo Veteran', 'burn_ap', 90, 'text-arcade-amber'),
  ('title-fighting-ace', 'profile_title', 'As de Fighting', 'Fighting Ace', 'burn_ap', 90, 'text-arcade-magenta'),
  ('frame-neogeo-mvs', 'avatar_frame', 'Cabina NeoGeo MVS', 'NeoGeo MVS Cabinet', 'burn_ap', 140, 'ring-2 ring-red-500'),
  ('frame-candy-cab', 'avatar_frame', 'Candy Cabinet Japonés', 'Japanese Candy Cab', 'burn_ap', 160, 'ring-2 ring-emerald-400'),
  ('theme-emerald-crt', 'profile_theme', 'Fósforo Verde CRT', 'CRT Green Phosphor', 'burn_ap', 110, '--profile-accent:#10B981'),
  ('theme-crimson-mvs', 'profile_theme', 'Rojo NeoGeo MVS', 'NeoGeo MVS Crimson', 'burn_ap', 110, '--profile-accent:#EF4444')
ON CONFLICT (id) DO NOTHING;
