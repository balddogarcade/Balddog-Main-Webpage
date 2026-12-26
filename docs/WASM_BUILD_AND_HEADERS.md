# Compilación WASM Determinista, Cabeceras HTTP y Caché (`public/_headers`)

Este documento describe cómo se construye el núcleo WASM de `bald.dog ARCADE Web` y las decisiones de cabeceras HTTP sobre Cloudflare Workers.

## 1. Artefactos Versionados y Build Bajo Demanda

Los binarios compilados (`public/wasm/fbneo.js` y `public/wasm/fbneo.wasm.gz`) se mantienen versionados en el repositorio para que `deploy.yml` y `release.yml` no tengan que reconstruir Emscripten (~8–12 minutos) en cada despliegue.

Cuando se requiera actualizar el núcleo (`wasm/bridge.cpp` o `wasm/build-fbneo-wasm.sh`):
- **Local:** Activar `emsdk` (`3.1.73`) y ejecutar `bash ./wasm/build-fbneo-wasm.sh`.
- **GitHub Actions:** Lanzar manualmente `.github/workflows/build-wasm.yml` (`workflow_dispatch`) para obtener el artefacto `fbneo-wasm`.

## 2. Paridad Determinista con Android y `verify-replays.yml`

- **Commit fijado:** `5f6bdff9451d5c3dedd3d992d7412660eb202cf4` (idéntico al usado en Android y en `verify-replays.yml`).
- **Flags obligatorios:** `-O3 -fno-fast-math -ffp-contract=off` en modo **single-thread** (sin `pthreads` ni SIMD no determinista).
- **DIP Switches bloqueados:** `RETRO_ENVIRONMENT_GET_VARIABLE` retorna `false` para garantizar que todos los jugadores compitan bajo los mismos ajustes de fábrica que el verificador Linux.
- **Módulos integrados en `wasm/bridge.cpp`:**
  - `rcheevos` (`rc_runtime`): `bd_lboard_init`, `bd_lboard_eval`, `bd_lboard_reset`, `bd_lboard_is_active`, `bd_lboard_get_score`, `bd_lboard_is_triggered`.
  - `CoinProbe` contrafactual: `bd_probe_coin()` compara 5 frames con pulso `RETRO_COIN_MASK` frente a 5 frames sin moneda sobre un snapshot temporal en memoria (`src/workers/fbneo.worker.ts` lo invoca **antes** de `setInputFrame`/`runFrame` en el frame del flanco de subida para no evaluar una pulsación ya consumida).
  - Compresión Zstandard: `bd_compress_zstd()` + `bd_free_buf()` para exportar `.bsv.zst` en memoria y snapshots de resincronización Netplay.
  - **Netplay determinista (`0.3.0-fbneo-5f6bdff9-netplay`):** `bd_state_size()`, `bd_save_state()`, `bd_load_state()`, `bd_ram_hash()` (FNV-1a 32-bit sobre RAM del sistema) y `bd_run_frame_headless()` (omite conversión RGBA/PCM durante re-simulación de rollback). Consulta [docs/NETPLAY_ARCHITECTURE.md](./NETPLAY_ARCHITECTURE.md).

## 3. Cabeceras de Seguridad y Ausencia Deliberada de `COOP/COEP`

El motor corre en **single-thread** dentro de un Web Worker dedicado sin requerir `SharedArrayBuffer`. Por ello **no** se configuran cabeceras `Cross-Origin-Opener-Policy: same-origin` ni `Cross-Origin-Embedder-Policy: require-corp`, evitando bloquear descargas CORS desde gateways IPFS (`gateway.pinata.cloud`, `ipfs.io`, `dweb.link`) ni popups de Google OAuth.

En `public/_headers` se aplican cabeceras estándar:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: fullscreen=(self), gamepad=(self)`

## 4. Cache Busting de `/wasm/*`

`/wasm/*`, `/flags/*`, `/audio/*` y `/_next/static/*` se sirven con `Cache-Control: public,max-age=31536000,immutable`, y `/images/*` con `Cache-Control: public,max-age=2592000,stale-while-revalidate=86400` (30 días). La regla legacy `/.well-known/assetlinks.json` fue eliminada en `v0.8.0`. Cada vez que se reconstruye el core, se debe incrementar `WASM_VERSION` en `src/lib/wasm-version.ts` para invalidar al instante la caché de los navegadores mediante `?v=${WASM_VERSION}`.
