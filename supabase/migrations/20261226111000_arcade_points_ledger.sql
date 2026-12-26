-- Migration: Arcade Points (AP) Double-Entry Immutable Ledger
-- Phases 14, 15, 19 (docs/ARCADE_POINTS_ECONOMY.md)
-- Rules:
--   - Genesis balance is 0 AP for every user (no genesis mint).
--   - Arcade Points never expire.
--   - Append-only: UPDATE/DELETE on points_ledger are blocked by trigger.
--   - Every transaction group (tx_group_id) must balance: SUM(delta) = 0.

CREATE TABLE IF NOT EXISTS public.points_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_group_id uuid NOT NULL,
  account_type text NOT NULL CHECK (
    account_type IN (
      'user',
      'treasury_mint',
      'escrow_bounty',
      'burn_bounty_fee',
      'burn_clan',
      'burn_streak_freeze',
      'burn_collection',
      'burn_cosmetic',
      'redemption_onchain'
    )
  ),
  account_id uuid,
  entry_type text NOT NULL,
  delta bigint NOT NULL CHECK (delta <> 0),
  balance_after bigint,
  source_type text NOT NULL,
  source_id text NOT NULL,
  idempotency_key text NOT NULL UNIQUE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_points_ledger_tx_group
  ON public.points_ledger (tx_group_id);

CREATE INDEX IF NOT EXISTS idx_points_ledger_user_created
  ON public.points_ledger (account_type, account_id, created_at DESC)
  WHERE account_type = 'user';

CREATE INDEX IF NOT EXISTS idx_points_ledger_source
  ON public.points_ledger (source_type, source_id);

CREATE TABLE IF NOT EXISTS public.user_point_balances (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  available_balance bigint NOT NULL DEFAULT 0 CHECK (available_balance >= 0),
  lifetime_earned bigint NOT NULL DEFAULT 0 CHECK (lifetime_earned >= 0),
  lifetime_burned bigint NOT NULL DEFAULT 0 CHECK (lifetime_burned >= 0),
  escrow_locked bigint NOT NULL DEFAULT 0 CHECK (escrow_locked >= 0),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Future on-chain redemption tracking linked to points_ledger tx_group_id
CREATE TABLE IF NOT EXISTS public.point_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tx_group_id uuid NOT NULL,
  wallet_address text NOT NULL,
  amount_ap bigint NOT NULL CHECK (amount_ap > 0),
  chain_id text,
  tx_hash text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'settled', 'failed', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  settled_at timestamptz
);

-- Enforce strict append-only immutability on points_ledger
CREATE OR REPLACE FUNCTION public.prevent_points_ledger_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'points_ledger is append-only; UPDATE and DELETE are forbidden';
END;
$$;

DROP TRIGGER IF EXISTS trg_points_ledger_immutable ON public.points_ledger;
CREATE TRIGGER trg_points_ledger_immutable
BEFORE UPDATE OR DELETE ON public.points_ledger
FOR EACH ROW
EXECUTE FUNCTION public.prevent_points_ledger_mutation();

-- RLS Policies (read own data only; mutations only via SECURITY DEFINER RPCs)
ALTER TABLE public.points_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_point_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.point_redemptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own ledger rows" ON public.points_ledger;
CREATE POLICY "Users can read own ledger rows"
  ON public.points_ledger
  FOR SELECT
  TO authenticated
  USING (account_type = 'user' AND account_id = auth.uid());

DROP POLICY IF EXISTS "Users can read own point balance" ON public.user_point_balances;
CREATE POLICY "Users can read own point balance"
  ON public.user_point_balances
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users can read own redemptions" ON public.point_redemptions;
CREATE POLICY "Users can read own redemptions"
  ON public.point_redemptions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Internal helper: ensure user_point_balances row exists and lock it
CREATE OR REPLACE FUNCTION public._ensure_user_point_balance(p_user_id uuid)
RETURNS public.user_point_balances
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.user_point_balances;
BEGIN
  INSERT INTO public.user_point_balances (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT *
  INTO v_row
  FROM public.user_point_balances
  WHERE user_id = p_user_id
  FOR UPDATE;

  RETURN v_row;
END;
$$;

-- Atomic Mint (treasury_mint -> user)
CREATE OR REPLACE FUNCTION public.ledger_mint_points(
  p_user_id uuid,
  p_amount bigint,
  p_entry_type text,
  p_source_type text,
  p_source_id text,
  p_idempotency_key text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_tx uuid;
  v_tx_group uuid := gen_random_uuid();
  v_bal public.user_point_balances;
  v_new_balance bigint;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Mint amount must be positive';
  END IF;

  SELECT tx_group_id INTO v_existing_tx
  FROM public.points_ledger
  WHERE idempotency_key = p_idempotency_key || ':user'
  LIMIT 1;

  IF v_existing_tx IS NOT NULL THEN
    SELECT available_balance INTO v_new_balance
    FROM public.user_point_balances
    WHERE user_id = p_user_id;
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'tx_group_id', v_existing_tx,
      'available_balance', COALESCE(v_new_balance, 0)
    );
  END IF;

  v_bal := public._ensure_user_point_balance(p_user_id);
  v_new_balance := v_bal.available_balance + p_amount;

  INSERT INTO public.points_ledger (
    tx_group_id, account_type, account_id, entry_type, delta,
    balance_after, source_type, source_id, idempotency_key, metadata
  ) VALUES
    (
      v_tx_group, 'treasury_mint', NULL, p_entry_type, -p_amount,
      NULL, p_source_type, p_source_id, p_idempotency_key || ':treasury', p_metadata
    ),
    (
      v_tx_group, 'user', p_user_id, p_entry_type, p_amount,
      v_new_balance, p_source_type, p_source_id, p_idempotency_key || ':user', p_metadata
    );

  UPDATE public.user_point_balances
  SET available_balance = v_new_balance,
      lifetime_earned = lifetime_earned + p_amount,
      updated_at = now()
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'tx_group_id', v_tx_group,
    'available_balance', v_new_balance
  );
END;
$$;

-- Atomic Burn (user -> burn_* account)
CREATE OR REPLACE FUNCTION public.ledger_burn_points(
  p_user_id uuid,
  p_amount bigint,
  p_sink_account text,
  p_entry_type text,
  p_source_type text,
  p_source_id text,
  p_idempotency_key text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing_tx uuid;
  v_tx_group uuid := gen_random_uuid();
  v_bal public.user_point_balances;
  v_new_balance bigint;
BEGIN
  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Burn amount must be positive';
  END IF;

  IF p_sink_account NOT IN (
    'burn_bounty_fee',
    'burn_clan',
    'burn_streak_freeze',
    'burn_collection',
    'burn_cosmetic',
    'redemption_onchain'
  ) THEN
    RAISE EXCEPTION 'Invalid burn sink account: %', p_sink_account;
  END IF;

  SELECT tx_group_id INTO v_existing_tx
  FROM public.points_ledger
  WHERE idempotency_key = p_idempotency_key || ':user'
  LIMIT 1;

  IF v_existing_tx IS NOT NULL THEN
    SELECT available_balance INTO v_new_balance
    FROM public.user_point_balances
    WHERE user_id = p_user_id;
    RETURN jsonb_build_object(
      'ok', true,
      'idempotent', true,
      'tx_group_id', v_existing_tx,
      'available_balance', COALESCE(v_new_balance, 0)
    );
  END IF;

  v_bal := public._ensure_user_point_balance(p_user_id);
  IF v_bal.available_balance < p_amount THEN
    RAISE EXCEPTION 'INSUFFICIENT_AP_BALANCE';
  END IF;

  v_new_balance := v_bal.available_balance - p_amount;

  INSERT INTO public.points_ledger (
    tx_group_id, account_type, account_id, entry_type, delta,
    balance_after, source_type, source_id, idempotency_key, metadata
  ) VALUES
    (
      v_tx_group, 'user', p_user_id, p_entry_type, -p_amount,
      v_new_balance, p_source_type, p_source_id, p_idempotency_key || ':user', p_metadata
    ),
    (
      v_tx_group, p_sink_account, NULL, p_entry_type, p_amount,
      NULL, p_source_type, p_source_id, p_idempotency_key || ':sink', p_metadata
    );

  UPDATE public.user_point_balances
  SET available_balance = v_new_balance,
      lifetime_burned = lifetime_burned + p_amount,
      updated_at = now()
  WHERE user_id = p_user_id;

  RETURN jsonb_build_object(
    'ok', true,
    'idempotent', false,
    'tx_group_id', v_tx_group,
    'available_balance', v_new_balance
  );
END;
$$;

-- User-facing history query
CREATE OR REPLACE FUNCTION public.ledger_get_my_history(
  p_limit integer DEFAULT 30,
  p_offset integer DEFAULT 0,
  p_filter text DEFAULT 'all'
)
RETURNS TABLE (
  id uuid,
  tx_group_id uuid,
  entry_type text,
  delta bigint,
  balance_after bigint,
  source_type text,
  source_id text,
  metadata jsonb,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.id,
    l.tx_group_id,
    l.entry_type,
    l.delta,
    l.balance_after,
    l.source_type,
    l.source_id,
    l.metadata,
    l.created_at
  FROM public.points_ledger l
  WHERE l.account_type = 'user'
    AND l.account_id = auth.uid()
    AND (
      p_filter = 'all'
      OR (p_filter = 'mint' AND l.delta > 0 AND l.entry_type LIKE 'mint_%')
      OR (p_filter = 'burn' AND l.delta < 0 AND l.source_type IN ('clan', 'streak_freeze', 'collection', 'cosmetic'))
      OR (p_filter = 'bounty' AND l.source_type = 'bounty')
    )
  ORDER BY l.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 30), 1), 100)
  OFFSET GREATEST(COALESCE(p_offset, 0), 0);
$$;

-- Trace lifecycle of a transaction group (for audit & future on-chain claims)
CREATE OR REPLACE FUNCTION public.ledger_trace_lifecycle(p_tx_group_id uuid)
RETURNS TABLE (
  id uuid,
  account_type text,
  account_id uuid,
  entry_type text,
  delta bigint,
  balance_after bigint,
  source_type text,
  source_id text,
  created_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    l.id,
    l.account_type,
    l.account_id,
    l.entry_type,
    l.delta,
    l.balance_after,
    l.source_type,
    l.source_id,
    l.created_at
  FROM public.points_ledger l
  WHERE l.tx_group_id = p_tx_group_id
    AND (
      auth.role() = 'service_role'
      OR EXISTS (
        SELECT 1
        FROM public.points_ledger mine
        WHERE mine.tx_group_id = p_tx_group_id
          AND mine.account_type = 'user'
          AND mine.account_id = auth.uid()
      )
    )
  ORDER BY l.created_at ASC, l.delta ASC;
$$;

-- Ledger invariants audit check (SUM(delta) = 0 per tx_group_id)
CREATE OR REPLACE FUNCTION public.verify_ledger_invariants()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH unbalanced AS (
    SELECT tx_group_id, SUM(delta) AS net
    FROM public.points_ledger
    GROUP BY tx_group_id
    HAVING SUM(delta) <> 0
  ),
  mismatched_users AS (
    SELECT b.user_id
    FROM public.user_point_balances b
    LEFT JOIN (
      SELECT account_id, SUM(delta) AS calc_balance
      FROM public.points_ledger
      WHERE account_type = 'user'
      GROUP BY account_id
    ) l ON l.account_id = b.user_id
    WHERE b.available_balance <> COALESCE(l.calc_balance, 0)
  )
  SELECT jsonb_build_object(
    'ok', (SELECT COUNT(*) FROM unbalanced) = 0 AND (SELECT COUNT(*) FROM mismatched_users) = 0,
    'unbalanced_groups', (SELECT COUNT(*) FROM unbalanced),
    'mismatched_users', (SELECT COUNT(*) FROM mismatched_users)
  );
$$;

-- Restrict mint/burn/verify RPCs to service_role only (never callable directly by anon/auth clients)
REVOKE ALL ON FUNCTION public.ledger_mint_points(uuid, bigint, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ledger_burn_points(uuid, bigint, text, text, text, text, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.verify_ledger_invariants() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ledger_mint_points(uuid, bigint, text, text, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.ledger_burn_points(uuid, bigint, text, text, text, text, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.verify_ledger_invariants() TO service_role;
GRANT EXECUTE ON FUNCTION public.ledger_get_my_history(integer, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ledger_trace_lifecycle(uuid) TO authenticated, service_role;
