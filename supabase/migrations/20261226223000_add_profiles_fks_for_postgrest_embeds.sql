-- Hotfix: Add foreign keys from game_reviews, clan_members, clan_join_requests, replay_comments
-- user_id -> public.profiles(id) so PostgREST can embed profiles(username, avatar_seed) cleanly.

DO $do$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'game_reviews_user_id_profiles_fkey') THEN
    ALTER TABLE public.game_reviews
      ADD CONSTRAINT game_reviews_user_id_profiles_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.game_reviews VALIDATE CONSTRAINT game_reviews_user_id_profiles_fkey;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clan_members_user_id_profiles_fkey') THEN
    ALTER TABLE public.clan_members
      ADD CONSTRAINT clan_members_user_id_profiles_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.clan_members VALIDATE CONSTRAINT clan_members_user_id_profiles_fkey;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'clan_join_requests_user_id_profiles_fkey') THEN
    ALTER TABLE public.clan_join_requests
      ADD CONSTRAINT clan_join_requests_user_id_profiles_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.clan_join_requests VALIDATE CONSTRAINT clan_join_requests_user_id_profiles_fkey;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'replay_comments_user_id_profiles_fkey') THEN
    ALTER TABLE public.replay_comments
      ADD CONSTRAINT replay_comments_user_id_profiles_fkey
      FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE NOT VALID;
    ALTER TABLE public.replay_comments VALIDATE CONSTRAINT replay_comments_user_id_profiles_fkey;
  END IF;
END;
$do$;

NOTIFY pgrst, 'reload schema';
