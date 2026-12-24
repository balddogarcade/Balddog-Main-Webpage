import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  computeMaxRollbackFrames,
  computeRecommendedInputDelay,
  selectEffectiveNetplayMode,
} from "./delay-policy.ts";

describe("netplay delay-policy", () => {
  it("degrades to delay when savestate support is unavailable or oversized", () => {
    assert.equal(
      selectEffectiveNetplayMode({
        preference: "auto",
        hasNetplayState: false,
        stateSizeBytes: 512_000,
      }),
      "delay"
    );
    assert.equal(
      selectEffectiveNetplayMode({
        preference: "auto",
        hasNetplayState: true,
        stateSizeBytes: 8 * 1024 * 1024,
      }),
      "delay"
    );
    assert.equal(
      selectEffectiveNetplayMode({
        preference: "auto",
        hasNetplayState: true,
        stateSizeBytes: 1 * 1024 * 1024,
        estimatedSerializeMs: 1.0,
      }),
      "rollback"
    );
  });

  it("computes recommended input delay and max rollback frames", () => {
    assert.equal(computeRecommendedInputDelay(30, "rollback"), 1);
    assert.equal(computeRecommendedInputDelay(120, "rollback"), 3);
    assert.equal(computeRecommendedInputDelay(60, "delay"), 4);
    assert.equal(computeMaxRollbackFrames(256 * 1024), 10);
    assert.equal(computeMaxRollbackFrames(1024 * 1024), 8);
    assert.equal(computeMaxRollbackFrames(3 * 1024 * 1024), 6);
  });
});
