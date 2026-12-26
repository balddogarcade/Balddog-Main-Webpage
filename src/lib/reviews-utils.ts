export interface ReviewScoreInput {
  gameplay: number;
  art_sound: number;
  difficulty_1cc: number;
  addiction: number;
}

export interface ReviewCategoryAverages {
  count: number;
  overallAverage: number;
  gameplay: number;
  art_sound: number;
  difficulty_1cc: number;
  addiction: number;
}

function clamp1to5(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(5, value));
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function computeReviewCategoryAverages(
  reviews: ReviewScoreInput[]
): ReviewCategoryAverages {
  if (!reviews.length) {
    return {
      count: 0,
      overallAverage: 0,
      gameplay: 0,
      art_sound: 0,
      difficulty_1cc: 0,
      addiction: 0,
    };
  }

  let sumGameplay = 0;
  let sumArtSound = 0;
  let sumDifficulty = 0;
  let sumAddiction = 0;

  for (const r of reviews) {
    sumGameplay += clamp1to5(Number(r.gameplay));
    sumArtSound += clamp1to5(Number(r.art_sound));
    sumDifficulty += clamp1to5(Number(r.difficulty_1cc));
    sumAddiction += clamp1to5(Number(r.addiction));
  }

  const n = reviews.length;
  const gameplay = round1(sumGameplay / n);
  const art_sound = round1(sumArtSound / n);
  const difficulty_1cc = round1(sumDifficulty / n);
  const addiction = round1(sumAddiction / n);
  const overallAverage = round1(
    (sumGameplay + sumArtSound + sumDifficulty + sumAddiction) / (n * 4)
  );

  return {
    count: n,
    overallAverage,
    gameplay,
    art_sound,
    difficulty_1cc,
    addiction,
  };
}

export function ratingToPercent(score: number): number {
  return Math.max(0, Math.min(100, Math.round((clamp1to5(score) / 5) * 100)));
}
