import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  countClaimableMissions,
  getActiveDailyMissions,
  getActiveWeeklyMissions,
} from "./missions.ts";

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

  it("counts only completed and unclaimed active missions", () => {
    const utcDate = "2026-12-26";
    const isoWeek = "2026-W52";
    const daily = getActiveDailyMissions(utcDate);
    const weekly = getActiveWeeklyMissions(isoWeek);

    const progressMap: Record<string, number> = {
      [daily[0].key]: daily[0].target, // claimable
      [daily[1].key]: daily[1].target, // claimed -> excluded
      [weekly[0].key]: weekly[0].target, // claimable
      [weekly[1].key]: Math.max(0, weekly[1].target - 1), // incomplete -> excluded
    };
    const claimedKeys = new Set<string>([`${daily[1].key}:${utcDate}`]);

    assert.equal(
      countClaimableMissions(daily, weekly, utcDate, isoWeek, progressMap, claimedKeys),
      2
    );
    assert.equal(
      countClaimableMissions(daily, weekly, utcDate, isoWeek, {}, new Set()),
      0
    );
  });
});
