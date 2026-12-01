# Caché y Compresión de Imágenes en Cloudflare Workers

Este documento detalla la arquitectura de optimización, compresión y caché en edge para imágenes estáticas, de Supabase Storage y de IPFS en `Balddog-Main-Webpage` (`bald.dog`) y en `Balddog-Android-App`.

---

## 1. Edge Image Proxy para IPFS (`/api/img`)

Las portadas y galerías históricas de juegos (`url_image_marquee`, `url_image_ingame`, `url_image_title`, `url_image_cabinet`, `url_image_flyer`) residen en IPFS. Para evitar descargas directas lentas y sin compresión desde gateways públicos, el Worker expone:

```text
GET /api/img?url=<encoded_ipfs_url>&w=<width>&q=<quality>&f=<auto|webp|avif|orig>
```

### Flujo y Garantías

1. **Validación Anti-SSRF (`src/lib/image-proxy-utils.ts`):**
   - Solo acepta URLs `https://` de gateways IPFS permitidos (`gateway.pinata.cloud`, `ipfs.io`, `dweb.link`, `w3s.link`, `cloudflare-ipfs.com`) con ruta `/ipfs/<cid>...`, o el esquema `ipfs://<cid>...`.
   - Bloquea IPs privadas, puertos no estándar, credenciales embebidas y *path traversal* (`..`).
2. **Clave de Caché Canónica + `caches.default`:**
   - Normaliza el ancho solicitado (`w`) a buckets discretos (`256`, `384`, `640`, `800`, `1080`, `1440`) y la calidad (`q`) entre `40` y `90` (por defecto `80`).
   - Genera una clave canónica (`https://img-cache.bald.dog/ipfs/<cid_path>?w=...&q=...&f=...`) independiente del gateway de origen para maximizar el *cache hit ratio* en Cloudflare.
   - Emite `Cache-Control: public, max-age=31536000, immutable` y `CDN-Cache-Control: public, max-age=31536000, immutable`.
3. **Rotación de Gateways IPFS:**
   - En caso de *cache miss*, intenta descargar desde el gateway preferido y hace fallback automático por `gateway.pinata.cloud` → `ipfs.io` → `dweb.link` con timeout de `6000 ms` por intento y límite de `10 MB`.
4. **Compresión y Redimensionado (`env.IMAGES`):**
   - Utiliza el binding `IMAGES` declarado en `wrangler.jsonc` (`getCloudflareContext({ async: true })`) para aplicar `.transform({ width, fit: "scale-down" })` y `.output({ format, quality })` negociando `image/avif` o `image/webp` según el header `Accept` (`Vary: Accept`).
   - En entornos locales sin `env.IMAGES` (p. ej. `next dev`), devuelve la imagen original preservando las cabeceras de caché.

### Integración Web (`IpfsImage`)

- [`src/components/games/ipfs-image.tsx`](../src/components/games/ipfs-image.tsx) reescribe automáticamente URLs IPFS mediante `buildIpfsImageProxyUrl(src, widthHint)` según el tamaño del contenedor (`384` en `GameCard`, `640` en miniaturas de galería, `800` en marquee de detalle, `1080` en lightbox).
- Si `/api/img` falla en el cliente, `IpfsImage` hace **fallback automático** a la URL original y registra un breadcrumb (`addBreadcrumb`) en `@/lib/diagnostics`.

### Integración Android (`Balddog-Android-App`)

- La app Android reutiliza `https://bald.dog/api/img?...&f=webp` a través de `IpfsImageUrlResolver` y `RemoteImageCache`, conservando la URL HTTPS original como fallback automático y su caché local en memoria/disco.

---

## 2. Optimización Nativa de `next/image`

En `next.config.ts`, se habilitó la optimización de imágenes (`formats: ["image/avif", "image/webp"]`) con `remotePatterns` restringidos a Supabase Storage (`ypsienauihfrzesknwvt.supabase.co/storage/v1/object/public/**`) y gateways IPFS permitidos. En producción, `@opennextjs/cloudflare` procesa `/_next/image` utilizando el mismo binding `IMAGES` de Cloudflare.

---

## 3. Caché de Assets Estáticos (`public/_headers`)

- `/_next/static/*` y `/wasm/*`: `public,max-age=31536000,immutable`
- `/images/*`: `public,max-age=604800,stale-while-revalidate=86400`
- Los assets estáticos locales en `public/images/` deben almacenarse en formato `.webp` (incluyendo `brand-logo-arcade.webp` usado en metadatos OpenGraph/Twitter).
