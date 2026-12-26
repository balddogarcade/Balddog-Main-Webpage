# Caché y Carga de Imágenes en Cloudflare Pages

Este documento detalla la arquitectura actual de almacenamiento, caché y carga de imágenes en `Balddog-Main-Webpage` (`bald.dog`).

---

## 1. Almacenamiento Local Estático en `.webp` (`public/images/`)

Todas las imágenes de juegos y assets de marca se sirven directamente desde la CDN de **Cloudflare Pages** en formato `.webp` optimizado (`0 ms` de CPU, sin depender de gateways IPFS ni del bucket `covers` de Supabase Storage):

- **Portadas:** `public/images/covers/<slug>.webp` (máx. `640px` de ancho, calidad `82`), referenciadas en `public.games.cover_url` como `https://bald.dog/images/covers/<slug>.webp`.
- **Imágenes complementarias de ROMs:** `public/images/games/<slug>/{ingame,title,marquee,cabinet,flyer,icon}.webp` (máx. `960px` de ancho calidad `80`; `icon` máx. `128px`), generadas y optimizadas con Pillow desde Arcade Database por `Balddog-Database-Info/scripts/enrich-games-metadata.py`.
- **Thumbnails de flyers (`v0.8.0`):** `public/images/games/<slug>/flyer-thumb.webp` (`400px` ancho, calidad `78`, `21.89 MB → 6.45 MB`, `-70.5%`), generados por `scripts/generate-game-thumbnails.py`. `<GameImage preferThumb />` los usa automáticamente en `GameCard` con fallback transparente a `flyer.webp`.
- **Logo compacto & Open Graph (`v0.8.0`):** `public/images/brand-logo-arcade-128.webp` (`5.8 KB`, `-94.2%`) y `public/images/og-default.png` (`1200×630` cuantizado a 256 colores, `155.3 KB`, `-77.3%`, generado por `scripts/generate-og-image.py`).
- **Assets de marca y fondos:** `public/images/*.webp`.
- **Componente de renderizado:** `<GameImage />` (`src/components/games/game-image.tsx`), con estado `loading`/`loaded`/`error`, skeleton pulse, `decoding="async"`, `preferThumb` y `decode()` suave.

---

## 2. Qué permanece fuera de `public/images/`

- **IPFS (Pinata):** dedicado exclusivamente a los archivos binarios de **ROMs** (`public.games.ipfs_cid`), descargados y verificados (SHA-256 / CRC32) desde `src/lib/ipfs-loader.ts` con caché local en IndexedDB.
- **Supabase Storage:** se eliminó el bucket `covers`. Únicamente permanece el bucket `replays` para repeticiones deterministas (`.bsv.zst` / `.bsv.gz`).

---

## 3. Caché de Assets Estáticos (`public/_headers`)

- `/_next/static/*`, `/wasm/*`, `/flags/*` y `/audio/*`: `public,max-age=31536000,immutable`
- `/images/*`: `public,max-age=2592000,stale-while-revalidate=86400`

En `next.config.ts`, `output: "export"` mantiene `images: { unoptimized: true }`.
