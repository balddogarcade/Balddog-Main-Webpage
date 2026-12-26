import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getActiveDailyMissions, getActiveWeeklyMissions } from "./missions.ts";

describe("missions engine", () => {
  it("selects 3 deterministic daily and weekly missions without duplicates", () => {
    const d1 = getActiveDailyMissions("2026-12-26");
    const d2 = getActiveDailyMissions("2026-12-26");
    assert.equal(d1.length, 3);
    assert.deepEqual(
      d1.map((m) => m.key),
      d2.map((m) => m.key)
    );
    assert.equal(new Set(d1.map((m) => m.key)).size, 3);

    const w1 = getActiveWeeklyMissions("2026-W52");
    assert.equal(w1.length, 3);
    assert.equal(new Set(w1.map((m) => m.key)).size, 3);
  });
});
