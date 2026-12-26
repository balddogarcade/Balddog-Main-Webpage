/**
 * Pure helpers for self-managing Game of the Week (GOTW).
 */

import { ECONOMY_CONFIG } from "./economy-config.ts";

export function getGotwRewardForRank(rank: number): {
  ap: number;
  medalId: string;
} {
  if (rank === 1) return { ap: ECONOMY_CONFIG.emission.gotw.rank1, medalId: "gotw_gold" };
  if (rank === 2) return { ap: ECONOMY_CONFIG.emission.gotw.rank2, medalId: "gotw_silver" };
  if (rank === 3) return { ap: ECONOMY_CONFIG.emission.gotw.rank3, medalId: "gotw_bronze" };
  return { ap: ECONOMY_CONFIG.emission.gotw.participant, medalId: "gotw_participant" };
}

export function getNextMondayUtc(from: Date = new Date()): Date {
  const next = new Date(
    Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate(), 0, 0, 0, 0)
  );
  const day = next.getUTCDay(); // 0=Sun, 1=Mon...
  const daysUntilMonday = day === 0 ? 1 : 8 - day;
  next.setUTCDate(next.getUTCDate() + daysUntilMonday);
  return next;
}

export function formatGotwCountdown(endsAtIso: string, nowMs: number = Date.now()): string {
  const diff = Math.max(0, new Date(endsAtIso).getTime() - nowMs);
  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h ${mins}m`;
}

export function computeGotwVoteShare(votes: number, totalVotes: number): number {
  if (!Number.isFinite(votes) || votes <= 0 || !Number.isFinite(totalVotes) || totalVotes <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((votes / totalVotes) * 100));
}

export function getProjectedGotwMedal(rank: number): "gotw_gold" | "gotw_silver" | "gotw_bronze" | "gotw_participant" {
  if (rank === 1) return "gotw_gold";
  if (rank === 2) return "gotw_silver";
  if (rank === 3) return "gotw_bronze";
  return "gotw_participant";
}

export interface ActiveGotwSummary {
  id: string;
  iso_week: string;
  ends_at: string;
  game_slug: string;
  game_title: string;
}

let cachedActiveGotw: { value: ActiveGotwSummary | null; fetchedAt: number } | null = null;

export async function getActiveGotwWeek(
  supabase: {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, val: string) => {
          order: (col: string, opts: { ascending: boolean }) => {
            limit: (n: number) => {
              maybeSingle: () => Promise<{ data: Record<string, unknown> | null; error: unknown }>;
            };
          };
        };
      };
    };
  },
  ttlMs: number = 60_000
): Promise<ActiveGotwSummary | null> {
  if (cachedActiveGotw && Date.now() - cachedActiveGotw.fetchedAt < ttlMs) {
    return cachedActiveGotw.value;
  }
  try {
    const { data, error } = await supabase
      .from("gotw_weeks")
      .select("id, iso_week, ends_at, games!gotw_weeks_active_game_id_fkey(slug, title)")
      .eq("status", "active")
      .order("starts_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) {
      cachedActiveGotw = { value: null, fetchedAt: Date.now() };
      return null;
    }
    const g = data.games as { slug?: string; title?: string } | null;
    const summary: ActiveGotwSummary = {
      id: String(data.id),
      iso_week: String(data.iso_week),
      ends_at: String(data.ends_at),
      game_slug: g?.slug || "",
      game_title: g?.title || "Arcade",
    };
    cachedActiveGotw = { value: summary, fetchedAt: Date.now() };
    return summary;
  } catch {
    return null;
  }
}
