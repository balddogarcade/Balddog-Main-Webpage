-- Phase 02: Add defensive ELSE guard to public.unlock_cosmetic() milestone checks
-- Prevents any future unimplemented milestone_key from unlocking for free.

CREATE OR REPLACE FUNCTION public.unlock_cosmetic(p_cosmetic_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_item public.cosmetics_catalog;
  v_via text := 'burn_ap';
  v_balance bigint := 0;
  v_burn_res jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT * INTO v_item FROM public.cosmetics_catalog WHERE id = p_cosmetic_id;
  IF v_item.id IS NULL THEN
    RAISE EXCEPTION 'COSMETIC_NOT_FOUND';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.user_cosmetics WHERE user_id = v_uid AND cosmetic_id = p_cosmetic_id
  ) THEN
    RETURN jsonb_build_object('ok', true, 'already_unlocked', true);
  END IF;

  IF v_item.unlock_type = 'milestone' THEN
    IF v_item.milestone_key = 'total_1cc_10' THEN
      IF (SELECT COUNT(*) FROM public.high_scores WHERE user_id = v_uid) < 10 THEN
        RAISE EXCEPTION 'MILESTONE_NOT_REACHED';
      END IF;
    ELSIF v_item.milestone_key = 'gotw_gold' THEN
      IF NOT EXISTS (SELECT 1 FROM public.gotw_results WHERE user_id = v_uid AND rank = 1) THEN
        RAISE EXCEPTION 'MILESTONE_NOT_REACHED';
      END IF;
    ELSE
      RAISE EXCEPTION 'MILESTONE_NOT_REACHED';
    END IF;
    v_via := 'milestone:' || COALESCE(v_item.milestone_key, 'free');
  ELSE
    v_burn_res := public.ledger_burn_points(
      v_uid,
      v_item.ap_cost,
      'burn_cosmetic',
      'cosmetic_unlock',
      'cosmetic',
      v_item.id,
      'cosmetic:' || v_uid::text || ':' || v_item.id,
      jsonb_build_object('slot', v_item.slot, 'cost_ap', v_item.ap_cost)
    );
    v_balance := (v_burn_res->>'available_balance')::bigint;
  END IF;

  INSERT INTO public.user_cosmetics (user_id, cosmetic_id, equipped, unlocked_via)
  VALUES (v_uid, v_item.id, false, v_via);

  RETURN jsonb_build_object('ok', true, 'unlocked_via', v_via, 'available_balance', v_balance);
END;
$function$;
