/**
 * Pure ISO-week streak helpers matching docs/ARCADE_POINTS_ECONOMY.md.
 */

import { ECONOMY_CONFIG, getStreakRewardAp } from "./economy-config.ts";

export interface UserStreakState {
  current_weeks: number;
  best_weeks: number;
  last_active_iso_week: string | null;
  freeze_tokens: number;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getPreviousIsoWeekKey(date: Date = new Date()): string {
  return getIsoWeekKey(new Date(date.getTime() - 7 * 86400000));
}

export function isStreakSafeThisWeek(
  lastActiveIsoWeek: string | null | undefined,
  now: Date = new Date()
): boolean {
  if (!lastActiveIsoWeek) return false;
  return lastActiveIsoWeek === getIsoWeekKey(now);
}

export function nextStreakRewardAp(currentWeeks: number): number {
  return getStreakRewardAp(currentWeeks + 1);
}

export function canBuyFreezeToken(freezeTokens: number): boolean {
  return freezeTokens < ECONOMY_CONFIG.emission.streak.maxFreezeTokens;
}

export function getStreakMilestoneBadge(
  bestWeeks: number
): { id: string; title: string; subtitle: string; tier: string } | null {
  if (bestWeeks >= 52) {
    return { id: "streak", title: "RACHA ÉPICA", subtitle: `${bestWeeks} sem.`, tier: "ORO" };
  }
  if (bestWeeks >= 26) {
    return { id: "streak", title: "RACHA ÉPICA", subtitle: `${bestWeeks} sem.`, tier: "PLATA" };
  }
  if (bestWeeks >= 12) {
    return { id: "streak", title: "RACHA CONSTANTE", subtitle: `${bestWeeks} sem.`, tier: "BRONCE" };
  }
  if (bestWeeks >= 4) {
    return { id: "streak", title: "EN RACHA", subtitle: `${bestWeeks} sem.`, tier: "BRONCE" };
  }
  return null;
}
