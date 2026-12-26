# Optimización Integral de Rendimiento, GA4 y SEO (`Balddog-Main-Webpage` → `v0.8.0`)

Documento vivo de seguimiento para el plan maestro de **62 fases** que optimiza el rendimiento web (JS, HTML/RSC, imágenes, caché y rutas), elimina por completo Firebase y los artefactos de la app Android descontinuada, migra a **Google Analytics 4 (`gtag.js`)** nativo, moderniza el **SEO técnico (OG `1200×630`, JSON-LD, sitemap)** y mantiene **Cloudflare Pages** y **Supabase** en estado limpio y sincronizado.

## Metodología

- **Auditoría automatizada:** `npm run audit:bundle` (`scripts/audit-bundle.mjs`) mide tamaño de HTML, payload RSC, conteo y peso de SVGs inline, peso de JS/CSS por ruta clave, top 15 chunks, conteo de páginas HTML exportadas y tamaño de `public/images/` y `public/wasm/`.
- **Baseline oficial:** [`docs/baselines/2026-12-baseline.json`](./baselines/2026-12-baseline.json)
- **Trazabilidad:** Un commit atómico por fase en la rama `main` (`<tipo>(phase-XX): <resumen>`).
- **Regla de sanidad:** Cada cambio que afecte variables, rutas, esquema o assets se verifica contra Cloudflare Pages y Supabase para evitar elementos huérfanos.

```mermaid
flowchart LR
  A["Bloque A<br/>F1-4 Baseline"] --> B["Bloque B<br/>F5-17 GA4 & Web/PWA"]
  B --> C["Bloque C<br/>F18-26 Bundles JS"]
  C --> D["Bloque D<br/>F27-32 Code-Splitting"]
  D --> E["Bloque E<br/>F33-37 HTML/RSC"]
  E --> F["Bloque F<br/>F38-43 Imágenes/Caché"]
  F --> G["Bloque G<br/>F44-50 SEO/OG/Sitemap"]
  G --> H["Bloque H<br/>F51-56 CF/Supabase/GA4/GSC"]
  H --> I["Bloque I<br/>F57-62 Docs v0.8.0"]
```

## Línea Base vs. Resultado Medido (`v0.8.0`)

| Métrica | Baseline (`v0.7.0`) | Medido (`v0.8.0`) | Delta Real |
| --- | ---: | ---: | ---: |
| Chunk JS máximo (`/es/u/_/`) | **6,348.4 KB** (`14q7cyotb1lv_.js`) | **262.5 KB** (`1k_-q1--reeco.js`) | **-95.9%** ✅ |
| JS inicial en `/es/u/_/` | **7,819.8 KB** (15 archivos) | **1,056.8 KB** (14 archivos) | **-86.5%** ✅ |
| JS inicial en Home (`/es/`) | **1,605.6 KB** (16 archivos) | **1,039.1 KB** (14 archivos) | **-35.3%** ✅ |
| JS inicial en `/es/games/` | **1,436.9 KB** (13 archivos) | **971.0 KB** (13 archivos) | **-32.4%** ✅ |
| JS inicial en `/es/rankings/` | **1,500.5 KB** (14 archivos) | **1,001.3 KB** (13 archivos) | **-33.3%** ✅ |
| JS inicial en `/es/profile/` | **1,624.9 KB** (16 archivos) | **1,008.2 KB** (14 archivos) | **-38.0%** ✅ |
| HTML de `/es/games/` | **869.4 KB** (RSC 836.4 KB) | **234.4 KB** (RSC 201.2 KB) | **-73.0%** ✅ |
| HTML de `/es/rankings/` | **869.2 KB** (RSC 836.4 KB) | **234.0 KB** (RSC 201.0 KB) | **-73.1%** ✅ |
| HTML de Home (`/es/`) | **362.5 KB** (219 SVGs / 109.6 KB) | **347.7 KB** (194 SVGs / 92.2 KB) | **-4.1%** ✅ |
| Logo `brand-logo-arcade-128.webp` | **99.8 KB** (`1024×1024`) | **5.8 KB** (`128×128`) | **-94.2%** ✅ |
| Thumbnails `flyer-thumb.webp` (154) | **21.89 MB** (flyers full) | **6.45 MB** (`400px` WebP) | **-70.5%** ✅ |
| Páginas HTML en `out/` | **573** | **384** | **-33.0%** ✅ |
| Tamaño total `out/` | **202.52 MB** | **167.46 MB** | **-17.3%** ✅ |
| Tests unitarios | **109 pass / 0 fail** | **114 pass / 0 fail** | **+5 tests** ✅ |
| ESLint | **0 errors / 1 warning** | **0 errors / 1 warning** | ✅ Verde |

## Inventario de Infraestructura (Fase 4 — Validado vía `/browser`)

### Cloudflare Pages (`balddog-main-webpage`)
- **Método de despliegue:** **Direct Upload** (`npm run deploy` → `wrangler pages deploy out`). 248 deploys totales; último en `main`.
- **Dominios / SSL:** `bald.dog` (Active, SSL), `www.bald.dog` (Active, SSL), `balddog-main-webpage.pages.dev`.
- **Variables de entorno (solo nombres, todas Secret):**
  - Production (8): `DISCORD_BUG_WEBHOOK_URL`, `DISCORD_CONTACT_WEBHOOK_URL`, `EMAIL_FROM`, `RESEND_API_KEY`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `TURNSTILE_SECRET_KEY`.
  - Preview (0): ninguna.
  - `NEXT_PUBLIC_FIREBASE_*`: no presentes en CF Pages (los `NEXT_PUBLIC_*` se inyectan en build local).
- **Bindings / Runtime:** sin bindings; Placement `Default`, compatibility date `2026-11-23`, flag `nodejs_compat`, `Fail open`, Preview público.

### Supabase (`bd-android` / `ypsienauihfrzesknwvt`)
- **Proyecto:** `bd-android` (`us-west-2`, Free plan, Nano, Healthy). Última migración: `fix_tetrisp2_score_config`.
- **Tablas `public` (15, todas con RLS habilitado):** `games` (~164), `profiles` (~194), `high_scores` (~144), `match_history` (~1,542), `user_game_stats` (~1,223), `user_follows` (~353, Realtime), `rooms` (~3, Realtime), `matchmaking_queue` (~1, Realtime), `room_session_snapshots` (~4, deny-all), `room_messages` (0, Realtime), `user_wallets` (~2), `donation_watcher_state` (~17, deny-all), `crypto_donations` (0), `friendships` (0), `game_bios` (0).
- **RPCs públicos verificados:** `get_public_arcade_stats()`, `get_global_leaderboard(...)`, `create_web_room(...)` (47 funciones `SECURITY DEFINER` en `public`).
- **Edge Functions (3):** `notify-discord-record`, `send-welcome-email`, `turn-credentials`.
- **Triggers `public` (4):** `trg_high_scores_discord_verified_insert/update`, `trg_snapshot_playing_room_del/insupd`.
- **Auth URLs:** Site URL `https://bald.dog`. Los 2 deep links legacy Android (`dog.bald.arcade://login-callback`, `dog.bald.arcade://reset-password`) fueron **eliminados** en `v0.8.1`; los 6 URLs web permanecen intactos.
- **Limpieza de huérfanos ejecutada (`2026-12-26` — `docs/sql/2026-12-supabase-orphan-cleanup.sql`):**
  - Eliminada tabla `public.friendships` (`0` filas, `0` FKs) y los **7 RPCs sin uso**: `get_follow_list(uuid, text, integer, integer)`, `get_game_leaderboard(uuid, integer, integer)`, `get_public_profile(uuid)`, `send_room_message(uuid, text)`, `find_or_enqueue_match(text, text, text)`, `cancel_matchmaking()`, `touch_matchmaking_heartbeat()`.
  - Verificado post-cleanup: `public.game_bios` (con FK activa `games_bios_id_fkey`), `get_follow_list(uuid, text)`, `get_game_leaderboard_v2`, `get_public_web_profile` y `post_room_message` siguen intactos.

## Registro de Checkpoints por Bloque

| Checkpoint | Fase | Fecha | Estado | Notas |
| --- | :---: | --- | --- | --- |
| Baseline inicial | 2 | 2026-12-25 | ✅ Completado | `docs/baselines/2026-12-baseline.json` (109 tests pass, 0 lint errors) |
| GA4 y retiro Android | 17 | — | ⏳ Pendiente | — |
| Bundles JS críticos | 26 | — | ⏳ Pendiente | — |
| Code-splitting modales | 32 | — | ⏳ Pendiente | — |
| HTML/RSC y Hero SSG | 37 | — | ⏳ Pendiente | — |
| Imágenes, caché y rutas | 43 | — | ⏳ Pendiente | — |
| SEO, OG y sitemap | 50 | — | ⏳ Pendiente | — |
| CF, Supabase, Deploy, GA4, GSC | 56 | — | ⏳ Pendiente | — |
| Cierre v0.8.0 | 62 | — | ⏳ Pendiente | — |

## Detalle de Métricas Baseline por Ruta (`2026-12-baseline.json`)

| Ruta | HTML (KB) | RSC (KB) | JS (KB) | Archivos JS | CSS (KB) | SVGs | Peso SVG (KB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `es/index.html` | 362.5 | 63.5 | 1,605.6 | 16 | 123.0 | 219 | 109.6 |
| `en/index.html` | 360.9 | 61.9 | 1,605.6 | 16 | 123.0 | 219 | 110.3 |
| `es/games/index.html` | 869.4 | 836.4 | 1,436.9 | 13 | 123.0 | 31 | 16.4 |
| `es/rankings/index.html` | 869.2 | 836.4 | 1,500.5 | 14 | 123.0 | 31 | 16.4 |
| `es/profile/index.html` | 75.2 | 42.2 | 1,624.9 | 16 | 123.0 | 31 | 16.4 |
| `es/wiki/index.html` | 74.5 | 41.6 | 1,474.7 | 14 | 123.0 | 31 | 16.4 |
| `es/rooms/index.html` | 81.1 | 41.4 | 1,463.6 | 13 | 123.0 | 39 | 19.4 |
| `es/u/_/index.html` | 71.9 | 40.2 | 7,819.8 | 15 | 123.0 | 30 | 16.1 |
