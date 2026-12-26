# Game of the Week (GOTW) & Community Bounties

## 1. Self-Managing GOTW
- **Rollover schedule:** Every Monday `00:00 UTC` via `.github/workflows/gotw-rollover.yml` (posts in **English** to `#🏅game-of-the-week`).
- **Candidates:** 4 mixed games with `has_leaderboard = true` (1 popular, 1 underplayed, 2 random), excluding the last `16` weeks.
- **Rewards:** `#1` `300 AP` (`gotw_gold`), `#2` `175 AP` (`gotw_silver`), `#3` `100 AP` (`gotw_bronze`), Participation `25 AP` (`gotw_participant`).

## 2. Community Bounties (*Skin in the Game*)
- **Minimum creation pot:** `50 AP` locked in `escrow_bounty`.
- **Settlement conservation:** Winner receives `floor(pot * 0.95)`; remaining `ceil(pot * 0.05)` is burned into `burn_bounty_fee`.
- **Auto-expiry refund:** Expired bounties with no winner refund `100%` back to every contributor.
- **Discord webhook:** Announcements posted in **English** to `#🎯community-bounties` (`DISCORD_BOUNTIES_WEBHOOK_URL`).
