---
name: firebase-observability
description: Runbook obligatorio de instrumentación de los 3 pilares Firebase Web (@/lib/analytics, @/lib/performance, @/lib/diagnostics) en Balddog-Main-Webpage.
---

# Firebase Web Observability Runbook

Todo bloque fundacional en `Balddog-Main-Webpage` (páginas, rutas API/callback, Auth, descarga IPFS, Web Worker/WASM, flujos 1CC, perfil o rankings) debe instrumentar los **3 pilares Firebase Web**:

## 1. Analytics (`src/lib/analytics.ts`)
- Al iniciar/cerrar sesión, llama `setAnalyticsUser(uid, { auth_provider })` (sin PII).
- Usa siempre los helpers tipados (`trackEvent`, `trackNavigation`, `trackDownload`, `trackModal`, `trackFilter`, `trackShare`, `trackAuth`, `trackRomDownload`, `trackGameLaunch`, `trackGameSessionEnd`, `trackLeaderboardSubmit`, `trackSocialAction`, `trackControlRemap`, `trackCacheCleanup`).
- Nunca importes `firebase/analytics` directamente en componentes UI.

## 2. Performance (`src/lib/performance.ts`)
- Envuelve operaciones críticas o de latencia con `measureAsync(traceName, fn, attributes?)`.
- Trazas estándar: `auth_callback_exchange`, `ipfs_rom_fetch_verify`, `wasm_core_init`, `wasm_game_load`, `bsv_zstd_compress`, `replay_upload_submit`.

## 3. Diagnostics (`src/lib/diagnostics.ts`)
- Registra transiciones relevantes con `addBreadcrumb(category, message)`.
- Captura fallos críticos o recuperables en bloques `catch` con `recordNonFatal(error, { area, action })`.
- Todo parámetro, atributo o mensaje se sanea a `<= 100` caracteres y **nunca** debe incluir JWTs, API keys, contraseñas ni emails.
