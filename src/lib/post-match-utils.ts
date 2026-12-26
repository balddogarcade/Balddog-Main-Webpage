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
