-- Migration: Self-managing Game of the Week (GOTW)
-- Block H (docs/GOTW_AND_BOUNTIES.md)

CREATE TABLE IF NOT EXISTS public.gotw_weeks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  iso_week text NOT NULL UNIQUE,
  active_game_id uuid REFERENCES public.games(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'closed')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gotw_candidates (
  week_id uuid NOT NULL REFERENCES public.gotw_weeks(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  slot_kind text NOT NULL DEFAULT 'random' CHECK (slot_kind IN ('popular', 'underplayed', 'random')),
  votes_count integer NOT NULL DEFAULT 0,
  PRIMARY KEY (week_id, game_id)
);

CREATE TABLE IF NOT EXISTS public.gotw_votes (
  week_id uuid NOT NULL REFERENCES public.gotw_weeks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id uuid NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (week_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.gotw_results (
  week_id uuid NOT NULL REFERENCES public.gotw_weeks(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rank integer NOT NULL CHECK (rank >= 1),
  score bigint NOT NULL,
  reward_ap bigint NOT NULL DEFAULT 0,
  medal_id text NOT NULL,
  PRIMARY KEY (week_id, user_id)
);

ALTER TABLE public.gotw_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gotw_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gotw_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gotw_results ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "GOTW weeks public read" ON public.gotw_weeks;
CREATE POLICY "GOTW weeks public read" ON public.gotw_weeks FOR SELECT USING (true);

DROP POLICY IF EXISTS "GOTW candidates public read" ON public.gotw_candidates;
CREATE POLICY "GOTW candidates public read" ON public.gotw_candidates FOR SELECT USING (true);

DROP POLICY IF EXISTS "GOTW results public read" ON public.gotw_results;
CREATE POLICY "GOTW results public read" ON public.gotw_results FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users read own GOTW vote" ON public.gotw_votes;
CREATE POLICY "Users read own GOTW vote" ON public.gotw_votes FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Cast or change vote for the active week (1 vote per registered user)
CREATE OR REPLACE FUNCTION public.cast_gotw_vote(p_week_id uuid, p_game_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_prev_game uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.gotw_candidates WHERE week_id = p_week_id AND game_id = p_game_id
  ) THEN
    RAISE EXCEPTION 'INVALID_GOTW_CANDIDATE';
  END IF;

  SELECT game_id INTO v_prev_game
  FROM public.gotw_votes
  WHERE week_id = p_week_id AND user_id = v_uid;

  INSERT INTO public.gotw_votes (week_id, user_id, game_id, updated_at)
  VALUES (p_week_id, v_uid, p_game_id, now())
  ON CONFLICT (week_id, user_id)
  DO UPDATE SET game_id = EXCLUDED.game_id, updated_at = now();

  IF v_prev_game IS NOT NULL AND v_prev_game <> p_game_id THEN
    UPDATE public.gotw_candidates
    SET votes_count = GREATEST(0, votes_count - 1)
    WHERE week_id = p_week_id AND game_id = v_prev_game;
  END IF;

  IF v_prev_game IS NULL OR v_prev_game <> p_game_id THEN
    UPDATE public.gotw_candidates
    SET votes_count = votes_count + 1
    WHERE week_id = p_week_id AND game_id = p_game_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'week_id', p_week_id, 'game_id', p_game_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.cast_gotw_vote(uuid, uuid) TO authenticated;
