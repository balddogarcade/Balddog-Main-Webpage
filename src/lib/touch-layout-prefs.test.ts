import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RETRO_BIT } from "./controls.ts";
import {
  clampTouchLayoutConfig,
  computeEightWayDpadMask,
} from "./touch-layout-prefs.ts";

describe("touch-layout-prefs", () => {
  it("computes 8-way dpad directions and deadzone accurately", () => {
    const r = 60;
    // Deadzone (< 18% of 60 = 10.8)
    assert.equal(computeEightWayDpadMask(4, 4, r).mask, 0);

    // Cardinals
    assert.equal(computeEightWayDpadMask(40, 0, r).mask, 1 << RETRO_BIT.RIGHT);
    assert.equal(computeEightWayDpadMask(-40, 0, r).mask, 1 << RETRO_BIT.LEFT);
    assert.equal(computeEightWayDpadMask(0, 40, r).mask, 1 << RETRO_BIT.DOWN);
    assert.equal(computeEightWayDpadMask(0, -40, r).mask, 1 << RETRO_BIT.UP);

    // Diagonals
    assert.equal(
      computeEightWayDpadMask(40, -40, r).mask,
      (1 << RETRO_BIT.RIGHT) | (1 << RETRO_BIT.UP)
    );
    assert.equal(
      computeEightWayDpadMask(-40, 40, r).mask,
      (1 << RETRO_BIT.LEFT) | (1 << RETRO_BIT.DOWN)
    );
  });

  it("clamps touch layout config within safe bounds", () => {
    const clamped = clampTouchLayoutConfig({
      opacity: 0.05,
      scale: 2.5,
      dpadOffsetX: -999,
      buttonsOffsetY: 999,
      forceShowTouch: true,
    });
    assert.equal(clamped.opacity, 0.2);
    assert.equal(clamped.scale, 1.4);
    assert.equal(clamped.dpadOffsetX, -400);
    assert.equal(clamped.buttonsOffsetY, 400);
    assert.equal(clamped.forceShowTouch, true);
  });
});
