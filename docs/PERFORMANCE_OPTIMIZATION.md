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

## Línea Base vs. Presupuesto Objetivo (Performance Budget)

| Métrica | Baseline (`v0.7.0`) | Objetivo (`v0.8.0`) | Delta Actual |
| --- | ---: | ---: | --- |
| Chunk JS máximo (`/es/u/_/`) | **6,348.4 KB** (`14q7cyotb1lv_.js`) | **< 15 KB** | Pendiente (Bloque C) |
| Chunk JS global en todas las páginas | **361.8 KB** (`09dxeyvk67o2q.js`) | **< 25 KB** | Pendiente (Bloque C) |
| JS inicial en Home (`/es/`) | **1,605.6 KB** (16 archivos) | **< 650 KB** | Pendiente (Bloques B–D) |
| JS inicial en `/es/u/_/` | **7,819.8 KB** (15 archivos) | **< 700 KB** | Pendiente (Bloques B–D) |
| HTML de `/es/games/` | **869.4 KB** (RSC 836.4 KB) | **< 120 KB** | Pendiente (Bloque E) |
| HTML de `/es/rankings/` | **869.2 KB** (RSC 836.4 KB) | **< 120 KB** | Pendiente (Bloque E) |
| HTML de Home (`/es/`) | **362.5 KB** (219 SVGs / 109.6 KB) | **< 180 KB** | Pendiente (Bloques C, E) |
| Logo en Navbar/Footer | **99.8 KB** (`1024×1024`) | **~6 KB** (`128×128`) | Pendiente (Bloque F) |
| Páginas HTML en `out/` | **573** | **~390** | Pendiente (Bloque F) |
| Tamaño total `out/` | **202.52 MB** | Menor tras limpiar duplicados | Pendiente (Bloque F) |
| Tamaño `public/images/` | **47.75 MB** | +thumbnails ligeros | Pendiente (Bloque F) |
| Tests unitarios | **109 pass / 0 fail** | 100% pass | ✅ Baseline verde |
| ESLint | **0 errors / 1 warning** | 0 errors | ✅ Baseline verde |

## Inventario de Infraestructura (Fase 4)

_Se completará tras la auditoría visual inicial vía `/browser` de Cloudflare Pages y Supabase._

### Cloudflare Pages (`balddog-main-webpage`)
- Método de despliegue: _Pendiente_
- Variables de entorno (Production / Preview): _Pendiente_
- Dominios / SSL / Bindings: _Pendiente_

### Supabase
- Tablas públicas y RLS: _Pendiente_
- RPCs públicos utilizados por la web: `get_public_arcade_stats`, `get_global_leaderboard`, `create_web_room` (_Pendiente verificación visual_)
- Auth Redirect URLs: _Pendiente_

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
