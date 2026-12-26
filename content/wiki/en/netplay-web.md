---
id: "netplay-web"
slug: "netplay-web"
category: "arcade-guides"
order: 3
title: "Web Netplay & Rollback Guide (2-4 Players)"
summary: "Everything about bald.dog ARCADE WebRTC Netplay: Rollback vs. Delay Lockstep, network HUD, P2P vs. TURN, and troubleshooting."
readTime: "5 min"
updatedAt: "2026-12-24"
icon: "radio-tower"
---

## Rollback vs. Delay Lockstep

bald.dog ARCADE supports two deterministic sync modes over WebRTC data channels:

1. Rollback: predicts remote inputs and re-simulates rapidly when late packets arrive. Best for 30-150 ms ping.
2. Delay Lockstep: waits for confirmed inputs from all players with a small fixed delay. Recommended for heavy ROMs or older mobile devices.

## Reading the in-game HUD

1. Ping (ms): green (≤60 ms), yellow (61-120 ms), red (>120 ms).
2. P2P / TURN: P2P means direct peer connection; TURN means automatic encrypted Cloudflare relay to traverse firewalls or symmetric NAT.
3. D# / RB#: D shows configured input delay frames; RB tracks rollback corrections applied.

## Netplay Matches & 1CC Records

Multiplayer matches are logged in your activity history and global stats, while 1CC leaderboard records remain solo-only for exact replay verification.

> [!NOTE]
> Minimizing the tab on mobile may pause WebRTC; the room temporarily notifies other players.

- [Browse Live Rooms](/rooms/)
- [Controls & Gamepads](/wiki/controles-y-mandos/)

## Frequently Asked Questions

### Do I need to forward router ports?

No. bald.dog ARCADE negotiates P2P automatically via WebRTC and seamlessly falls back to Cloudflare TURN when blocked by firewalls or symmetric NAT.

### Is voice chat included?

Not at this time. The lobby includes real-time text chat to keep Netplay stability and latency as tight as possible.
