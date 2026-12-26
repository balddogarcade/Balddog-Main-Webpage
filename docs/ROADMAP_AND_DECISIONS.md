# Roadmap and Scope Decisions (ADR) — bald.dog ARCADE

> **Document status:** Active · **Baseline version:** `v0.8.1` · **Last updated:** 2026-12-26  
> This Architectural Decision Record (ADR) documents what is **in scope** for the 82-phase expansion plan, what is **explicitly deferred or discarded**, and the activation criteria required before revisiting any deferred initiative.

---

## 1. Guiding Principles

1. **Zero manual maintenance:** Competitive loops (Game of the Week, Missions, Bounties escrow/expiry, Clan leadership succession, 1CC difficulty, and basic moderation) must run automatically and idempotently.
2. **Triple documentation per feature:**
   - Technical calibration doc in `docs/*.md` (constants, formulas, thresholds, invariants).
   - User-facing Markdown guide in `content/wiki/{es,en}/*.md` (rendered in the redesigned 3-column Wiki).
   - Contextual UI tooltips (`InfoTooltip`) explaining every metric, burn, reward, or rule.
3. **Strict performance & security hygiene (`AGENTS.md` §3.1, §5.3, §8):**
   - Curated icon subsets (`src/lib/game-icons-data.ts`) instead of full Iconify JSON bundles.
   - Lazy-loaded modals (`next/dynamic(..., { ssr: false })`).
   - Build-time Markdown rendering for `/wiki` (0 KB parser in the client).
   - Secrets (`DISCORD_*_WEBHOOK_URL`, `SUPABASE_SERVICE_ROLE_KEY`, etc.) never committed to Git or exposed to client components.
4. **Atomic execution:** Each phase ends with `npm run lint`, `npm test`, `npm run build` (plus `/browser` visual verification for UI phases and Supabase CLI verification for DB phases), and one atomic commit directly on `main`.

---

## 2. Explicitly Deferred & Discarded Initiatives

The following 11 items were deliberately **excluded from the current expansion** after product review. Do not implement them prematurely without updating this ADR.

| # | Initiative | Status | Rationale | Activation Criteria / Target Phase |
|---|---|---|---|---|
| **1** | Public `/rooms` (Netplay) link in `Navbar` | **Deferred** | Netplay is still undergoing internal testing; routes remain accessible directly for QA without public navigation exposure. | Official Netplay GA release. |
| **2** | Per-game specific goals / objectives | **Deferred** | Requires the full game catalog to be curated and every ROM's score mapping verified first. | Post full catalog curation & stable `score_config` across all ROMs. |
| **3** | Competitive Seasons (*Seasons*) | **Deferred** | Current player volume does not saturate all-time leaderboards yet. | When all-time leaderboards become saturated and difficult for newcomers to enter. |
| **5** | 1v1 / Coop bracket tournaments | **Deferred** | Depends directly on official public Netplay stability. | Official Netplay GA release. |
| **8** | Player-authored mini-guides (1CC verified) | **Deferred** | Planned to ship alongside the social/Netplay phase to avoid overlapping content systems while redesigning `/wiki`. | Official Netplay GA release. |
| **9** | RAM-based micro-achievements | **Deferred** | Current RAM exploration priority is stabilizing score reading across every ROM before adding extra RAM watch rules. | 100% validated `score_config` across the active catalog. |
| **21** | Emulator CRT shaders, bezels & decorative frames | **Discarded** | Out of scope; keeps the WebGL2 renderer clean, fast, and minimal. | N/A (revisit only if explicitly requested later). |
| **22** | Netplay spectator mode | **Deferred** | Coupled to the official Netplay launch. | Official Netplay GA release. |
| **23** | WebM/MP4 clip exporter from replays | **Deferred** | Postponed in favor of lightweight Edge-generated OG PNG cards (`GET /api/og`) and direct PNG downloads. | Next stage after replay sharing & OG cards mature. |
| **28** | Timed *Caravan Mode* (3–5 min challenges) | **Discarded** | Avoids adding parallel gameplay modes that complicate existing 1CC rules. | N/A. |
| **29** | UI sound effects / arcade audio feedback | **Discarded** | No UI sound effects will be added at this stage. | N/A. |

---

## 3. Active Expansion Architecture (82 Phases / 13 Blocks)

| Block | Phases | Focus |
|---|---|---|
| **A** | 01–07 | Foundation ADRs, economy calibration config, Iconify subset, `InfoTooltip`, i18n namespaces, Discord webhooks helper & secrets, pinned welcome messages in Discord channels. |
| **B** | 08–13 | Complete Markdown `/wiki` redesign (build-time parser, 3-column docs layout, sticky right TOC with scroll-spy, `wiki-prose` typography, search index, authoring guide). |
| **C** | 14–21 | Traceable **Arcade Points (`AP`)** double-entry ledger (`points_ledger`), append-only guarantees, escrow/burn RPCs, 1CC emission, `/profile` history tab, invariants audit, Wiki guide. |
| **D** | 22–28 | Extended ranks beyond `LEYENDA` (up to `PERRO CALVO SUPREMO` 25,000 + infinite prestige) and ISO Weekly Streak with `Streak Freeze` shields. |
| **E** | 29–34 | Immediate Post-Match Summary modal, Arcade Roulette ("Dame una ficha") in Navbar, and PWA shortcuts. |
| **F** | 35–41 | Curated Collections ("Mi Recreativa" + extra public lists), auto-calculated 1CC Difficulty (60% telemetry / 40% reviews), multi-category game reviews & self-moderating reports. |
| **G** | 42–47 | Deterministic Daily/Weekly Missions (no Netplay) and hybrid viral sharing rewards (`?ref=<username>`). |
| **H** | 48–53 | Self-managing Game of the Week (Monday 00:00 UTC rollover, 4 mixed candidates, Iconify medals, rewards, Discord announcements). |
| **I** | 54–59 | Community Bounties (*skin in the game* escrow, 95% payout / 5% deflationary burn, auto-expiry refunds, Discord announcements). |
| **J** | 60–66 | Clans / Guilds with DiceBear `voxel-bot` Mecha mascot, max 50 members, unique `[TAG]`, `MK-I`–`MK-V` evolution, 30-day inactive leader auto-succession, Discord announcements. |
| **K** | 67–73 | Arcade Pulse Bento Grid (Home + `/pulse`), 1P/1CC Live Presence & mutual friends, replay reactions & timestamped comments, Navbar Notification Bell (visible on mobile top bar). |
| **L** | 74–77 | Non-pay-to-win Profile Cosmetics (frames, titles, banners, themes) unlocked via milestones or `AP` burns. |
| **M** | 78–82 | Dynamic Edge OG PNG cards (`GET /api/og`), milestone Discord webhook, full i18n/Wiki/tooltip/CHANGELOG audit, and final E2E `/browser` walkthrough. |

---

## 4. Related Documentation

- [Arcade Points Economy Calibration](ARCADE_POINTS_ECONOMY.md) *(Phase 02)*
- [Discord Webhooks & Channels](DISCORD_WEBHOOKS.md) *(Phases 06–07)*
- [Wiki Markdown Authoring](WIKI_AUTHORING.md) *(Phase 13)*
- [Layout & Design System](LAYOUT_AND_DESIGN.md)
- [Agent Engineering Rules](../AGENTS.md)
