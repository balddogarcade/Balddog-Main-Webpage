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
