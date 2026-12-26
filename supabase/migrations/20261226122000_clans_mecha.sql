-- Migration: Mecha Clans / Guilds (DiceBear voxel-bot, max 50 members)
-- Block J (docs/CLANS_MECHA.md)

CREATE TABLE IF NOT EXISTS public.clans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 40),
  tag text NOT NULL UNIQUE CHECK (tag ~ '^[A-Z0-9]{2,4}$'),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 300),
  mecha_seed text NOT NULL DEFAULT 'balddog-mk1',
  mecha_name text NOT NULL DEFAULT 'RX-01 Calvo',
  join_policy text NOT NULL DEFAULT 'open' CHECK (join_policy IN ('open', 'request', 'invite_only')),
  accumulated_power bigint NOT NULL DEFAULT 0 CHECK (accumulated_power >= 0),
  leader_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  leader_last_active_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.clan_members (
  clan_id uuid NOT NULL REFERENCES public.clans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('leader', 'officer', 'member')),
  contributed_power bigint NOT NULL DEFAULT 0 CHECK (contributed_power >= 0),
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (clan_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.clan_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clan_id uuid NOT NULL REFERENCES public.clans(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (clan_id, user_id)
);

-- Enforce max 50 members per clan
CREATE OR REPLACE FUNCTION public.enforce_clan_member_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT COUNT(*)::integer INTO v_count
  FROM public.clan_members
  WHERE clan_id = NEW.clan_id;

  IF v_count >= 50 THEN
    RAISE EXCEPTION 'CLAN_FULL_MAX_50_MEMBERS';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clan_member_limit ON public.clan_members;
CREATE TRIGGER trg_clan_member_limit
BEFORE INSERT ON public.clan_members
FOR EACH ROW
EXECUTE FUNCTION public.enforce_clan_member_limit();

ALTER TABLE public.clans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clan_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clan_join_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Clans public read" ON public.clans;
CREATE POLICY "Clans public read" ON public.clans FOR SELECT USING (true);

DROP POLICY IF EXISTS "Clan members public read" ON public.clan_members;
CREATE POLICY "Clan members public read" ON public.clan_members FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users read own clan requests" ON public.clan_join_requests;
CREATE POLICY "Users read own clan requests" ON public.clan_join_requests
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.clan_members m
      WHERE m.clan_id = clan_join_requests.clan_id
        AND m.user_id = auth.uid()
        AND m.role IN ('leader', 'officer')
    )
  );
