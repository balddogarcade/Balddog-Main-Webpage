-- Migration: Community Bounties & Escrow Custody (95% payout / 5% burn)
-- Block I (docs/GOTW_AND_BOUNTIES.md)

CREATE TABLE IF NOT EXISTS public.bounties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  creator_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bounty_type text NOT NULL CHECK (bounty_type IN ('dethrone_rank1', 'target_score')),
  target_score bigint,
  total_pot bigint NOT NULL CHECK (total_pot >= 50),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled', 'expired')),
  expires_at timestamptz NOT NULL,
  winner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  settled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.bounty_contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bounty_id uuid NOT NULL REFERENCES public.bounties(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount_ap bigint NOT NULL CHECK (amount_ap > 0),
  ledger_tx_group_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bounties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bounty_contributions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Bounties public read" ON public.bounties;
CREATE POLICY "Bounties public read" ON public.bounties FOR SELECT USING (true);

DROP POLICY IF EXISTS "Bounty contributions public read" ON public.bounty_contributions;
CREATE POLICY "Bounty contributions public read" ON public.bounty_contributions FOR SELECT USING (true);
