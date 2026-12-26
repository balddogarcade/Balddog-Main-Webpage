/**
 * Pure helpers for the immediate Post-Match Summary card.
 */

export interface RivalSnapshot {
  username: string;
  score: number;
  rank: number;
}

export interface PostMatchSummaryData {
  gameSlug: string;
  gameTitle: string;
  finalScore: number;
  previousBest: number | null;
  previousRank: number | null;
  newRank: number | null;
  apEarned: number;
  is1ccQualified: boolean;
  closestRival: RivalSnapshot | null;
  topReplayId?: string | null;
}

export function computePostMatchDelta(
  finalScore: number,
  previousBest: number | null
): { isNewPb: boolean; delta: number } {
  const safeScore = Math.max(0, Math.floor(Number.isFinite(finalScore) ? finalScore : 0));
  if (previousBest === null || previousBest === undefined) {
    return { isNewPb: safeScore > 0, delta: safeScore };
  }
  const safePrev = Math.max(0, Math.floor(previousBest));
  return {
    isNewPb: safeScore > safePrev,
    delta: safeScore - safePrev,
  };
}

export function computeRankClimb(
  previousRank: number | null,
  newRank: number | null
): number {
  if (!previousRank || !newRank || previousRank <= 0 || newRank <= 0) return 0;
  return Math.max(0, previousRank - newRank);
}

export function findClosestRivalAbove(
  myScore: number,
  leaderboard: RivalSnapshot[]
): RivalSnapshot | null {
  const above = leaderboard
    .filter((entry) => entry.score > myScore)
    .sort((a, b) => a.score - b.score);
  return above[0] ?? null;
}
