# SEO Orgánico, Datos Estructurados y Search Console

Este documento resume la arquitectura SEO de **bald.dog ARCADE** (`https://bald.dog`) y los servicios externos vinculados para indexación, analítica y resultados enriquecidos.

---

## 1. Sitemap y Robots (`src/app/sitemap.ts` y `src/app/robots.ts`)

- **`https://bald.dog/sitemap.xml`** (`force-static`):
  - Rutas principales: `/`, `/games/`, `/rankings/`, `/rooms/`, `/wiki/`, `/privacy/`, `/terms/`.
  - Rutas estáticas de guías Wiki: `/wiki/[slug]/` generadas desde `WIKI_ARTICLES` (`src/data/wiki.ts`).
  - Rutas estáticas de fichas de juego: `/games/[slug]/` generadas desde `getPublicCatalog()` (`src/lib/games.ts`).
- **`https://bald.dog/robots.txt`** (`force-static`):
  - Permite rastreo general (`Allow: /`) y bloquea rutas privadas o shells placeholder (`/profile/`, `/auth/`, `/api/`, `/games/_/`, `/replays/_/`, `/room/_/`, `/u/_/`).

---

## 2. Meta Tags, Canónicos y OpenGraph Dinámico

- **Canónicos explícitos (`alternates.canonical`)**: Todas las rutas públicas indexables declaran su URL canónica con *trailing slash* (`trailingSlash: true` en `next.config.ts`) para evitar duplicados por query strings (ej. `/games/?sort=playtime`).
- **Títulos y descripciones orientados a CTR**: `src/app/layout.tsx` define `template: "%s | bald.dog ARCADE"`; las subpáginas no deben repetir `bald.dog ARCADE` en su `title`.
- **OpenGraph dinámico en replays (`functions/replays/[[path]].ts`)**: Para URLs `/replays/<username>-<game_uuid>/`, la Pages Function consulta los metadatos del juego en Supabase REST API e inyecta `<title>`, `og:title`, `og:description`, `og:image` y `twitter:image` en el shell estático.
- **Atributos `alt` en imágenes**: Toda portada o captura de juego (`GameCard`, `GameDetailView`) debe incluir título, tipo de imagen y sistema (p. ej. `"Metal Slug 3 — portada arcade NeoGeo"`).

---

## 3. Datos Estructurados (JSON-LD)

| Ruta | Schemas inyectados | Archivo |
| --- | --- | --- |
| `/` (Global) | `MobileApplication` | `src/app/layout.tsx` |
| `/games/[slug]/` | `VideoGame`, `BreadcrumbList`, `VideoObject` (si existe `youtube_video_id`) | `src/app/games/[slug]/page.tsx` |
| `/wiki/` | `FAQPage`, `HowTo` | `src/app/wiki/page.tsx` |
| `/wiki/[slug]/` | `BreadcrumbList`, `HowTo` o `TechArticle`, `FAQPage` (si existe `faq`) | `src/app/wiki/[slug]/page.tsx` |

- Validado con **Google Rich Results Test** (`0` errores críticos) y **Schema Markup Validator** (`0` errores, `0` advertencias en `/games/mslug3/`).

---

## 4. Wiki Long-Tail y Enlazado Interno

- Las guías viven en `src/data/wiki.ts` y se generan estáticamente en `/wiki/[slug]/` mediante `generateStaticParams()`.
- `WikiBrowser` (`src/components/wiki-browser.tsx`) sincroniza la navegación con `/wiki/<slug>/` y mantiene compatibilidad con `/wiki/?article=<slug>`.
- Cada sección puede declarar `links` internos hacia fichas de juegos reales (`/games/<slug>/`), `/rankings/` y `/rooms/`.

---

## 5. Motores de Búsqueda, Cloudflare y YouTube

- **Google Search Console (`sc-domain:bald.dog`)**: Verificado por DNS, asociado con la propiedad GA4 **`balddog` (`565823188`)** y con `https://bald.dog/sitemap.xml` enviado.
- **Bing Webmaster Tools**: Importado desde Google Search Console con `https://bald.dog/sitemap.xml` enviado.
- **Cloudflare (`bald.dog`)**:
  - `Always Use HTTPS` activado en *SSL/TLS → Edge Certificates*.
  - Regla de redirección 301 `www.*` → `https://bald.dog` en *Rules → Redirect Rules*.
  - `Crawler Hints` (IndexNow) activado en *Caching → Configuration*.
- **YouTube**: Canal oficial `@BaldDogArcade` (`https://www.youtube.com/@BaldDogArcade`).
