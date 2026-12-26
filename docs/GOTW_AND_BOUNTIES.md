# Game of the Week (GOTW) & Community Bounties

## 1. Self-Managing GOTW (`/gotw/`)
- **Rollover schedule:** Every Monday `00:00 UTC` via `.github/workflows/gotw-rollover.yml` calling `public.rollover_gotw_week()` (posts in **English** to `#🏅game-of-the-week`).
- **Weekly scoring window:** Only `high_scores` with `COALESCE(achieved_at, updated_at)` inside `[starts_at, ends_at)` qualify for the weekly podium and leaderboard.
- **Candidate mix (`slot_kind`):** 4 games with `score_config->>'lboard' IS NOT NULL` excluding games featured in the last `8` weeks:
  - `1` `popular` (highest `download_count`)
  - `1` `underplayed` (lowest `total_play_seconds`)
  - `2` `random`
- **Rewards & notifications:** `#1` `300 AP` (`gotw_gold`), `#2` `175 AP` (`gotw_silver`), `#3` `100 AP` (`gotw_bronze`), participation `25 AP` (`gotw_participant`). Inserts a `gotw_result` row in `public.notifications` for every rewarded player and returns `{ closed_week, winners, new_week }` JSON for Discord webhook delivery.
- **UI surfaces:**
  - `GotwBanner` mounted on Home (`HomeLiveSections`), `/rankings/` (`RankingsView`), and `/gotw/`.
  - `GotwTab` consumes `get_gotw_weekly_leaderboard(week.id, 10)` (shows Top 10, projected Iconify medal, clan `[TAG]`, user's own rank row, explicit error + *Retry* state) and renders enriched voting cards (`GameImage`, year/genre, link to `/games/[slug]`, `slot_kind` badge, vote `%` bar via `computeGotwVoteShare()`).
  - **Past GOTW Podiums (Hall of Fame):** `get_gotw_history(p_limit)` returns closed `gotw_weeks` with their Top 3 podium (`gotw_results.reward_ap` + Iconify medals); rendered in `GotwTab` and mirrored in `PublicProfileView` via the dedicated GOTW Medals showcase (`laurel-crown`, `podium-second`, `podium-third`).
  - **Head-to-Head 1CC Rivalries:** When signed in and viewing another player's non-private `/u/[username]`, `HeadToHeadRivalryCard` compares common games via `computeHeadToHeadRivalry()` (derived 100% from `high_scores`) with a direct CTA to challenge with a bounty.

## 2. Community Bounties (*Skin in the Game* · `/bounties/`)
- **Types:** `dethrone_rank1` (beat #1 verified 1CC) and `target_score` (reach explicit 1CC target).
- **Minimum creation pot:** `50 AP` locked in `escrow_bounty` (`CreateBountyModal`, duration `7 / 14 / 30` days).
- **Crowdfunding contributions:** Minimum `25 AP` via `FundBountyModal` (`fund_bounty` RPC).
- **Anti-abuse guards (`settle_matching_bounties`):**
  - Bounty creators can **never** self-claim their own bounty (`creator_id <> p_winner_id`).
  - `dethrone_rank1` requires strictly beating **another player's** prior `#1` score (self-improvement does not trigger settlement).
- **Settlement conservation:** Winner receives `floor(pot * 0.95)`; remaining `ceil(pot * 0.05)` is burned into `burn_bounty_fee`.
- **Auto-expiry refund:** Expired bounties with no winner refund `100%` back to every contributor (`expire_overdue_bounties`).
- **UI surfaces:** `BountiesTab` shows real contributor counts (`bounty_contributions(count)`) and `active`/`settled`/`expired` status tabs; `BountyCard` includes a **WANTED PNG** share card download button; `GameDetailView` lists active bounties for the game and opens lazy-loaded `CreateBountyModal` / `FundBountyModal`.
- **Discord webhook:** Announcements posted in **English** to `#🎯community-bounties` (`DISCORD_BOUNTIES_WEBHOOK_URL`) via JWT-verified `POST /api/community-event`. `bounty_settled` fires **only** when `fetchRecentlySettledBounties()` confirms ≥1 real settlement.
- **Dual Automation (`pg_cron` + GitHub Actions):** Native `pg_cron` jobs inside Supabase `bd-android` guarantee state transitions regardless of external secrets (`balddog-gotw-rollover` Mondays `00:30 UTC`, `balddog-bounties-expiry` hourly `:15`, `balddog-clan-succession` daily `03:30 UTC`, `balddog-ledger-audit` daily `03:45 UTC`). GitHub Actions `gotw-rollover.yml` runs first at Mondays `00:00 UTC` and marks `gotw_weeks.discord_announced_at` via `mark_gotw_week_announced()` so Discord announcements are guaranteed exact-once even if GitHub Actions is delayed past `00:30 UTC`.
