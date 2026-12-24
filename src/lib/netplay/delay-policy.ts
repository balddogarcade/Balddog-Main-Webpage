import type { NetplayMode, NetplayModePreference } from "./types.ts";

export const MAX_ROLLBACK_STATE_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_ROLLBACK_SERIALIZE_MS = 3.5;

export interface ModeSelectionInput {
  preference: NetplayModePreference;
  hasNetplayState: boolean;
  stateSizeBytes: number;
  estimatedSerializeMs?: number;
}

export function selectEffectiveNetplayMode(
  input: ModeSelectionInput
): NetplayMode {
  if (!input.hasNetplayState || input.stateSizeBytes <= 0) {
    return "delay";
  }
  if (input.preference === "delay") {
    return "delay";
  }
  if (input.preference === "rollback") {
    return input.stateSizeBytes <= MAX_ROLLBACK_STATE_BYTES * 2
      ? "rollback"
      : "delay";
  }
  // Auto mode: safely degrade to delay lockstep for oversized states or slow devices
  if (input.stateSizeBytes > MAX_ROLLBACK_STATE_BYTES) {
    return "delay";
  }
  if (
    input.estimatedSerializeMs !== undefined &&
    input.estimatedSerializeMs > MAX_ROLLBACK_SERIALIZE_MS
  ) {
    return "delay";
  }
  return "rollback";
}

export function computeRecommendedInputDelay(
  rttMs: number,
  mode: NetplayMode
): number {
  const safeRtt = Number.isFinite(rttMs) ? Math.max(0, rttMs) : 60;
  if (mode === "rollback") {
    // 1-6 frames: smooths jitter while keeping controls snappy
    return Math.max(1, Math.min(6, Math.ceil(safeRtt / 33.3) - 1));
  }
  // Delay lockstep: covers one-way trip with small jitter cushion
  return Math.max(2, Math.min(10, Math.ceil(safeRtt / 16.67)));
}

export function computeMaxRollbackFrames(stateSizeBytes: number): number {
  if (stateSizeBytes <= 512 * 1024) return 10;
  if (stateSizeBytes <= 1536 * 1024) return 8;
  if (stateSizeBytes <= MAX_ROLLBACK_STATE_BYTES) return 6;
  return 4;
}
