/**
 * Single source of truth for Arcade Points (AP) economy parameters,
 * emission rewards, burn sinks, daily caps, and gameplay thresholds.
 *
 * Documentation: docs/ARCADE_POINTS_ECONOMY.md
 */

export const ECONOMY_CONFIG = {
  currency: {
    name: "Arcade Points",
    symbol: "AP",
    genesisBalance: 0,
    expires: false,
  },
  caps: {
    /** Max AP earned per UTC day from missions and viral/social actions. */
    dailyMissionsAndSocialSoftCap: 120,
    /** Minimum session duration in seconds to count as valid weekly activity. */
    minValidSessionSeconds: 120,
  },
  emission: {
    oneCc: {
      rank1: 100,
      podium: 65,
      top10: 40,
      standard: 25,
    },
    gotw: {
      rank1: 300,
      rank2: 175,
      rank3: 100,
      participant: 25,
      candidateExclusionWeeks: 16,
      candidateCount: 4,
    },
    missions: {
      dailyMin: 10,
      dailyMax: 20,
      weeklyMin: 25,
      weeklyMax: 40,
      viralShareImmediate: 10,
      viralShareUniqueVisitorBonus: 25,
    },
    streak: {
      weeks1To3: 20,
      weeks4To11: 35,
      weeks12To25: 60,
      weeks26To51: 80,
      weeks52Plus: 100,
      freeFreezeEveryWeeks: 4,
      maxFreezeTokens: 2,
    },
  },
  sinks: {
    createClanAp: 100,
    renameClanOrTagAp: 75,
    streakFreezeAp: 80,
    extraCollectionAp: 60,
    minBountyAp: 50,
    bountyBurnFeeRate: 0.05,
    cosmeticRanges: {
      common: 50,
      rare: 150,
      epic: 275,
      legendary: 400,
    },
  },
  clans: {
    maxMembers: 50,
    tagMinLength: 2,
    tagMaxLength: 4,
    inactiveLeaderSuccessionDays: 30,
    mechaTiers: [
      { code: "MK-I", name: "Prototipo", minPower: 0 },
      { code: "MK-II", name: "Callejero", minPower: 5_000 },
      { code: "MK-III", name: "Overclock", minPower: 20_000 },
      { code: "MK-IV", name: "Titán", minPower: 50_000 },
      { code: "MK-V", name: "Mecha Supremo", minPower: 150_000 },
    ],
  },
  moderation: {
    autoHideReportThreshold: 3,
    reviewMaxLength: 500,
    commentMaxLength: 300,
  },
  notifications: {
    rankOvertakenTopN: 10,
  },
  ranks: {
    prestigeStartPoints: 25_000,
    prestigeStepPoints: 5_000,
  },
} as const;

export const LEDGER_ACCOUNT_TYPES = [
  "user",
  "treasury_mint",
  "escrow_bounty",
  "burn_bounty_fee",
  "burn_clan",
  "burn_streak_freeze",
  "burn_collection",
  "burn_cosmetic",
  "redemption_onchain",
] as const;

export type LedgerAccountType = (typeof LEDGER_ACCOUNT_TYPES)[number];

/**
 * Computes the Arcade Points emitted for a verified 1CC leaderboard rank.
 */
export function getOneCcRewardAp(rank: number): number {
  const safeRank = Math.max(0, Math.floor(Number.isFinite(rank) ? rank : 0));
  if (safeRank === 1) return ECONOMY_CONFIG.emission.oneCc.rank1;
  if (safeRank >= 2 && safeRank <= 3) return ECONOMY_CONFIG.emission.oneCc.podium;
  if (safeRank >= 4 && safeRank <= 10) return ECONOMY_CONFIG.emission.oneCc.top10;
  return ECONOMY_CONFIG.emission.oneCc.standard;
}

/**
 * Computes the Arcade Points emitted for completing an ISO weekly streak.
 */
export function getStreakRewardAp(consecutiveWeeks: number): number {
  const weeks = Math.max(1, Math.floor(Number.isFinite(consecutiveWeeks) ? consecutiveWeeks : 1));
  if (weeks >= 52) return ECONOMY_CONFIG.emission.streak.weeks52Plus;
  if (weeks >= 26) return ECONOMY_CONFIG.emission.streak.weeks26To51;
  if (weeks >= 12) return ECONOMY_CONFIG.emission.streak.weeks12To25;
  if (weeks >= 4) return ECONOMY_CONFIG.emission.streak.weeks4To11;
  return ECONOMY_CONFIG.emission.streak.weeks1To3;
}

/**
 * Splits a settled bounty pot into winner payout (95% floor) and deflationary burn fee (remainder).
 * Always preserves conservation: winnerAp + burnFeeAp === totalPotAp.
 */
export function computeBountySettlement(totalPotAp: number): {
  winnerAp: number;
  burnFeeAp: number;
} {
  const pot = Math.max(0, Math.floor(Number.isFinite(totalPotAp) ? totalPotAp : 0));
  if (pot === 0) return { winnerAp: 0, burnFeeAp: 0 };
  const winnerAp = Math.floor(pot * (1 - ECONOMY_CONFIG.sinks.bountyBurnFeeRate));
  const burnFeeAp = pot - winnerAp;
  return { winnerAp, burnFeeAp };
}

/**
 * Applies the daily soft cap for mission/social emissions.
 */
export function applyDailyMissionCap(
  alreadyEarnedTodayAp: number,
  requestedAp: number
): number {
  const earned = Math.max(0, Math.floor(alreadyEarnedTodayAp));
  const requested = Math.max(0, Math.floor(requestedAp));
  const remaining = Math.max(0, ECONOMY_CONFIG.caps.dailyMissionsAndSocialSoftCap - earned);
  return Math.min(requested, remaining);
}
