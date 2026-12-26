---
id: "netplay-web"
slug: "netplay-web"
category: "arcade-guides"
order: 3
title: "Guía de Netplay Web y Rollback (2–4 Jugadores)"
summary: "Todo sobre cómo funciona el Netplay WebRTC de bald.dog ARCADE: Rollback vs. Delay Lockstep, HUD de red, P2P vs. TURN y solución de problemas."
readTime: "5 min"
updatedAt: "2026-12-24"
icon: "radio-tower"
---

## Rollback vs. Delay Lockstep

bald.dog ARCADE ofrece dos modos de sincronización determinista sobre canales de datos WebRTC:

1. Rollback: predice los controles remotos y re-simula rápidamente cuando llega un paquete atrasado. Ideal para partidas con ping entre 30 y 150 ms.
2. Delay Lockstep: espera el input confirmado de todos los jugadores con un pequeño retraso fijo. Recomendado para juegos muy pesados o dispositivos móviles antiguos.

## Cómo leer el HUD en partida

1. Ping (ms): verde (≤60 ms), amarillo (61–120 ms), rojo (>120 ms).
2. P2P / TURN: P2P indica conexión directa entre jugadores; TURN indica relay automático cifrado vía Cloudflare para atravesar firewalls o NAT simétrico.
3. D# / RB#: D indica los frames de input delay configurados; RB muestra la cantidad de correcciones Rollback aplicadas.

## Partidas Netplay y Récords 1CC

Las partidas multijugador se registran en tu historial de actividad y estadísticas globales, pero los récords de clasificación 1CC continúan siendo exclusivos del modo individual para garantizar verificación exacta por replay.

> [!NOTE]
> Si minimizas la pestaña en móvil, el navegador puede pausar la conexión WebRTC; la sala notificará temporalmente a los demás jugadores.

- [Explorar Salas en Vivo](/rooms/)
- [Controles y Mandos](/wiki/controles-y-mandos/)

## Preguntas frecuentes

### ¿Necesito abrir puertos en mi router?

No. bald.dog ARCADE negocia conexiones P2P automáticamente con WebRTC y, si tu red o firewall bloquea P2P directo, cambia automáticamente a Cloudflare TURN.

### ¿Hay chat de voz integrado?

No por el momento. El lobby incluye chat de texto en tiempo real para priorizar la estabilidad y la baja latencia del Netplay.
