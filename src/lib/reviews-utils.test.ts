import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeReviewCategoryAverages, ratingToPercent } from "./reviews-utils.ts";

describe("reviews-utils", () => {
  it("returns zeros for an empty review list", () => {
    const res = computeReviewCategoryAverages([]);
    assert.deepEqual(res, {
      count: 0,
      overallAverage: 0,
      gameplay: 0,
      art_sound: 0,
      difficulty_1cc: 0,
      addiction: 0,
    });
  });

  it("computes exact averages for a single review", () => {
    const res = computeReviewCategoryAverages([
      { gameplay: 5, art_sound: 4, difficulty_1cc: 3, addiction: 4 },
    ]);
    assert.equal(res.count, 1);
    assert.equal(res.gameplay, 5);
    assert.equal(res.art_sound, 4);
    assert.equal(res.difficulty_1cc, 3);
    assert.equal(res.addiction, 4);
    assert.equal(res.overallAverage, 4);
  });

  it("rounds multi-review averages to one decimal place", () => {
    const res = computeReviewCategoryAverages([
      { gameplay: 5, art_sound: 4, difficulty_1cc: 2, addiction: 5 },
      { gameplay: 4, art_sound: 3, difficulty_1cc: 4, addiction: 4 },
      { gameplay: 5, art_sound: 5, difficulty_1cc: 3, addiction: 4 },
    ]);
    assert.equal(res.count, 3);
    assert.equal(res.gameplay, 4.7);
    assert.equal(res.art_sound, 4);
    assert.equal(res.difficulty_1cc, 3);
    assert.equal(res.addiction, 4.3);
    assert.equal(res.overallAverage, 4);
  });

  it("converts ratings to bounded percentages", () => {
    assert.equal(ratingToPercent(0), 0);
    assert.equal(ratingToPercent(2.5), 50);
    assert.equal(ratingToPercent(5), 100);
    assert.equal(ratingToPercent(9), 100);
  });
});
