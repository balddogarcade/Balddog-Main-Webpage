import type { SupabaseClient } from "@supabase/supabase-js";

export interface SettledBountyRow {
  id: string;
  total_pot: number;
  bounty_type: "dethrone_rank1" | "target_score";
  settled_at: string;
}

/**
 * Pure eligibility guard mirroring `settle_matching_bounties` anti-abuse rules:
 * - Creators can never claim their own bounty.
 * - `dethrone_rank1` requires beating another player's existing #1 score.
 */
export function isEligibleBountyClaim(params: {
  creatorId: string;
  winnerId: string;
  bountyType: "dethrone_rank1" | "target_score";
  score: number;
  targetScore?: number | null;
  prevOtherTopScore?: number | null;
  hadOtherPlayers?: boolean;
}): boolean {
  if (!params.winnerId || !params.creatorId) return false;
  if (params.creatorId === params.winnerId) return false;
  if (!Number.isFinite(params.score) || params.score <= 0) return false;

  if (params.bountyType === "target_score") {
    return typeof params.targetScore === "number" && params.score >= params.targetScore;
  }

  // dethrone_rank1: must strictly beat another player's prior #1 score
  if (!params.hadOtherPlayers) return false;
  const otherTop = Number(params.prevOtherTopScore ?? 0);
  return params.score > otherTop;
}

/**
 * Queries bounties actually settled for `(gameId, winnerId)` within the last `windowSec` seconds
 * so Discord `#community-bounties` never emits false positives.
 */
export async function fetchRecentlySettledBounties(
  supabase: SupabaseClient,
  gameId: string,
  winnerId: string,
  windowSec: number = 90
): Promise<SettledBountyRow[]> {
  try {
    const sinceIso = new Date(Date.now() - windowSec * 1000).toISOString();
    const { data, error } = await supabase
      .from("bounties")
      .select("id, total_pot, bounty_type, settled_at")
      .eq("game_id", gameId)
      .eq("winner_id", winnerId)
      .eq("status", "settled")
      .gte("settled_at", sinceIso)
      .limit(10);
    if (error || !Array.isArray(data)) return [];
    return data.map((row) => ({
      id: String(row.id),
      total_pot: Number(row.total_pot ?? 0),
      bounty_type: row.bounty_type as "dethrone_rank1" | "target_score",
      settled_at: String(row.settled_at ?? ""),
    }));
  } catch {
    return [];
  }
}
