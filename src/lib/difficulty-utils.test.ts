import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeEstimated1ccDifficulty, getDifficultyMeta } from "./difficulty-utils.ts";

describe("difficulty-utils", () => {
  it("blends 60% telemetry and 40% community reviews", () => {
    assert.equal(
      computeEstimated1ccDifficulty({
        totalSessions: 5,
        successful1cc: 0,
        reviewDifficultyAvg: null,
      }),
      null
    );
    const score = computeEstimated1ccDifficulty({
      totalSessions: 100,
      successful1cc: 25, // telemetry = 4.0
      reviewDifficultyAvg: 5.0,
    });
    assert.equal(score, 4.4);
  });

  it("maps scores to difficulty tiers", () => {
    assert.equal(getDifficultyMeta(1.5).labelEs, "Accesible");
    assert.equal(getDifficultyMeta(2.5).labelEs, "Retador");
    assert.equal(getDifficultyMeta(3.5).labelEs, "Duro");
    assert.equal(getDifficultyMeta(4.2).labelEs, "Brutal");
    assert.equal(getDifficultyMeta(4.9).labelEs, "Infierno 1CC");
  });
});
