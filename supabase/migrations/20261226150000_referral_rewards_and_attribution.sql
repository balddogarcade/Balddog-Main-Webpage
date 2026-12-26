-- Migration: Phase 01 - Referral attribution table, +10 AP visit bonus (cap 5/day) and +25 AP first-1CC reward

CREATE TABLE IF NOT EXISTS public.user_referrals (
  referred_user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  referrer_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  first_1cc_rewarded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (referred_user_id <> referrer_user_id)
);

ALTER TABLE public.user_referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own referrals" ON public.user_referrals;
CREATE POLICY "Users read own referrals"
  ON public.user_referrals FOR SELECT TO authenticated
  USING (referred_user_id = auth.uid() OR referrer_user_id = auth.uid());

DROP FUNCTION IF EXISTS public.record_referral_visit(text, text, text);
CREATE OR REPLACE FUNCTION public.record_referral_visit(
  p_referrer_username text,
  p_visitor_hash text,
  p_target_path text DEFAULT '/'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_ref text := lower(trim(COALESCE(p_referrer_username, '')));
  v_clean_hash text := left(trim(COALESCE(p_visitor_hash, '')), 128);
  v_referrer_id uuid;
  v_uid uuid := auth.uid();
  v_inserted boolean := false;
  v_today date := (now() AT TIME ZONE 'UTC')::date;
  v_today_count integer := 0;
  v_rewarded boolean := false;
BEGIN
  IF v_clean_ref = '' OR length(v_clean_hash) < 8 THEN
    RETURN jsonb_build_object('ok', false, 'recorded', false, 'rewarded_ap', 0);
  END IF;

  SELECT id INTO v_referrer_id
  FROM public.profiles
  WHERE lower(username) = v_clean_ref
  LIMIT 1;

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'recorded', false, 'rewarded_ap', 0);
  END IF;

  -- Prevent self-referral
  IF v_uid IS NOT NULL AND v_uid = v_referrer_id THEN
    RETURN jsonb_build_object('ok', true, 'recorded', false, 'rewarded_ap', 0, 'reason', 'self_referral');
  END IF;

  INSERT INTO public.referral_visits (referrer_username, visitor_hash, visit_date, target_path)
  VALUES (v_clean_ref, v_clean_hash, v_today, left(COALESCE(p_target_path, '/'), 200))
  ON CONFLICT (referrer_username, visitor_hash, visit_date) DO NOTHING;

  v_inserted := FOUND;

  IF v_inserted THEN
    SELECT COUNT(*)::integer INTO v_today_count
    FROM public.referral_visits
    WHERE referrer_username = v_clean_ref AND visit_date = v_today;

    -- Cap: max 5 rewarded unique visits per day UTC (+50 AP/day max)
    IF v_today_count <= 5 THEN
      PERFORM public.ledger_mint_points(
        v_referrer_id,
        10,
        'mint_referral',
        'referral_visit',
        v_clean_ref || ':' || v_today::text || ':' || v_today_count::text,
        'ref_visit:' || v_referrer_id::text || ':' || v_clean_hash || ':' || v_today::text,
        jsonb_build_object('visit_date', v_today, 'target_path', left(COALESCE(p_target_path, '/'), 200))
      );
      v_rewarded := true;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'recorded', v_inserted,
    'rewarded_ap', CASE WHEN v_rewarded THEN 10 ELSE 0 END
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_referral_visit(text, text, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.claim_my_referral(p_referrer_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean_ref text := lower(trim(COALESCE(p_referrer_username, '')));
  v_referrer_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'AUTH_REQUIRED');
  END IF;

  IF v_clean_ref = '' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'EMPTY_REFERRER');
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
$$;

GRANT EXECUTE ON FUNCTION public.claim_my_referral(text) TO authenticated;

-- Trigger: reward referrer +25 AP when a referred player logs their first verified/recorded 1CC score
CREATE OR REPLACE FUNCTION public.trg_referral_first_1cc_reward()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ref public.user_referrals;
  v_referred_name text;
BEGIN
  IF COALESCE(NEW.credits_used, 1) <> 1 THEN
    RETURN NEW;
  END IF;

  SELECT * INTO v_ref
  FROM public.user_referrals
  WHERE referred_user_id = NEW.user_id AND first_1cc_rewarded = false
  LIMIT 1;

  IF v_ref.referred_user_id IS NULL THEN
    RETURN NEW;
  END IF;

  UPDATE public.user_referrals
  SET first_1cc_rewarded = true
  WHERE referred_user_id = NEW.user_id AND first_1cc_rewarded = false;

  IF FOUND THEN
    SELECT COALESCE(username, 'player') INTO v_referred_name
    FROM public.profiles
    WHERE id = NEW.user_id;

    PERFORM public.ledger_mint_points(
      v_ref.referrer_user_id,
      25,
      'mint_referral',
      'referral_1cc',
      NEW.user_id::text,
      'ref_1cc:' || v_ref.referrer_user_id::text || ':' || NEW.user_id::text,
      jsonb_build_object('referred_user_id', NEW.user_id, 'referred_username', v_referred_name)
    );

    INSERT INTO public.notifications (user_id, type, title, body, href, metadata)
    VALUES (
      v_ref.referrer_user_id,
      'referral_1cc',
      'Referral Bonus · +25 AP',
      '@' || v_referred_name || ' logged their first 1CC run!',
      '/profile?tab=missions',
      jsonb_build_object('referred_username', v_referred_name, 'reward_ap', 25)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_high_scores_referral_1cc ON public.high_scores;
CREATE TRIGGER trg_high_scores_referral_1cc
  AFTER INSERT OR UPDATE ON public.high_scores
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_referral_first_1cc_reward();

NOTIFY pgrst, 'reload schema';
