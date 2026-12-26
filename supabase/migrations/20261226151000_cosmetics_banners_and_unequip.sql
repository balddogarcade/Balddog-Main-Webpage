-- Migration: Phase 04 - Seed profile banners, extra themes and add unequip_cosmetic RPC

INSERT INTO public.cosmetics_catalog (id, slot, label_es, label_en, unlock_type, ap_cost, milestone_key, css_token)
VALUES
  ('banner-crt-scanline', 'profile_banner', 'Scanlines CRT', 'CRT Scanlines', 'burn_ap', 120, NULL, 'crt-scanline'),
  ('banner-neogeo-grid', 'profile_banner', 'Retícula NeoGeo', 'NeoGeo Grid', 'burn_ap', 150, NULL, 'neogeo-grid'),
  ('banner-cyber-cabinet', 'profile_banner', 'Gabinete Cyber', 'Cyber Cabinet', 'burn_ap', 180, NULL, 'cyber-cabinet'),
  ('banner-gold-champion', 'profile_banner', 'Trono Campeón GOTW', 'GOTW Champion Throne', 'milestone', 0, 'gotw_gold', 'gold-champion'),
  ('theme-cps-cyan', 'profile_theme', 'Tema CPS Cian', 'CPS Cyan Theme', 'burn_ap', 180, NULL, '--profile-accent:#06B6D4'),
  ('theme-cyber-magenta', 'profile_theme', 'Tema Cyber Magenta', 'Cyber Magenta Theme', 'burn_ap', 200, NULL, '--profile-accent:#FF2A85')
ON CONFLICT (id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.unequip_cosmetic(p_slot text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;
  IF p_slot NOT IN ('avatar_frame', 'profile_title', 'profile_banner', 'profile_theme') THEN
    RAISE EXCEPTION 'INVALID_SLOT';
  END IF;

  UPDATE public.user_cosmetics uc
  SET equipped = false
  FROM public.cosmetics_catalog cc
  WHERE uc.cosmetic_id = cc.id
    AND uc.user_id = v_uid
    AND cc.slot = p_slot
    AND uc.equipped = true;

  RETURN jsonb_build_object('ok', true, 'slot', p_slot);
END;
$$;

GRANT EXECUTE ON FUNCTION public.unequip_cosmetic(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
