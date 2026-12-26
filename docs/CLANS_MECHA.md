# Mecha Clans / Guilds (`voxel-bot`)

- **Mascot:** DiceBear `11.x/voxel-bot` SVG (`https://api.dicebear.com/11.x/voxel-bot/svg?seed=...`). Editable **free** anytime by leader/officers (`update_clan_mecha`).
- **Max members:** `50` (enforced by database trigger `trg_clan_member_limit`).
- **Tag:** Unique `2–4` uppercase alphanumeric characters (`[TAG]`). Batch-loaded across global & per-game leaderboards, game detail leaderboard, replays (`ReplayCard`, `ReplayDetailView`), Pulse, and profiles via `fetchClanTagsForUsers()` / `fetchClanTagsByUsernames()` (`src/lib/clan-tags.ts`) to prevent N+1 queries.
- **Join policy:** Configurable `open` or `approval` on creation (`create_clan(..., p_join_policy)`) and editable later via `update_clan_settings()`. Rendered as an explicit header badge (`Open` / `Approval required`), with contextual CTA (`Join Clan` vs `Request to Join`) and differentiated `handleJoin()` feedback (`joined` vs `requested`).
- **Sinks:** Creating a clan burns **`100 AP`** (`burn_clan`); renaming clan or `[TAG]` burns **`75 AP`** (`rename_clan_or_tag`).
- **Chassis evolution:** Measured by `accumulated_power` earned *while* players are members (`MK-I` `0`, `MK-II` `5,000`, `MK-III` `20,000`, `MK-IV` `50,000`, `MK-V` `150,000`). Crossing upward triggers `clan_tier_up` Discord event via `get_my_clan_power()` + `detectClanTierUpgrade()`.
- **Management panel (`ClanDetailView`):**
  - Full member roster (`0/50`) sorted by **`contributed_power DESC, joined_at ASC`** with avatars, `UsernameWithBadge`, role badges (`Leader`, `Officer`, `Member`), `+X PWR` contribution badge, and join date.
  - Leader/officer actions: edit description / Mecha name / `join_policy` (`update_clan_settings`), promote/demote `officer` (`set_clan_member_role`, leader only), approve/reject `clan_join_requests` (`review_clan_request`), remove member (`kick_clan_member`), rename/re-tag (`rename_clan_or_tag`), transfer leadership with confirmation (`transfer_clan_leadership`), download **Mecha Card PNG**.
- **Auto-succession:** `clans.leader_last_active_at` is refreshed automatically on `record_weekly_activity()` and `handle_high_score_rewards_and_notifications()`. Inactive leaders after `30` days automatically transfer leadership to the oldest active officer/member (`auto_succeed_inactive_leaders_detailed()`, executed daily by native `pg_cron` job `balddog-clan-succession` at `03:30 UTC`), emitting internal `notifications` for both leaders and announcing to `#🤖guilds` via GitHub Actions when configured.
- **Edge OG:** `/clan/[slug]` injects `/api/og?type=clan&title=...` via `functions/_lib/clan-handler.ts`.
- **Discord webhook:** Announcements posted in **English** to `#🤖guilds` (`DISCORD_GUILDS_WEBHOOK_URL`).
