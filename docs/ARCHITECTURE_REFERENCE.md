# Architecture & Configuration Reference — bald.dog ARCADE

> **Baseline:** `v0.8.1` + Full Closure (`main` @ `da9c621`) · **Last updated:** 2026-12-26  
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
| **Frontend framework** | Next.js `16.4.6` (App Router, Turbopack, `output: "export"`) | Static export into `out/` (**419 generated routes**, 416 HTML pages) |
| **UI / Styling** | React `19.3.1`, Tailwind CSS v4, `Space Grotesk`, `Inter`, `JetBrains Mono` | Design rules in [`AGENTS.md`](../AGENTS.md) & [`docs/LAYOUT_AND_DESIGN.md`](LAYOUT_AND_DESIGN.md) |
| **Icons** | `lucide-react` + offline subset `@iconify/react` | 28 curated `game-icons` in [`src/lib/game-icons-data.ts`](../src/lib/game-icons-data.ts) (`~44 KB` raw) |
| **Hosting & Edge** | Cloudflare Pages (Direct Upload) + Pages Functions | Project: `balddog-main-webpage` · Domain: `https://bald.dog` |
| **Database & Realtime** | Supabase Postgres 17 + RLS + Realtime + Auth + Storage | Project: `bd-android` (`ypsienauihfrzesknwvt`, `us-west-2`) |
| **Emulation & Replays** | FBNeo WASM (`public/wasm/fbneo.wasm.gz`), `fzstd` + gzip | Formats: `.bsv.zst` and `.bsv.gz` |
| **Analytics** | Deferred GA4 (`G-9FEJSY8QNF`) + Cloudflare Web Analytics | No Firebase (completely removed) |
| **Web3 (isolated)** | `wagmi`, `viem`, `@tanstack/react-query` | Loaded only inside `SupporterTab` |
| **Tests** | Node 25 native test runner (`node --no-warnings --test src/**/*.test.ts`) | **145/145 passing** + edge unit tests (`functions/_lib/*.test.ts`) |
| **Component Lab** | Storybook `11.1.0` (`@storybook/nextjs-vite`) | `src/stories/{ui,cards,lab,fixtures}/` |

---

## 2. Routing Architecture

### 2.1 Static App Router Pages (`src/app/`)

| Route | Type | Notes |
|---|---|---|
| `/` | Static | Locale redirect (`es` / `en`) |
| `/[locale]/` | SSG (`es`, `en`) | Home: `Navbar` (with `NavbarPointsBadge` + `LiveNotificationBell`), `Hero` (random game CTA), `GotwBanner`, live `ArcadePulseBento` (with scope switching & presence), `GameRankings`, `LatestReplays`, `MobileWebSection`, `Philosophy`, `Footer` |
| `/[locale]/games/` | SSG | Lean catalog (`CatalogGameSummary`) with **Curated Collections** strip and batch `Difficulty1ccBadge` on `GameCard` |
| `/[locale]/games/[slug]/` | SSG | Full game detail + `Difficulty1ccBadge` + `SaveToCollectionButton` + active `BountyCard` list + lazy `CreateBountyModal`/`FundBountyModal` + `GameReviewsSection` (4-category reviews, play-gate, helpful votes, author avatars, report) |
| `/[locale]/gotw/` | SSG | Dedicated **Game of the Week** page (`GotwTab`: `GotwBanner`, weekly Top 10 leaderboard, projected medals, enriched 4-candidate voting cards with covers, `slot_kind` badges, vote `%` bars) |
| `/[locale]/bounties/` | SSG | Dedicated **Community Bounties** board (`BountiesTab`: real contributor counts, `active`/`settled`/`expired` filter tabs, `FundBountyModal`) |
| `/[locale]/rankings/` & `/rankings/[tab]/` | SSG | Global (with `[TAG]`), game, replays, and platform stats rankings + active `GotwBanner` |
| `/[locale]/pulse/` | SSG | Dedicated live **Arcade Pulse** Bento Grid (`PulseLiveView` subscribed to `arcade:presence`) |
| `/[locale]/clans/` | SSG | **Mecha Clans** directory + **Found Clan (`100 AP`)** modal with live `voxel-bot` |
| `/[locale]/clan/[slug]/` | Shell `_` | Dynamic SPA fallback via `functions/_lib/clan-handler.ts` (edge `/api/og?type=clan` PNG injection) + full member roster (`0/50`) & leader/officer management panel |
| `/[locale]/collections/` | SSG | Official (seeded, 6 items each) & community curated collections + detail/editor modal (`?collection=<slug>`) |
| `/[locale]/profile/` | SSG | Account, **`Arcade Points`** ledger, **`Missions`** (+ `StreakBadge`, shield purchase, red-dot indicator for unclaimed rewards), **`Cosmetics`**, scores, history, social (**`FriendsOnlinePanel`** mutual follows + live presence), supporter |
| `/[locale]/u/[username]/` | Shell `_` | Public profile with edge OG injection, `get_public_profile_extras` (equipped cosmetics, `--profile-accent`, clan `[TAG]`, `StreakBadge`, extended badges: `streak`, `gotw_*`, `bounty_hunter`) |
| `/[locale]/replays/[id]/` | Shell `_` | Replay player + `ReplayReactionsBar` + `ReplayCommentsSection` (author avatar, `@MM:SS` clickable seek callback `onSeekFrame`, report) |
| `/[locale]/rooms/` & `/room/[id]/` | SSG / Shell `_` | **Hidden from Navbar** by ADR (internal Netplay QA only) |
| `/[locale]/wiki/` | SSG | Markdown Docs Center (`WikiHub` with lightweight search index) |
| `/[locale]/wiki/[slug]/` | SSG (42 pages) | 3-column Markdown Docs layout (`WikiDocsShell` + sticky scroll-spy right TOC). Legacy `src/data/wiki.ts` and `src/components/wiki-browser.tsx` removed. |
| `/auth/callback/` | Static | OAuth / magic link callback |
| `/robots.txt` & `/sitemap.xml` | Static | Bilingual sitemap |

### 2.2 Cloudflare Pages Functions (`functions/`)

| File | Purpose |
|---|---|
| `functions/_middleware.ts` | Locale negotiation (`Accept-Language`) and legacy unlocalized redirects |
| `functions/api/auth/verify-captcha.ts` | Cloudflare Turnstile server-side verification |
| `functions/api/auth/welcome-email.ts` | Welcome email sender (Resend) |
| `functions/api/bug-report.ts` | Bug report → Discord forum webhook (`DISCORD_BUG_WEBHOOK_URL`) |
| `functions/api/contact.ts` | Contact form → Discord forum webhook (`DISCORD_CONTACT_WEBHOOK_URL`) |
| `functions/api/community-event.ts` | **JWT-verified** (`${SUPABASE_URL}/auth/v1/user`) dispatcher for English Discord community embeds (`bounty_created`, `bounty_settled`, `clan_created`, `clan_tier_up`, `milestone_rank`, `milestone_streak`, `content_reported`) with color map per channel |
| `functions/api/wallets/link.ts` | SIWE wallet linking for Supporter badge |
| `functions/api/og.ts` | Dynamic **`image/png`** Edge OG card endpoint (`Cache-Control: public, max-age=3600, s-maxage=86400`, fallback redirect to `/images/og-default.png`) |
| `functions/_lib/og-png.ts` | Zero-dependency pure-JS RFC 2083 PNG encoder (CRC32 + Adler32 zlib store blocks, `600×315` RGB, magic header `89 50 4E 47 0D 0A 1A 0A`) |
| `functions/_lib/clan-handler.ts` | Edge OG handler for `/clan/[slug]` injecting `/api/og?type=clan&title=...` |
| `functions/_lib/u-handler.ts`, `replays-handler.ts`, `spa-fallback.ts`, `supabase-rest.ts`, `turnstile.ts`, `email.ts`, `env.ts`, `og-meta.ts`, `locale.ts` | Edge helper utilities |
| `functions/_lib/discord-webhooks.ts` | Multi-channel webhook helper (`allowed_mentions: { parse: [] }`, embed truncation, URL prefix validation) |

---

## 3. Supabase Database Schema & Migrations (`supabase/migrations/`)

All **17 migrations** below are applied to production (`bd-android` / `ypsienauihfrzesknwvt`) with `NOTIFY pgrst, 'reload schema';`.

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
| `20261226125500_business_logic_rpcs_core.sql` | RPCs: `record_weekly_activity`, `record_my_weekly_activity`, `claim_mission_reward` (`120 AP/UTC day` cap), `unlock_cosmetic`, `equip_cosmetic`. Trigger: `trg_high_scores_arcade_rewards` on `public.high_scores` |
| `20261226130500_business_logic_rpcs_community.sql` | RPCs: `rollover_gotw_week`, `create_bounty` (min `50 AP`), `fund_bounty` (min `10 AP`), `create_clan` (`100 AP`), `update_clan_mecha` (free), `join_or_request_clan`, `leave_clan`, `upsert_game_review`, `create_extra_collection` (`60 AP` after 1st free list), `get_arcade_pulse` |
| `20261226133000_closure_backend_rpcs.sql` | RPCs: `settle_matching_bounties`, `expire_overdue_bounties`, `rename_clan_or_tag` (`75 AP`), `review_clan_request`, `kick_clan_member`, `transfer_clan_leadership`, `auto_succeed_inactive_leaders`, `get_game_1cc_difficulty`, `get_my_mission_progress`, `get_public_profile_extras`, upgraded `get_arcade_pulse` (with `global` / `following` / `clan` scopes + `gotw_active` + `recent_1cc`) |
| `20261226140000_gotw_fixes_and_leaderboard.sql` | Rewrote `rollover_gotw_week()` (`1 popular + 1 underplayed + 2 random` excluding last 8 weeks, scores strictly scoped to week window, inserts `notifications`, returns rich webhook JSON payload); created `get_gotw_weekly_leaderboard(p_week_id, p_limit)` with `clan_tag` & `projected_medal`; updated active `2026-W52` candidate `slot_kind` values |
| `20261226141000_catalog_difficulty_batch.sql` | Created `get_games_1cc_difficulty_batch(p_game_ids uuid[])` for zero-N+1 catalog difficulty scoring |
| `20261226141500_seed_official_collection_items.sql` | Seeded **6 real games** into each of the 3 official collections (`1cc-para-empezar`, `clasicos-neogeo`, `joyas-pgm`) |
| `20261226142000_reviews_play_gate_and_votes.sql` | Updated `upsert_game_review()` with `PLAY_REQUIRED` gate (`high_scores` or `match_history` `participant_ids`); created `toggle_game_review_helpful(p_review_id)` syncing `game_review_votes` & `helpful_count` |
| `20261226143000_mission_events_and_referral_rewards.sql` | Created `user_mission_events` table (`UNIQUE(user_id, event_type, event_day)`), `record_mission_event(p_event_type, p_meta)` (`share_link`, `roulette_spin`, `play_session_3min`); rewrote `get_my_mission_progress()` eliminating hardcoded `1`s and checking `match_history.duration_seconds >= 180` |

### 3.1 Key RPC Access Matrix

| Access Role | RPCs |
|---|---|
| `service_role` only | `ledger_mint_points`, `ledger_burn_points`, `verify_ledger_invariants`, `rollover_gotw_week`, `auto_succeed_inactive_leaders` |
| `authenticated` | `ledger_get_my_history`, `ledger_trace_lifecycle`, `purchase_streak_freeze`, `record_my_weekly_activity`, `claim_mission_reward`, `record_mission_event`, `get_my_mission_progress`, `unlock_cosmetic`, `equip_cosmetic`, `report_content`, `cast_gotw_vote`, `create_bounty`, `fund_bounty`, `settle_matching_bounties`, `create_clan`, `update_clan_mecha`, `rename_clan_or_tag`, `join_or_request_clan`, `leave_clan`, `review_clan_request`, `kick_clan_member`, `transfer_clan_leadership`, `upsert_game_review`, `toggle_game_review_helpful`, `create_extra_collection` |
| `anon` & `authenticated` | `get_public_user_streak`, `record_referral_visit`, `get_arcade_pulse`, `get_gotw_weekly_leaderboard`, `get_public_profile_extras`, `get_game_1cc_difficulty`, `get_games_1cc_difficulty_batch` |

> **Important DB schema notes:**
> - Follower relation table is **`public.user_follows`** (`follower_id`, `following_id`), **not** `public.follows`.
> - Play session history table is **`public.match_history`** (`game_id`, `participant_ids uuid[]`, `duration_seconds`, `ended_at`).
> - `high_scores` timestamps are `achieved_at` and `updated_at`.
> - Supabase CLI v3.5.0 remote commands use `--remote --yes -f <file>` (mutations) and `--remote --read-only` (reads); `--linked` is deprecated.

---

## 4. Client Libraries & Domain Configuration

### 4.1 Core Expansion Helpers (`src/lib/`)

| Module | Responsibility |
|---|---|
| `src/lib/economy-config.ts` | Canonical `AP` emissions, burn sinks, bounty 95%/5% split (`computeBountySettlement`) |
| `src/lib/arcade-profile.ts` | 12 rank tiers (`NOVATO` `0` → `PERRO CALVO SUPREMO` `25,000`) + infinite Prestige (`+1` per `5,000` pts) + `computeArcadeBadges(profile, extras)` emitting `king`, `podium`, `1cc_master`, `verified_replay`, `veteran`, `netplay`, `streak`, `gotw_gold/silver/bronze/participant`, `bounty_hunter` |
| `src/lib/gotw.ts` | `getGotwRewardForRank`, `getNextMondayUtc`, `formatGotwCountdown`, `computeGotwVoteShare`, `getProjectedGotwMedal`, cached `getActiveGotwWeek` (60s TTL) |
| `src/lib/presence.ts` | Shared `arcade:presence` channel, `normalizePresenceState`, `joinArcadePresence` (privacy-gated), module-level **singleton hub** `subscribeArcadePresence` (prevents duplicate listener crashes) |
| `src/hooks/use-arcade-presence.ts` | React hook returning `{ livePlayers, liveCount, isConnected }` |
| `src/lib/clan-tags.ts` | Batch `fetchClanTagsForUsers(supabase, userIds)` preventing N+1 queries |
| `src/lib/clans.ts` | DiceBear `voxel-bot` URL helper, `formatClanTag`, chassis tiers (`MK-I`–`MK-V`) |
| `src/lib/mission-events.ts` | Fire-and-forget `trackMissionEvent("share_link" \| "roulette_spin" \| "play_session_3min")` |
| `src/lib/community-events.ts` | Fire-and-forget `dispatchCommunityEvent()` posting JWT-authenticated payloads to `/api/community-event` |
| `src/lib/share-card-png.ts` | Browser Canvas 1200×630 PNG generator (`downloadShareCardPng({ kicker, title, subtitle, metric, accentColor, filename })`) |
| `src/lib/wiki-markdown.ts` & `src/lib/wiki-content.ts` | Build-time Markdown parser & loader for 21 bilingual articles in `content/wiki/{es,en}/*.md` |

### 4.2 Realtime Subscription Safety Pattern

Components mounted in **both** desktop and mobile branches of `Navbar` (e.g., `LiveNotificationBell` and `NavbarPointsBadge`) **must** namespace their Supabase Realtime channel topic with `React.useId()` (`notifications:${userId}:${instanceId}`, `point_balances:${userId}:${instanceId}`) and wrap `.on(...).subscribe()` in `try/catch` with `recordNonFatal()`. Observer-only Presence channels use the module-level singleton hub in `src/lib/presence.ts`.

### 4.3 Post-Match Telemetry (`LiveGamePlayerModal`)

Before submitting a run, `LiveGamePlayerModal` snapshots the player's `user_point_balances.available_balance` and current rank/best in `get_game_leaderboard_v2`. After `triggerReplayExportAndSubmit()` and `flushPlaySessionTelemetry()`, it records weekly activity (`>= 120s`), fires `trackMissionEvent("play_session_3min")` (`>= 180s`), re-reads balance and leaderboard to populate real `previousBest`, `previousRank`, `newRank`, `closestRival` (including `rank`), and `apEarned`, and wires `onShare` to `downloadShareCardPng()` + `trackMissionEvent("share_link")`.

### 4.4 Arcade Points (`AP`) Economy Summary

- **Currency:** `Arcade Points` (`AP`), genesis balance `0`, never expires, separate from `global_points`.
- **Emissions:** Verified 1CC (`100/65/40/25 AP`), daily/weekly missions (`10–40 AP`, soft cap **`120 AP / UTC day`**), viral share (`+10 AP` immediate + `+25 AP` unique visitor), ISO weekly streak (`20/35/60/80/100 AP` + free shield every 4 weeks, max 2), GOTW (`300/175/100/25 AP`).
- **Burn sinks:** Found Clan `100 AP`, Rename Clan/TAG `75 AP`, Streak Freeze `80 AP`, Extra public Collection `60 AP`, Bounty fee `5%` (95% floor to winner), Cosmetics `50–400 AP`.

### 4.5 PWA Shortcuts ([`public/site.webmanifest`](../public/site.webmanifest))

- `Ruleta Arcade` → `/?roulette=1` (auto-opens `RouletteNavTrigger` modal & tracks `roulette_spin`)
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

## 6. Deferred / Discarded Items

See [`docs/ROADMAP_AND_DECISIONS.md`](ROADMAP_AND_DECISIONS.md) for the intentionally deferred/discarded items (Netplay `/rooms` nav link, tournaments, per-game goals, seasons, player-authored 1CC mini-guides, RAM micro-achievements, Netplay spectator mode, WebM/MP4 clip exporter, CRT shaders, Caravan Mode, UI SFX).

---

## 7. Operational Runbook

```bash
# Quality gate
npm run lint && npm test && npm run build && npm run audit:bundle

# Deploy static export + Functions to Cloudflare Pages
npx wrangler pages deploy out --project-name=balddog-main-webpage --branch=main

# Apply a Supabase migration (CLI v3.5+)
supabase db query --remote --yes -f supabase/migrations/<file>.sql

# Reload PostgREST schema cache
supabase db query --remote --yes "NOTIFY pgrst, 'reload schema';"

# Verify /api/og returns real PNG
curl -sD - -o /dev/null "https://bald.dog/api/og?type=record&title=TEST" | grep -iE "^HTTP/|content-type:"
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
