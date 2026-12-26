-- Safe, idempotent cleanup script for verified orphaned legacy Android objects
-- in Supabase project `bd-android` (`ypsienauihfrzesknwvt`).
--
-- IMPORTANT:
-- - `public.game_bios` is intentionally KEPT because `public.games.bios_id`
--   has an active FK constraint (`games_bios_id_fkey`).
-- - `public.get_follow_list(uuid, text)` is intentionally KEPT (active in web).
-- - `public.get_game_leaderboard_v2`, `public.get_public_web_profile`, and
--   `public.post_room_message` are intentionally KEPT (active in web).
-- - `public.room_messages`, `public.crypto_donations`, `public.get_matchmaking_stats`,
--   `public.update_room_slot`, and `public.increment_game_download` are KEPT.
--
-- Review and run manually in Supabase SQL Editor only when ready to drop.

BEGIN;

-- Legacy table with 0 rows and 0 incoming foreign keys (replaced by user_follows)
DROP TABLE IF EXISTS public.friendships;

-- Unused duplicate/legacy RPC overloads (0 references in Balddog-Main-Webpage)
DROP FUNCTION IF EXISTS public.get_follow_list(uuid, text, integer, integer);
DROP FUNCTION IF EXISTS public.get_game_leaderboard(uuid, integer, integer);
DROP FUNCTION IF EXISTS public.get_public_profile(uuid);
DROP FUNCTION IF EXISTS public.send_room_message(uuid, text);
DROP FUNCTION IF EXISTS public.find_or_enqueue_match(text, text, text);
DROP FUNCTION IF EXISTS public.cancel_matchmaking();
DROP FUNCTION IF EXISTS public.touch_matchmaking_heartbeat();

COMMIT;
