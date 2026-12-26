# Arcade Points (`AP`) Economy & Calibration Guide

> **Single source of truth in code:** [`src/lib/economy-config.ts`](../src/lib/economy-config.ts)  
> **Document purpose:** Reference manual for calibrating emissions, burns (*sinks*), daily caps, escrow rules, and future on-chain redemption invariants without losing context.

---

## 1. Two-Currency Separation (Critical Invariant)

| Metric | Table / Column | Can Decrease? | Purpose |
|---|---|---|---|
| **Global Points** (XP / Reputation) | `profiles.global_points` | **Never** (monotonic) | Determines global leaderboard rank and tier (`NOVATO` → `PERRO CALVO SUPREMO` + infinite Prestige). |
| **Arcade Points (`AP`)** | `points_ledger` → `user_point_balances.available_balance` | **Yes** (burn / escrow / redemption) | Redeemable balance with full double-entry lifecycle traceability for future on-chain token conversion. |

- **Genesis balance:** Every existing and new user starts at **`0 AP`** (no genesis mint).
- **Expiration:** `AP` **never expire**.
- **Immutability:** `points_ledger` is strictly **append-only** (`UPDATE` and `DELETE` are blocked at database trigger level). Every operation writes a balanced `tx_group_id` where `SUM(delta) = 0`.

---

## 2. Ledger Accounts

| `account_type` | Description |
|---|---|
| `user` | Individual player balance (`account_id = auth.users.id`). |
| `treasury_mint` | Origin counter-account for all newly issued `AP` (always negative delta). |
| `escrow_bounty` | Custody account holding locked `AP` for active community bounties (`account_id = bounty_id`). |
| `burn_bounty_fee` | Deflationary burn sink for the 5% bounty settlement fee. |
| `burn_clan` | Sink for clan creation and `[TAG]` / name changes. |
| `burn_streak_freeze` | Sink for purchasing extra weekly streak freeze shields. |
| `burn_collection` | Sink for creating additional public collections beyond `"Mi Recreativa"`. |
| `burn_cosmetic` | Sink for unlocking profile cosmetics (frames, titles, banners, themes). |
| `redemption_onchain` | Future settlement account linking `tx_group_id` to on-chain claims (`point_redemptions`). |

---

## 3. Emission Parameters (Balanced Mode)

### 3.1 Verified 1CC High Scores
- Awarded automatically and idempotently on verified 1CC submissions (`source_type = 'high_score'`).
- Rank-based rewards:
  - **#1 World Record:** `100 AP`
  - **#2–#3 Podium:** `65 AP`
  - **#4–#10 Top 10:** `40 AP`
  - **#11+ Verified 1CC / Personal Best:** `25 AP`

### 3.2 Daily & Weekly Missions (Anti-Grind Cap)
- **Daily mission:** `10–20 AP` each (3 deterministic daily missions). Real action tracking stored in `public.user_mission_events` (`share_link`, `roulette_spin`, `play_session_3min`) + `match_history.duration_seconds >= 180`.
- **Weekly mission:** `25–40 AP` each (3 deterministic weekly missions).
- **Viral referrals (`?ref=<username>`):**
  - Unique daily visit via `record_referral_visit()`: **`+10 AP`** to the referrer (anti-abuse cap: **5 rewarded visits / UTC day**, self-referrals blocked).
  - First 1CC run by an attributed referred player (`user_referrals` via `claim_my_referral()` + `trg_high_scores_referral_1cc`): **`+25 AP`** one-time bonus + notification.
- **Daily soft cap (missions + social):** **`120 AP / UTC day`**. Core competitive rewards (1CC, GOTW, Bounties) are exempt from this cap.

### 3.2.1 Traceability & Automated Audit
- `MyPointsTab` exposes clickable `tx_group_id` inspection (`ledger_trace_lifecycle`) showing a structured double-entry table with `summarizeLedgerTrace()` (`Δ = 0` balanced badge), error feedback, **Copy JSON**, and **Export JSON / CSV** buttons for user-auditable history.
- `src/lib/sql-contracts.test.ts` guards the RPC contract (`ledger_trace_lifecycle`), anti-self-claim guard, and `settle_matching_bounties` trigger call against future regressions.
- `.github/workflows/bounties-expiry.yml` runs `verify_ledger_invariants()` daily at `02:00 UTC` and alerts `#⛔moderation` only if `ok != true`.

### 3.3 Weekly Streak (ISO Week `YYYY-Www`)
- Minimum valid activity: **1 valid session (`>= 120 s`)**, **OR 1 verified 1CC score**, **OR 1 completed mission** during the ISO week.
- Escalating reward:
  - Weeks 1–3: `20 AP`
  - Weeks 4–11: `35 AP`
  - Weeks 12–25: `60 AP`
  - Weeks 26–51: `80 AP`
  - Weeks 52+: `100 AP`
- **Free Streak Freeze:** `+1` shield awarded automatically every **`4` consecutive weeks** (capped at **`2`** held shields).

### 3.4 Game of the Week (GOTW)
- Automatic Monday `00:00 UTC` rollover; 4 mixed candidates (1 popular, 1 underplayed, 2 random with `has_leaderboard = true`, excluding last `16` weeks).
- **#1 Champion:** `300 AP` + `gotw_gold` Iconify medal.
- **#2 Runner-up:** `175 AP` + `gotw_silver` Iconify medal.
- **#3 Third place:** `100 AP` + `gotw_bronze` Iconify medal.
- **Any participant with valid 1CC score during GOTW week:** `25 AP` + `gotw_participant` medal.

---

## 4. Burn Sinks & Fees

| Sink | `AP` Cost / Rule | Account | Notes |
|---|---|---|---|
| **Create Clan / Guild** | `100 AP` | `burn_clan` | Prevents ghost-clan spam. |
| **Rename Clan or change `[TAG]`** | `75 AP` | `burn_clan` | Editing the `voxel-bot` Mecha seed & name is **free** anytime. |
| **Buy extra Streak Freeze** | `80 AP` | `burn_streak_freeze` | Subject to max held shields cap (`2`). |
| **Extra public Collection** | `60 AP` | `burn_collection` | First personal list (`"Mi Recreativa"`) is **free**. |
| **Community Bounty settlement fee** | **`5%` of total pot** | `burn_bounty_fee` | Winner receives `95%` (`floor`); remainder (`ceil`) is burned. Minimum bounty creation: `50 AP`. |
| **Profile Cosmetics** | `50–400 AP` (tiered) | `burn_cosmetic` | Non-pay-to-win; some cosmetics are milestone-exclusive (`0 AP`). |

---

## 5. Calibration Checklist

When adjusting any constant in future releases:
1. Update the value in [`src/lib/economy-config.ts`](../src/lib/economy-config.ts).
2. Mirror the change in the corresponding Supabase RPC migration (never hardcode divergent magic numbers).
3. Update this document (`docs/ARCADE_POINTS_ECONOMY.md`).
4. Update the user-facing Wiki article (`content/wiki/{es,en}/arcade-points.md`).
5. Run `npm test` and `verify_ledger_invariants()` against Supabase.

---

## 6. Server-Side Mission & Streak Security Guards

- **`claim_mission_reward(p_mission_key, p_period_key, p_reward_ap DEFAULT NULL)`:** Client-supplied `p_reward_ap` is **ignored completely**. Rewards, target thresholds, and UTC periods (`YYYY-MM-DD` / `IYYY-"W"IW`) are validated server-side against the canonical catalog mirroring `src/lib/missions.ts`, and `get_my_mission_progress()` must satisfy `target` before calling `ledger_mint_points()`.
- **`record_weekly_activity(p_user_id)`:** Computes exact ISO-week gap via `iso_week_monday()`. Each freeze shield saves **exactly 1 missed ISO week** (`v_missed <= v_streak.freeze_tokens`, max 2 shields held); larger gaps reset the streak to `1`.
- **Cosmetics Catalog:** Expanded to **21 non-pay-to-win items** (including genre titles such as *Shmup Specialist*, *Beat 'em Up Master*, *NeoGeo Veteran*, *Fighting Ace*, plus NeoGeo MVS / Candy Cabinet frames and CRT themes).
- **Anti-Score-Stepping (`handle_high_score_rewards_and_notifications`):** At most **`1` `mint_1cc` reward per `(user_id, game_id, UTC day)`** with a global daily cap of **`200 AP / UTC day`** (`points_ledger` where `account_type = 'user'`). Clan power checks `v_mint_res->>'idempotent'` so it increases strictly when new AP is minted.
- **Server-Side Referrals & Weekly Activity Locks:** `public.record_referral_visit()`, `public.record_weekly_activity(uuid)`, and `public.auto_succeed_inactive_leaders_detailed()` are revoked from `anon`/`authenticated` and callable strictly by `service_role`. `public.record_my_weekly_activity()` requires real weekly `match_history` (`>= 120s`) or `high_scores`. `public.record_mission_event()` only allows `('share_link', 'roulette_spin')`; `daily_play_3min` reads strictly from `match_history` (`>= 180s`). `public.claim_my_referral()` requires accounts created within the last **`7 days`** with **`0` prior `high_scores`**.
- **Ledger Audit Permissions:** `public.verify_ledger_invariants()` is restricted to `service_role` by design (runs automatically via native `pg_cron` job `balddog-ledger-audit` daily at `03:45 UTC`).
