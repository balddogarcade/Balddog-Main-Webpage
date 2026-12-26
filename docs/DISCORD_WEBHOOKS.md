# Discord Webhooks & Community Channels — bald.dog ARCADE

> **Security invariant:** Full Discord webhook URLs contain secret tokens. **Never** commit them to Git, documentation, `.env.example`, or client code. Store them only in **Cloudflare Pages Secrets** (`wrangler pages secret put`), **GitHub Actions Secrets**, and local `.dev.vars` (git-ignored).

---

## 1. Channel & Secret Mapping

| Discord Channel | Secret Name | Webhook ID (safe ref) | Embed Color | Events Published |
|---|---|---|---|---|
| `#🏆world-records` | *(existing external flow)* | — | — | Verified 1CC world records (not duplicated here). |
| `#🥇game-of-the-week` | `DISCORD_GOTW_WEBHOOK_URL` | `1586378534056894536` | `#FF8A00` (`arcade-amber`) | Weekly Monday `00:00 UTC` rollover: Top 3 podium, new GOTW winner, and link to vote for next week. |
| `#🎯community-bounties` | `DISCORD_BOUNTIES_WEBHOOK_URL` | `1586379000446451862` | `#FF2A85` (`arcade-magenta`) | New bounties created, pot milestones, and bounty claims (95% payout / 5% burn). |
| `#🤖guilds` | `DISCORD_GUILDS_WEBHOOK_URL` | `1586379563221385328` | `#06B6D4` (`arcade-cyan`) | Newly founded clans/guilds and Mecha chassis upgrades (`MK-II` through `MK-V`). |
| `#🍿milestones` | `DISCORD_MILESTONES_WEBHOOK_URL` | `1586379972166164480` | `#FAFAFA` (`pure-white`) | New games added to catalog, players ascending past `LEYENDA`, and epic streaks (12 / 26 / 52 weeks). |
| `#moderation` *(internal)* | `DISCORD_MODERATION_WEBHOOK_URL` | `1586380461075206246` | `#EF4444` (`destructive`) | User reports on game reviews/replay comments and automatic hides (3 unique reports). |

---

## 2. Helper Module

All Pages Functions use [`functions/_lib/discord-webhooks.ts`](../functions/_lib/discord-webhooks.ts):
- Always sets `allowed_mentions: { parse: [] }` to prevent `@everyone` / role pings.
- Truncates titles (`256`), descriptions (`4096`), field names (`256`), field values (`1024`), and content (`2000`) to stay within Discord API limits.
- Validates the webhook URL prefix (`https://discord.com/api/webhooks/`) before sending.

---

## 3. Rotating or Setting Secrets

```bash
# Cloudflare Pages Production Secrets (Direct Upload project: balddog-main-webpage)
npx wrangler pages secret put DISCORD_GOTW_WEBHOOK_URL --project-name=balddog-main-webpage
npx wrangler pages secret put DISCORD_BOUNTIES_WEBHOOK_URL --project-name=balddog-main-webpage
npx wrangler pages secret put DISCORD_GUILDS_WEBHOOK_URL --project-name=balddog-main-webpage
npx wrangler pages secret put DISCORD_MILESTONES_WEBHOOK_URL --project-name=balddog-main-webpage
npx wrangler pages secret put DISCORD_MODERATION_WEBHOOK_URL --project-name=balddog-main-webpage
```

---

## 4. Pinned Welcome Messages

Each channel has a welcome embed posted by `bald.dog ARCADE` explaining what is published automatically and how to participate (**all 5 pinned & verified on 2026-12-26**):

| Discord Channel | Message ID | Title | Status |
|---|---|---|---|
| `#🏅game-of-the-week` | `1586383256876490856` | Bienvenidos a `#game-of-the-week` (GOTW) | Pinned & verified |
| `#🎯community-bounties` | `1586383258122326033` | Bienvenidos a `#community-bounties` | Pinned & verified |
| `#🤖guilds` | `1586383260479655937` | Bienvenidos a `#guilds` (Clanes Mecha) | Pinned & verified |
| `#🍿milestones` | `1586383262203388098` | Bienvenidos a `#milestones` | Pinned & verified |
| `#⛔moderation` *(internal)* | `1586383265130881180` | Canal interno de `#moderation` | Pinned & verified |
