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

export interface LeaderboardReplayCandidate {
  id?: string | null;
  user_id?: string | null;
  replay_path?: string | null;
}

/**
 * Extracts the top replay ID from a `get_game_leaderboard_v2` result list
 * so PostMatchSummaryModal can link directly to `/replays/[id]`.
 */
export function extractTopReplayIdFromLeaderboard(
  rows: LeaderboardReplayCandidate[] | null | undefined,
  gameId: string
): string | null {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  for (const row of rows) {
    if (!row?.replay_path) continue;
    if (row.id) return String(row.id);
    if (row.user_id && gameId) return `${gameId}_${row.user_id}`;
  }
  return null;
}
