# bald.dog ARCADE — Official Web Platform (`v0.8.0`)

> **“El patio de recreo de los perros calvos.”**  
> 100% browser-native arcade preservation platform (**NeoGeo, CPS1/2, PGM**), cooperative **WebRTC Rollback Netplay**, RAM-verified **1CC leaderboards**, and bilingual (`es` / `en`) static-first Next.js app deployed to [bald.dog](https://bald.dog) on **Cloudflare Pages**.

---

## Key Features

- **100% Web / PWA Arcade:** Instant gameplay in desktop and mobile browsers via WebAssembly (`public/wasm/fbneo.wasm.gz`) with zero native app installation required.
- **Cooperative WebRTC Netplay (`web-v1`, 2–4 players):** Dual DataChannels, Supabase Realtime Broadcast signaling, Cloudflare TURN credentials, Rollback Engine with Delay fallback, and FNV-1a desync detection. See [docs/NETPLAY_ARCHITECTURE.md](docs/NETPLAY_ARCHITECTURE.md).
- **Verified 1CC Leaderboards & Replays:** Transparent `.bsv.zst` (Zstandard via `fzstd`) and `.bsv.gz` replay playback, paginated public profiles (`/u/[username]`), and global rankings.
- **Performance-Optimized (`v0.8.0`):**
  - On-demand `next/dynamic(..., { ssr: false })` code-splitting for all modals, emulator, replay player, Netplay, and `SupporterTab`.
  - Lean `CatalogGameSummary` projection reducing `/games/` and `/rankings/` HTML by **73%**.
  - Static lazy country flags (`public/flags/*.svg`, 0 KB JS), 14-icon subset (`src/lib/game-icons-data.ts`, replacing 6.3 MB bundle), 400px game flyer thumbnails (`flyer-thumb.webp`, **-70.5%**), and `brand-logo-arcade-128.webp` (**-94.2%**).
  - Full report: [docs/PERFORMANCE_OPTIMIZATION.md](docs/PERFORMANCE_OPTIMIZATION.md).
- **Native Deferred GA4 Analytics (No Firebase):** Cookie-free Cloudflare Web Analytics paired with deferred `gtag.js` (`G-9FEJSY8QNF`), Do Not Track support, `content_group` enrichment, native Core Web Vitals (`LCP`, `CLS`, `INP`), and typed Web/PWA event taxonomy. See [docs/ANALYTICS_AND_MAINTENANCE.md](docs/ANALYTICS_AND_MAINTENANCE.md).
- **Technical SEO & Edge Open Graph:** `1200×630` `public/images/og-default.png`, `@graph` JSON-LD (`Organization`, `WebSite`, `WebApplication`), `VideoGame` + `BreadcrumbList` schemas, multilingual `sitemap.xml` with `x-default`, `Vary: Accept-Language` 302 edge redirects, and edge OG/canonical injection. See [docs/SEO_AND_SEARCH_CONSOLE.md](docs/SEO_AND_SEARCH_CONSOLE.md).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack, `output: "export"`)
- **Hosting / Edge:** **Cloudflare Pages** (Direct Upload, `out/`) + **Cloudflare Pages Functions** (`functions/`)
- **Backend:** **Supabase** (`bd-android` — Postgres, RLS, Realtime, Edge Functions, Auth)
- **Analytics:** **Google Analytics 4** (`gtag.js`, deferred) + **Cloudflare Web Analytics**
- **Styling / Typography:** Tailwind CSS v4, `Space Grotesk`, `Inter`, `JetBrains Mono`
- **Web3 (isolated to `SupporterTab`):** `wagmi`, `viem`, `@tanstack/react-query`

---

## Scripts

```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Run unit tests (114 tests)
npm test

# Run ESLint
npm run lint

# Build static export (`out/`)
npm run build

# Audit HTML, RSC, JS, CSS, SVGs, and asset budgets
npm run audit:bundle

# Build & deploy to Cloudflare Pages (Direct Upload)
npm run deploy

# Regenerate 400px game flyer thumbnails (requires Python + Pillow)
python3 scripts/generate-game-thumbnails.py

# Regenerate 1200x630 Open Graph card (requires Python + Pillow)
python3 scripts/generate-og-image.py
```

---

## Environment Variables

See [`.env.example`](.env.example). Never commit `.env.local` or `.dev.vars`.

- **Client build-time (`NEXT_PUBLIC_*`):**
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
  - `NEXT_PUBLIC_GA_MEASUREMENT_ID` (e.g. `G-9FEJSY8QNF`)
- **Server-only (Cloudflare Pages Secrets):**
  - `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  - `TURNSTILE_SECRET_KEY`
  - `RESEND_API_KEY`, `EMAIL_FROM`
  - `DISCORD_BUG_WEBHOOK_URL`, `DISCORD_CONTACT_WEBHOOK_URL`

---

## Documentation Index

- [Architecture & Configuration Reference](docs/ARCHITECTURE_REFERENCE.md)
- [Roadmap & Scope Decisions (ADR)](docs/ROADMAP_AND_DECISIONS.md)
- [Arcade Points Economy Calibration](docs/ARCADE_POINTS_ECONOMY.md)
- [Discord Webhooks & Channels](docs/DISCORD_WEBHOOKS.md)
- [Wiki Markdown Authoring Guide](docs/WIKI_AUTHORING.md)
- [Catalog Curation, 1CC Difficulty & Reviews](docs/CATALOG_CURATION.md)
- [GOTW & Community Bounties](docs/GOTW_AND_BOUNTIES.md)
- [Mecha Clans (`voxel-bot`)](docs/CLANS_MECHA.md)
- [Arcade Pulse, Presence & Notifications](docs/PULSE_AND_SOCIAL.md)
- [Dynamic Edge OG Cards & Webhooks](docs/OG_AND_WEBHOOKS.md)
- [Performance Optimization Report (`v0.8.0`)](docs/PERFORMANCE_OPTIMIZATION.md)
- [GA4 Analytics & Database Maintenance](docs/ANALYTICS_AND_MAINTENANCE.md)
- [SEO, Open Graph & Search Console](docs/SEO_AND_SEARCH_CONSOLE.md)
- [Cloudflare Pages & Releases](docs/CLOUDFLARE_AND_RELEASES.md)
- [Auth & Caching](docs/AUTH_AND_CACHING.md)
- [Image Caching & Compression](docs/IMAGE_CACHING_AND_COMPRESSION.md)
- [WASM Build & Cache Headers](docs/WASM_BUILD_AND_HEADERS.md)
- [Netplay Architecture](docs/NETPLAY_ARCHITECTURE.md)
- [Crypto Donations & Supporter Badge](docs/CRYPTO_DONATIONS.md)
- [Email Routing & Contact Form](docs/EMAIL_ROUTING_AND_CONTACT.md)
- [Internationalization (`es` / `en`)](docs/I18N.md)
- [Layout & Design System](docs/LAYOUT_AND_DESIGN.md)
- [Agent Engineering Rules](AGENTS.md)

---

## Contact & License

- **Direct Email:** [`hola@bald.dog`](mailto:hola@bald.dog) (Cloudflare Email Routing catch-all `*@bald.dog`).
- **License:** GPL-3.0 License. Open source arcade preservation.
