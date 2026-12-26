import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  canBuyFreezeToken,
  getIsoWeekKey,
  getPreviousIsoWeekKey,
  getStreakMilestoneBadge,
  isStreakSafeThisWeek,
  nextStreakRewardAp,
} from "./streaks.ts";

describe("streaks helpers", () => {
  it("computes ISO week keys consistently", () => {
    const d = new Date("2026-12-26T12:00:00Z");
    const cur = getIsoWeekKey(d);
    const prev = getPreviousIsoWeekKey(d);
    assert.match(cur, /^\d{4}-W\d{2}$/);
    assert.notEqual(cur, prev);
  });

  it("checks whether streak is protected this week", () => {
    const now = new Date("2026-12-26T12:00:00Z");
    assert.equal(isStreakSafeThisWeek(getIsoWeekKey(now), now), true);
    assert.equal(isStreakSafeThisWeek(getPreviousIsoWeekKey(now), now), false);
    assert.equal(isStreakSafeThisWeek(null, now), false);
  });

  it("enforces max 2 freeze tokens and returns milestone badges", () => {
    assert.equal(canBuyFreezeToken(0), true);
    assert.equal(canBuyFreezeToken(1), true);
    assert.equal(canBuyFreezeToken(2), false);
    assert.equal(nextStreakRewardAp(3), 35);
    assert.equal(getStreakMilestoneBadge(3), null);
    assert.equal(getStreakMilestoneBadge(4)?.title, "EN RACHA");
    assert.equal(getStreakMilestoneBadge(52)?.tier, "ORO");
  });
});
