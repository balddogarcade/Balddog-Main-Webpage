import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computePostMatchDelta,
  computeRankClimb,
  findClosestRivalAbove,
} from "./post-match-utils.ts";

describe("post-match-utils", () => {
  it("computes personal best delta accurately", () => {
    assert.deepEqual(computePostMatchDelta(50000, null), { isNewPb: true, delta: 50000 });
    assert.deepEqual(computePostMatchDelta(60000, 45000), { isNewPb: true, delta: 15000 });
    assert.deepEqual(computePostMatchDelta(30000, 45000), { isNewPb: false, delta: -15000 });
  });

  it("computes rank climb and finds closest rival above", () => {
    assert.equal(computeRankClimb(12, 4), 8);
    assert.equal(computeRankClimb(3, 5), 0);
    assert.equal(computeRankClimb(null, 2), 0);

    const rival = findClosestRivalAbove(50000, [
      { username: "king", score: 120000, rank: 1 },
      { username: "next", score: 54200, rank: 2 },
      { username: "below", score: 42000, rank: 4 },
    ]);
    assert.deepEqual(rival, { username: "next", score: 54200, rank: 2 });
  });
});
