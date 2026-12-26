---
id: "arcade-points"
slug: "arcade-points"
category: "user-guides"
order: 7
title: "Arcade Points (AP): Economía y Trazabilidad"
summary: "Cómo se ganan, se queman y se auditan los Arcade Points sin afectar tu rango global."
readTime: "4 min"
updatedAt: "2026-12-26"
icon: "money-stack"
---

## ¿Qué son los Arcade Points (AP)?

Los **Arcade Points (`AP`)** son el saldo canjeable y trazable de **bald.dog ARCADE**. Están completamente separados de tus `global_points` (experiencia/reputación).

| Métrica | ¿Puede bajar? | ¿Para qué sirve? |
| --- | --- | --- |
| **`global_points`** | Nunca | Determina tu rango y tu posición en el Ranking Global. |
| **`Arcade Points (AP)`** | Sí (quemas / bounties) | Crear clanes, lanzar bounties, comprar escudos de racha, listas extra y cosméticos. |

> [!IMPORTANT]
> Todos los jugadores comienzan con **`0 AP`** y los puntos **nunca expiran**. Gastar tus `AP` jamás reduce tu rango ni tu puesto en el ranking.

## ¿Cómo se ganan Arcade Points?

- **Récords 1CC verificados:** `#1` (`100 AP`), Podio `#2–#3` (`65 AP`), Top 10 `#4–#10` (`40 AP`), `#11+` (`25 AP`). Máximo **`1` premio `mint_1cc` por juego/día UTC** y techo global de **`200 AP / día UTC`** (anti-*score-stepping*).
- **Misiones del Salón:** Rotación automática diaria (`10–20 AP`) y semanal (`25–40 AP`), validadas **100% en servidor** contra el progreso real (compartir, girar la Ruleta, sesiones de 3+ min, reseñas, GOTW).
- **Referidos virales (`?ref=tu-usuario`):** **`+10 AP`** por visita única diaria registrada en servidor (tope `5/día`, sin auto-referido) y **`+25 AP`** únicos cuando una **cuenta nueva** (`<= 7 días` y `0` récords previos) logra su primer 1CC.
- **Racha Semanal:** De `20 AP` a `100 AP` por semana consecutiva activa.
- **Juego de la Semana (GOTW):** `#1` (`300 AP`), `#2` (`175 AP`), `#3` (`100 AP`) y bono de participación (`25 AP`).

> [!NOTE]
> Existe un tope suave diario de **`120 AP / día UTC`** para misiones y acciones sociales. Los premios competitivos (1CC, GOTW y Bounties) no tienen tope.

## ¿En qué se queman (Sinks)?

| Acción | Coste | Cuenta destino |
| --- | --- | --- |
| Fundar un Clan Mecha | `100 AP` | `burn_clan` |
| Renombrar Clan o cambiar `[TAG]` | `75 AP` | `burn_clan` |
| Comprar Escudo de Racha (*Streak Freeze*) | `80 AP` | `burn_streak_freeze` |
| Crear lista pública adicional | `60 AP` | `burn_collection` |
| Comisión de Bounty liquidado | `5%` del pozo | `burn_bounty_fee` |
| Cosméticos de perfil | `50–400 AP` | `burn_cosmetic` |

> [!TIP]
> Tu primera lista personal (**Mi Recreativa**) y personalizar el robot `voxel-bot` de tu clan son siempre **gratis**.

## Trazabilidad e Inmutabilidad (Ledger)

Cada movimiento queda registrado en un **libro mayor de partida doble (`points_ledger`)** estrictamente *append-only*. Ningún registro puede editarse ni borrarse, preparando la plataforma para una futura etapa de redención on-chain.

Desde la pestaña **Arcade Points** de tu perfil puedes inspeccionar la trazabilidad completa de cualquier transacción (`tx_group_id`) en una tabla de partida doble con verificación matemática (`Δ = 0`), **copiar el JSON** y **exportar tu historial en JSON o CSV**. Además, un proceso automático nocturno verifica la integridad del ledger (`verify_ledger_invariants()`).

> [!IMPORTANT]
> **Protecciones anti-farm:** Las recompensas `mint_1cc` se otorgan máximo **1 vez por juego y día UTC** con un tope global de **`200 AP / día UTC`** (y el Poder de Clan solo suma AP realmente emitidos). Las visitas de referido `?ref=` se verifican exclusivamente en servidor (`/api/referral-visit`).
