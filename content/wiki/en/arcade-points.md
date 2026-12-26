---
id: "arcade-points"
slug: "arcade-points"
category: "user-guides"
order: 7
title: "Arcade Points (AP): Economy & Traceability"
summary: "How Arcade Points are earned, burned, and audited without affecting your global rank."
readTime: "4 min"
updatedAt: "2026-12-26"
icon: "money-stack"
---

## What are Arcade Points (AP)?

**Arcade Points (`AP`)** are the redeemable, auditable balance of **bald.dog ARCADE**. They are strictly separated from your `global_points` (XP / reputation).

| Metric | Can decrease? | Purpose |
| --- | --- | --- |
| **`global_points`** | Never | Determines your rank tier and Global Leaderboard position. |
| **`Arcade Points (AP)`** | Yes (burns / bounties) | Found clans, post bounties, buy streak freezes, extra lists, and cosmetics. |

> [!IMPORTANT]
> Every player starts with **`0 AP`** and points **never expire**. Spending `AP` never lowers your rank or leaderboard position.

## How to Earn Arcade Points

- **Verified 1CC records:** `#1` (`100 AP`), Podium `#2–#3` (`65 AP`), Top 10 `#4–#10` (`40 AP`), `#11+` (`25 AP`). Capped at **`1` `mint_1cc` reward per game/UTC day** and **`200 AP / UTC day`** globally (anti-score-stepping).
- **Arcade Missions:** Automated daily (`10–20 AP`) and weekly (`25–40 AP`) rotation validated **100% server-side** against real progress (share, Roulette spin, 3+ min session, reviews, GOTW).
- **Viral referrals (`?ref=username`):** **`+10 AP`** per unique daily visit verified server-side (cap `5/day`, no self-referrals) plus a one-time **`+25 AP`** bonus when a **new referred account** (`<= 7 days` old, `0` prior 1CCs) logs its first 1CC run.
- **Weekly Streak:** Escalating rewards from `20 AP` up to `100 AP` per active ISO week.
- **Game of the Week (GOTW):** `#1` (`300 AP`), `#2` (`175 AP`), `#3` (`100 AP`), plus participation bonus (`25 AP`).

> [!NOTE]
> A daily soft cap of **`120 AP / UTC day`** applies to missions and social actions. Competitive rewards (1CC, GOTW, Bounties) are uncapped.

## Burn Sinks

| Action | Cost | Sink account |
| --- | --- | --- |
| Found a Mecha Clan | `100 AP` | `burn_clan` |
| Rename Clan or change `[TAG]` | `75 AP` | `burn_clan` |
| Buy extra Streak Freeze shield | `80 AP` | `burn_streak_freeze` |
| Create extra public collection | `60 AP` | `burn_collection` |
| Settled Bounty fee | `5%` of pot | `burn_bounty_fee` |
| Profile cosmetics | `50–400 AP` | `burn_cosmetic` |

> [!TIP]
> Your first personal list (**My Arcade**) and customizing your clan's `voxel-bot` Mecha are always **free**.

## Double-Entry Auditability (Ledger)

Every movement is stored in an immutable, **append-only double-entry ledger (`points_ledger`)**. No entry can ever be edited or deleted, keeping the full lifecycle auditable for future on-chain redemption.

From your profile's **Arcade Points** tab you can inspect any transaction's double-entry trace (`tx_group_id`) in a structured table with balance verification (`Δ = 0`), **copy JSON**, and **export your history as JSON or CSV**. A nightly automated job also verifies ledger invariants (`verify_ledger_invariants()`).

> [!IMPORTANT]
> **Anti-farm protections:** `mint_1cc` rewards are granted at most **once per game per UTC day** with a global cap of **`200 AP / UTC day`** (and Clan Power only increments when AP is actually minted). Referral `?ref=` visits are verified strictly server-side (`/api/referral-visit`).
