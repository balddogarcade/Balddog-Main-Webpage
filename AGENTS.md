# Reglas de Diseño y Consistencia (`AGENTS.md`)

Este archivo define reglas obligatorias que todo agente de IA debe respetar al crear o modificar páginas en `Balddog-Main-Webpage` para mantener una consistencia visual absoluta en todo el sitio.

## 1. Estructura Obligatoria de Páginas Internas

Toda página interna de navegación (ej. `/games`, `/rooms`, etc.) **DEBE** seguir exactamente esta estructura de layout, encabezados, márgenes, tipografía y breadcrumbs:

1. **Contenedor raíz:**
   ```tsx
   <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
     <Navbar />
     {/* Barra de sub-encabezado */}
     {/* <main> */}
     <Footer />
   </div>
   ```

2. **Barra de sub-encabezado (obligatoria inmediatamente debajo de `<Navbar />`):**
   - Contenedor externo: `border-b border-charcoal bg-pure-black`
   - Contenedor interno: `mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap`
   - **Lado izquierdo** (`flex items-center gap-3`):
     - Botón **Volver**:
       ```tsx
       <Link
         href="/"
         className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
       >
         <ArrowLeft className="h-3.5 w-3.5" />
         Volver
       </Link>
       ```
     - Título de la sección:
       ```tsx
       <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
         Título de la Sección
       </span>
       ```
   - **Lado derecho**: Componente `<Breadcrumb />` (`@/components/ui/breadcrumb`) comenzando siempre por `{ label: "Inicio", href: "/" }`:
     ```tsx
     <Breadcrumb
       items={[
         { label: "Inicio", href: "/" },
         { label: "Título de la Sección" },
       ]}
     />
     ```

3. **Contenedor `<main>` y Alineación Global:**
   - **SIEMPRE** usar exactamente estas clases en `<main>` para mantener los mismos márgenes, ancho máximo y espaciado vertical que `Navbar`, `Footer` y el Home:
     ```tsx
     <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
     ```
   - Todas las secciones del sitio (`Navbar`, `Hero`, secciones del Home, sub-encabezados internos, `<main>` y `Footer`) deben compartir exactamente `max-w-screen-2xl px-4 sm:px-5 lg:px-6`. Consulta [docs/LAYOUT_AND_DESIGN.md](file:///media/carlos/DATA1/DEV/Balddog-Main-Webpage/docs/LAYOUT_AND_DESIGN.md).

## 2. Prohibiciones

- **PROHIBIDO** crear encabezados alternativos dentro de `<main>` con `py-12`, kickers sueltos o `<h1>` grandes (`text-3xl sm:text-4xl`) en páginas internas de navegación.
- **PROHIBIDO** omitir el botón `Volver` o el componente `<Breadcrumb />` en páginas internas.
- **PROHIBIDO** alterar los paddings horizontales (`px-4 sm:px-5 lg:px-6`) o el ancho máximo (`max-w-screen-2xl`) respecto al resto de las páginas y secciones.

## 3. Regla Mandatoria de Observabilidad GA4 (Sin Firebase)

- **Firebase está completamente eliminado del proyecto.** No reintroducir `firebase`, `firebase/analytics`, `firebase/performance` ni variables `NEXT_PUBLIC_FIREBASE_*`.
- **SIEMPRE** que se construya un bloque fundacional (nuevas páginas, rutas API/callback, flujos Auth, descarga IPFS, Web Worker/WASM, flujos 1CC, perfil, rankings o acciones interactivas) se deben incorporar por defecto los **3 pilares sobre GA4 nativo (`gtag.js` diferido)**:
  1. **Analytics (`@/lib/analytics`):** `setAnalyticsUser(uid)` al autenticar y eventos tipados sin PII (`trackEvent`, `trackNavigation`, `trackSearch`, `trackGameCardClick`, `trackLanguageSwitch`, `trackWikiArticleRead`, `trackPwaInstallClick`, `trackPlayWebCtaClick`, `trackModal`, `trackFilter`, `trackShare`, etc.) vía `@/lib/analytics`, `@/hooks/use-analytics` o `@/components/tracked-link`.
  2. **Performance (`@/lib/performance`):** trazas ligeras sobre Web Performance API (`measureAsync` / `startTrace`) en operaciones críticas o de latencia, reportando `web_perf_timing` a GA4.
  3. **Diagnostics (`@/lib/diagnostics`):** breadcrumbs (`addBreadcrumb`) en transiciones de estado relevantes y `recordNonFatal(error, context)` en bloques `catch` críticos.
- **PROHIBIDO** enviar tokens, JWTs, contraseñas o PII en eventos, atributos de traza o breadcrumbs (sanear valores a `<= 100` caracteres).

## 3.1 Reglas de Rendimiento y Sanidad de Infraestructura (`v0.8.0+`)

- **Iconos y banderas:** PROHIBIDO importar JSONs completos de iconos (`@iconify-json/*`) o namespaces completos (`import * as Flags`). Usar `src/lib/game-icons-data.ts` (subset mínimo) y `<CountryFlag />` (`public/flags/*.svg` con `loading="lazy"`).
- **Proyección liviana de catálogo:** Usar `getPublicCatalogSummary()` en listados (`/games/`, `/rankings/`) para no serializar `history` ni `score_config` en el HTML/RSC. Reservar `getPublicGameBySlug()` para fichas de detalle.
- **Code-splitting obligatorio:** Todo modal pesado (`AuthModal`, `BugReportModal`, `ContactModal`, `LiveGamePlayerModal`, `ReplayPlayerModal`, `CreateRoomModal`, `NetplayGameModal`) y `SupporterTab` debe cargarse con `next/dynamic(..., { ssr: false })`. Mantener `Web3Provider` aislado dentro de `SupporterTab` (nunca en `RootLayout`).
- **Imágenes:** Toda card de catálogo debe usar `preferThumb` en `<GameImage />` (`flyer-thumb.webp` 400px). Mantener `fetchPriority="high"` en el Hero LCP y `loading="lazy"` + `decoding="async"` debajo del fold.
- **Sanidad Cloudflare y Supabase:** Antes de cerrar cambios que afecten variables, rutas, esquema o assets, verificar que no queden elementos huérfanos en Cloudflare Pages (`balddog-main-webpage`, Direct Upload) ni en Supabase (`bd-android`). No ejecutar borrados destructivos en Supabase sin confirmación explícita del usuario.

## 4. Replays (`.bsv.zst` + `.bsv.gz`) y Caché de Imágenes
- `src/lib/bsv-parser.ts` utiliza `fzstd` para descomprimir `.bsv.zst` y `DecompressionStream("gzip")` para `.bsv.gz` mediante detección por *magic bytes*. Mantener ambos caminos al modificar el reproductor de replays.
- Toda imagen IPFS en componentes UI **DEBE** renderizarse con `<IpfsImage />` (`src/components/games/ipfs-image.tsx`), que resuelve URLs directas a gateways IPFS permitidos con rotación automática en `onError` y caché HTTP nativa en el cliente. No relajar la allowlist SSRF en `src/lib/image-proxy-utils.ts`. Consulta [docs/IMAGE_CACHING_AND_COMPRESSION.md](file:///media/carlos/DATA1/DEV/Balddog-Main-Webpage/docs/IMAGE_CACHING_AND_COMPRESSION.md).

---

## 5. Reglas de Comunicación, Git y Commits

1. **Idioma obligatorio:**
   - **SIEMPRE** comunícate con el usuario en **español** (respuestas, explicaciones, preguntas, reportes y errores).
   - **SIEMPRE** redacta tanto el título como la descripción (cuerpo) de cada commit en **inglés**.
2. **Autoría exclusiva (`cjbaezilla`) — Prohibido co-autorear commits:**
   - **NUNCA** agregues líneas `Co-authored-by:` ni atribución a IA/herramientas en los mensajes de commit.
   - El **único autor** de todos los commits debe ser siempre **`cjbaezilla`**.
3. **Verificación obligatoria de secretos antes de hacer commit:**
   - **SIEMPRE** revisa `git diff` / `git diff --cached` antes de hacer `git add` o `commit` para asegurar que **no** se incluyan API keys privadas, tokens Cloudflare/Supabase (`service_role`), JWTs, `.env.local`, `.dev.vars` ni credenciales hardcodeadas.
4. **Título y descripción obligatorios en cada commit:**
   - Incluye siempre un **título** claro y conciso seguido de un **cuerpo descriptivo** detallando qué se modificó, por qué y su impacto.

---

## 6. Protocolo Obligatorio: Versionamiento, `CHANGELOG.md` y Releases

1. **Versionamiento SemVer y `CHANGELOG.md`:**
   - Todo cambio relevante para el usuario/web debe registrarse en `CHANGELOG.md` bajo `## [Unreleased]` siguiendo *Keep a Changelog*, **sin crear tags** hasta publicar un release.
   - Los cambios puramente internos (`docs/`, `AGENTS.md`, `.agents/skills/`) no requieren entrada en `CHANGELOG.md`.
   - **NUNCA** crees tags `vX.Y.Z` para cambios internos sin intención de publicar: cualquier tag `v*.*.*` dispara `.github/workflows/release.yml`, publica un GitHub Release y despliega a Cloudflare Pages.
   - Al preparar un release `vX.Y.Z`, actualiza `package.json` (`version`), mueve los ítems de `[Unreleased]` a `[X.Y.Z] - YYYY-MM-DD` y actualiza los enlaces comparativos antes de crear el tag.
2. **Runbook operativo:** Consulta `.agents/skills/release-management/SKILL.md` y `.agents/skills/firebase-observability/SKILL.md`.

---

## 7. Protocolo Obligatorio: Calidad CI y Unit Tests

- Antes de pushear cambios, ejecuta localmente:
  - `npm run lint`
  - `npm test` (`node --no-warnings --test src/**/*.test.ts`)
  - `npm run build`
- Toda lógica pura nueva (verificación IPFS/LRU, codificador BSV1, remapeo de controles, saneador Diagnostics/Performance, validación de redirects Auth) **DEBE** incluir unit tests en `src/**/*.test.ts`.

---

## 8. Donaciones Cripto Directas y Supporter Vitalicio (`👑`)

- **Documentación:** Consulta [docs/CRYPTO_DONATIONS.md](file:///media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage/docs/CRYPTO_DONATIONS.md) para el catálogo de las 18 redes, direcciones oficiales, watcher periódico en GitHub Actions (`.github/workflows/donations-watcher.yml`), notificación a `bald.dog.arcade@gmail.com` y autenticación Web3 (SIWE).
- **Invariante de Seguridad:** **NUNCA** expongas `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`, `DISCORD_BUG_WEBHOOK_URL` ni `DISCORD_CONTACT_WEBHOOK_URL` en componentes cliente (`"use client"`), documentación ni commits. El flujo legacy de Flow Chile fue purgado completamente.
- **Contacto y Email Routing (`hola@bald.dog`):** Consulta [docs/EMAIL_ROUTING_AND_CONTACT.md](file:///media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage/docs/EMAIL_ROUTING_AND_CONTACT.md). El formulario de contacto (`POST /api/contact`) y el reporte de bugs (`POST /api/bug-report`) comparten `functions/_lib/turnstile.ts` y publican únicamente en webhooks de foros de Discord (`allowed_mentions: { parse: [] }`).
- **Rutas Dinámicas Estáticas:** Las rutas infinitas (`/u/*`, `/replays/*`, `/room/*`, y fallback `/games/*`) se sirven mediante `functions/{u,replays,room,games}/[[path]].ts` (`functions/_lib/spa-fallback.ts`) usando `env.ASSETS.fetch()`.
- **Insignia `👑` Global:** Usa `<UsernameWithBadge />` (`src/components/ui/username-with-badge.tsx`) y `getSupporterUsernames()` (`src/lib/supporters.ts`, vía RPC `get_supporter_usernames`) en cualquier vista nueva que muestre nombres de usuario.

---

## 9. SEO, Wiki Estática y Datos Estructurados (JSON-LD)

- **Documentación:** Consulta [docs/SEO_AND_SEARCH_CONSOLE.md](file:///media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage/docs/SEO_AND_SEARCH_CONSOLE.md).
- **Canónicos y títulos:** Toda nueva ruta pública debe definir `alternates.canonical` (con *trailing slash*) y un `title` sin repetir `bald.dog ARCADE` (ya lo añade el `template` en `src/app/layout.tsx`).
- **Rutas privadas/placeholder:** Cualquier shell `_` o ruta privada debe incluir `robots: { index: false, ... }` y estar excluida en `src/app/robots.ts`.
- **Wiki (`/wiki/[slug]/`):** Al añadir guías en `src/data/wiki.ts`, se generan automáticamente rutas estáticas `/wiki/<slug>/` y entradas en `src/app/sitemap.ts`. Usa slugs reales de juegos en `links` para mantener el enlazado interno sin 404.
- **Imágenes SEO:** Las portadas y capturas de juegos deben llevar atributos `alt` descriptivos con título, tipo de imagen y sistema.

---

## 10. Iconografía Arcade (`@iconify-json/game-icons`)

- El proyecto incluye **`@iconify-json/game-icons`** y **`@iconify/react`** para enriquecer la UI con iconos temáticos de **géneros**, **controles retro**, **modos de juego** e **insignias**.
- Mantén **`lucide-react`** para iconografía de navegación y utilidades estándar (volver, compartir, buscar, candado, loaders).
- **Rendimiento:** **NO** importes `icons.json` completo de `@iconify-json/game-icons` en componentes `"use client"`. Registra/importa únicamente los iconos concretos que necesites (idealmente desde un helper compartido) para mantener el bundle estático ligero y 100% offline.
- Consulta la guía de uso y sugerencias por género en [docs/LAYOUT_AND_DESIGN.md](file:///media/carlos/DATA1/DEV/BALD-DOG/Balddog-Main-Webpage/docs/LAYOUT_AND_DESIGN.md).
