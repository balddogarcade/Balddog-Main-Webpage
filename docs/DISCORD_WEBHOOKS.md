# Discord Webhooks & Community Channels — bald.dog ARCADE

> **Security invariant:** Full Discord webhook URLs contain secret tokens. **Never** commit them to Git, documentation, `.env.example`, or client code. Store them only in **Cloudflare Pages Secrets** (`wrangler pages secret put`), **GitHub Actions Secrets**, and local `.dev.vars` (git-ignored).

> **Language rule:** All Discord webhook messages, embeds, and public pinned channel intros **must be written in English**.

---

## 1. Channel & Secret Mapping

| Discord Channel | Secret Name | Webhook ID (safe ref) | Embed Color | Events Published |
|---|---|---|---|---|
| `#🏆world-records` | *(existing external flow)* | — | — | Verified 1CC world records (not duplicated here). |
| `#🏅game-of-the-week` | `DISCORD_GOTW_WEBHOOK_URL` | `1586378534056894536` | `#FF8A00` (`arcade-amber`) | Weekly Monday `00:00 UTC` rollover: Top 3 podium, new GOTW winner, and link to vote for next week. |
| `#🎯community-bounties` | `DISCORD_BOUNTIES_WEBHOOK_URL` | `1586379000446451862` | `#FF2A85` (`arcade-magenta`) | New bounties created, pot milestones, and bounty claims (95% payout / 5% burn). |
| `#🤖guilds` *(sidebar: `#🤖clans`)* | `DISCORD_GUILDS_WEBHOOK_URL` | `1586379563221385328` | `#06B6D4` (`arcade-cyan`) | Newly founded clans/guilds and Mecha chassis upgrades (`MK-II` through `MK-V`). |
| `#🍿milestones` | `DISCORD_MILESTONES_WEBHOOK_URL` | `1586379972166164480` | `#FAFAFA` (`pure-white`) | Automated: players ascending past `LEYENDA` (`milestone_rank`) and epic streaks of 12 / 26 / 52 weeks (`milestone_streak`). *(New catalog games appear automatically in Arcade Pulse.)* |
| `#⛔moderation` *(internal)* | `DISCORD_MODERATION_WEBHOOK_URL` | `1586380461075206246` | `#EF4444` (`destructive`) | User reports on game reviews/replay comments and automatic hides (3 unique reports). |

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

Public channels in the **EVENTS** category have English welcome messages posted directly via Discord (`baeza.eth`) — **not via webhook** — matching the Markdown format of `#📕rules` and `#🔗links` (`## <emoji> <Title> — Bald Dog Arcade`, bolded intro, emoji bullet list with em dashes, closing `bald.dog` link). The initial Spanish webhook embeds were unpinned and removed on 2026-12-26.

| Discord Channel | Heading | Source | Status |
|---|---|---|---|
| `#🏆world-records` | `🏆 World Records — Bald Dog Arcade` | Direct Discord (`baeza.eth`) | Pinned & verified |
| `#🏅game-of-the-week` | `🏅 Game of the Week — Bald Dog Arcade` | Direct Discord (`baeza.eth`) | Pinned & verified |
| `#🎯community-bounties` | `🎯 Community Bounties — Bald Dog Arcade` | Direct Discord (`baeza.eth`) | Pinned & verified |
| `#🤖guilds` *(sidebar: `#🤖clans`)* | `🤖 Mecha Clans — Bald Dog Arcade` | Direct Discord (`baeza.eth`) | Pinned & verified |
| `#🍿milestones` | `🍿 Milestones — Bald Dog Arcade` | Direct Discord (`baeza.eth`) | Pinned & verified |
| `#⛔moderation` *(internal)* | — | — | Intentionally skipped (internal channel) |

---

## 5. GitHub Actions Automated Crons

- All 7 required secrets (`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `DISCORD_GOTW_WEBHOOK_URL`, `DISCORD_BOUNTIES_WEBHOOK_URL`, `DISCORD_GUILDS_WEBHOOK_URL`, `DISCORD_MILESTONES_WEBHOOK_URL`, `DISCORD_MODERATION_WEBHOOK_URL`) are verified present in GitHub Repository Secrets (in parity with Cloudflare Pages) for `.github/workflows/gotw-rollover.yml` and `.github/workflows/bounties-expiry.yml`.
- GOTW uses exact-once Discord delivery (`gotw_weeks.discord_announced_at` + `mark_gotw_week_announced()`), with `pg_cron` `balddog-gotw-rollover` scheduled at Mondays `00:30 UTC` (`30 0 * * 1`) behind GitHub Actions (`00:00 UTC`).

- `.github/workflows/gotw-rollover.yml` (Mondays `00:00 UTC`): calls `rollover_gotw_week()`, parses the JSON winners podium + new game payload with `jq`, skips duplicate runs if `already_active == true`, and posts to `#🏅game-of-the-week` linking to `https://bald.dog/en/gotw/`.
- `.github/workflows/bounties-expiry.yml` (daily `02:00 UTC`): calls `expire_overdue_bounties()`, `auto_succeed_inactive_leaders()`, and `verify_ledger_invariants()` (alerts `#⛔moderation` **only** if `ok != true`).
- Both workflows read `secrets.SUPABASE_URL || secrets.NEXT_PUBLIC_SUPABASE_URL` and `secrets.SUPABASE_SERVICE_ROLE_KEY`. Verified present in GitHub Actions on `2026-12-26`.
