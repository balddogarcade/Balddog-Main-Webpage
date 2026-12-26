---
id: "missions"
slug: "missions"
category: "user-guides"
order: 10
title: "Arcade Missions & ?ref= Sharing"
summary: "How automated daily/weekly missions rotate and how hybrid viral sharing bonuses work."
readTime: "3 min"
updatedAt: "2026-12-26"
icon: "bullseye"
---

## 100% Automated Rotation

Every UTC day activates **3 daily missions** (`10–20 AP`) and every ISO week activates **3 weekly missions** (`25–40 AP`). Selection is deterministic, and progress, UTC period, and rewards are validated **100% server-side**. The weekly **GOTW** mission requires both voting **and** playing/scoring in the active Game of the Week.

## Viral Referrals (`?ref=username`)

Every share button across profiles, games, replays, rankings, and post-match summaries automatically appends your `?ref=username`:
- **Unique daily visit:** **`+10 AP`** per server-verified unique visit (`SHA-256`, cap `5/day`, no self-referrals).
- **Referred player's first 1CC:** **`+25 AP`** one-time bonus when a new account (`<= 7 days` old and `0` prior 1CCs) joins via your link and logs its first verified 1CC run.

> [!NOTE]
> Missions and social actions share a **`120 AP / UTC day`** soft cap to keep the economy balanced. The daily play mission (`3 min`) is verified strictly from real `match_history` telemetry, and reward claims (`claim_mission_reward`) are validated 100% server-side.
