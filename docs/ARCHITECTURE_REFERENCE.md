# Architecture & Configuration Reference — bald.dog ARCADE

> **Baseline:** `v0.8.1` + Expansion (`main` @ `0f703a7`) · **Last updated:** 2026-12-26  
> **Audience:** Maintainers, future sessions, and contributors.  
> **Security invariant:** Never store real secrets, webhook tokens, JWTs, or `SUPABASE_SERVICE_ROLE_KEY` in this file or any tracked document.

---

## 1. Platform Topology & Stack

```mermaid
flowchart TB
  User["Browser / PWA (es | en)"] --> CF["Cloudflare Pages (balddog-main-webpage)\nStatic export out/ + Pages Functions"]
  CF --> Assets["Static HTML / RSC / WASM / WebP / Flags"]
  CF --> EdgeAPI["functions/api/* & functions/_lib/*"]
  User --> Supa["Supabase (bd-android · ypsienauihfrzesknwvt)\nPostgres 17 + RLS + Realtime + Auth + Storage"]
  User --> IPFS["IPFS Gateways (ROMs via CRC32/SHA-256)"]
  User --> DiceBear["DiceBear 11.x (pixel-art avatars & voxel-bot mechas)"]
  User --> GA4["GA4 (gtag.js deferred) + CF Web Analytics"]
  GHA["GitHub Actions (.github/workflows/*)"] --> Supa
  GHA --> Discord["Discord Webhooks (English only)"]
  EdgeAPI --> Discord
```

| Layer | Technology / Service | Identifier / Configuration |
|---|---|---|
| **Frontend framework** | Next.js `16.4.6` (App Router, Turbopack, `output: "export"`) | Static export into `out/` (413 generated routes) |
| **UI / Styling** | React `19.3.1`, Tailwind CSS v4, `Space Grotesk`, `Inter`, `JetBrains Mono` | Design rules in [`AGENTS.md`](../AGENTS.md) & [`docs/LAYOUT_AND_DESIGN.md`](LAYOUT_AND_DESIGN.md) |
| **Icons** | `lucide-react` + offline subset `@iconify/react` | 28 curated `game-icons` in [`src/lib/game-icons-data.ts`](../src/lib/game-icons-data.ts) (`~44 KB` raw) |
| **Hosting & Edge** | Cloudflare Pages (Direct Upload) + Pages Functions | Project: `balddog-main-webpage` · Domain: `https://bald.dog` |
| **Database & Realtime** | Supabase Postgres 17 + RLS + Realtime + Auth + Storage | Project: `bd-android` (`ypsienauihfrzesknwvt`, `us-west-2`) |
| **Emulation & Replays** | FBNeo WASM (`public/wasm/fbneo.wasm.gz`), `fzstd` + gzip | Formats: `.bsv.zst` and `.bsv.gz` |
| **Analytics** | Deferred GA4 (`G-9FEJSY8QNF`) + Cloudflare Web Analytics | No Firebase (completely removed) |
| **Web3 (isolated)** | `wagmi`, `viem`, `@tanstack/react-query` | Loaded only inside `SupporterTab` |
| **Component Lab** | Storybook `11.1.0` (`@storybook/nextjs-vite`) | `src/stories/{ui,cards,lab,fixtures}/` |

---

## 2. Routing Architecture

### 2.1 Static App Router Pages (`src/app/`)

| Route | Type | Notes |
|---|---|---|
| `/` | Static | Locale redirect (`es` / `en`) |
| `/[locale]/` | SSG (`es`, `en`) | Home: `Navbar`, `Hero` (random game CTA), `ArcadePulseBento`, `GameRankings`, `LatestReplays`, `MobileWebSection`, `Philosophy`, `Footer` |
| `/[locale]/games/` | SSG | Lean catalog (`CatalogGameSummary`) |
| `/[locale]/games/[slug]/` | SSG | Full game detail + `GameReviewsSection` (4-category reviews + report) |
| `/[locale]/rankings/` & `/rankings/[tab]/` | SSG | Global, game, replays, and platform stats rankings |
| `/[locale]/pulse/` | SSG | Dedicated live **Arcade Pulse** Bento Grid view |
| `/[locale]/clans/` | SSG | **Mecha Clans** directory + **Found Clan (`100 AP`)** modal with live `voxel-bot` |
| `/[locale]/clan/[slug]/` | Shell `_` | Dynamic SPA fallback served via Cloudflare Functions (`robots: noindex`) |
| `/[locale]/collections/` | SSG | Official & community curated collections directory |
| `/[locale]/profile/` | SSG | Account, **`Arcade Points`** ledger, **`Missions`** (+ `StreakBadge` & shield purchase), **`Cosmetics`**, scores, history, followers, supporter |
| `/[locale]/u/[username]/` | Shell `_` | Public profile with edge OG injection |
| `/[locale]/replays/[id]/` | Shell `_` | Replay player + `ReplayReactionsBar` + `ReplayCommentsSection` |
| `/[locale]/rooms/` & `/room/[id]/` | SSG / Shell `_` | **Hidden from Navbar** by ADR (internal Netplay QA only) |
| `/[locale]/wiki/` | SSG | Markdown Docs Center (`WikiHub` with lightweight search index) |
| `/[locale]/wiki/[slug]/` | SSG (42 pages) | 3-column Markdown Docs layout (`WikiDocsShell` + sticky scroll-spy right TOC) |
| `/auth/callback/` | Static | OAuth / magic link callback |
| `/robots.txt` & `/sitemap.xml` | Static | Bilingual sitemap including `/pulse/`, `/clans/`, `/collections/`, and all 21 Wiki slugs |

### 2.2 Cloudflare Pages Functions (`functions/`)

| File | Purpose |
|---|---|
| `functions/_middleware.ts` | Locale negotiation (`Accept-Language`) and legacy unlocalized redirects |
| `functions/api/auth/verify-captcha.ts` | Cloudflare Turnstile server-side verification |
| `functions/api/auth/welcome-email.ts` | Welcome email sender (Resend) |
| `functions/api/bug-report.ts` | Bug report → Discord forum webhook (`DISCORD_BUG_WEBHOOK_URL`) |
| `functions/api/contact.ts` | Contact form → Discord forum webhook (`DISCORD_CONTACT_WEBHOOK_URL`) |
| `functions/api/wallets/link.ts` | SIWE wallet linking for Supporter badge |
| `functions/api/og.ts` | Dynamic `1200×630` Edge OG card generator (`image/svg+xml`, XML-escaped, cached `max-age=3600, s-maxage=86400`) |
| `functions/{clan,games,replays,room,u}/[[path]].ts` | Unlocalized SPA fallback handlers |
| `functions/[locale]/{clan,games,replays,room,u}/[[path]].ts` | Localized SPA fallback handlers using `buildLocalizedShellPath()` |
| `functions/_lib/discord-webhooks.ts` | Multi-channel webhook helper (`allowed_mentions: { parse: [] }`, embed truncation, URL prefix validation) |
| `functions/_lib/locale.ts` | `SUPPORTED_LOCALES`, `buildLocalizedShellPath("replays" \| "room" \| "u" \| "games" \| "clan", locale)` |
| `functions/_lib/og-meta.ts` | Edge HTML `<meta>` / Open Graph / JSON-LD injector |
| `functions/_lib/u-handler.ts`, `replays-handler.ts`, `spa-fallback.ts`, `supabase-rest.ts`, `turnstile.ts`, `email.ts`, `env.ts` | Edge helper utilities |

---

## 3. Supabase Database Schema & Migrations (`supabase/migrations/`)

All 11 migrations below were applied to production (`bd-android` / `ypsienauihfrzesknwvt`) followed by `NOTIFY pgrst, 'reload schema';`.

| Migration File | Objects Created / Modified |
|---|---|
| `20261226111000_arcade_points_ledger.sql` | Tables: `points_ledger` (append-only trigger `trg_points_ledger_immutable`), `user_point_balances`, `point_redemptions`. RPCs: `_ensure_user_point_balance`, `ledger_mint_points`, `ledger_burn_points`, `ledger_get_my_history`, `ledger_trace_lifecycle`, `verify_ledger_invariants` |
| `20261226112500_weekly_streaks.sql` | Table: `user_streaks`. RPCs: `get_public_user_streak`, `purchase_streak_freeze` (`80 AP` → `burn_streak_freeze`, max `2` shields) |
| `20261226114000_collections_reviews_difficulty.sql` | Tables: `collections` (3 official seeds), `collection_items`, `game_reviews`, `game_review_votes`, `content_reports`. RPC: `report_content` (auto-hides `game_review` at `3` unique reports) |
| `20261226115000_missions_and_referrals.sql` | Tables: `user_mission_claims`, `referral_visits`. RPC: `record_referral_visit` |
| `20261226120000_gotw.sql` | Tables: `gotw_weeks`, `gotw_candidates`, `gotw_votes`, `gotw_results`. RPC: `cast_gotw_vote` |
| `20261226121000_bounties.sql` | Tables: `bounties`, `bounty_contributions` |
| `20261226122000_clans_mecha.sql` | Tables: `clans`, `clan_members` (`UNIQUE(user_id)`, trigger `trg_clan_member_limit` max 50), `clan_join_requests` |
| `20261226123000_pulse_notifications_social.sql` | Column: `profiles.show_live_presence` (`DEFAULT true`). Tables: `notifications`, `replay_reactions`, `replay_comments` |
| `20261226124000_cosmetics.sql` | Tables: `cosmetics_catalog` (7 curated seeds), `user_cosmetics` |
| `20261226125500_business_logic_rpcs_core.sql` | RPCs: `record_weekly_activity`, `record_my_weekly_activity`, `claim_mission_reward` (`120 AP/UTC day` cap), `unlock_cosmetic`, `equip_cosmetic`. Trigger: `trg_high_scores_arcade_rewards` on `public.high_scores` (emits 1CC `AP`, updates streak, adds clan power, inserts Top 10 `rank_overtaken` notifications) |
| `20261226130500_business_logic_rpcs_community.sql` | RPCs: `rollover_gotw_week` (executed once to seed **`2026-W52`**), `create_bounty` (min `50 AP`), `fund_bounty` (min `10 AP`), `create_clan` (`100 AP`), `update_clan_mecha` (free), `join_or_request_clan`, `leave_clan`, `upsert_game_review`, `create_extra_collection` (`60 AP` after 1st free list), `get_arcade_pulse` |

### 3.1 Key RPC Access Matrix

| Access Role | RPCs |
|---|---|
| `service_role` only | `ledger_mint_points`, `ledger_burn_points`, `verify_ledger_invariants`, `rollover_gotw_week` |
| `authenticated` | `ledger_get_my_history`, `ledger_trace_lifecycle`, `purchase_streak_freeze`, `record_my_weekly_activity`, `claim_mission_reward`, `unlock_cosmetic`, `equip_cosmetic`, `report_content`, `cast_gotw_vote`, `create_bounty`, `fund_bounty`, `create_clan`, `update_clan_mecha`, `join_or_request_clan`, `leave_clan`, `upsert_game_review`, `create_extra_collection` |
| `anon` & `authenticated` | `get_public_user_streak`, `record_referral_visit`, `get_arcade_pulse` |

---

## 4. Domain Configuration Reference

### 4.1 Arcade Points (`AP`) — [`src/lib/economy-config.ts`](../src/lib/economy-config.ts)

- **Currency:** `Arcade Points` (`AP`), genesis balance `0`, never expires.
- **Strictly separate from `global_points`:** burning/locking `AP` never reduces rank or leaderboard position.
- **Ledger accounts:** `user`, `treasury_mint`, `escrow_bounty`, `burn_bounty_fee`, `burn_clan`, `burn_streak_freeze`, `burn_collection`, `burn_cosmetic`, `redemption_onchain`.
- **Emissions:**
  - Verified 1CC: `#1` `100 AP`, `#2–#3` `65 AP`, `#4–#10` `40 AP`, `#11+` `25 AP`.
  - Daily/weekly missions: `10–20 AP` (daily) / `25–40 AP` (weekly), viral share `+10 AP` immediate + `+25 AP` unique visitor bonus; soft cap **`120 AP / UTC day`**.
  - ISO Weekly Streak: W1–3 `20 AP`, W4–11 `35 AP`, W12–25 `60 AP`, W26–51 `80 AP`, W52+ `100 AP`; `+1` free Streak Freeze every 4 consecutive weeks (max `2` held).
  - GOTW: `#1` `300 AP` (`gotw_gold`), `#2` `175 AP` (`gotw_silver`), `#3` `100 AP` (`gotw_bronze`), participant `25 AP` (`gotw_participant`).
- **Burn sinks:** Create Clan `100 AP`, Rename Clan/TAG `75 AP`, Buy Streak Freeze `80 AP`, Extra public Collection `60 AP`, Bounty settlement fee `5%` (95% floor to winner / remainder burned), Cosmetics `50–400 AP`.

### 4.2 Extended Ranks & Prestige — [`src/lib/arcade-profile.ts`](../src/lib/arcade-profile.ts)

12 rank tiers (`NOVATO` `0`, `RETADOR` `150`, `LUCHADOR` `450`, `MAESTRO` `900`, `GRAN MAESTRO` `1,500`, `LEYENDA` `2,000`, `TITÁN` `3,500`, `SEÑOR DEL ARCADE` `5,500`, `INMORTAL` `8,500`, `MITO VIVIENTE` `13,000`, `DEIDAD 1CC` `19,000`, `PERRO CALVO SUPREMO` `25,000`) plus **infinite Prestige** (`+1` every `5,000` pts above `25,000` via `getArcadePrestigeLevel()`).

### 4.3 Mecha Clans (`voxel-bot`) — [`src/lib/clans.ts`](../src/lib/clans.ts)

- Avatar URL: `https://api.dicebear.com/11.x/voxel-bot/svg?seed=<seed>&size=<size>`.
- Chassis tiers: `MK-I` (`0`), `MK-II` (`5,000`), `MK-III` (`20,000`), `MK-IV` (`50,000`), `MK-V` (`150,000`).
- Unique `[TAG]`: `^[A-Z0-9]{2,4}$`. Max `50` members per clan.

### 4.4 Markdown Wiki — [`src/lib/wiki-markdown.ts`](../src/lib/wiki-markdown.ts) & [`src/lib/wiki-content.ts`](../src/lib/wiki-content.ts)

- **21 bilingual articles** (`content/wiki/es/*.md` and `content/wiki/en/*.md`, **42 files**).
- Build-time parser supporting YAML frontmatter, GFM tables, fenced code blocks, callouts (`NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`), recursive inline formatting (nested ``**`code`**``), anchor slugification, and sticky `IntersectionObserver` scroll-spy TOC.
- Authoring guide: [`docs/WIKI_AUTHORING.md`](WIKI_AUTHORING.md).

### 4.5 Realtime Notifications Stability Fix

In [`src/components/notifications/live-notification-bell.tsx`](../src/components/notifications/live-notification-bell.tsx), `Navbar` mounts two DOM instances simultaneously (desktop `hidden sm:flex` and mobile `flex md:hidden`). Each instance **must** use a unique Supabase Realtime channel topic via `React.useId()` (`notifications:${userId}:${instanceId}`) plus defensive `try/catch` with `recordNonFatal()` so duplicate mounts never trigger `cannot add postgres_changes callbacks after subscribe()`.

### 4.6 PWA Shortcuts ([`public/site.webmanifest`](../public/site.webmanifest))

- `Ruleta Arcade` → `/?roulette=1` (auto-opens `RouletteNavTrigger` modal)
- `Pulso del Arcade` → `/es/pulse/`
- `Juego de la Semana` → `/es/rankings/?tab=gotw`

---

## 5. Secrets, Environment Variables & Automation

### 5.1 Client Build-Time (`NEXT_PUBLIC_*`)
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `NEXT_PUBLIC_GA_MEASUREMENT_ID`

### 5.2 Server-Only Secrets (Cloudflare Pages & GitHub Actions)
- `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `DONATION_ADMIN_EMAIL`
- `DISCORD_BUG_WEBHOOK_URL`, `DISCORD_CONTACT_WEBHOOK_URL`
- **Community webhooks (English-only posting rule, see [`docs/DISCORD_WEBHOOKS.md`](DISCORD_WEBHOOKS.md)):**
  - `DISCORD_GOTW_WEBHOOK_URL` (`#🏅game-of-the-week`)
  - `DISCORD_BOUNTIES_WEBHOOK_URL` (`#🎯community-bounties`)
  - `DISCORD_GUILDS_WEBHOOK_URL` (`#🤖guilds`)
  - `DISCORD_MILESTONES_WEBHOOK_URL` (`#🍿milestones`)
  - `DISCORD_MODERATION_WEBHOOK_URL` (`#⛔moderation`)

### 5.3 GitHub Actions Workflows (`.github/workflows/`)
- `quality.yml` — lint, tests, build
- `deploy.yml` & `release.yml` — Cloudflare Pages deploy / versioned releases
- `build-wasm.yml` — FBNeo WASM build
- `donations-watcher.yml` — crypto donation watcher
- `security.yml` — dependency/security scans
- `gotw-rollover.yml` — Monday `00:00 UTC` cron invoking `rollover_gotw_week` RPC and posting English embed to `#🏅game-of-the-week`

---

## 6. Known Follow-Up Wiring (Deferred / Optional)

See [`docs/ROADMAP_AND_DECISIONS.md`](ROADMAP_AND_DECISIONS.md) for the 11 intentionally deferred/discarded items (Netplay `/rooms` nav link, tournaments, per-game goals, RAM micro-achievements, seasons, CRT shaders, Caravan Mode, UI SFX).

Optional incremental enhancements for future iterations:
1. Mount `PostMatchSummaryModal` directly inside `LiveGamePlayerModal` exit flow.
2. Add `?tab=gotw` and `?tab=bounties` views inside `RankingsView` + `GotwBanner` on Home.
3. Add `settle_matching_bounties` & `expire_overdue_bounties` cron jobs and `rename_clan_or_tag` / `auto_succeed_inactive_leaders` RPCs.
4. Wire `functions/_lib/u-handler.ts`, `replays-handler.ts`, and a new `clan-handler.ts` to inject `/api/og?...` into social `<meta>` tags.
5. Add `joinArcadePresence()` call inside `LiveGamePlayerModal` and `show_live_presence` toggle in `/profile`.
6. Apply equipped `user_cosmetics` CSS tokens to `/u/[username]` public profiles and display `[TAG]` next to usernames in leaderboards.

---

## 7. Operational Runbook

```bash
# Quality gate
npm run lint && npm test && npm run build && npm run audit:bundle

# Deploy static export + Functions to Cloudflare Pages
npx wrangler pages deploy out --project-name=balddog-main-webpage --branch=main

# Reload Supabase PostgREST schema cache after migrations
supabase db query --remote --yes "NOTIFY pgrst, 'reload schema';"

# Verify ledger conservation (requires service_role)
# SELECT public.verify_ledger_invariants();
```

### Related Documentation Index
- [ROADMAP_AND_DECISIONS.md](ROADMAP_AND_DECISIONS.md)
- [ARCADE_POINTS_ECONOMY.md](ARCADE_POINTS_ECONOMY.md)
- [DISCORD_WEBHOOKS.md](DISCORD_WEBHOOKS.md)
- [WIKI_AUTHORING.md](WIKI_AUTHORING.md)
- [CATALOG_CURATION.md](CATALOG_CURATION.md)
- [GOTW_AND_BOUNTIES.md](GOTW_AND_BOUNTIES.md)
- [CLANS_MECHA.md](CLANS_MECHA.md)
- [PULSE_AND_SOCIAL.md](PULSE_AND_SOCIAL.md)
- [OG_AND_WEBHOOKS.md](OG_AND_WEBHOOKS.md)
- [PERFORMANCE_OPTIMIZATION.md](PERFORMANCE_OPTIMIZATION.md)
- [ANALYTICS_AND_MAINTENANCE.md](ANALYTICS_AND_MAINTENANCE.md)
- [SEO_AND_SEARCH_CONSOLE.md](SEO_AND_SEARCH_CONSOLE.md)
