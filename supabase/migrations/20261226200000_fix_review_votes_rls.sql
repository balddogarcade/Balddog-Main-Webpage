-- Phase 01: Add authenticated SELECT RLS policy on public.game_review_votes
-- Allows signed-in users to read their own helpful votes so UI active state persists across reloads.

DROP POLICY IF EXISTS "Users read own review votes" ON public.game_review_votes;
CREATE POLICY "Users read own review votes"
  ON public.game_review_votes
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());
