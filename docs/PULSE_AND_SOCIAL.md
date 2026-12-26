# Arcade Pulse, Live Presence & Notifications

- **Arcade Pulse Bento Grid:** Mounted on both Home (`HomeLiveSections`) and dedicated `/pulse/` route (`PulseLiveView`) with live `get_arcade_pulse(p_scope)` scopes (`global`, `following`, `clan`). Selecting `following`/`clan` while signed out opens `openAuthModal`.
- **Live Presence (1P / 1CC only):**
  - Powered by a **single shared** Supabase Realtime Presence channel `arcade:presence` (`src/lib/presence.ts`) keyed by `user_id`.
  - Observer subscriptions go through a **module-level singleton hub** (`subscribeArcadePresence` + `useArcadePresence` hook) so multiple mounted components never trigger duplicate callback errors.
  - Respects `profiles.is_private = true` and independent `profiles.show_live_presence` toggle (default `true`). Zero Netplay links or indicators.
- **Friends Online (`FriendsOnlinePanel`):** Mounted in the Social tab of `/profile/`. Computes mutual follows from `public.user_follows` (`follower_id` ↔ `following_id`) and crosses them with `useArcadePresence()` to show who is playing live and which title (`1CC` / `FREE`).
- **Navbar Notification Bell:** Placed immediately to the **left** of the user card on desktop and **directly in the mobile top bar** (never hidden in the collapsible drawer). Each mounted instance uses a unique `React.useId()` channel topic (`notifications:${userId}:${instanceId}`).
- **Rank overtaken & GOTW alerts:** Triggered when pushed out of Top 10 / Podium / #1 (`rank_overtaken`) and on weekly GOTW rollover (`gotw_result`).
- **Replay interaction:** 4 quick reactions (`gg`, `fire`, `mindblown`, `crown`) and `ReplayCommentsSection` displaying commenter username/avatar and supporting clickable `@MM:SS` timestamp jumping (`onSeekFrame`).
