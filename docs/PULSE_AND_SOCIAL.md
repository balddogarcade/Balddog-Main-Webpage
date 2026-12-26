# Arcade Pulse, Live Presence & Notifications

- **Arcade Pulse Bento Grid:** Located on Home and dedicated `/pulse` route with scopes (`global`, `following`, `clan`).
- **Live Presence (1P / 1CC only):** Powered by Supabase Realtime Presence (`arcade:presence`). Respects `profiles.is_private = true` and independent `profiles.show_live_presence` toggle (default `true`). Zero Netplay links or indicators.
- **Navbar Notification Bell:** Placed immediately to the **left** of the user card on desktop and **directly in the mobile top bar** (never hidden in the collapsible drawer).
- **Rank overtaken alerts:** Triggered when pushed out of Top 10 / Podium / #1.
- **Replay interaction:** 4 quick reactions (`gg`, `fire`, `mindblown`, `crown`) and comments with optional `timestamp_frame` jump links.
