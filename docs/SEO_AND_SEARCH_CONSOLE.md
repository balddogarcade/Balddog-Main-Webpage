# SEO Orgánico, Open Graph, Datos Estructurados y Search Console (`v0.8.0`)

Arquitectura SEO integral de **bald.dog ARCADE** (`https://bald.dog`), actualizada a plataforma **100% Web/PWA** sin referencias obsoletas a la app Android descontinuada.

---

## 1. Sitemap y Robots (`src/app/sitemap.ts` y `src/app/robots.ts`)

- **`https://bald.dog/sitemap.xml`** (`force-static`):
  - Rutas localizadas (`/es/` y `/en/`) con `alternates.languages` incluyendo **`es`**, **`en`** y **`x-default`** (apuntando a `/es/`).
  - Rutas principales: `/`, `/games/`, `/rankings/`, `/rankings/[tab]/`, `/rooms/`, `/wiki/`.
  - Guías estáticas de Wiki: `/wiki/[slug]/` generadas desde `WIKI_ARTICLES` (`src/data/wiki.ts`).
  - Fichas de juego estáticas: `/games/[slug]/` generadas desde `getPublicCatalog()` (`src/lib/games.ts`).
- **`https://bald.dog/robots.txt`** (`force-static`):
  - Permite rastreo general (`Allow: /`) y bloquea rutas privadas o shells placeholder (`/profile/`, `/es/profile/`, `/en/profile/`, `/auth/`, `/api/`, `/games/_/`, `/replays/_/`, `/room/_/`, `/u/_/`).

---

## 2. Redirecciones Multilingües en el Edge (`functions/_middleware.ts`)

- Las rutas raíz legacy duplicadas (`src/app/games/*`, `src/app/rankings/*`, `src/app/rooms`, `src/app/wiki/*`, `src/app/profile`, `src/app/replays/*`, `src/app/room/*`, `src/app/u/*`) fueron eliminadas del export estático (`out/` pasó de 573 a ~390 páginas).
- `functions/_middleware.ts` intercepta las rutas sin prefijo de idioma y responde con **`302` + `Vary: Accept-Language`** hacia `/es/...` o `/en/...` según la cabecera `Accept-Language`.

---

## 3. Meta Tags, Canónicos y Open Graph (`1200×630`)

- **Imagen Open Graph oficial:** `public/images/og-default.png` (**1200×630 PNG**), generada de forma reproducible mediante `scripts/generate-og-image.py` a partir de `hero_web_bg.webp` y `logo-neogeo.webp`.
- **Metadatos raíz y por idioma (`src/app/layout.tsx`, `src/app/[locale]/layout.tsx`):**
  - `openGraph.images`: `/images/og-default.png` (`1200×630`).
  - `openGraph.alternateLocale`: `en_US` en `/es/` y `es_ES` en `/en/`.
  - `twitter.card`: `summary_large_image`, `twitter.site`: `@BaldDogArcade`, `twitter.creator`: `@cjbaezilla`.
  - `title.template`: `"%s | bald.dog ARCADE"`.
- **Inyección Open Graph / Canonical en el Edge (`functions/_lib/og-meta.ts`):**
  - Para rutas dinámicas compartibles (`/u/[username]`, `/replays/[id]`, `/room/[id]`), las Cloudflare Pages Functions reemplazan cualquier `<link rel="canonical">` previo e inyectan `canonical`, `og:type`, `og:site_name`, `og:title`, `og:description`, `og:image`, `og:image:alt`, `og:url`, `twitter:card`, `twitter:site`, `twitter:title`, `twitter:description`, `twitter:image` y `JSON-LD` cuando aplica.
- **Imágenes y atributos `alt`:** Toda portada o captura incluye título del juego, tipo de imagen y sistema arcade.

---

## 4. Datos Estructurados (JSON-LD)

| Ruta | Schemas inyectados | Archivo |
| --- | --- | --- |
| `/es/`, `/en/` (Global por locale) | `@graph`: `Organization`, `WebSite` (con `SearchAction`), `WebApplication` | `src/app/[locale]/layout.tsx` |
| `/[locale]/games/[slug]/` | `VideoGame` (`gamePlatform: "Web Browser"`, `playMode`), `BreadcrumbList`, `VideoObject` (si existe `youtube_video_id`) | `src/app/[locale]/games/[slug]/page.tsx` |
| `/[locale]/wiki/` | `FAQPage`, `HowTo` | `src/app/[locale]/wiki/page.tsx` |
| `/[locale]/wiki/[slug]/` | `BreadcrumbList`, `HowTo` o `TechArticle`, `FAQPage` (si existe `faq`) | `src/app/[locale]/wiki/[slug]/page.tsx` |

> Se eliminó el esquema obsoleto `MobileApplication` (`Android 8.0+`) y el artefacto `public/.well-known/assetlinks.json`.

---

## 5. Google Search Console, Bing y Cloudflare

- **Google Search Console (`sc-domain:bald.dog`):** Verificado por DNS, vinculado a la propiedad GA4 `balddog` (`565823188`).
- **Sitemap:** `https://bald.dog/sitemap.xml` (con `x-default`).
- **Cloudflare (`bald.dog`):** `Always Use HTTPS`, redirección `www.*` → `https://bald.dog`, `Crawler Hints` (IndexNow), HTTP/3 y Brotli.
- **Verificación post-despliegue (`v0.8.0` — 2026-12-25 vía `/browser`):**
  - **Sitemap:** `https://bald.dog/sitemap.xml` reenviado el `25 dic 2026`, estado **`Correcto`**, páginas descubiertas: **148 → 370** (`x-default` presente en todas).
  - **Inspección de URLs:**
    - `https://bald.dog/es/`: **`La URL está en Google`** (indexada, canónica coincidente, HTTPS, crawl permitido).
    - `https://bald.dog/es/games/`: **`La URL está en Google`** (indexada, canónica coincidente, HTTPS, crawl permitido).
  - **Mejoras:** Breadcrumbs **44 válidas / 0 inválidas**, Videos **42 válidos / 0 inválidos**, HTTPS **68 / 0 no-HTTPS**.
  - **Cobertura (`20/12/26`):** `202` indexadas, `282` no indexadas.
  - **Auditoría detallada de pendientes (`v0.8.1` vía `/browser`):**
    - **5 URLs 404** (ruido externo/builds antiguos): 2 fuentes `.woff2` antiguas, `http://bald.dog/&`, `/día`, `/day`.
    - **2 canónicas distintas:** `/es/games/nrallyx/` (Google había seleccionado `www.bald.dog/games/nrallyx/`, ya redirigida) y `/es/games/robocop/` (ya reconciliada en Inspección de URLs).
    - **40 duplicadas sin canónica:** validación en curso desde el `14/12/26` (rutas legacy `www.bald.dog` y sin prefijo `/es/`).
    - **114 videos no indexados:** motivo único `El vídeo no está en una página de visualización` (comportamiento esperado para embeds secundarios de YouTube en fichas de juego).
