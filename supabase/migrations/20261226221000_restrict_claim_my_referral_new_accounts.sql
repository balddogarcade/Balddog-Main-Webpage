-- Phase 03: Restrict public.claim_my_referral() to new accounts (<= 7 days old and 0 prior high_scores)

CREATE OR REPLACE FUNCTION public.claim_my_referral(p_referrer_username text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_ref text := lower(trim(COALESCE(p_referrer_username, '')));
  v_referrer_id uuid;
  v_created_at timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'AUTH_REQUIRED');
  END IF;

  IF v_clean_ref = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'EMPTY_REFERRER');
  END IF;

  -- Eligibility guard: account must be <= 7 days old with 0 prior 1CC records
  SELECT created_at INTO v_created_at
  FROM public.profiles
  WHERE id = v_uid;

  IF v_created_at IS NULL OR v_created_at < now() - interval '7 days' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ACCOUNT_NOT_ELIGIBLE');
  END IF;

  IF EXISTS (SELECT 1 FROM public.high_scores WHERE user_id = v_uid) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'ACCOUNT_NOT_ELIGIBLE');
  END IF;

  SELECT id INTO v_referrer_id
  FROM public.profiles
  WHERE lower(username) = v_clean_ref
  LIMIT 1;

  IF v_referrer_id IS NULL OR v_referrer_id = v_uid THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'INVALID_REFERRER');
  END IF;

  INSERT INTO public.user_referrals (referred_user_id, referrer_user_id, first_1cc_rewarded)
  VALUES (v_uid, v_referrer_id, false)
  ON CONFLICT (referred_user_id) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'attributed', FOUND);
END;
$function$;
