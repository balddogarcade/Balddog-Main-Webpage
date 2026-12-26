# Mecha Clans / Guilds (`voxel-bot`)

- **Mascot:** DiceBear `11.x/voxel-bot` SVG (`https://api.dicebear.com/11.x/voxel-bot/svg?seed=...`). Editable **free** anytime by leader/officers (`update_clan_mecha`).
- **Max members:** `50` (enforced by database trigger `trg_clan_member_limit`).
- **Tag:** Unique `2–4` uppercase alphanumeric characters (`[TAG]`). Batch-loaded across leaderboards and profiles via `fetchClanTagsForUsers()` (`src/lib/clan-tags.ts`) to prevent N+1 queries.
- **Sinks:** Creating a clan burns **`100 AP`** (`burn_clan`); renaming clan or `[TAG]` burns **`75 AP`** (`rename_clan_or_tag`).
- **Chassis evolution:** Measured by `accumulated_power` earned *while* players are members (`MK-I` `0`, `MK-II` `5,000`, `MK-III` `20,000`, `MK-IV` `50,000`, `MK-V` `150,000`).
- **Management panel (`ClanDetailView`):**
  - Full member roster (`0/50`) with avatars, `UsernameWithBadge`, role badges (`Leader`, `Officer`, `Member`), join date.
  - Leader/officer actions: approve/reject `clan_join_requests` (`review_clan_request`), remove member (`kick_clan_member`), rename/re-tag (`rename_clan_or_tag`), transfer leadership with confirmation (`transfer_clan_leadership`).
- **Auto-succession:** Inactive leaders after `30` days automatically transfer leadership to the oldest active officer/member (`auto_succeed_inactive_leaders`).
- **Edge OG:** `/clan/[slug]` injects `/api/og?type=clan&title=...` via `functions/_lib/clan-handler.ts`.
- **Discord webhook:** Announcements posted in **English** to `#🤖guilds` (`DISCORD_GUILDS_WEBHOOK_URL`).
