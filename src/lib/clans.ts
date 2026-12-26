/**
 * Pure helpers for Mecha Clans (DiceBear voxel-bot, max 50 members, MK-I..MK-V).
 */

import { ECONOMY_CONFIG } from "./economy-config.ts";

export interface MechaTier {
  code: string;
  name: string;
  minPower: number;
}

export function getMechaAvatarUrl(seed: string, size = 64): string {
  const cleanSeed = encodeURIComponent(seed.trim() || "balddog-mecha");
  const safeSize = Math.max(24, Math.min(256, Math.round(size)));
  return `https://api.dicebear.com/11.x/voxel-bot/svg?seed=${cleanSeed}&size=${safeSize}`;
}

export function getMechaTier(accumulatedPower: number): MechaTier {
  const power = Math.max(0, Math.floor(Number.isFinite(accumulatedPower) ? accumulatedPower : 0));
  let current: MechaTier = ECONOMY_CONFIG.clans.mechaTiers[0];
  for (const tier of ECONOMY_CONFIG.clans.mechaTiers) {
    if (power >= tier.minPower) {
      current = tier;
    }
  }
  return current;
}

export function isValidClanTag(rawTag: string): boolean {
  const clean = rawTag.trim().toUpperCase();
  return /^[A-Z0-9]{2,4}$/.test(clean);
}

export function formatClanTag(rawTag: string): string {
  return `[${rawTag.trim().toUpperCase()}]`;
}
