# Architecture & Configuration Reference — bald.dog ARCADE

> **Baseline:** `v0.9.0` (`main` @ `5384609`, annotated tag `v0.9.0`) · **Last updated:** 2026-12-26  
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
| **Tests** | Node 25 native test runner (`node --no-warnings --test src/**/*.test.ts`) | **220/220 passing** (60 suites, incl. `sql-contracts.test.ts`, `avatar-preload-guard.test.ts`, `referral-hash.test.ts`, `community-event-templates.test.ts`, `post-match-utils.test.ts`, `bounties-filter.test.ts`, `share-url.test.ts`, `reviews-utils.test.ts`, `rivalry-utils.test.ts`, `og-privacy.test.ts`, `cosmetics-styles.test.ts`) |
| **Component Lab** | Storybook `11.1.0` (`@storybook/nextjs-vite`) | `src/stories/{ui,cards,lab,fixtures}/` |

---

## 2. Routing Architecture

### 2.1 Static App Router Pages (`src/app/`)

| Route | Type | Notes |
|---|---|---|
| `/` | Static | Locale redirect (`es` / `en`) |
| `/[locale]/` | SSG (`es`, `en`) | Home: `Navbar` (desktop actions aligned to `hidden md:flex` matching `<nav>`, zero `sm–md` duplication; `NavbarPointsBadge` + `LiveNotificationBell`), `Hero` (random game CTA), `GotwBanner`, live `ArcadePulseBento` (game icons/covers, unified `recent_medals`, `recent_ranks`, `recent_plays`, `recent_downloads` via `last_downloaded_at`, scoped `livePlayers`), `GameRankings`, `LatestReplays` (with batch clan `[TAG]`), `MobileWebSection`, `Philosophy`, `Footer` |
| `/[locale]/games/` | SSG | Lean catalog (`CatalogGameSummary`) with **Curated Collections** strip, batch `Difficulty1ccBadge` on `GameCard` (unified formula with detail page), and URL-synced `?difficulty=` filter & `?sort=difficulty_asc\|difficulty_desc` |
| `/[locale]/games/[slug]/` | SSG | Full game detail + explicit **Share (`?ref=`)** button + `Difficulty1ccBadge` + `SaveToCollectionButton` + active `BountyCard` list + lazy `CreateBountyModal`/`FundBountyModal` + `GameReviewsSection` (4-category community average header + per-review 1–5 pills, play-gate, pre-filled edit form for existing user review, 2-click owner delete via `delete_my_game_review`, persistent helpful votes via RLS `SELECT` policy, PostgREST `profiles` FK embed, report) |
| `/[locale]/gotw/` | SSG | Dedicated **Game of the Week** page (`GotwTab`: `GotwBanner`, weekly Top 10 leaderboard, projected medals, enriched 4-candidate voting cards with covers, `slot_kind` badges, vote `%` bars, **Past GOTW Podiums / Hall of Fame** via `get_gotw_history()`) |
| `/[locale]/bounties/` | SSG | Dedicated **Community Bounties** board (`BountiesTab`: real contributor counts, `active`/`settled`/`expired`/**`mine` ("My Bounties")** filter tabs, `FundBountyModal`) |
| `/[locale]/rankings/` & `/rankings/[tab]/` | SSG | Global (with `[TAG]`), game, replays (`ReplaysTab` with batch clan `[TAG]` on `ReplayCard`), and platform stats rankings + active `GotwBanner` |
| `/[locale]/pulse/` | SSG | Dedicated live **Arcade Pulse** Bento Grid (`PulseLiveView` subscribed to `arcade:presence`, full `p_scope` filtering + `recent_ranks`, dedicated `/api/og?type=pulse` card) |
| `/[locale]/clans/` | SSG | **Mecha Clans** directory (client-side search by name/`[TAG]`/mecha + `join_policy` filter pills `All`/`Open`/`Approval`, hidden when empty) + **Found Clan (`100 AP`)** modal with live `voxel-bot` |
| `/[locale]/clan/[slug]/` | Shell `_` | Dynamic SPA fallback via `functions/_lib/clan-handler.ts` (edge `/api/og?type=clan` PNG injection) + Mecha PNG card + `join_policy` badge (`Open` / `Approval required`) + differentiated `handleJoin()` feedback + `CLAN_FULL` disabled button at `50/50` + full member roster (`0/50`, atomic trigger `trg_clan_members_max_50`) sorted by **`contributed_power DESC`** + 2-click **Disband Clan** for solo leaders (`1/50`) + live **Voxel-Bot seed editor** & leader/officer panel |
| `/[locale]/collections/` | SSG | Official (seeded, 6 items each) & community curated collections + dedicated `/api/og?type=collections` card + filter tabs (`All`/`Official`/`Community`/`My lists`, loads owner's private lists) + detail/editor modal (`?collection=<slug>`) with inline **Edit** (including `is_public` toggle), `↑`/`↓` item reordering (`collection_items.position` swap), & 2-click **Delete** for owners of non-official collections (`update_my_collection`, `delete_my_collection`) |
| `/[locale]/profile/` | SSG | Account (live **equipped cosmetics header** reflecting all 4 slots via `onCosmeticChanged`, `MyMedalsStrip` summary + link to `/u/[username]`), **`Arcade Points`** ledger (`ledger_trace_lifecycle` balanced double-entry table with `Δ = 0` check, Copy JSON & JSON/CSV export), **`Missions`** (+ `StreakBadge`, shield purchase, personal `?ref=` referral card & conversion stats, red-dot indicator), **`Cosmetics`** (4 slots incl. 4 banners, live `profile_theme` accent color swatches, slot filters, remove/unequip), scores, history, social (**`FriendsOnlinePanel`**), supporter |
| `/[locale]/u/[username]/` | Shell `_` | Public profile with privacy-safe edge `/api/og?type=milestone` PNG injection, `get_public_profile_extras` (visual avatar frame, cover banner, desktop & mobile `profileTitle`, active `var(--profile-accent)` across hero/title/`ArcadeRankProgress`, clan `[TAG]`, `StreakBadge`, extended badges, Iconify **GOTW Medals** showcase, Iconify **Bounty Hunter Trophies** showcase, **`HeadToHeadRivalryCard`** vs signed-in viewer, **public collections**, always-visible **PNG Card** button & `?ref=` share button) |
| `/[locale]/replays/[id]/` | Shell `_` | Replay player (with deterministic silent turbo **`seekRequest`**) + `ReplayReactionsBar` (also embedded `compact` inside `ReplayPlayerModal` with CTA to `/replays/[id]`) + `ReplayCommentsSection` (author avatar, clickable `@MM:SS` seek into `ReplayPlayer`, report) |
| `/[locale]/rooms/` & `/room/[id]/` | SSG / Shell `_` | **Hidden from Navbar** by ADR (internal Netplay QA only) |
| `/[locale]/wiki/` | SSG | Markdown Docs Center (`WikiHub` with lightweight search index) |
| `/[locale]/wiki/[slug]/` | SSG (42 pages) | 3-column Markdown Docs layout (`WikiDocsShell` + sticky scroll-spy right TOC). Legacy `src/data/wiki.ts` and `src/components/wiki-browser.tsx` removed. |
| `/auth/callback/` | Static | OAuth / magic link callback |
| `/robots.txt` & `/sitemap.xml` | Static | Bilingual sitemap |

### 2.2 Cloudflare Pages Functions (`functions/`)

| File | Purpose |
|---|---|
| `functions/_middleware.ts` | Locale negotiation (`Accept-Language`) and legacy unlocalized redirects (`games`, `rankings`, `rooms`, `wiki`, `pulse`, `gotw`, `clans`, `collections`, `bounties`) |
| `functions/api/auth/verify-captcha.ts` | Cloudflare Turnstile server-side verification |
| `functions/api/auth/welcome-email.ts` | Welcome email sender (Resend) |
| `functions/api/bug-report.ts` | Bug report → Discord forum webhook (`DISCORD_BUG_WEBHOOK_URL`) |
| `functions/api/contact.ts` | Contact form → Discord forum webhook (`DISCORD_CONTACT_WEBHOOK_URL`) |
| `functions/api/community-event.ts` | **JWT-verified** (`getSupabasePublicConfig(context.env)` → `${supabaseUrl}/auth/v1/user`, `500` if unconfigured vs `401` if invalid) dispatcher for English Discord community embeds (`bounty_created`, `bounty_settled`, `clan_created`, `clan_tier_up`, `milestone_rank`, `milestone_streak`, `content_reported`) with **per-user rate limiting (`6 events / 5 min`, HTTP `429`)**, mention stripping, URL restriction (`https://bald.dog/...`), and `buildCommunityEventEmbed()` |
| `functions/api/referral-visit.ts` | **Server-side referral visit tracker** (`POST`): validates referrer & relative path, derives `SHA-256(CF-Connecting-IP + User-Agent + UTC day + salt)` via `functions/_lib/referral-hash.ts`, and calls `public.record_referral_visit()` using `SUPABASE_SERVICE_ROLE_KEY` |
| `functions/api/wallets/link.ts` | SIWE wallet linking for Supporter badge |
| `functions/api/og.ts` | Dynamic **`image/png`** Edge OG card endpoint (`TYPE_META`: `record`, `bounty`, `clan`, `gotw`, `milestone`, `pulse`, `collections`; `Cache-Control: public, max-age=3600, s-maxage=86400`, fallback redirect to `/images/og-default.png`) |
| `functions/_lib/og-png.ts` | Zero-dependency pure-JS RFC 2083 PNG encoder with embedded **`5×7` arcade bitmap font** (`kicker`, `title`, `subtitle`, `metric`, `tag`; `600×315` RGB, magic header `89 50 4E 47 0D 0A 1A 0A`) |
| `functions/_lib/clan-handler.ts` | Edge OG handler for `/clan/[slug]` injecting `/api/og?type=clan&title=...` |
| `functions/_lib/u-handler.ts`, `replays-handler.ts` | Edge OG handlers for `/u/[username]` (`type=milestone`; `buildProfileOgPayload` redacts `bio`, `global_points`, and `total_1cc` when `profile.is_private === true`) and `/replays/[id]` (`type=record`) injecting `/api/og` PNG metadata |
| `functions/_lib/og-meta.ts` | Injects OpenGraph/Twitter tags including `og:image:type="image/png"` for `/api/og` & `.png` URLs |
| `functions/_lib/spa-fallback.ts`, `supabase-rest.ts`, `turnstile.ts`, `email.ts`, `env.ts`, `locale.ts` | Edge helper utilities |
| `functions/_lib/discord-webhooks.ts` | Multi-channel webhook helper (`allowed_mentions: { parse: [] }`, embed truncation, URL prefix validation) |

---

## 3. Supabase Database Schema & Migrations (`supabase/migrations/`)

All **61 migrations** below are applied to production (`bd-android` / `ypsienauihfrzesknwvt`) with `NOTIFY pgrst, 'reload schema';`.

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
| `20261226150000_referral_rewards_and_attribution.sql` | Created `user_referrals` table; upgraded `record_referral_visit()` (`+10 AP`/unique visit, cap `5/day`, no self-referral); created `claim_my_referral()` and trigger `trg_high_scores_referral_1cc` (`+25 AP` on referred player's first 1CC) |
| `20261226151000_cosmetics_banners_and_unequip.sql` | Seeded 4 `profile_banner` items + 2 extra `profile_theme` items (13 total across all 4 slots); created `unequip_cosmetic(p_slot)` RPC |
| `20261226152000_clan_advanced_management.sql` | Added `p_join_policy` (`open` \| `approval`) to `create_clan()`; created `update_clan_settings()` and `set_clan_member_role()` (`officer` \| `member`) |
| `20261226160000_clan_leader_activity_and_tier_tracking.sql` | Updated `record_weekly_activity()` & `handle_high_score_rewards_and_notifications()` to refresh `clans.leader_last_active_at = now()`; normalized rank-overtaken href to `/games/<slug>/`; created `get_my_clan_power()` RPC |
| `20261226161000_bounties_anti_self_claim.sql` | Hardened `settle_matching_bounties()` blocking creator self-claim (`creator_id <> p_winner_id`) and self-dethrone (`dethrone_rank1` requires strictly beating another player's prior `#1`); normalized notification hrefs (`/profile?tab=points`, `/bounties/`) |
| `20261226162000_pulse_full_bento_payload.sql` | Upgraded `get_arcade_pulse(p_scope)` to return `recent_medals`, `recent_plays`, `recent_downloads`, `url_icon`, `cover_url`, `clan_tag`, and `avatar_seed` |
| `20261226163000_normalize_notification_hrefs.sql` | Backfilled existing `public.notifications.href` rows to locale-neutral routes and remapped legacy `?tab=bounties`/`?tab=gotw` links |
| `20261226170000_restore_bounty_settlement_in_trigger.sql` | Restored `PERFORM public.settle_matching_bounties(...)` inside `handle_high_score_rewards_and_notifications()` while keeping `clans.leader_last_active_at = now()` refresh (guarded by `src/lib/sql-contracts.test.ts`) |
| `20261226170500_normalize_expire_bounties_href.sql` | Normalized `expire_overdue_bounties()` refund notification `href` to locale-neutral `'/profile?tab=points'` |
| `20261226200000_fix_review_votes_rls.sql` | Added authenticated `SELECT` RLS policy (`user_id = auth.uid()`) on `public.game_review_votes` so active helpful vote state persists across reloads |
| `20261226200500_harden_unlock_cosmetic_milestone.sql` | Added defensive `ELSE RAISE EXCEPTION 'MILESTONE_NOT_REACHED';` guard inside `public.unlock_cosmetic()` |
| `20261226201000_collection_owner_rpcs.sql` | Added `public.update_my_collection(uuid, text, text)` and `public.delete_my_collection(uuid)` guarding `owner_id = auth.uid() AND is_official = false` |
| `20261226202000_games_last_downloaded_at.sql` | Added `public.games.last_downloaded_at` column + backfill from `created_at` + trigger `trg_games_last_downloaded_at` updating timestamp whenever `download_count` increases |
| `20261226202500_upgrade_get_arcade_pulse_scope_and_ranks.sql` | Upgraded `public.get_arcade_pulse(p_scope)`: consistent `p_scope` filtering on `recent_1cc`, `recent_plays`, `recent_medals`, and `recent_ranks`; `UNION ALL` unified medals (`gotw` + `bounty` + `1cc`); `recent_ranks` joined to `public._compute_user_global_stats()`; `recent_downloads` ordered by `last_downloaded_at DESC NULLS LAST` |
| `20261226203000_get_gotw_history_rpc.sql` | Added `public.get_gotw_history(p_limit int DEFAULT 8)` returning closed `gotw_weeks` + Top 3 podium (`gotw_results.reward_ap` + `medal_id`) |
| `20261226210000_fix_weekly_mission_progress.sql` | Fixed `weekly_gotw_entry` (requires vote + active GOTW score/match) and `weekly_three_games` (UNION of `high_scores` + `match_history`) in `get_my_mission_progress()` |
| `20261226210500_harden_claim_mission_reward_server_side.sql` | Hardened `claim_mission_reward()`: ignores client `p_reward_ap`, validates official server-side catalog (`src/lib/missions.ts` parity), UTC period, and real `get_my_mission_progress()` before minting |
| `20261226211000_fix_streak_iso_week_gap.sql` | Added `public.iso_week_monday(text)` and exact ISO-week gap math in `record_weekly_activity()` (1 freeze shield saves exactly 1 missed week) |
| `20261226211500_unify_1cc_difficulty_batch_formula.sql` | Unified `get_games_1cc_difficulty_batch()` formula with `get_game_1cc_difficulty()` (`0.6` telemetry + `0.4` reviews, `NULL` below threshold) |
| `20261226212000_clan_succession_notifications.sql` | Added `auto_succeed_inactive_leaders_detailed()` emitting internal `notifications` to new/previous leaders and structured JSON for `#🤖guilds` |
| `20261226212500_schedule_pg_cron_automation.sql` | Scheduled 4 native `pg_cron` jobs (`balddog-gotw-rollover`, `balddog-bounties-expiry`, `balddog-clan-succession`, `balddog-ledger-audit`) alongside `cleanup-stale-rooms` |
| `20261226213000_expand_cosmetics_catalog.sql` | Expanded `cosmetics_catalog` from 13 → **21 non-pay-to-win items** (*Shmup Specialist*, *Beat 'em Up Master*, *NeoGeo Veteran*, *Fighting Ace*, *NeoGeo MVS*, *Candy Cab*, emerald/crimson CRT themes) |
| `20261226220000_anti_score_stepping_1cc_rewards.sql` | Hardened `handle_high_score_rewards_and_notifications()`: max `1` `mint_1cc` per `(user_id, game_id, UTC day)` + `200 AP/UTC day` global cap (`points_ledger` where `account_type = 'user'`); clan power only increments on actual minted AP |
| `20261226220500_lock_down_record_referral_visit.sql` | Revoked `EXECUTE` on `public.record_referral_visit(text, text, text)` from `PUBLIC`, `anon`, and `authenticated`; granted strictly to `service_role` |
| `20261226221000_restrict_claim_my_referral_new_accounts.sql` | Restricted `public.claim_my_referral()` to accounts created within `<= 7 days` with `0` prior `high_scores` |
| `20261226221500_get_my_global_points_rpc.sql` | Added `public.get_my_global_points()` backed by `_compute_user_global_stats()` for accurate `milestone_rank` detection |
| `20261226222000_fix_report_content_replay_comments_autohide.sql` | Added `replay_comments` auto-hide (`is_hidden = true` at `3` unique reports) in `public.report_content()` |
| `20261226223000_add_profiles_fks_for_postgrest_embeds.sql` | Added validated FKs `user_id → public.profiles(id)` on `game_reviews`, `clan_members`, `clan_join_requests`, and `replay_comments` + `NOTIFY pgrst, 'reload schema'` (eliminates `400 PGRST200`) |
| `20261226230000_revoke_record_weekly_activity.sql` | Revoked direct `EXECUTE` on `public.record_weekly_activity(uuid)` from `PUBLIC`, `anon`, and `authenticated`; granted strictly to `service_role` |
| `20261226230500_harden_record_my_weekly_activity.sql` | Revoked `anon` on `public.record_my_weekly_activity()` and required real weekly `match_history` (`>= 120s`) or `high_scores` activity before recording streak (`ACTIVITY_REQUIRED`) |
| `20261226231000_revoke_auto_succeed_detailed.sql` | Revoked direct `EXECUTE` on `public.auto_succeed_inactive_leaders_detailed()` from `PUBLIC`, `anon`, and `authenticated`; granted strictly to `service_role` |
| `20261226231500_fix_clan_power_idempotent_check.sql` | Fixed `handle_high_score_rewards_and_notifications()` to check `v_mint_res->>'idempotent'` before incrementing clan power (closes score-stepping clan power farming) |
| `20261226232000_restrict_record_mission_event_allowlist.sql` | Removed self-reportable `'play_session_3min'` from `public.record_mission_event()` allowlist (only `'share_link'`, `'roulette_spin'` allowed) |
| `20261226232500_verify_daily_play_3min_from_match_history.sql` | Updated `get_my_mission_progress()` so `daily_play_3min` reads strictly from `public.match_history` (`duration_seconds >= 180`) |
| `20261226233000_enforce_clan_max_50_members.sql` | Added `trg_clan_members_enforce_max_50()` + `BEFORE INSERT` trigger `trg_clan_members_max_50` on `public.clan_members` (`FOR UPDATE` lock → `CLAN_FULL`) |
| `20261226233500_notify_on_clan_request_review.sql` | Updated `public.review_clan_request()` to check `< 50` capacity and emit locale-neutral internal `notifications` on approval or rejection |
| `20261226240000_allow_solo_leader_disband_clan.sql` | Updated `public.leave_clan()` to allow solo clan leader (`1/50`) to disband clan while keeping multi-member leader exit guard (`v_member_count > 1`) |
| `20261226240500_notify_officers_on_clan_join_request.sql` | Updated `public.join_or_request_clan()` to emit internal `clan_join_request` notifications to leader and officers |
| `20261226241000_allow_owner_delete_reviews_and_comments.sql` | Added `public.delete_my_game_review(uuid)` (owner-scoped) and `FOR DELETE` RLS policy on `public.replay_comments` |
| `20261226241500_revoke_ensure_user_point_balance.sql` | Revoked direct `EXECUTE` on `public._ensure_user_point_balance(uuid)` from `PUBLIC`, `anon`, and `authenticated` (`service_role` only) |
| `20261226250000_revoke_cleanup_stale_rooms.sql` | Revoked `EXECUTE` on `public.cleanup_stale_rooms()` from `PUBLIC`, `anon`, and `authenticated` (`service_role` / `pg_cron` only) |
| `20261226250500_revoke_anon_on_authenticated_rpcs.sql` | Defense-in-depth `DO $$` hardening revoking `PUBLIC, anon` and granting `authenticated, service_role` on all ~32 authenticated expansion RPCs |
| `20261226251000_update_my_collection_visibility.sql` | Dropped 3-arg overload and replaced with `public.update_my_collection(uuid, text, text, boolean DEFAULT NULL)` supporting `is_public` toggle |
| `20261226253000_revoke_anon_on_legacy_rpcs.sql` | Revoked `PUBLIC, anon` and granted `authenticated, service_role` on 8 legacy pre-expansion RPCs (`remove_follower` + 7 room/Netplay RPCs) |

### 3.1 Key RPC Access Matrix

| Access Role | RPCs |
|---|---|
| `service_role` only | `_ensure_user_point_balance`, `cleanup_stale_rooms`, `ledger_mint_points`, `ledger_burn_points`, `verify_ledger_invariants`, `rollover_gotw_week`, `expire_overdue_bounties`, `auto_succeed_inactive_leaders`, `auto_succeed_inactive_leaders_detailed`, `settle_matching_bounties`, `record_referral_visit`, `record_weekly_activity` |
| `authenticated` (`anon_exec = false`) | `ledger_get_my_history`, `ledger_trace_lifecycle`, `get_my_global_points`, `purchase_streak_freeze`, `record_my_weekly_activity`, `claim_mission_reward`, `record_mission_event`, `get_my_mission_progress`, `claim_my_referral`, `unlock_cosmetic`, `equip_cosmetic`, `unequip_cosmetic`, `report_content`, `cast_gotw_vote`, `create_bounty`, `fund_bounty`, `create_clan`, `get_my_clan_power`, `update_clan_mecha`, `update_clan_settings`, `set_clan_member_role`, `rename_clan_or_tag`, `join_or_request_clan`, `leave_clan`, `review_clan_request`, `kick_clan_member`, `transfer_clan_leadership`, `upsert_game_review`, `delete_my_game_review`, `toggle_game_review_helpful`, `create_extra_collection`, `update_my_collection`, `delete_my_collection`, `remove_follower`, `ban_room_player`, `create_web_room`, `join_room_by_code`, `post_room_message`, `touch_room_heartbeat`, `update_room_netplay_settings`, `update_room_slot` |
| `anon` & `authenticated` | `get_public_user_streak`, `get_arcade_pulse`, `get_gotw_weekly_leaderboard`, `get_gotw_history`, `get_public_profile_extras`, `get_game_1cc_difficulty`, `get_games_1cc_difficulty_batch` |

> **Important DB schema & PostgREST notes:**
> - Follower relation table is **`public.user_follows`** (`follower_id`, `following_id`), **not** `public.follows`.
> - Play session history table is **`public.match_history`** (`game_id`, `participant_ids uuid[]`, `duration_seconds`, `ended_at`).
> - `high_scores` timestamps are `achieved_at` and `updated_at`.
> - `public.games` has `created_at`, `download_count`, and `last_downloaded_at` (no `updated_at`).
> - `public.points_ledger` uses `account_type = 'user'` for player available balance entries (`delta > 0` for mints).
> - `public.profiles` has **no** `global_points` column; always compute global points via `public._compute_user_global_stats()` (or `public.get_my_global_points()`).
> - `game_reviews`, `clan_members`, `clan_join_requests`, and `replay_comments` all hold explicit FKs `user_id → public.profiles(id)` so PostgREST embeds `profiles(username, avatar_seed)` cleanly.
> - **Supabase browser singleton:** `src/lib/supabase/client.ts` caches on `globalThis.__balddogSupabaseBrowserClient`, and `src/lib/supporters.ts` reuses it in the browser to guarantee zero `Multiple GoTrueClient instances` warnings.
> - `public.gotw_results` uses `reward_ap` (not `ap_awarded`) and `medal_id`.
> - Because `gotw_candidates` creates a second relationship between `gotw_weeks` and `games`, PostgREST queries on `gotw_weeks` **must** disambiguate the embed using **`games!gotw_weeks_active_game_id_fkey(...)`**.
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
| `src/lib/clan-tags.ts` | Batch `fetchClanTagsForUsers(supabase, userIds)` & `fetchClanTagsByUsernames(supabase, usernames)` preventing N+1 queries |
| `src/lib/clans.ts` | DiceBear `voxel-bot` URL helper, `formatClanTag`, chassis tiers (`MK-I`–`MK-V`), `detectClanTierUpgrade(prevPower, nextPower)`, `sanitizeMechaSeed()`, `generateRandomMechaSeed()` |
| `src/lib/bounties-utils.ts` | `isEligibleBountyClaim()` anti-abuse helper & `fetchRecentlySettledBounties()` preventing false Discord `bounty_settled` embeds |
| `src/lib/pulse-utils.ts` | Shared `parseArcadePulsePayload()` & `formatShortDuration()` used by Home and `/pulse/` |
| `src/lib/referrals.ts` | `?ref=` parser, persistent visitor hash, pending referrer storage (`localStorage`) for post-login `claim_my_referral` |
| `src/lib/cosmetics-styles.ts` | `DEFAULT_PROFILE_ACCENT`, `extractThemeAccentColor()`, `resolveProfileAccent()`, `buildProfileAccentBorderStyle()`, `buildProfileAccentTintStyle()`, `resolveAvatarFrameClasses()`, `resolveBannerVisual()` |
| `src/lib/reviews-utils.ts` | Pure 4-category review aggregation (`computeReviewCategoryAverages`, `ratingToPercent`) + unit tests |
| `src/lib/rivalry-utils.ts` | Pure Head-to-Head 1CC comparison engine (`computeHeadToHeadRivalry`) derived from `high_scores` + unit tests |
| `src/lib/notifications-utils.ts` | `localizeNotificationHref(href, locale)` stripping legacy `/es/` or `/en/` prefixes and remapping deprecated tabs + `markNotificationReadById()` for individual `read_at` persistence |
| `src/lib/arcade-points.ts` | Double-entry helpers including `summarizeLedgerTrace()` (computes `sumDelta`, `isBalanced` `Δ = 0`, entry count) |
| `src/lib/sql-contracts.test.ts` | Automated regression guards verifying `settle_matching_bounties` + `leader_last_active_at` in `handle_high_score_rewards_and_notifications()`, anti-self-claim guard in `settle_matching_bounties()`, `"ledger_trace_lifecycle"` in `MyPointsTab`, `SELECT` RLS policy on `game_review_votes`, `ELSE RAISE EXCEPTION 'MILESTONE_NOT_REACHED'` in `unlock_cosmetic`, `is_official = false` in collection owner RPCs, `recent_ranks` + `last_downloaded_at` + `UNION ALL` in `get_arcade_pulse`, and `get_gotw_history` |
| `src/lib/replay-utils.ts` | `parseTimestampToFrame`, `formatFrameToTimestamp`, `clampSeekFrame` for deterministic `@MM:SS` replay seek |
| `src/lib/mission-events.ts` | Fire-and-forget `trackMissionEvent("share_link" \| "roulette_spin")` (`play_session_3min` removed — derived strictly from `match_history`) |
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

- `Ruleta Arcade` → `/?roulette=1` (auto-opens `RouletteNavTrigger` modal with live matching candidate count, guest login prompt on `"Unplayed"`, & tracks `roulette_spin`)
- `Pulso del Arcade` → `/pulse/` (locale-neutral `302` redirect via `functions/_middleware.ts` to `/es/pulse/` or `/en/pulse/`)
- `Juego de la Semana` → `/gotw/` (locale-neutral `302` redirect via `functions/_middleware.ts` to `/es/gotw/` or `/en/gotw/`)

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
- `gotw-rollover.yml` — Monday `00:00 UTC` cron invoking `rollover_gotw_week`, parsing JSON podium/new game with `jq` (skipping if `already_active == true`), and posting English embed to `#🏅game-of-the-week` linking to `/en/gotw/`
- `bounties-expiry.yml` — Daily `02:00 UTC` cron invoking `expire_overdue_bounties`, `auto_succeed_inactive_leaders`, and `verify_ledger_invariants` (alerts `#⛔moderation` **only** if `ok != true`)
- Both cron workflows fall back to `secrets.SUPABASE_URL || secrets.NEXT_PUBLIC_SUPABASE_URL` + `secrets.SUPABASE_SERVICE_ROLE_KEY`. All 7 required secrets are verified present in GitHub Repository Secrets (in parity with Cloudflare Pages), and both workflows passed live `workflow_dispatch` runs on `main` (`gotw-rollover.yml`: `13s`, `bounties-expiry.yml`: `17s` incl. `verify_ledger_invariants()`).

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

## 8. Session Implementation Summary (Rounds 1–9 & Release `v0.9.0`)

This session executed the full 82-phase expansion plus 9 audit-closure rounds and the formal **`v0.9.0`** release, all migrated to Supabase (`bd-android`, **61 migrations**), tested (**220/220**, 60 suites), pushed to `origin/main` with annotated tag `v0.9.0`, and deployed to Cloudflare Pages (`https://bald.dog`):

- **Round 1 (`da9c621`):** GOTW rollover & weekly Top 10 leaderboard, shared `arcade:presence` singleton hub, `FriendsOnlinePanel`, `CreateBountyModal`/`FundBountyModal`, `PublicProfileView` extras, extended `computeArcadeBadges()`, batch `clanTag` helper, `Difficulty1ccBadge` batch on `GameCard`, `ClanDetailView` roster & management, seeded official collections (6 games each) + `SaveToCollectionButton`, reviews play-gate + helpful voting, `user_mission_events`, real post-match telemetry & `onShare`, `ReplayCommentsSection` author + `onSeekFrame`, JWT-verified `/api/community-event`, pure-JS PNG `/api/og`, legacy Wiki files removed.
- **Round 2 (`3d5b5f0`):** Referral AP rewards (`user_referrals`, `+10 AP` visit cap `5/day`, `+25 AP` first-1CC) + `AnalyticsProvider` capture + `MyMissionsTab` referral card; 4 `profile_banner` + 2 `profile_theme` seeds + `unequip_cosmetic` + `cosmetics-styles.ts` (`--profile-accent`) + visual banner/frame/title + slot filters; `extras.collections` on `/u/[username]`; deterministic silent turbo `seekRequest` in `ReplayPlayer` wired from `ReplayDetailView`; `5×7` arcade bitmap font in `functions/_lib/og-png.ts` wired into `u-handler.ts`, `replays-handler.ts`, `clan-handler.ts` (`og:image:type="image/png"`) + PNG card download buttons; rich `gotw-rollover.yml` parsing JSON podium + `/en/gotw/`; `site.webmanifest` GOTW shortcut fixed to `/es/gotw/`; `SUPABASE_URL || NEXT_PUBLIC_SUPABASE_URL` fallback in cron workflows; `create_clan(..., p_join_policy)` + `update_clan_settings` + `set_clan_member_role`; `clanTag` across rankings/replays/game detail; scoped `livePlayers` filtering in Pulse/Home; `MyPointsTab` JSON/CSV export; `StreakBadge` in `MyProfileView`; Storybook stories.
- **Round 3 (`1300f72`):** Restored `PERFORM public.settle_matching_bounties(...)` inside `handle_high_score_rewards_and_notifications()` while keeping `leader_last_active_at` refresh; normalized `expire_overdue_bounties()` href to `'/profile?tab=points'`; added `src/lib/sql-contracts.test.ts`; fixed `MyPointsTab` RPC to `ledger_trace_lifecycle` with error banner, structured double-entry table, `summarizeLedgerTrace()` (`Δ = 0` badge), and Copy JSON; batch `clan_tag` lookup in `ReplaysTab`; `markNotificationReadById()` individual `read_at` persistence in `NotificationBell`/`LiveNotificationBell`; `getSupabasePublicConfig(context.env)` fallback (distinct `500` vs `401`) in `functions/api/community-event.ts`; `MyMedalsStrip` + Storybook story in `MyProfileView`.
- **Round 4 (`3c6c401` · Audit `93054606`, 32 phases):** Added authenticated `SELECT` RLS policy on `game_review_votes`; added defensive `ELSE RAISE EXCEPTION 'MILESTONE_NOT_REACHED'` in `unlock_cosmetic()`; aligned `Navbar` desktop actions to `hidden md:flex` (zero `640–767px` duplication); consumed `var(--profile-accent)` across `PublicProfileView`, `ProfileIdentityHeader`, and `ArcadeRankProgress` + swatches in `MyCosmeticsTab`; added 4-category review aggregation header & per-review 1–5 pills (`reviews-utils.ts`); added `games.last_downloaded_at` trigger + full `p_scope` filtering, `UNION ALL` medals, and `recent_ranks` (via `_compute_user_global_stats()`) in `get_arcade_pulse()` + `ArcadePulseBento`; added `get_gotw_history()`, Past GOTW Podiums in `GotwTab`, and Iconify GOTW Medals showcase in `PublicProfileView`; embedded compact `ReplayReactionsBar` + detail CTA in `ReplayPlayerModal`; added `HeadToHeadRivalryCard` + Storybook story (`rivalry-utils.ts`); added `contributed_power DESC`, `join_policy` badge, and differentiated `handleJoin()` in `ClanDetailView`; added `update_my_collection`/`delete_my_collection` RPCs + inline edit/2-click delete in `CollectionsDirectoryView`; redacted `bio`, `global_points`, and `total_1cc` for private profiles in `functions/_lib/u-handler.ts`; made PWA shortcuts `/pulse/` and `/gotw/` locale-neutral via `functions/_lib/locale.ts`; disambiguated PostgREST FK embed `games!gotw_weeks_active_game_id_fkey(...)` in `GotwTab` and `src/lib/gotw.ts`.
- **Round 5 (`87c5ba6` · Audit `3af154c9`, 32 phases):** Fixed `weekly_gotw_entry` (vote + active GOTW score/match) & `weekly_three_games` (UNION `high_scores` + `match_history`) in `get_my_mission_progress()`; hardened `claim_mission_reward()` server-side (ignores client `p_reward_ap`, enforces catalog/period/progress); added `iso_week_monday()` exact gap math in `record_weekly_activity()`; unified `?ref=<username>` viral sharing (`share-url.ts` + `share-tracking.ts`) across Profiles, Replays, Rankings & new **Share** button in `GameDetailView`; unified `get_games_1cc_difficulty_batch()` formula with `get_game_1cc_difficulty()` + URL-synced `?difficulty=` filter & sort in `CatalogGrid`; added `auto_succeed_inactive_leaders_detailed()` internal notifications & `#🤖guilds` dispatch; scheduled 4 native `pg_cron` jobs (`balddog-gotw-rollover`, `balddog-bounties-expiry`, `balddog-clan-succession`, `balddog-ledger-audit`); added **My Bounties** tab (`bounties-filter.ts`) & Iconify **Bounty Hunter Trophies** showcase; eliminated `Multiple GoTrueClient` warnings (`globalThis` singleton + `src/lib/supporters.ts` reuse); expanded `cosmetics_catalog` to **21 items** (incl. *Shmup Specialist*, *NeoGeo MVS*, *Candy Cab*); added Storybook stories for `GameReviewsSummary` & `CollectionCard`.
- **Round 6 (`8e68d1c` · Audit `d0ff51d5`, 32 phases):** Added anti-score-stepping `1` `mint_1cc`/game/UTC day + `200 AP/UTC day` global cap in `handle_high_score_rewards_and_notifications()`; revoked direct `anon`/`authenticated` `EXECUTE` on `record_referral_visit()` and created server-side `POST /api/referral-visit` (`SHA-256(IP + UA + UTC day + salt)`); restricted `claim_my_referral()` to accounts `<= 7 days` with `0` prior `high_scores`; added `get_my_global_points()` & fixed real `milestone_rank` detection in `LiveGamePlayerModal`; fixed `replay_comments` auto-hide at `3` reports in `report_content()` + immediate refresh; wired `topReplayId` & **Copy link (`?ref=`)** button in `PostMatchSummaryModal`; added immediate `onAuthStateChange(SIGNED_IN)` referral claim in `AnalyticsProvider`; hardened `POST /api/community-event` with per-user rate limit (`6 / 5 min`, `429`) & `buildCommunityEventEmbed()`; added FKs `user_id → public.profiles(id)` on `game_reviews`, `clan_members`, `clan_join_requests`, and `replay_comments` eliminating `400 PGRST200` embeds.
- **Round 7 (`13a1a79` · Audit `d5ca3e35`, 32 phases):** Revoked `anon`/`authenticated` `EXECUTE` on `record_weekly_activity(uuid)` and `auto_succeed_inactive_leaders_detailed()`; hardened `record_my_weekly_activity()` to revoke `anon` and require real weekly `match_history` (`>= 120s`) or `high_scores` (`ACTIVITY_REQUIRED`); fixed `v_mint_res->>'idempotent'` check before adding clan power in `handle_high_score_rewards_and_notifications()`; removed self-reportable `'play_session_3min'` from `record_mission_event()`, `get_my_mission_progress()`, and `src/lib/mission-events.ts`; added atomic `BEFORE INSERT` trigger `trg_clan_members_max_50` (`FOR UPDATE` lock → `CLAN_FULL`) and `CLAN_FULL` UI handling; added internal `notifications` on `review_clan_request()`; added live **Voxel-Bot seed editor with preview** (`sanitizeMechaSeed` / `generateRandomMechaSeed`) in `ClanDetailView`; added `loading="lazy" decoding="async"` to `DiceBearAvatar` and `MechaAvatar` (+ `avatar-preload-guard.test.ts`), eliminating all 11 unused DiceBear preload warnings on `/es/`; synced bilingual wiki (`content/wiki/{es,en}/{arcade-points,missions,clans}.md`) and domain docs. Final production verification: **5/5 PASS (`0 errors, 0 warnings`)**.
- **Round 8 (`4308573` · Audit `c4c41de2`):** Allowed solo clan leaders (`1/50`) to disband clans via `leave_clan()` with 2-click UI confirmation; notified clan leaders/officers on new `clan_join_request`; enabled owner deletes on `game_reviews` (`delete_my_game_review`) and `replay_comments` (`FOR DELETE` RLS) with 2-click UI confirmation; revoked `anon`/`authenticated` on `_ensure_user_point_balance()`; wired **Unplayed**, genre selector, and `GameImage` cover art in `ArcadeRouletteModal` (fixing `ReadonlySet` typing); added dedicated `/api/og` metadata to all 5 expansion routes (`/gotw`, `/bounties`, `/pulse`, `/clans`, `/collections`).
- **Round 9 (`0c25110` · Audit `b8e35580`, 18 phases):** Revoked `PUBLIC`/`anon`/`authenticated` on `cleanup_stale_rooms()` (`service_role` only); revoked `PUBLIC`/`anon` on ~32 authenticated expansion RPCs; extended `update_my_collection(uuid, text, text, boolean DEFAULT NULL)` dropping old 3-arg overload; added dedicated `pulse` (`ARCADE PULSE`) and `collections` (`CURATED COLLECTIONS`) types in `functions/api/og.ts` + pages; added pre-filled editing (`"Edit my review"`) in `GameReviewsSection`; rendered all 4 equipped cosmetic slots live in `MyProfileView` header (`onCosmeticChanged`); added live candidate count badge (`N matching games`) and guest login prompt on `"Unplayed"` in `ArcadeRouletteModal` + `RouletteNavTrigger`; added client-side search and `join_policy` filter pills in `ClansDirectoryView`; added filter tabs (`All`/`Official`/`Community`/`My lists`), private list loading, `is_public` toggle, and `↑`/`↓` item reordering in `CollectionsDirectoryView`. Verified in production (`https://8f15650b.balddog-main-webpage.pages.dev`, `219/219` tests, `0 errors, 0 warnings`, `/api/og?type=pulse|collections` → `200 image/png`).
- **Release `v0.9.0` (`5384609` · Audit `f3943199`, 9 phases):** Revoked `PUBLIC`/`anon` on 8 legacy social/room RPCs (`remove_follower`, `ban_room_player`, `create_web_room`, `join_room_by_code`, `post_room_message`, `touch_room_heartbeat`, `update_room_netplay_settings`, `update_room_slot`); verified parity of all 7 GitHub Actions secrets and passed live `workflow_dispatch` runs for `gotw-rollover.yml` (`13s`) and `bounties-expiry.yml` (`17s` incl. `verify_ledger_invariants()`); bumped `package.json`/`package-lock.json` and cut `CHANGELOG.md` `## [0.9.0] - 2026-12-26`; tagged annotated `v0.9.0` and deployed to Cloudflare Pages (`https://b6578a6a.balddog-main-webpage.pages.dev` → `https://bald.dog`, **220/220 tests**, `419/419` pages, largest chunk `257.6 KB`).

### 8.1 Native `pg_cron` Jobs (`bd-android`)

| Job Name | Schedule (UTC) | Command | Status |
|---|---|---|---|
| `cleanup-stale-rooms` | `*/5 * * * *` | Cleanup inactive rooms | Active |
| `balddog-bounties-expiry` | `15 * * * *` | `SELECT public.expire_overdue_bounties();` | Active |
| `balddog-gotw-rollover` | `1 0 * * 1` | `SELECT public.rollover_gotw_week();` | Active |
| `balddog-clan-succession` | `30 3 * * *` | `SELECT public.auto_succeed_inactive_leaders();` | Active |
| `balddog-ledger-audit` | `45 3 * * *` | `SELECT public.verify_ledger_invariants();` | Active |

---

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
