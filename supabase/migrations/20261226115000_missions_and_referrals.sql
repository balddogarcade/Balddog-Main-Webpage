-- Migration: Deterministic Arcade Missions & Viral Referral Visits
-- Block G (docs/ARCADE_POINTS_ECONOMY.md)

CREATE TABLE IF NOT EXISTS public.user_mission_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mission_key text NOT NULL,
  period_key text NOT NULL,
  reward_ap bigint NOT NULL CHECK (reward_ap > 0),
  ledger_tx_group_id uuid,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, mission_key, period_key)
);

CREATE TABLE IF NOT EXISTS public.referral_visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_username text NOT NULL,
  visitor_hash text NOT NULL,
  visit_date date NOT NULL DEFAULT (now() AT TIME ZONE 'UTC')::date,
  target_path text NOT NULL DEFAULT '/',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (referrer_username, visitor_hash, visit_date)
);

ALTER TABLE public.user_mission_claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_visits ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own mission claims" ON public.user_mission_claims;
CREATE POLICY "Users can read own mission claims"
  ON public.user_mission_claims FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.record_referral_visit(
  p_referrer_username text,
  p_visitor_hash text,
  p_target_path text DEFAULT '/'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_ref text := lower(trim(p_referrer_username));
BEGIN
  IF v_clean_ref = '' OR length(trim(p_visitor_hash)) < 8 THEN
    RETURN false;
  END IF;

  INSERT INTO public.referral_visits (referrer_username, visitor_hash, target_path)
  VALUES (v_clean_ref, left(trim(p_visitor_hash), 128), left(COALESCE(p_target_path, '/'), 200))
  ON CONFLICT (referrer_username, visitor_hash, visit_date) DO NOTHING;

  RETURN FOUND;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_referral_visit(text, text, text) TO anon, authenticated;
