import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  computeGotwVoteShare,
  formatGotwCountdown,
  getGotwRewardForRank,
  getNextMondayUtc,
  getProjectedGotwMedal,
} from "./gotw.ts";

describe("gotw helpers", () => {
  it("maps podium ranks and participants to medals and AP", () => {
    assert.deepEqual(getGotwRewardForRank(1), { ap: 300, medalId: "gotw_gold" });
    assert.deepEqual(getGotwRewardForRank(2), { ap: 175, medalId: "gotw_silver" });
    assert.deepEqual(getGotwRewardForRank(3), { ap: 100, medalId: "gotw_bronze" });
    assert.deepEqual(getGotwRewardForRank(14), { ap: 25, medalId: "gotw_participant" });
  });

  it("computes next Monday 00:00 UTC and formats countdown", () => {
    const sat = new Date("2026-12-26T12:00:00Z"); // Saturday
    const nextMon = getNextMondayUtc(sat);
    assert.equal(nextMon.getUTCDay(), 1);
    assert.equal(nextMon.toISOString(), "2026-12-28T00:00:00.000Z");
    assert.equal(formatGotwCountdown("2026-12-28T00:00:00.000Z", sat.getTime()), "1d 12h");
  });

  it("computes vote share percentage safely", () => {
    assert.equal(computeGotwVoteShare(0, 0), 0);
    assert.equal(computeGotwVoteShare(1, 4), 25);
    assert.equal(computeGotwVoteShare(3, 4), 75);
    assert.equal(computeGotwVoteShare(10, 5), 100);
  });

  it("maps leaderboard rank to projected medal", () => {
    assert.equal(getProjectedGotwMedal(1), "gotw_gold");
    assert.equal(getProjectedGotwMedal(2), "gotw_silver");
    assert.equal(getProjectedGotwMedal(3), "gotw_bronze");
    assert.equal(getProjectedGotwMedal(4), "gotw_participant");
  });
});
