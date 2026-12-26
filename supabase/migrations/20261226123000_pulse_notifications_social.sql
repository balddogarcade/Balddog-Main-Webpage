-- Migration: Notifications, Replay Reactions/Comments & Live Presence Flag
-- Block K (docs/PULSE_AND_SOCIAL.md)

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS show_live_presence boolean NOT NULL DEFAULT true;

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL DEFAULT '',
  href text,
  actor_username text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, created_at DESC)
  WHERE read_at IS NULL;

CREATE TABLE IF NOT EXISTS public.replay_reactions (
  replay_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reaction text NOT NULL CHECK (reaction IN ('gg', 'fire', 'mindblown', 'crown')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (replay_id, user_id, reaction)
);

CREATE TABLE IF NOT EXISTS public.replay_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  replay_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 300),
  timestamp_frame integer CHECK (timestamp_frame IS NULL OR timestamp_frame >= 0),
  is_hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_replay_comments_replay
  ON public.replay_comments (replay_id, created_at ASC)
  WHERE is_hidden = false;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replay_reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replay_comments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications"
  ON public.notifications FOR SELECT TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read"
  ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Replay reactions public read" ON public.replay_reactions;
CREATE POLICY "Replay reactions public read" ON public.replay_reactions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users manage own replay reactions" ON public.replay_reactions;
CREATE POLICY "Users manage own replay reactions"
  ON public.replay_reactions FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "Visible replay comments public read" ON public.replay_comments;
CREATE POLICY "Visible replay comments public read"
  ON public.replay_comments FOR SELECT USING (is_hidden = false OR user_id = auth.uid());

DROP POLICY IF EXISTS "Users create own replay comments" ON public.replay_comments;
CREATE POLICY "Users create own replay comments"
  ON public.replay_comments FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
