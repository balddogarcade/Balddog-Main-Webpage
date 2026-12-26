import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  applyDailyMissionCap,
  computeBountySettlement,
  ECONOMY_CONFIG,
  getOneCcRewardAp,
  getStreakRewardAp,
} from "./economy-config.ts";

describe("economy-config", () => {
  it("uses Arcade Points (AP) with zero genesis balance and no expiry", () => {
    assert.equal(ECONOMY_CONFIG.currency.name, "Arcade Points");
    assert.equal(ECONOMY_CONFIG.currency.symbol, "AP");
    assert.equal(ECONOMY_CONFIG.currency.genesisBalance, 0);
    assert.equal(ECONOMY_CONFIG.currency.expires, false);
  });

  it("calculates 1CC rewards by leaderboard rank", () => {
    assert.equal(getOneCcRewardAp(1), 100);
    assert.equal(getOneCcRewardAp(2), 65);
    assert.equal(getOneCcRewardAp(3), 65);
    assert.equal(getOneCcRewardAp(4), 40);
    assert.equal(getOneCcRewardAp(10), 40);
    assert.equal(getOneCcRewardAp(11), 25);
    assert.equal(getOneCcRewardAp(0), 25);
  });

  it("calculates escalating weekly streak rewards", () => {
    assert.equal(getStreakRewardAp(1), 20);
    assert.equal(getStreakRewardAp(3), 20);
    assert.equal(getStreakRewardAp(4), 35);
    assert.equal(getStreakRewardAp(12), 60);
    assert.equal(getStreakRewardAp(26), 80);
    assert.equal(getStreakRewardAp(52), 100);
    assert.equal(getStreakRewardAp(120), 100);
  });

  it("conserves bounty pot when splitting 95% winner / 5% burn fee", () => {
    assert.deepEqual(computeBountySettlement(100), { winnerAp: 95, burnFeeAp: 5 });
    assert.deepEqual(computeBountySettlement(50), { winnerAp: 47, burnFeeAp: 3 });
    assert.deepEqual(computeBountySettlement(0), { winnerAp: 0, burnFeeAp: 0 });

    for (const pot of [1, 17, 50, 75, 100, 333, 1000]) {
      const { winnerAp, burnFeeAp } = computeBountySettlement(pot);
      assert.equal(winnerAp + burnFeeAp, pot);
      assert.ok(winnerAp >= 0 && burnFeeAp >= 0);
    }
  });

  it("enforces daily soft cap for mission and social emissions", () => {
    assert.equal(applyDailyMissionCap(0, 25), 25);
    assert.equal(applyDailyMissionCap(110, 25), 10);
    assert.equal(applyDailyMissionCap(120, 25), 0);
    assert.equal(applyDailyMissionCap(200, 25), 0);
  });
});
