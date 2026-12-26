# Arquitectura Interna de Web Netplay (`web-v1`)

Este documento describe la arquitectura técnica del sistema multijugador **Web Netplay (2–4 jugadores)** en **bald.dog ARCADE Web**.

## 1. Visión General

Tras la baja de la app nativa de Android, el multijugador opera 100% en el navegador reutilizando el núcleo determinista **FBNeo libretro WASM** single-thread (sin `SharedArrayBuffer` ni cabeceras `COOP/COEP`).

- **Señalización efímera:** Supabase Realtime Broadcast (`netplay-signal:<roomId>`) usando el patrón *Perfect Negotiation* (`polite = localSlot > remoteSlot`). No se persisten SDP ni candidatos ICE en Postgres.
- **Transporte:** WebRTC `RTCPeerConnection` dual por par:
  - `inputs` (`ordered: false, maxRetransmits: 0`): paquetes binarios `INPUT_BUNDLE`, `PING`, `PONG` con ventana redundante de hasta 8 frames.
  - `control` (`ordered: true`): mensajes JSON (`handshake`, `handshake_ack`, `ram_hash`, `resync_request`, `resync_chunk`, `pause`, `resume`, `leave`).
- **NAT Traversal:** Edge Function `turn-credentials` emite credenciales efímeras de **Cloudflare TURN** (`TTL = 3600s`, cacheado en memoria hasta `expires_at - 120s`, fallback a STUN público).
- **Sin chat de voz:** El lobby ofrece únicamente chat de texto vía `public.room_messages` (`post_room_message` RPC + Realtime).

## 2. Formato Binario `INPUT_BUNDLE`

```text
[0]     uint8   type (0x01 = INPUT_BUNDLE, 0x02 = PING, 0x03 = PONG)
[1]     uint8   playerSlot (0..3) | (count << 4)
[2..5]  uint32  latestFrame (little-endian)
[6..9]  uint32  ackFrame (little-endian)
[10]    int8    frameAdvantage (clamped -127..127)
[11..]  uint16[count] inputs (newest-first: latestFrame .. latestFrame-count+1)
```

Implementación y pruebas:
- `src/lib/netplay/packet-codec.ts`
- `src/lib/netplay/packet-codec.test.ts`

## 3. Sincronización: Rollback + Delay Lockstep Automático

- **WASM (`wasm/bridge.cpp`):** Exporta `bd_state_size`, `bd_save_state`, `bd_load_state`, `bd_ram_hash` (FNV-1a 32-bit) y `bd_run_frame_headless` (omite conversión RGBA/PCM durante re-simulación de rollback).
- **Degradación automática (`src/lib/netplay/delay-policy.ts`):**
  - Si el binario WASM cargado no expone los nuevos exports (`hasNetplayState === false`), o si `stateSizeBytes > 4 MB`, degrada automáticamente a **Delay Lockstep**.
  - `StateRingBuffer` y `InputBuffer` evitan asignaciones por frame.
- **Detección de desync y Resync:**
  - Cada 60 frames los peers intercambian `bd_ram_hash()`.
  - Ante discrepancia, el Host serializa el estado en `confirmedFrame`, lo comprime con `bd_compress_zstd()` y lo envía en chunks de `16 KB` por el canal `control`. El invitado descomprime con `fzstd` y restaura estado.

## 4. Base de Datos y RPCs (`Balddog-Database-Info`)

- `124_web_netplay_rooms.sql`: columnas `protocol_version`, `wasm_version`, `rom_crc32`, `netplay_mode`, `input_delay` en `public.rooms`; RPCs `create_web_room`, `join_room_by_code`, `update_room_netplay_settings`, `touch_room_heartbeat`, y `get_public_open_rooms()` actualizado (ventana 15 min + `is_supporter`).
- `125_web_netplay_matchmaking_and_history.sql`: `post_room_message`, política RLS de lectura de `room_messages` y `matchmaking_queue.endpoint` nullable.

## 5. Depuración y Diagnóstico

- Inspeccionar conexiones y candidatos P2P/TURN en `chrome://webrtc-internals`.
- Eventos **GA4 nativo** sin PII: `netplay_room_created`, `netplay_room_joined`, `netplay_room_start_clicked`, `netplay_match_started`, `netplay_match_ended`.
- `CreateRoomModal` y `NetplayGameModal` se cargan bajo demanda vía `next/dynamic(..., { ssr: false })`.
- Traza de rendimiento: `netplay_turn_fetch`.
- Breadcrumbs y errores no fatales bajo área `netplay` (`src/lib/diagnostics.ts`).
