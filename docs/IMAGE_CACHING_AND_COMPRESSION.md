# Caché y Carga de Imágenes en Cloudflare Pages

Este documento detalla la arquitectura de carga y caché de imágenes estáticas, de Supabase Storage y de IPFS en `Balddog-Main-Webpage` (`bald.dog`).

---

## 1. Carga Directa de Imágenes IPFS en el Cliente (`<IpfsImage />`)

Las portadas y galerías históricas de juegos (`url_image_marquee`, `url_image_ingame`, `url_image_title`, `url_image_cabinet`, `url_image_flyer`) residen en IPFS. Para operar 100% gratis sin consumir CPU de Workers ni cuotas de transformación:

1. **Validación Anti-SSRF (`src/lib/image-proxy-utils.ts`):**
   - `parseIpfsImageUrl()` valida que la URL pertenezca a gateways IPFS permitidos (`gateway.pinata.cloud`, `ipfs.io`, `dweb.link`, `w3s.link`, `cloudflare-ipfs.com`) con ruta `/ipfs/<cid>...`, o al esquema `ipfs://<cid>...`.
   - Bloquea IPs privadas, puertos no estándar, credenciales embebidas y *path traversal* (`..`).
2. **Rotación Automática de Gateways en Cliente (`src/components/games/ipfs-image.tsx`):**
   - `resolveDirectIpfsImageUrls()` genera la lista ordenada de URLs directas HTTPS (`gateway.pinata.cloud` → `ipfs.io` → `dweb.link`).
   - Si un gateway falla al cargar (`onError`), `<IpfsImage />` rota automáticamente al siguiente gateway y registra un breadcrumb (`addBreadcrumb`) en `@/lib/diagnostics`.
   - Los gateways públicos responden con `Cache-Control: public, immutable`, por lo que cada navegador cachea localmente las portadas tras la primera descarga.

---

## 2. Imágenes Estáticas y Supabase Storage

- En `next.config.ts`, `output: "export"` requiere `images: { unoptimized: true }`.
- Los assets estáticos locales en `public/images/` deben almacenarse en formato `.webp` (incluyendo `brand-logo-arcade.webp` usado en metadatos OpenGraph/Twitter).

---

## 3. Caché de Assets Estáticos (`public/_headers`)

- `/_next/static/*` y `/wasm/*`: `public,max-age=31536000,immutable`
- `/images/*`: `public,max-age=604800,stale-while-revalidate=86400`
