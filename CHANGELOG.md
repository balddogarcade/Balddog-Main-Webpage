# Changelog

All notable changes to **bald.dog ARCADE Web** (`Balddog-Main-Webpage`) will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- **1CC Leaderboards (8 games):** Enabled verified `rcheevos` 1CC `score_config` expressions in Supabase (`127_add_score_configs_8_games.sql`) for `biomtoy`, `abcop`, `androdun`, `viewpoin`, `toki`, `shinobi`, `flipshot`, and `3countb`.

### Fixed
- **`flipshot` & `abcop` 1CC score configs (`128_fix_flipshot_abcop_score_configs.sql`):** Switched `flipshot` to live HUD score address `0x3786` (`bcd4_sw`) instead of `0x241A` (which froze at `200`), and switched `abcop` to game-active flag `0xH282C3` so stage-clear `ADVICE` screens do not trigger premature 1CC submissions.
- **`biomtoy` boot coin guard:** Added per-game `GAME_MIN_BOOT_FRAMES` (`1020` frames for `biomtoy`) in `src/lib/score-capture.ts` (`getMinBootFramesForCoin`) and `LiveGamePlayerModal` so coin inputs are blocked until the Gaelco POST/boot sequence initializes its credit handler, preventing premature 1st-credit acceptance and 2nd-credit 1CC disqualification.
- **`abcop` & racing controls (`L2`/`R2`):** Added `RETRO_BIT.L2` (bit 12) and `RETRO_BIT.R2` (bit 13) to `src/lib/controls.ts` and `ControlRemapModal` (`KeyE` / `Space` defaults, gamepad triggers `6` / `7`) so FBNeo racing drivers like `abcop` (`Accelerator` mapped to `JOYPAD_R2`) receive accelerator and brake inputs.

### Changed
- **Catalog cover artwork (14 games):** Replaced placeholder covers with WebP-optimized artwork (`640px` max width, quality `82`) in `public/images/covers/` for `aliens`, `captaven`, `dkong`, `dkongjr`, `gunbird2`, `jpark`, `megaman`, `mwalk`, `nitd`, `outrun`, `pang3`, `pow`, `term2`, and `vendetta`.

### Performance
- **Mobile emulator input & FPS optimization:** Eliminated `getBoundingClientRect` layout thrashing and React re-renders in `TouchOverlay` by caching D-pad geometry and button cluster hitboxes (`computeButtonClusterMask`), mutating pressed button classes and D-pad knob transforms directly via DOM refs, dropping `transition-colors` on rapid taps, and memoizing `TouchOverlay` and its subcomponents.
- **Emulator modals & `rAF` loop:** Stabilized `TouchOverlay` callbacks in `LiveGamePlayerModal` and `NetplayGameModal`, throttled `liveScore` UI updates to 120ms (keeping `1CC` ref tracking exact per frame), rounded displayed FPS, preserved clamped `dt` while a worker step is in flight, ignored repeated `keydown` events, and blurred HUD buttons on click.
- **Worker & controls:** Hoisted `RETRO_ACTIONS` in `src/lib/controls.ts` to avoid per-frame array allocations, recycled evicted `Uint8Array` buffers in `fbneo.worker.ts` `netplayStateCache`, skipped redundant base rollback snapshots, and transferred single-frame audio chunks directly without an extra copy.

## [0.9.2] - 2026-12-26

### Security
- Dropped direct client write RLS policies `"Owner manages collections"` (`FOR ALL` on `public.collections`, closing the `60 AP` burn bypass and `is_official = true` spoofing while keeping `"Public collections readable"` `SELECT` access) and `"Users manage own reports"` (`INSERT` on `public.content_reports`, forcing all reports through `public.report_content()` so 3-unique-report auto-hide always executes).

### Docs
- Aligned `#🍿milestones` description in `docs/DISCORD_WEBHOOKS.md` with the active automated webhook events (`milestone_rank` and `milestone_streak`).

## [0.9.1] - 2026-12-26

### Fixed
- **Live presence privacy (`show_live_presence`):** Persisted `show_live_presence` end-to-end via `public.update_my_profile(..., p_show_live_presence)` (dropping the old 6-arg overload and revoking `PUBLIC, anon`), selected the column in `AuthContext` (`MyProfile` + both `.select()` queries), and bound the `/profile` checkbox to the form `draft` instead of a silent RLS-blocked direct `UPDATE`.
- **Exact-once GOTW Discord announcements:** Added `gotw_weeks.discord_announced_at` + service-role-only `public.mark_gotw_week_announced(uuid)`, updated `rollover_gotw_week()` and `.github/workflows/gotw-rollover.yml` to trigger on `needs_announcement == 'true'` with full podium payload fallback, and rescheduled `pg_cron` `balddog-gotw-rollover` from `1 0 * * 1` to `30 0 * * 1` (Monday `00:30 UTC`).

## [0.9.0] - 2026-12-26

### Added
- Redesigned `/wiki` as a build-time **Markdown Documentation Center** (`content/wiki/{es,en}/*.md`) with a 3-column layout, left category sidebar, `.wiki-prose` typography, sticky scroll-spy right TOC, instant search index, prev/next navigation, and `docs/WIKI_AUTHORING.md`.
- Implemented **Arcade Points (`AP`)** double-entry append-only ledger (`points_ledger`, `user_point_balances`, `point_redemptions`) with Supabase migration applied to `bd-android`, calibration config (`src/lib/economy-config.ts`), `MyPointsTab`, UI/Storybook primitives, and bilingual Wiki guide.
- Added **6 extended ranks beyond `LEYENDA`** (`TITÁN` → `PERRO CALVO SUPREMO`) with infinite Prestige (`+1` per `5,000` pts above `25,000`) and **ISO Weekly Streaks** with `Streak Freeze` shields (`user_streaks`).
- Added **Post-Match Summary** modal, **Arcade Roulette** modal (with live candidate count and auth prompt for guests on `"Unplayed"`), and PWA shortcuts (`public/site.webmanifest`).
- Added **Curated Collections** (with filter tabs, private list visibility toggle `is_public`, and item reordering), **Estimated 1CC Difficulty** (60% telemetry / 40% reviews), **Multi-Category Game Reviews** (with pre-filled editing), and self-moderating reports (`3` unique reports auto-hide).
- Added **Deterministic Daily/Weekly Missions** (with hybrid `?ref=` viral tracking), **Self-Managing GOTW** (`Monday 00:00 UTC` workflow), **Community Bounties** (95% payout / 5% burn escrow), **Mecha Clans** (DiceBear `voxel-bot`, max 50 members, `MK-I`–`MK-V`, search & `join_policy` filter pills), **Arcade Pulse Bento Grid**, **Navbar Notification Bell** (desktop + mobile top bar), **Profile Cosmetics** (non-pay-to-win, rendered live in `MyProfileView` header), and **Dynamic Edge OG Cards** (`GET /api/og`, including dedicated `pulse` and `collections` kickers).
- Configured 5 dedicated Discord webhook secrets in Cloudflare Pages and GitHub Actions (`#game-of-the-week`, `#community-bounties`, `#guilds`, `#milestones`, `#moderation`) with pinned welcome embeds verified via browser and English-only posting guidelines.

### Security
- Hardened PostgreSQL ACLs across `cleanup_stale_rooms()`, all authenticated expansion RPCs, and 8 legacy social/room RPCs (`REVOKE ALL FROM PUBLIC, anon; GRANT EXECUTE TO authenticated, service_role`), leaving only public read RPCs callable by `anon`.

### Changed
- Unified flying/aircraft shooter genre taxonomy under `Shooter / Flying` (matching database migration `126_unify_flying_shooter_genres.sql` for 27 titles), registered `"shooter / flying"` in `src/i18n/taxonomy.ts`, and added `normalizeGenreParam()` in `src/lib/catalog-url-utils.ts` so legacy `?genre=Shooter / Flying ...` URLs remain backward-compatible in `/games/`.

## [0.8.1] - 2026-12-25

### Added
- Wired remaining GA4 Web/PWA events: `replay_watch_start`, `replay_watch_complete` (`ReplayPlayerModal`), `emulator_error` (`LiveGamePlayerModal`), and `play_web_cta_click` (`Hero`, `MobileWebSection`).
- Added idempotent SQL cleanup script (`docs/sql/2026-12-supabase-orphan-cleanup.sql`) for verified unused legacy Android objects (explicitly preserving `public.game_bios` due to `games_bios_id_fkey`).

### Changed
- Quantized `public/images/og-default.png` (`1200×630`) from **684.4 KB → 155.3 KB (`-77.3%`)** for faster social crawler fetches.
- Code-split `ControlRemapModal` via `next/dynamic(..., { ssr: false })` inside `LiveGamePlayerModal`.
- Unmarked legacy `apk_download_click` as a GA4 Key Event and removed legacy Android Auth Redirect URLs (`dog.bald.arcade://login-callback`, `dog.bald.arcade://reset-password`) from Supabase Auth.
- Synchronized all 8 secondary documentation files (`AUTH_AND_CACHING.md`, `CLOUDFLARE_AND_RELEASES.md`, `EMAIL_ROUTING_AND_CONTACT.md`, `NETPLAY_ARCHITECTURE.md`, `I18N.md`, `LAYOUT_AND_DESIGN.md`, `WASM_BUILD_AND_HEADERS.md`, `IMAGE_CACHING_AND_COMPRESSION.md`, `CRYPTO_DONATIONS.md`) plus `ANALYTICS_AND_MAINTENANCE.md` and `SEO_AND_SEARCH_CONSOLE.md`.

### Fixed
- Resolved the final ESLint warning (`jsx-a11y/role-has-required-aria-props`) by adding `aria-controls="create-room-game-listbox"` to `CreateRoomModal` (**0 errors, 0 warnings**).

## [0.8.0] - 2026-12-25

### Added
- **Automated bundle & HTML auditor:** Added `scripts/audit-bundle.mjs` (`npm run audit:bundle`) with baseline (`docs/baselines/2026-12-baseline.json`) and post-optimization (`docs/baselines/2026-12-post-optimization.json`) snapshots.
- **Native deferred GA4 (`gtag.js`) & Core Web Vitals:** Replaced Firebase with native GA4 (`NEXT_PUBLIC_GA_MEASUREMENT_ID`), Do Not Track support, `requestIdleCallback` script deferral, `content_group` enrichment, native `PerformanceObserver` Web Vitals (`LCP`, `CLS`, `INP`), and expanded Web/PWA event taxonomy (`search`, `game_card_click`, `language_switch`, `wiki_article_read`, `pwa_install_click`, `play_web_cta_click`, `supporter_wallet_connect`, `donation_address_copy`, `emulator_error`, `replay_watch_start`, `replay_watch_complete`).
- **GA4 Key Events & Custom Dimensions:** Verified property `balddog` (`565823188` / `G-9FEJSY8QNF`) and configured all 7 Event-scoped custom dimensions (`game_slug`, `locale`, `content_group`, `method`, `network`, `mode`, `area`) plus key events (`netplay_room_created`, `supporter_wallet_connect`, `contact_submitted`).
- **SEO & Open Graph `1200×630`:** Generated `public/images/og-default.png` (`scripts/generate-og-image.py`), replaced deprecated `MobileApplication` JSON-LD with `@graph` (`Organization`, `WebSite` with `SearchAction`, `WebApplication`), updated `VideoGame` schema to `Web Browser` + `playMode`, added `x-default` hreflang to `sitemap.ts`, and enhanced edge OG/canonical injection (`functions/_lib/og-meta.ts`).
- **Image optimization scripts & assets:** Added `scripts/generate-game-thumbnails.py` producing 154 `flyer-thumb.webp` (400px, `21.89 MB → 6.45 MB`, `-70.5%`) and `public/images/brand-logo-arcade-128.webp` (`99.8 KB → 5.8 KB`, `-94.2%`).
- **Static lazy country flags:** Served all 265 3×2 flag SVGs from `public/flags/` with `<img loading="lazy" decoding="async" />` and decoupled `LanguageSwitcher` with two tiny inline SVGs.
- **Comprehensive documentation:** Created `docs/PERFORMANCE_OPTIMIZATION.md` and updated `docs/ANALYTICS_AND_MAINTENANCE.md`, `docs/SEO_AND_SEARCH_CONSOLE.md`, and `AGENTS.md` with GA4, performance, and Cloudflare/Supabase hygiene rules.

### Changed
- **Performance (measured via `npm run audit:bundle`):**
  - Largest JS chunk (`/es/u/_/`): **6,348.4 KB → 262.5 KB (`-95.9%`)**.
  - Total JS on `/es/u/_/`: **7,819.8 KB → 1,056.8 KB (`-86.5%`)**.
  - Total JS on Home (`/es/`): **1,605.6 KB → 1,039.1 KB (`-35.3%`)**.
  - HTML on `/es/games/`: **869.4 KB → 234.4 KB (`-73.0%`)** via lean `CatalogGameSummary` projection.
  - HTML on `/es/rankings/`: **869.2 KB → 234.0 KB (`-73.1%`)**.
  - Static HTML pages in `out/`: **573 → 384 (`-33.0%`)**; total `out/` size: **202.52 MB → 167.46 MB (`-17.3%`)**.
- **Code-splitting:** Applied `next/dynamic(..., { ssr: false })` to `AuthModalHost`, `BugReportModal`, `ContactModal`, `LiveGamePlayerModal`, `ReplayPlayerModal`, `CreateRoomModal`, `NetplayGameModal`, `SupporterTab`, and `CryptoNetworkIcon` (`Philosophy`).
- **Provider scoping:** Moved `Web3Provider` (`wagmi`/`viem`/`@tanstack/react-query`) out of `RootLayout` into `SupporterTab`.
- **Hero SSG hydration & media loading:** Fixed `HomeLiveSections` to render `initialStats` immediately without flicker, added `fetchPriority="high"` to Hero LCP image, converted Footer CSS background to lazy `<Image>`, and added `decoding="async"` on `GameImage`.
- **Edge redirects & cache headers:** Added `Vary: Accept-Language` on 302 redirects in `functions/_middleware.ts`, extended `/images/*` cache to 30 days + SWR, and added immutable caching for `/flags/*` and `/audio/*`.
- **100% Web/PWA copy:** Updated `public/site.webmanifest`, `src/components/footer.tsx` release link, `src/lib/email.ts`, and `src/data/wiki.ts` legal/guide articles to remove deprecated Android/APK references.
- **Next.js config:** Enabled `experimental.optimizePackageImports` for `lucide-react` and `@web3icons/react`.

### Removed
- Removed `firebase` SDK (`116` packages) and `src/lib/firebase.ts`, plus `NEXT_PUBLIC_FIREBASE_*` from `.env.example` and `.env.local`.
- Removed `@iconify-json/game-icons` (replaced by 14-icon subset `src/lib/game-icons-data.ts`).
- Removed `country-flag-icons` (replaced by static `public/flags/*.svg`).
- Removed deprecated `public/.well-known/assetlinks.json` and duplicate root redirect pages (`src/app/games`, `rankings`, `rooms`, `wiki`, `profile`, `replays`, `room`, `u`).

### Previous Unreleased Items (Merged into v0.8.0)

### Added
- Enabled **Cloudflare Email Routing** on `bald.dog` with `hola@bald.dog` and global catch-all (`*@bald.dog`) forwarded to `bald.dog.arcade@gmail.com` without affecting outbound Resend records on `send.bald.dog`.
- Added a public bilingual **Contact** modal (`ContactModal`) in the footer directly above **Report a bug**, featuring a direct `hola@bald.dog` banner (`mailto:` + copy button), **Cloudflare Turnstile**, honeypot, origin allowlist, elapsed-time bot guard, Firebase 3-pillar observability (no PII), and Cloudflare Pages Function `POST /api/contact` (`functions/api/contact.ts`) posting new threads to a Discord forum webhook (`DISCORD_CONTACT_WEBHOOK_URL`) with no email dispatch.
- Redesigned public player profiles (`/u/[username]`) with **Layout B (Social Feed First)**, a shared Nano Banana generated `1600×420` WebP cover banner (`public/images/profile-banner.webp`), real `get_follow_list` social network panel, activity stream derived from records and matches, icon-enriched stats/links/headers, and **6-per-page paginated 1CC records** (`card` / `row` toggle).
- Added reusable offline Iconify (`@iconify-json/game-icons`) primitives: `ArcadeRankIcon`, `ArcadeRankProgress` (flush meter showing points remaining to the next `ARCADE_RANKS` tier), `ArcadeBadgeMedal` (`ORO` / `PLATA` / `BRONCE` medals), and `ActivityHeatmap` (GitHub-style streak heatmap derived from real match/record timestamps), plus Storybook stories and unit tests.

### Changed
- Redesigned the game detail page (`/games/[slug]`) with the approved **Layout C (Cabinet Stage First)** grid architecture: optional marquee banner above a unified icon-enriched telemetry & technical specs panel (`3`-column hairline grid), real **Top 1CC Records** table powered by `get_game_leaderboard_v2` with replay playback (`ReplayPlayerModal`), collapsible history panel, ROM-card-style right dossier (pixel icon header, `16:9` gameplay capture, large protruding vertical cover, and **Play / Netplay** actions), click-to-play YouTube gameplay embed, and bento media gallery with stacked thumbnails and keyboard-navigable lightbox.
- Redesigned `ReplayCard` (`src/components/replays/replay-card.tsx`) with the flush `StructuredRomCard`-inspired layout: pixel game icon, truncated game title with `system | date`, player DiceBear avatar linked to `/u/<username>` (with `👑` crown when supporter), clean `16:9` `ingame.webp` preview, protruding vertical `cover.webp`, hairline `VERIFICADO` / `1CC` + trophy score row, and full-width `REPLAY` + share bar.
- Updated `LatestReplays` on the Home page to show 16 records in a 4-column desktop grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`), updated i18n headings (`Últimos 16 Récords` / `Latest 16 Records`), and updated `ReplaysTab` (`/rankings?tab=replays`) to the same 4-column desktop grid.
- Added `MostPlayedCard` (`src/components/rankings/most-played-card.tsx`) for the Home **Top 12 Most Played** section (`#most-played`) using the flush `StructuredRomCard`-inspired layout (game icon top-left, trophy + rank top-right, clean `16:9` `ingame.webp`, protruding vertical cover, matching-size playtime + relative percentage, enlarged `h-6` progress bar, and flush `PLAY` / `JUGAR` bar) in a 4-column desktop grid (`xl:grid-cols-4`).
- Added `MostDownloadedCard` (`src/components/rankings/most-downloaded-card.tsx`) for the Home **Top 12 Most Downloaded** section (`#top-downloads`) matching `MostPlayedCard`'s flush layout, `h-6` amber-to-magenta progress bar, and 4-column desktop grid (`xl:grid-cols-4`), removing the legacy `GamePosterCard`.

### Fixed
- Repacked 14 `NEOGEO` ROMs (`3countb`, `androdun`, `crsword`, `cyberlip`, `flipshot`, `gpilots`, `kotm`, `neodrift`, `overtop`, `pbobbl2n`, `ridhero`, `sengoku2`, `turfmast`, `viewpoin`) as standalone non-merged archives including required Neo Geo BIOS files (`000-lo.lo`, etc.) to resolve the `FBNeo Error` screen in `public/wasm/fbneo.wasm.gz`; replaced their Pinata IPFS CIDs and hashes in migration `123_fix_neogeo_bios_and_remove_unsupported.sql`.

### Removed
- Removed `hotd` (*The House of the Dead*, Sega Model 2) and `ridgera2` (*Ridge Racer 2*, Namco System 22) from `public.games`, Pinata IPFS, local WebP assets, and `NUEVOS_JUEGOS_BATCH.md` because both romsets are unsupported (`Romset is unknown.`) by `public/wasm/fbneo.wasm.gz`.

## [0.7.0] - 2026-12-24

### Added
- **Web Netplay (`web-v1`, 2–4 players):** Implemented full browser-native WebRTC multiplayer over dual DataChannels (`inputs` unreliable/unordered with redundant frame bundles + `control` reliable), ephemeral Supabase Realtime Broadcast signaling (Perfect Negotiation), Cloudflare TURN credential caching (`turn-credentials`), Rollback Engine with automatic Delay Lockstep fallback, FNV-1a RAM desync detection, and chunked Zstd resync snapshots (`src/lib/netplay/*`).
- **Interactive Rooms & Lobby UI:** Added `CreateRoomModal` (2–4 players, public/private, Rollback/Delay, input delay), `JoinByCodeBar` (`#XXXXXX`), `RoomLobbyView` (`/room/[id]` with P1–P4 slots, ready toggle, host settings, kick, QR share, live room chat via `room_messages`), `NetplayHud`, `NetplayGameModal`, and a direct **Create Netplay Room** CTA on game detail pages.
- **Deterministic Netplay WASM APIs:** Extended `wasm/bridge.cpp`, `wasm/build-fbneo-wasm.sh`, and `src/workers/fbneo.worker.ts` with `bd_state_size`, `bd_save_state`, `bd_load_state`, `bd_ram_hash`, and `bd_run_frame_headless`, bumping `WASM_VERSION` to `0.3.0-fbneo-5f6bdff9-netplay`.
- **Wiki & Internal Documentation:** Added `/wiki/netplay-web/` and updated `/wiki/primeros-pasos/` and `/wiki/salas-en-vivo/` for 100% browser Netplay. Added `docs/NETPLAY_ARCHITECTURE.md` and updated `docs/WASM_BUILD_AND_HEADERS.md`.

### Changed
- Retired native Android APK/deep-link narrative across `/rooms`, `/room/[id]`, `src/app/layout.tsx`, game detail metadata, `src/i18n/es.ts`, `src/i18n/en.ts`, and public Wiki guides.

### Changed
- Unified the Hero community telemetry strip (`src/components/hero.tsx`) into a single flush 2×3 hairline grid (`border-charcoal` 1px dividers, `bg-obsidian/88` / `bg-carbon/90` tonal rows, `tabular-nums`) matching the redesigned catalog `GameCard` visual language.
- Redesigned catalog `GameCard` (`src/components/games/game-card.tsx`) with the `StructuredRomCard` layout: header with pixel icon and single-line truncated title/manufacturer, clean `16:9` in-game preview, protruding vertical cover, flush 2-row hairline stats grid with localized accessible tooltips (`es`/`en`), and full-width `PLAY` / `JUGAR` bar.
- Updated `CatalogGrid` (`src/components/games/catalog-grid.tsx`) to a 3-column desktop layout (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5`) with client-side infinite scroll (`PAGE_SIZE = 12`) using `react-intersection-observer`.

### Added
- Added an authenticated **Report a bug / Reportar bug** button in the footer (`Legal & Policies`), backed by `BugReportModal` (`src/components/bug-report-modal.tsx`) with Cloudflare Turnstile (`<TurnstileWidget />`), honeypot protection, Firebase observability, and Cloudflare Pages Function `POST /api/bug-report` (`functions/api/bug-report.ts`) creating new threads in the Discord bugs forum via `DISCORD_BUG_WEBHOOK_URL`.
- Added pure validation/formatting helpers and unit tests for bug reports (`src/lib/bug-report.ts`, `src/lib/bug-report.test.ts`).
- Added 7 new arcade games (`3countb`, `abcop`, `flipshot`, `shinobi`, `toki`, `trally`, `viewpoin`) with 7 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 42 optimized supplementary WebP images from Arcade Database (6/6 each).
- Added 16 new arcade games (`3wonders`, `androdun`, `biomtoy`, `chasehq`, `cyberlip`, `digdug`, `gpilots`, `gunsmoke`, `hook`, `mbombrd`, `moomesa`, `ncombat`, `nemo`, `splatter`, `unsquad`, `wboy`) with 16 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 91 optimized supplementary WebP images from Arcade Database (`biomtoy` 3/6, `mbombrd` and `nemo` 5/6; the other 13 games 6/6).
- Added 10 new arcade games (`blazstar`, `cninja`, `crimec`, `dkongjr`, `dynwar`, `eswat`, `hcastle`, `mcatadv`, `ncommand`, `tophuntr`) with 10 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 58 optimized supplementary WebP images from Arcade Database (`mcatadv` 4/6; the other 9 games 6/6).
- Added 6 new arcade games (`hotd`, `inthunt`, `outzone`, `pbobbl2n`, `roboarmy`, `strhoop`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 36 optimized supplementary WebP images from Arcade Database (6/6 each).
- Added 6 new arcade games (`aoh`, `jpark`, `maglord`, `mercs`, `mspacman`, `theroes`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 30 optimized supplementary WebP images from Arcade Database (`aoh` and `theroes` 3/6; `jpark`, `maglord`, `mercs`, and `mspacman` 6/6).
- Added 6 new arcade games (`arkanoid`, `eightman`, `mtwins`, `neodrift`, `rfjet`, `tengai`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 34 optimized supplementary WebP images from Arcade Database (`mtwins` and `tengai` 5/6; `arkanoid`, `eightman`, `neodrift`, and `rfjet` 6/6).
- Added 6 new arcade games (`astorm`, `dkong`, `gunforc2`, `magdrop3`, `term2`, `wizdfire`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 31 optimized supplementary WebP images from Arcade Database (`gunforc2` 3/6, `wizdfire` 4/6; `astorm`, `dkong`, `magdrop3`, and `term2` 6/6).
- Added 6 new arcade games (`boogwing`, `cawing`, `gaiapols`, `ridhero`, `strider`, `superspy`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 32 optimized supplementary WebP images from Arcade Database (`boogwing` and `gaiapols` 4/6; `cawing`, `ridhero`, `strider`, and `superspy` 6/6).
- Added 6 new arcade games (`midres`, `pacplus`, `rdft2`, `sengoku3`, `sonicwi3`, `zedblade`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 36 optimized supplementary WebP images from Arcade Database (6/6 each).
- Added 6 new arcade games (`1941`, `bjourney`, `captaven`, `ctribe`, `sonicwi2`, `turfmast`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 36 optimized supplementary WebP images from Arcade Database (6/6 each).
- Added 6 new arcade games (`asterix`, `ganryu`, `mystwarr`, `overtop`, `pulstar`, `rtype2`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 34 optimized supplementary WebP images from Arcade Database (`asterix` and `mystwarr` 5/6).
- Added 6 new arcade games (`cbuster`, `ddcrew`, `ddonpach`, `gunforce`, `megaman`, `mslugx`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 32 optimized supplementary WebP images from Arcade Database (`cbuster` and `ddcrew` 5/6, `ddonpach` 4/6).
- Added 6 new arcade games (`ddsom`, `grdians`, `mutnat`, `preisle2`, `ridgera2`, `sengoku2`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 33 optimized supplementary WebP images from Arcade Database (`public/images/games/<slug>/*.webp`; `grdians` has 3/6 available: `ingame`, `title`, `icon`).
- Added 6 new arcade games (`crsword`, `gaia`, `kotm`, `kotm2`, `mwalk`, `vendetta`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 33 optimized supplementary WebP images from Arcade Database (`public/images/games/<slug>/*.webp`; `gaia` has 3/6 available: `ingame`, `title`, `icon`).
- Added 6 new arcade games (`aliens`, `pang3`, `robocop2`, `rtypeleo`, `shocktr2`, `varth`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 36 optimized supplementary WebP images from Arcade Database (`public/images/games/<slug>/*.webp`).
- Added 6 new arcade games (`cadash`, `ddragon3`, `gunbird2`, `nitd`, `outrun`, `pow`) with 6 optimized local WebP placeholder covers (`public/images/covers/*.webp`) and 36 optimized supplementary WebP images from Arcade Database (`public/images/games/<slug>/*.webp`).

### Fixed
- Added `digdug` (`90` deg CW) and `gunsmoke` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so both vertical arcade games render upright in WebGL2.
- Added `dkongjr` (`90` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical Nintendo classic renders upright in WebGL2.
- Added `outzone` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical Toaplan shooter renders upright in WebGL2.
- Added `mercs` (`270` deg CW) and `mspacman` (`90` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so both vertical arcade games render upright in WebGL2.
- Added `arkanoid` (`90` deg CW) and `rfjet` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so both vertical arcade games render upright in WebGL2.
- Added `dkong` (`90` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical Nintendo classic renders upright in WebGL2.
- Added `gaiapols` (`90` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical Konami game renders upright in WebGL2.
- Added `pacplus` (`90` deg CW) and `rdft2` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so both vertical arcade games render upright in WebGL2.
- Added `1941` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical CPS1 shooter renders upright in WebGL2.
- Added `ddonpach` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical Cave shooter renders upright in WebGL2.
- Added `varth` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical CPS1 shooter renders upright in WebGL2.
- Added `gunbird2` (`270` deg CW) to `GAME_ROTATION_DEG` in `src/lib/webgl-renderer.ts` so the vertical shooter renders upright in WebGL2.

### Changed
- Removed the **Rooms** link from both desktop and mobile navigation bars (`src/components/navbar.tsx`) while keeping the `/rooms` and `/room/[id]` pages accessible directly.
- Replaced `DownloadSection` (`src/components/download-section.tsx`) with `MobileWebSection` (`src/components/mobile-web-section.tsx`, `#mobile`) to retire Android APK promotion and highlight the mobile browser experience (8-way touch stick, deadzone/haptics sensitivity, scale/opacity/layout customization, WebGL2 60 FPS, FBNeo WASM, AudioWorklet, Bluetooth/USB Gamepad API, and QR link to the localized web catalog).
- Updated `Hero` (`src/components/hero.tsx`), `Footer` (`src/components/footer.tsx`), and ES/EN i18n dictionaries (`src/i18n/types.ts`, `src/i18n/es.ts`, `src/i18n/en.ts`) so the primary CTA scrolls to `#mobile` while keeping the catalog CTA pointing to `/games`, removing Android app mentions from the Hero and footer navigation link.

## [0.6.8] - 2026-12-15

### Fixed
- Wired the desktop emulator HUD **Start** button (`src/components/emulator/live-game-player-modal.tsx`) to emit a 3-frame `RETRO_BIT.START` pulse when the emulator is ready (`stage === "ready"`), instead of opening the control remapping modal, and added localized `startTitle` tooltips (`src/i18n/types.ts`, `src/i18n/es.ts`, `src/i18n/en.ts`).

## [0.6.7] - 2026-12-15

### Fixed
- Added `cursor-pointer` to the navbar user card button (`src/components/navbar.tsx`) so hovering over the user card displays a pointer cursor.

## [0.5.1] - 2026-12-06

### Added
- Added `countup.js` and `AnimatedCounter` (`src/components/ui/animated-counter.tsx`) to animate the 6 Hero community telemetry metrics (`Jugadores`, `Tiempo en CRT`, `Partidas / Fichas`, `Descargas`, `Récords 1CC`, `Promedio / Partida`) rapidly from `0` to their totals with `tabular-nums`, live update transitions, and `prefers-reduced-motion` support.

## [0.5.0] - 2026-12-06

### Changed
- Upgraded `@supabase/supabase-js` from `2.119.2` to `2.120.0` and updated transitive `npm_and_yarn` dependencies (`websocket-driver` security fixes).
- Upgraded GitHub Actions workflows (`actions/setup-node` `v7.1.0`, `actions/attest-build-provenance` `v4.2.2`, `mymindstorm/setup-emsdk` `v16`, `softprops/action-gh-release` `3.0.5`).

## [0.4.14] - 2026-12-02

### Changed
- Redesigned `DownloadSection` (`src/components/download-section.tsx`) aligned to the right side (`lg:col-start-7 lg:col-span-6`) over optimized `public/images/descarga_web_bg.webp` (with right-aligned header, QR + download CTAs, and technical build specs), removing the `Features` section (`src/components/features.tsx`), sideload steps, and VirusTotal card.
- Removed the **Insignias de Perfil** block from `Philosophy` (`src/components/philosophy.tsx`), keeping only **Niveles del Ranking Global** alongside the Supporter pitch.

## [0.4.13] - 2026-12-02

### Changed
- Redesigned the home **Los favoritos del catálogo IPFS.** and **Donde se acumulan más horas de juego.** cards in `GameRankings` (`src/components/game-rankings.tsx`) by moving player count (`{max_players}P`) and `Co-op` into separate stacked badges inside the `3:4` poster image, adding a shared `PlayActionButton` (`Jugar`, `h-8`), and extracting `CalculatorReadout` (`src/components/ui/calculator-readout.tsx`) so download counts and play durations share the same dynamic calculator readout (`10px`–`22px` scaling) and `text-arcade-amber` color palette as `LatestReplays`.

## [0.4.12] - 2026-12-02

### Added
- Added shareable URL query parameter support (`?tab=global|game|stats` and `?game=<slug>`) to `/rankings` (`src/app/rankings/page.tsx`, `src/components/rankings/rankings-view.tsx`, `src/lib/rankings-url-utils.ts` + unit tests), keeping the browser URL synced via `router.replace` when switching tabs or games.

## [0.4.11] - 2026-12-02

### Changed
- Redesigned the `Philosophy` home section (`src/components/philosophy.tsx`) into a left-aligned **Supporter** showcase (`$5.000 CLP / mes`, `👑` visual badge, fair-play / no pay-to-win clarification, server & infrastructure funding details, and direct CTAs to `/profile?tab=supporter` and `/wiki?article=supporter`), preserving only **"Niveles del Ranking Global"** and **"Insignias de Perfil"**.
- Converted `public/images/suscripcion_web_bg.png` to optimized `public/images/suscripcion_web_bg.webp` (`234 KB`) with hero-style minimal left-only gradient shading and removed the original PNG.

## [0.4.10] - 2026-12-02

### Fixed
- Fixed `flushPlaySessionTelemetry` in `src/lib/session-recorder.ts` (`src/lib/session-telemetry-utils.ts`) calling Supabase `record_play_session` with `p_play_seconds` instead of `p_seconds` and `p_is_new_session: true`, which caused silent HTTP 404 responses and left `profiles.total_plays`, `profiles.total_play_seconds`, and `user_game_stats` at `0` for Web play sessions.
- Populated `p_started_at` and `p_ended_at` in `record_match_history` payloads and added HTTP status checking (`!res.ok`) with `recordNonFatal` reporting, covered by `src/lib/session-recorder.test.ts`.

## [0.4.9] - 2026-12-02

### Added
- Added a third **"Estadísticas"** tab in `/rankings` (`RankingsView`, `PlatformStatsTab`) right after **"Por Juego (1CC)"** with 3 global pie charts (players by country with `<CountryFlag />` flags, players by arcade rank tier, and catalog games by genre) and a full-width daily matches line chart (`ArcadePieChart`, `ArcadeLineChart`, `src/lib/ranking-stats-utils.ts` + unit tests).
- Integrated `PlatformStatsTab` with the `get_platform_statistics` Supabase RPC (with automatic fallback to `get_global_leaderboard` for countries and ranks).

## [0.4.8] - 2026-12-02

### Changed
- Renamed the home replays section heading from **"Últimas 12 Repeticiones"** to **"Últimos 18 Récords"** and expanded the rendered limit from 12 to 18 items in `LatestReplays` (`src/components/latest-replays.tsx`), matching the updated `get_public_arcade_stats()` Supabase RPC limit.

## [0.4.7] - 2026-12-02

### Security
- Added `overrides` in `package.json` for `ws` (`^8.23.0`), `terser` (`^5.51.3`), and `@grpc/grpc-js` (`^1.13.6`) to resolve Dependabot and Trivy security advisories (`CVE-2026-140009`, `CVE-2026-140012`, `CVE-2026-101915`, `CVE-2026-101916`).
- Added explicit `permissions: {}` to `.github/workflows/flow-expire-cron.yml` to enforce least-privilege `GITHUB_TOKEN` permissions (`TokenPermissionsID`).

### Fixed
- Forced consistent thousands grouping (`useGrouping: "always"`) on 4-digit replay scores in `LatestReplays` (`src/components/latest-replays.tsx`).

## [0.4.6] - 2026-12-02

### Changed
- Redesigned the home replay cards in `LatestReplays` (`src/components/latest-replays.tsx`) by removing country codes (e.g. `(CL)`), replay size in KB, and the `"1CC"` score label, replacing the score area with a full-width calculator-style readout featuring a coin icon (`Coins`) and an adaptive right-aligned score (`ResizeObserver`) that scales dynamically to fit the container across viewports.

## [0.4.5] - 2026-12-02

### Added
- Added **Compartir repetición** (`Share2` / `Check`) and **Ver** (`ReplayPlayerModal`) action buttons to each 1CC record row in the **Por Juego (1CC)** tab of `RankingsView` (`src/components/rankings/rankings-view.tsx`), matching the UX and analytics tracking (`trackShare`, `trackModal`) of `LatestReplays`.
- Added `buildLeaderboardReplayItem` (`src/lib/replay-utils.ts` + `src/lib/replays.test.ts`) and extended `getPublicReplayById` (`src/lib/replays.ts`) to resolve `<username>-<game_uuid>` shared replay links via `getPublicWebProfile` when a replay is outside the latest 12 global replays.

## [0.4.4] - 2026-12-02

### Fixed
- Simplified `FollowButton` (`src/components/social/follow-button.tsx`) prop synchronization (`initialFollowing`), added `cursor-pointer` and a `Loader2` busy spinner for immediate click feedback, logged RPC errors to `console.error`, and passed `targetUsername={row.username}` as a fallback in `RankingsView` (`src/components/rankings/rankings-view.tsx`) for both Global and Per-Game (1CC) leaderboards.

## [0.4.3] - 2026-12-02

### Added
- Added the **Rol Supporter (`👑`)** guide in the Wiki (`src/data/wiki.ts`, `src/components/wiki-browser.tsx`, `src/app/wiki/page.tsx`) with `?article=supporter` deep-linking and a direct CTA link to `/profile?tab=supporter`.
- Added a direct **Suscripción Supporter** link (`/profile?tab=supporter`) to the desktop and mobile user menus in `Navbar` (`src/components/navbar.tsx`), and synchronized `?tab=` changes in `MyProfileView` (`src/components/profile/my-profile-view.tsx`).
- Added a link from the profile **Supporter** tab (`src/components/profile/supporter-tab.tsx`) to `/wiki?article=supporter` so users can read more about the Supporter role.

### Changed
- Made the `👑` Supporter crown in `UsernameWithBadge` (`src/components/ui/username-with-badge.tsx`) interactive across public profiles, rankings, and replays to redirect curious users to `/wiki?article=supporter` (disabled in `Navbar` via `interactiveCrown={false}` so the user dropdown keeps working normally).

## [0.4.2] - 2026-12-02

### Fixed
- Validated the logged-in user's `following` list in `RankingsView` (`src/components/rankings/rankings-view.tsx`) via `get_follow_list` RPC for both **Ranking Global** and **Por Juego (1CC)**, displaying `"Amigos"` (`title="Ya son amigos"`) on `FollowButton` (`src/components/social/follow-button.tsx`) when a ranked player is already followed, and keeping `initialFollowing` synchronized across state updates and auth changes (`src/lib/follow-utils.ts`).

## [0.4.1] - 2026-12-02

### Fixed
- Replaced `public/_redirects` with lightweight Cloudflare Pages Function fallbacks (`functions/{u,replays,room,games}/[[path]].ts` and `functions/_lib/spa-fallback.ts`) supporting both `GET` and `HEAD` requests so dynamic profile, replay, room, and catalog fallback URLs consistently return `HTTP 200` on `bald.dog`.

### Security
- Protected `POST /api/flow/expire-cron` with `FLOW_CRON_SECRET` (`Authorization: Bearer ...`) across Cloudflare Pages and `.github/workflows/flow-expire-cron.yml`, and completed Flow Production cutover documentation (`docs/FLOW_SUBSCRIPTION.md`, `docs/CLOUDFLARE_AND_RELEASES.md`, `AGENTS.md`, `README.md`).

## [0.4.0] - 2026-12-02

### Changed
- Migrated hosting from Cloudflare Workers (`@opennextjs/cloudflare` SSR) to **Cloudflare Pages** static export (`output: "export"` in `next.config.ts`) + **Cloudflare Pages Functions** (`functions/api/**`) to eliminate Error 1102 (`503`) 10ms CPU limit failures on the Cloudflare Free plan.
- Updated public pages (`/`, `/games/`, `/rankings/`, `/rooms/`) and dynamic routes (`/games/[slug]/`, `/u/[username]/`, `/replays/[id]/`, `/room/[id]/` via `public/_redirects` rewrites) to serve static HTML with 0ms server CPU and refresh live data client-side from Supabase.
- Converted `/auth/callback` to client-side PKCE/OTP handling (`src/app/auth/callback/page.tsx`) and removed SSR `src/middleware.ts` and `src/lib/supabase/server.ts`.
- Migrated `<IpfsImage />` (`src/components/games/ipfs-image.tsx`) and `src/lib/image-proxy-utils.ts` to direct client-side IPFS gateway loading (`gateway.pinata.cloud`, `ipfs.io`, `dweb.link`) with automatic `onError` gateway rotation and browser HTTP caching.
- Migrated Flow Chile payment endpoints (`functions/api/flow/*`, including webhook `callback.ts`, `payment-return.ts`, `subscribe.ts`, `cancel.ts`, `update-card.ts`, `unregister-card.ts`, `register-return.ts`, `expire-cron.ts`), Resend transactional emails (welcome, Supporter thank-you, payment failed, canceled), and `/api/auth/welcome-email` to lightweight TypeScript Pages Functions using Web Crypto (`crypto.subtle`) and Supabase REST API with Bearer JWT auth.

### Removed
- Removed `@opennextjs/cloudflare` dependency, `open-next.config.ts`, `src/app/api/img/route.ts`, and `src/app/api/rooms/route.ts`.

## [0.3.19] - 2026-12-02

### Fixed
- Fixed `FollowButton` (`src/components/social/follow-button.tsx`) failing silently on public profile pages (`/u/[username]`) when `profiles` RLS blocked direct `id` lookup: added fallback resolution via `get_global_leaderboard` RPC, initial `following` state sync via `get_follow_list` RPC, diagnostic breadcrumbs, and visible error feedback.

### Changed
- Converted `public/images/puristas_bg.png` to optimized WebP (`public/images/puristas_bg.webp`) and applied it as the background with a dark gradient overlay in `Features` (`src/components/features.tsx`).
- Removed the bottom border (`border-b`) from `Navbar` (`src/components/navbar.tsx`).
- Standardized landing page copy (`Hero`, `Features`, `GameRankings`, `Philosophy`, `DownloadSection`) to neutral Latin American Spanish.
- Moved `<Features />` below `<DownloadSection />` in `src/app/page.tsx`.
- Expanded `Hero` vertical height (`min-h-[82vh] lg:min-h-[88vh]`) and unified all containers (`Navbar`, `Hero`, Home sections, `Footer`, and internal pages) to `max-w-screen-2xl px-4 sm:px-5 lg:px-6`.

## [0.3.18] - 2026-12-01

### Changed
- Redesigned `Hero` (`src/components/hero.tsx`) with a unified full-bleed background (`public/images/hero_web_bg.webp`, converted from PNG to WebP) spanning both the transparent `Navbar` (`transparentOnTop` in `src/components/navbar.tsx` on `/`) and the hero section, keeping the left-aligned content and removing the right-side mascot card.
- Updated `Hero` copy to highlight the Android app, offline/live co-op modalities, and audited 1CC rankings, and integrated the 6 community telemetry metrics directly into the Hero.
- Reused `/images/bg_numeros.webp` with a dark overlay in `Philosophy` (`src/components/philosophy.tsx`).

### Removed
- Removed `ArcadePulse` (`src/components/arcade-pulse.tsx`) from `src/app/page.tsx` after consolidating its community metrics into `Hero`, and deleted the unoptimized `public/images/hero_web_bg.png`.

## [0.3.17] - 2026-12-01

### Fixed
- Masked `COIN_BIT_MASK` in `src/workers/fbneo.worker.ts` before recording and executing `setInputFrame()` whenever `bd_probe_coin()` returns `false`, and cleared remaining `pendingCoinFramesRef` on rejected probes in `LiveGamePlayerModal`, preventing ROM credits from desyncing from the 1CC UI on rapid boot clicks (e.g. `tmnt2`).

### Removed
- Removed the extra `Reiniciar 1CC` button from the 2nd-credit confirmation dialog in `LiveGamePlayerModal`.

## [0.3.16] - 2026-12-01

### Changed
- Increased `GameCard` (`src/components/games/game-card.tsx`) overlay pill typography (`text-xs`), icon size (`h-3 w-3`), and horizontal padding (`px-2 py-0.5`) for better readability over cover art, and included `src/components/navbar.tsx` updates.

## [0.3.15] - 2026-12-01

### Fixed
- Added `unoptimized` to the remaining `<Image />` cover components (`GameRankings`, `LatestReplays`, `PublicProfileView`) so game covers load directly without hitting `/_next/image` (Error 1101).

## [0.3.14] - 2026-12-01

### Fixed
- Added `unoptimized` to local `/images/*.webp` `<Image />` components (`Navbar`, `Hero`, `Philosophy`, `Footer`) so they are served directly as static assets instead of hitting `/_next/image` (which threw Cloudflare Worker `Error 1101`).

## [0.3.13] - 2026-12-01

### Changed
- Redesigned the `Philosophy` home section (`src/components/philosophy.tsx`) to display the 6 global ranking levels (with their emojis and point thresholds) and the 6 profile badge categories (`REY DEL ARCADE`, `PODIO`, `1CC MASTER`, `REPLAY VERIFICADO`, `VETERANO`, `ANFITRIÓN NETPLAY`) with their unlock criteria.

## [0.3.12] - 2026-12-01

### Added
- Added global rank level emojis (`🍼` NOVATO, `🏹` RETADOR, `✊` LUCHADOR, `🥋` MAESTRO, `🧙‍♂️` GRAN MAESTRO, `🎸` LEYENDA) to `UsernameWithBadge` (`src/components/ui/username-with-badge.tsx`) and `ARCADE_RANKS` (`src/lib/arcade-profile.ts`), displayed after the Supporter crown (`👑`) when both apply across profiles, global rankings, and the navbar.

## [0.3.11] - 2026-12-01

### Changed
- Redesigned `GameCard` (`src/components/games/game-card.tsx`) to match `ArcadeGameCard.kt` from `Balddog-Android-App`: uncropped `object-contain` 3:4 poster stage, top-left overlay pills (system, players, downloads, ROM size in MB, and total play duration), fixed 2-line title height, and full-width `JUGAR` action button.

## [0.3.10] - 2026-12-01

### Fixed
- Increased `MIN_BOOT_FRAMES_FOR_COIN` from `120` to `240` frames (4s at 60fps) in `src/lib/score-capture.ts` so rapid coin clicks during longer ROM boot sequences (such as **Turtles in Time (`tmnt2`)**) cannot desync ROM credit counts from the 1CC UI state.

## [0.3.9] - 2026-12-01

### Fixed
- Normalized coin pulses (`RETRO_BIT.SELECT`) in `LiveGamePlayerModal` to exactly **3 frames** across UI coin button, 2nd-credit confirmation, and physical keyboard/gamepad inputs, suppressing held-button tail frames until release to prevent `score_mismatch` and desyncs in games like **Turtles in Time (`tmnt2`)**.

## [0.3.8] - 2026-12-01

### Fixed
- Fixed 1st-credit coin pulse being truncated after frame 1 (`p0 &= ~(1 << RETRO_BIT.SELECT)`) once `coinAccepted` incremented `creditsUsed` to `1` (which left `CREDITS 0` on hardware with multi-frame coin debounce such as **Tetris (Atari)** and **Tetris Plus 2**), extended the authorized coin pulse to 6 frames, added a 120-frame initial ROM boot guard (`MIN_BOOT_FRAMES_FOR_COIN`), and added a direct **Reiniciar 1CC** action to the 2nd-credit dialog when `!lboardActive`.

## [0.3.7] - 2026-12-01

### Added
- Added Cloudflare Edge Image Proxy (`/api/img` and `src/lib/image-proxy-utils.ts`) using `caches.default` (`max-age=31536000, immutable`), multi-gateway IPFS fallback (`pinata` → `ipfs.io` → `dweb.link`), strict SSRF allowlist validation, and Cloudflare `IMAGES` binding for on-the-fly AVIF/WebP compression and `scale-down` resizing, integrated into `IpfsImage` (`GameCard`, `GameDetailView`) with automatic direct-URL fallback and Firebase Diagnostics breadcrumbs.
- Added explicit `Cache-Control: public,max-age=604800,stale-while-revalidate=86400` header rule for `/images/*` in `public/_headers`.
- Added unit tests for image proxy URL validation, width bucketing, format negotiation, and canonical cache key generation in `src/lib/image-proxy-utils.test.ts`, plus architecture documentation in `docs/IMAGE_CACHING_AND_COMPRESSION.md`.

### Changed
- Enabled `next/image` AVIF/WebP optimization (`formats: ["image/avif", "image/webp"]` and scoped `remotePatterns`) in `next.config.ts` using `@opennextjs/cloudflare` and the `IMAGES` binding instead of `unoptimized: true`.
- Converted `public/images/brand-logo-arcade.jpg` (421 KB) to `public/images/brand-logo-arcade.webp` (100 KB) and updated OpenGraph/Twitter metadata references in `src/app/layout.tsx`.

## [0.3.6] - 2026-12-01

### Fixed
- Fixed multi-coin insertion bypassing 1CC tracking during ROM boot/title screens (e.g. **Tetris Plus**) by running `bd_probe_coin()` in `src/workers/fbneo.worker.ts` **before** `setInputFrame`/`runFrame` so the rising coin edge is evaluated cleanly, blocking overlapping coin pulses in flight, and masking `RETRO_BIT.SELECT` across all held frames while 1CC is active (`src/lib/score-capture.ts`, `LiveGamePlayerModal`).

## [0.3.3] - 2026-11-30

### Added
- Switched Flow Chile **Supporter** membership to accumulative prepaid monthly passes (`1–24` months at `$5.000 CLP / month`, `30 days` per month) via `POST /payment/create`, with idempotent crediting in `creditSupporterPaymentFromToken()` (`/api/flow/payment-return` and `/api/flow/callback`), live countdown timer and progress bar in `SupporterTab` and `MyProfileView`, and public `👑` badge resolution via `get_supporter_usernames` RPC across Home replays, Replay details, Rankings, Navbar, and `/u/[username]`.

## [0.3.2] - 2026-11-30

### Fixed
- Moved welcome email dispatch from the cross-origin Supabase Edge Function (blocked by CORS `405` on preflight `OPTIONS`) to a same-origin Next.js API route (`/api/auth/welcome-email`) powered by Resend.

## [0.3.1] - 2026-11-30

### Fixed
- Automatically create the initial `profiles` row in `AuthProvider` when a newly authenticated user (e.g. first Google OAuth login) has no profile yet, and validate `send-welcome-email` HTTP responses so welcome emails are reliably dispatched and retried on failure.
- Await `sendSupporterThankYouEmail` in `/api/flow/callback` and `flow-sync` and only mark `thank_you_email_sent = true` when Resend confirms delivery (`ok === true`), preventing failed dispatches from blocking retries.

## [0.3.0] - 2026-11-29

### Added
- Monthly auto-renewable **Supporter** subscription ($5.000 CLP/month, day-0 first charge, indefinite duration) powered by **Flow Chile** (`/api/flow/subscribe`, `/api/flow/update-card`, `/api/flow/register-return`, `/api/flow/callback`, `/api/flow/cancel`, and daily `/api/flow/expire-cron` via `wrangler.jsonc` Cron Trigger).
- Transactional HTML emails via **Resend** (`noreply@bald.dog`) for supporter thank-you, renewal payment failure, and cancellation confirmation.
- New `👑 Suscripción` tab in `MyProfileView` (`/profile?tab=supporter`) with billing history, card update, polling on `?flow_status=pending`, highlighted active membership card above "Caché Local de ROMs", and reusable `<UsernameWithBadge />` (`👑`).

### Fixed
- Fixed 1CC scores being lost on mobile web due to `probeCoin()` evaluating before `runFrame()`, `submit1ccScoreIfBest()` ignoring `{ accepted: false }` responses from `submit_high_score`, `lastSubmittedScoreRef` not rolling back on server rejections/network errors, and `boot()` restarting the WASM worker on Supabase `user` reference refreshes.

### Changed
- Expanded home page sections (`GameRankings` and `LatestReplays`) from 6 to 12 results (2 rows of 6 cards on desktop) for Top 12 Most Downloaded, Top 12 Most Played by Time, and Latest 12 Replays.
- Added social links editing (`x`, `instagram`, `youtube`, `twitch`, `discord`, `github`, `website`) in `MyProfileView` (`/profile`), matching `Balddog-Android-App` and syncing via `update_my_profile`.
- Added live leaderboard detector status (`Detectando` / `En espera`) inside `InGameQuickMenu` alongside the current score.
- Redesigned mobile touch emulator UI (`TouchOverlay`, `InGameQuickMenu`, `touch-layout-prefs.ts`) to match the `Balddog-Android-App` layout: full-screen viewport without top bar, top-left `FICHA`/`START` pills, top-right `MENU · FPS` pill, 8-way circular D-pad, multi-touch circular `L R / Y X / B A` cluster, and slide-over quick menu with opacity/scale sliders and layout repositioning.

## [0.2.1] - 2026-11-29

### Fixed
- Fixed truncated 1CC replays and under-reported scores in `LiveGamePlayerModal` (`src/lib/score-capture.ts`) by tracking `peak1ccScore` across mid-game `lboardTriggered` events, capturing edge transitions (`lboardTriggered` / `lboardActive`) and 2nd-credit prompts, awaiting replay export/upload on manual **Salir**, checkpointing on `visibilitychange`, and guarding `beforeunload` when a higher 1CC score is pending.
- Scaled `LiveGamePlayerModal` `<canvas>` to `h-full w-full object-contain` inside a `min-h-0` flex viewport so low-resolution arcade framebuffers fill the screen cleanly with crisp pixel-art rendering.
- Fixed Google OAuth redirect falling back to `localhost:3000` by updating Supabase Auth `site_url` to `https://bald.dog`, adding wildcard `/auth/callback/**` allow-list entries, passing clean `/auth/callback/` `redirectTo` with `bd_auth_next` cookie, and adding the Google icon (`ic_google`) plus `cursor-pointer` to the OAuth button in `AuthModal`.

## [0.2.0] - 2026-11-29

### Added
- Rebuilt `public/wasm/fbneo.js` and `public/wasm/fbneo.wasm.gz` via `.github/workflows/build-wasm.yml` with integrated `rcheevos` (`rc_runtime`), counterfactual `CoinProbe`, and `zstd` compression.
- Added `/profile` (`MyProfileView`) with profile/username editing, DiceBear avatar randomizer, SVG country flag selector (`country-flag-icons`), `is_private` toggle, 1CC high scores, match history, follower/following management, ROM cache usage/cleanup, and `delete-account` integration.
- Added `/rankings` (`RankingsView`) for global and per-game 1CC leaderboards with `FollowButton` social actions (also added to `/u/[username]`).
- Added live Single-Player browser emulation (`LiveGamePlayerModal`, `src/lib/session-recorder.ts`) integrated into `/games/[slug]` with mandatory login, 1CC cold-boot rules, "Reiniciar 1CC", 2nd-credit confirmation dialog, automatic `.bsv.zst` high-score submission, 25-minute JWT refresh, `BroadcastChannel` multi-tab lock, Screen Wake Lock, auto-pause on blur/hidden, and `keepalive` play-session/match-history telemetry.
- Added unified WASM emulation engine (`src/workers/fbneo.worker.ts`, `src/lib/webgl-renderer.ts`, `src/lib/emulator-audio.ts`, `public/audio/fbneo-worklet.js`) with WebGL2 `NEAREST` rendering, `AudioWorklet` linear resampling, `bsv-encoder.ts`, configurable keyboard/gamepad remapping (`src/lib/controls.ts`, `ControlRemapModal`), and landscape-only mobile `TouchOverlay` with unit tests.
- Added Firebase 3-pillar Web observability helpers: `src/lib/performance.ts` (`measureAsync` / `startTrace`), `src/lib/diagnostics.ts` (`addBreadcrumb` / `recordNonFatal` + global error listeners), and extended `src/lib/analytics.ts` (`setAnalyticsUser` + typed auth/ROM/game/social events) with unit tests.
- Added deterministic FBNeo Emscripten build toolchain (`wasm/bridge.cpp`, `wasm/build-fbneo-wasm.sh`) with integrated `rcheevos`, counterfactual `CoinProbe`, and `zstd` compression, plus `src/lib/wasm-version.ts` cache-busting.
- Added HTTP security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`) and immutable `/wasm/*` caching in `public/_headers`.
- Added verified IPFS ROM downloading (`src/lib/ipfs-loader.ts`, `src/lib/ipfs-utils.ts`) with 15s gateway timeouts, SHA-256/CRC32/size verification, IndexedDB LRU quota eviction, cache usage/cleanup helpers, and `increment_game_download` telemetry.
- Added `@supabase/ssr` authentication (`src/lib/supabase/*`, scoped `src/middleware.ts`, dual-flow `/auth/callback` supporting PKCE `code` and OTP `token_hash`), `AuthProvider`, and `AuthModal` (Google OAuth + Email/Password + password recovery + welcome email trigger).
- Added `.github/workflows/release.yml` for SemVer tag releases with automated `CHANGELOG.md` notes, WASM artifact packaging with SHA-256 checksums, SLSA Build Provenance attestation, GitHub Release publishing, and Cloudflare Workers deployment.
- Added `.github/workflows/build-wasm.yml` for on-demand Emscripten builds of `public/wasm/fbneo.js` and `public/wasm/fbneo.wasm.gz`.

### Changed
- Replaced the `Navbar` and `Footer` brand mark with the optimized `public/images/logo-neogeo.webp` image-only logo.
- Replaced the Navbar "Instalar App" button with "Iniciar Sesión" and authenticated user menu (`Navbar` + `Rankings` link), and expanded `PublicGame` / `PUBLIC_GAME_SELECT` with ROM metadata and `score_config`.
- Updated `.github/workflows/deploy.yml` and `.github/workflows/quality.yml` to pass `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` during build and CI checks.

### Fixed
- Added `.open-next/**`, `.wrangler/**`, and `public/wasm/**` to `eslint.config.mjs` `globalIgnores` so `npm run lint` ignores generated and compiled Emscripten artifacts.

## [0.1.0] - 2026-11-29

### Added
- Initial public release of **bald.dog ARCADE** web platform on Cloudflare Workers (`@opennextjs/cloudflare`) with catalog (`/games`, `/games/[slug]`), live rooms board (`/rooms`, `/room/[id]`), public profiles (`/u/[username]`), wiki (`/wiki`), replay viewer (`.bsv.zst` / `.bsv.gz`), and Firebase Web Analytics.

[Unreleased]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.6.8...v0.7.0
[0.6.8]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.6.7...v0.6.8
[0.6.7]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.6.6...v0.6.7
[0.5.1]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.14...v0.5.0
[0.4.14]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.13...v0.4.14
[0.4.13]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.12...v0.4.13
[0.4.12]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.11...v0.4.12
[0.4.11]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.10...v0.4.11
[0.4.10]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.9...v0.4.10
[0.4.9]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.8...v0.4.9
[0.4.8]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.7...v0.4.8
[0.4.7]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.6...v0.4.7
[0.4.6]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.5...v0.4.6
[0.4.5]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.4...v0.4.5
[0.4.4]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.3...v0.4.4
[0.4.3]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.2...v0.4.3
[0.4.2]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.19...v0.4.0
[0.3.19]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.18...v0.3.19
[0.3.18]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.17...v0.3.18
[0.3.17]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.16...v0.3.17
[0.3.16]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.15...v0.3.16
[0.3.11]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.10...v0.3.11
[0.3.10]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.9...v0.3.10
[0.3.7]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.6...v0.3.7
[0.3.6]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.5...v0.3.6
[0.3.3]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/balddogarcade/Balddog-Main-Webpage/releases/tag/v0.1.0
