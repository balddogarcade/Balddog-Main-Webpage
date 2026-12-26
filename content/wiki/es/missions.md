---
id: "missions"
slug: "missions"
category: "user-guides"
order: 10
title: "Misiones del Salón y Enlaces ?ref="
summary: "Cómo rotan las misiones diarias y semanales automáticas y cómo ganar bonos por compartir."
readTime: "3 min"
updatedAt: "2026-12-26"
icon: "bullseye"
---

## Rotación 100% Automática

Cada día UTC se activan **3 misiones diarias** (`10–20 AP`) y cada semana ISO se activan **3 misiones semanales** (`25–40 AP`). La selección es determinista y el progreso, período UTC y recompensa se validan **100% en el servidor**. El desafío semanal **GOTW** requiere votar **y** jugar/registrar puntaje en el juego activo de la semana.

## Referidos Virales (`?ref=tu-usuario`)

Todos los botones de compartir en perfiles, juegos, replays, rankings y resumen post-partida añaden tu `?ref=tu-usuario` automáticamente:
- **Visita única diaria:** **`+10 AP`** por visita única verificada en servidor (`SHA-256`, tope `5/día`, sin auto-referido).
- **Primer 1CC del referido:** **`+25 AP`** adicionales una sola vez cuando una cuenta nueva (`<= 7 días` de antigüedad y `0` récords previos) se registra con tu enlace y logra su primer 1CC verificado.

> [!NOTE]
> Las misiones y acciones sociales comparten un **tope suave diario de `120 AP / día UTC`** para proteger la economía. La misión de juego diario (`3 min`) se verifica directamente desde telemetría real de partidas (`match_history`), y el reclamo (`claim_mission_reward`) se valida 100% en servidor.
