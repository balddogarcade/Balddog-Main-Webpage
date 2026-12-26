# Analítica Web (GA4 Nativo) y Mantenimiento de Base de Datos

Desde la versión **`0.8.0`**, **bald.dog ARCADE** eliminó por completo el SDK de Firebase (`firebase`, `firebase/analytics`, `firebase/performance`) heredado de la app Android descontinuada y opera con **Google Analytics 4 (`gtag.js`) nativo y diferido**, complementado con Cloudflare Web Analytics.

---

## 1. Google Analytics 4 (`balddog` / `G-9FEJSY8QNF`)

- **Cuenta / Propiedad:** `balddog` (`565823188`), zona horaria `GMT-03:00`, moneda `USD`.
- **Web Data Stream:** `bald.dog Web` (`https://bald.dog`, Stream ID `16431081575`).
- **Measurement ID:** `G-9FEJSY8QNF` (configurado localmente en `.env.local` como `NEXT_PUBLIC_GA_MEASUREMENT_ID` para el build estático Direct Upload en Cloudflare Pages).
- **Enhanced Measurement:** Los **7 toggles** activos (`page_view`, scrolls, outbound clicks, site search, form interactions, video engagement, file downloads).
- **Vínculo legacy Firebase:** Existe un vínculo histórico al proyecto Firebase `balddog` (`362986791232`, vinculado el 25 nov 2026). La UI de GA4 no ofrece botón de desvincular (se realiza desde Firebase Console → Project Settings → Integrations), lo cual requiere habilitar MFA/2SV en la cuenta Google `bald.dog.arcade@gmail.com`. El Web Data Stream `bald.dog Web` (`G-9FEJSY8QNF`) opera de forma independiente.

### Implementación Técnica en la Web

- **`src/lib/analytics-utils.ts`:**
  - Lee `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
  - Respeta **Do Not Track** (`navigator.doNotTrack === "1"`).
  - Inicializa `window.dataLayer` y `window.gtag` de forma síncrona (ningún evento temprano se pierde) y **difiere la inyección de `googletagmanager.com/gtag/js`** usando `requestIdleCallback` (timeout `2500ms`, fallback `setTimeout(..., 1500)`) para no competir con el render crítico ni el LCP.
  - Redacta automáticamente emails, `Bearer` tokens y JWTs y trunca strings a `<= 100` caracteres.
  - Mapea rutas localizadas a `content_group` (`home`, `catalog`, `game_detail`, `rankings`, `rooms`, `profile`, `wiki`, `replay`, `auth`, `other`).
- **`src/lib/analytics.ts`:** API tipada y SSR-safe para todos los eventos de la plataforma.
- **`src/lib/performance.ts` + `src/lib/performance-utils.ts`:** Sustituyen Firebase Performance usando la API estándar del navegador (`performance.now`, `performance.mark`, `performance.measure`) y enviando `web_perf_timing` a GA4.
- **`src/lib/diagnostics.ts`:** Mantiene breadcrumbs (ring buffer de 50) y captura global de errores (`web_nonfatal_error`).
- **`src/components/analytics-provider.tsx`:** Emite `page_view` en cada navegación del App Router con `locale` y `content_group`, y observa **Core Web Vitals** (`LCP`, `CLS`, `INP`) vía `PerformanceObserver` nativo enviando `web_vital` al ocultar/salir de la página.

---

## 2. Taxonomía de Eventos GA4

| Evento | Parámetros principales | Origen |
| --- | --- | --- |
| `page_view` | `page_path`, `page_title`, `page_location`, `locale`, `content_group` | `AnalyticsProvider` |
| `web_vital` | `metric_name` (`LCP`/`CLS`/`INP`), `metric_value`, `metric_rating` | `AnalyticsProvider` |
| `web_perf_timing` | `trace_name`, `duration_ms`, `status`, atributos | `measureAsync` / `startTrace` |
| `web_nonfatal_error` | `area`, `action`, `message`, `last_breadcrumb` | `recordNonFatal` / global handlers |
| `navigation_click` | `destination`, `source`, `label`, `external` | `TrackedLink`, `Navbar`, `Footer`, `Hero` |
| `pwa_install_click` | `source`, `url` | Flujos Web/PWA |
| `play_web_cta_click` | `source`, `label` | CTAs principales |
| `game_card_click` | `game_slug`, `source`, `system` | `GameCard` |
| `search` | `search_term`, `results_count` | `CatalogGrid` (evento estándar GA4) |
| `filter_change` | `filter_type`, `value`, `source` | `CatalogGrid`, `RankingsView`, `WikiBrowser` |
| `language_switch` | `from_locale`, `to_locale`, `path` | `LanguageSwitcher` |
| `wiki_article_read` | `slug`, `locale`, `category` | `WikiBrowser` |
| `modal_interaction` | `modal_name`, `action`, `context` | Modales principales |
| `share` | `content_type`, `item_id`, `method` | Replays, Rankings, Perfiles |
| `game_launch` | `game_slug`, `mode` | `LiveGamePlayerModal` |
| `game_session_end` | `game_slug`, `duration_seconds`, `score`, `is_1cc` | `LiveGamePlayerModal` |
| `emulator_error` | `game_slug`, `stage`, `reason` | `LiveGamePlayerModal` |
| `rom_download_started/completed/failed` | `game_slug`, `from_cache` | `ipfs-loader` |
| `replay_watch_start` / `replay_watch_complete` | `replay_id`, `game_slug`, `duration_seconds` | `ReplayPlayerModal` |
| `leaderboard_score_submit` | `game_slug`, `score`, `is_new_record` | `LiveGamePlayerModal` |
| `new_record_achieved` | `game_slug`, `score` | `LiveGamePlayerModal` |
| `netplay_room_created` / `joined` / `match_started` / `ended` | `game_slug`, `method`, etc. | Netplay |
| `supporter_wallet_connect` | `network`, `method` | `SupporterTab` |
| `donation_address_copy` | `network`, `symbol` | `SupporterTab` |
| `login` / `sign_up` / `auth_logout` / `auth_password_reset` | `method` | `AuthModal` / `AuthContext` |
| `contact_submitted` / `bug_report_submitted` | `category`, `locale` | Modales de soporte |

---

## 3. Eventos Clave y Dimensiones Personalizadas (Verificados vía `/browser`)

### Eventos clave (`Key Events` — 8 activos en propiedad `565823188`)
- `sign_up` *(preexistente, activo)*
- `game_launch` *(preexistente, activo)*
- `leaderboard_score_submit` *(preexistente)*
- `new_record_achieved` *(preexistente)*
- `netplay_room_created` *(creado en v0.8.0)*
- `supporter_wallet_connect` *(creado en v0.8.0)*
- `contact_submitted` *(creado en v0.8.0)*
- `purchase` *(default del sistema)*
- ~~`apk_download_click`~~ *(desmarcado como Key Event en `v0.8.1` vía `/browser`)*

### Dimensiones personalizadas (ámbito `Evento` — 7 creadas en Fase 17)
- `game_slug`
- `locale`
- `content_group`
- `method`
- `network`
- `mode`
- `area`

---

## 4. Cloudflare Web Analytics (`bald.dog`)

- Habilitado a nivel de zona en Cloudflare (`auto_install: True`, `site_tag: daaa548cd2a240fcb97a9f2b03f986d4`).
- Cloudflare inyecta automáticamente `static.cloudflareinsights.com/beacon.min.js`. No agregarlo manualmente en `src/app/layout.tsx`.

---

## 5. Mantenimiento Automático en Supabase (`pg_cron`)

- El proyecto Supabase compartido (`bd-android` / `ypsienauihfrzesknwvt`) ejecuta `cleanup-stale-rooms` cada 5 minutos para cerrar salas inactivas > 30 min (`public.cleanup_stale_rooms()`).
- `src/lib/open-rooms.ts` consulta `get_public_open_rooms()` y `get_matchmaking_stats()` con `cache: "no-store"` sin exponer `endpoint` ni PII.
