# Mecha Clans / Guilds (`voxel-bot`)

- **Mascot:** DiceBear `11.x/voxel-bot` SVG (`https://api.dicebear.com/11.x/voxel-bot/svg?seed=...`). Editable **free** anytime by leader/officers.
- **Max members:** `50` (enforced by database trigger `trg_clan_member_limit`).
- **Tag:** Unique `2–4` uppercase alphanumeric characters (`[TAG]`).
- **Sinks:** Creating a clan burns **`100 AP`** (`burn_clan`); renaming clan or `[TAG]` burns **`75 AP`** (`burn_clan`).
- **Chassis evolution:** Measured by `accumulated_power` earned *while* players are members (`MK-I` `0`, `MK-II` `5,000`, `MK-III` `20,000`, `MK-IV` `50,000`, `MK-V` `150,000`).
- **Auto-succession:** Inactive leaders after `30` days automatically transfer leadership to the oldest active officer/member.
- **Discord webhook:** Announcements posted in **English** to `#🤖guilds` (`DISCORD_GUILDS_WEBHOOK_URL`).
