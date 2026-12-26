/**
 * Pure helpers for estimated 1CC difficulty (60% telemetry / 40% reviews).
 */

export interface DifficultyLevelMeta {
  score: number;
  labelEs: string;
  labelEn: string;
  stars: number;
  toneClass: string;
}

export function computeEstimated1ccDifficulty(params: {
  totalSessions: number;
  successful1cc: number;
  reviewDifficultyAvg: number | null;
}): number | null {
  const hasTelemetry = params.totalSessions >= 10;
  const hasReviews =
    params.reviewDifficultyAvg !== null &&
    Number.isFinite(params.reviewDifficultyAvg) &&
    params.reviewDifficultyAvg >= 1;

  if (!hasTelemetry && !hasReviews) return null;

  let telemetryScore = 3;
  if (hasTelemetry) {
    const ratio = Math.max(0, Math.min(1, params.successful1cc / params.totalSessions));
    // Lower clear rate => higher difficulty (1.0 to 5.0)
    telemetryScore = Math.max(1, Math.min(5, 5 - ratio * 4));
  }

  if (hasTelemetry && hasReviews) {
    const blended = telemetryScore * 0.6 + (params.reviewDifficultyAvg as number) * 0.4;
    return Math.round(blended * 10) / 10;
  }
  if (hasTelemetry) {
    return Math.round(telemetryScore * 10) / 10;
  }
  return Math.round((params.reviewDifficultyAvg as number) * 10) / 10;
}

export function getDifficultyMeta(score: number): DifficultyLevelMeta {
  const safe = Math.max(1, Math.min(5, Number.isFinite(score) ? score : 3));
  if (safe < 2.0) {
    return { score: safe, labelEs: "Accesible", labelEn: "Accessible", stars: 1, toneClass: "text-emerald-400 border-emerald-500/40 bg-emerald-500/10" };
  }
  if (safe < 3.0) {
    return { score: safe, labelEs: "Retador", labelEn: "Challenging", stars: 2, toneClass: "text-arcade-cyan border-arcade-cyan/40 bg-arcade-cyan/10" };
  }
  if (safe < 4.0) {
    return { score: safe, labelEs: "Duro", labelEn: "Hard", stars: 3, toneClass: "text-arcade-amber border-arcade-amber/40 bg-arcade-amber/10" };
  }
  if (safe < 4.6) {
    return { score: safe, labelEs: "Brutal", labelEn: "Brutal", stars: 4, toneClass: "text-arcade-magenta border-arcade-magenta/40 bg-arcade-magenta/10" };
  }
  return { score: safe, labelEs: "Infierno 1CC", labelEn: "1CC Hell", stars: 5, toneClass: "text-red-400 border-red-500/50 bg-red-500/10" };
}
