-- Migration: ISO Weekly Streak & Streak Freeze Shields
-- Phase 24 (docs/ARCADE_POINTS_ECONOMY.md)

CREATE TABLE IF NOT EXISTS public.user_streaks (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_weeks integer NOT NULL DEFAULT 0 CHECK (current_weeks >= 0),
  best_weeks integer NOT NULL DEFAULT 0 CHECK (best_weeks >= 0),
  last_active_iso_week text,
  freeze_tokens integer NOT NULL DEFAULT 0 CHECK (freeze_tokens >= 0 AND freeze_tokens <= 2),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.user_streaks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own streak" ON public.user_streaks;
CREATE POLICY "Users can read own streak"
  ON public.user_streaks
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.get_public_user_streak(p_username text)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_build_object(
        'current_weeks', s.current_weeks,
        'best_weeks', s.best_weeks,
        'last_active_iso_week', s.last_active_iso_week
      )
      FROM public.user_streaks s
      JOIN public.profiles p ON p.id = s.user_id
      WHERE lower(p.username) = lower(trim(p_username))
        AND COALESCE(p.is_private, false) = false
      LIMIT 1
    ),
    jsonb_build_object('current_weeks', 0, 'best_weeks', 0, 'last_active_iso_week', NULL)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_public_user_streak(text) TO anon, authenticated;

-- Purchase an extra streak freeze shield by burning 80 AP
CREATE OR REPLACE FUNCTION public.purchase_streak_freeze()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_streak public.user_streaks;
  v_cost bigint := 80;
  v_burn_res jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  INSERT INTO public.user_streaks (user_id) VALUES (v_uid)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_streak FROM public.user_streaks WHERE user_id = v_uid FOR UPDATE;

  IF v_streak.freeze_tokens >= 2 THEN
    RAISE EXCEPTION 'MAX_FREEZE_TOKENS_REACHED';
  END IF;

  v_burn_res := public.ledger_burn_points(
    v_uid,
    v_cost,
    'burn_streak_freeze',
    'streak_freeze_buy',
    'streak_freeze',
    to_char(now() AT TIME ZONE 'UTC', 'IYYY-"W"IW') || ':' || extract(epoch from now())::bigint::text,
    'freeze:' || v_uid::text || ':' || gen_random_uuid()::text,
    jsonb_build_object('cost_ap', v_cost)
  );

  UPDATE public.user_streaks
  SET freeze_tokens = freeze_tokens + 1,
      updated_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'ok', true,
    'freeze_tokens', v_streak.freeze_tokens + 1,
    'available_balance', (v_burn_res->>'available_balance')::bigint
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.purchase_streak_freeze() TO authenticated;
