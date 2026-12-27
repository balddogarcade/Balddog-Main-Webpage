import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RETRO_BIT } from "./controls.ts";
import {
  clampTouchLayoutConfig,
  computeButtonClusterMask,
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

  it("computes single and multi-touch button cluster masks from cached hitboxes", () => {
    const hitboxes = [
      { bit: RETRO_BIT.B, cx: 100, cy: 200, hitR: 34 },
      { bit: RETRO_BIT.A, cx: 170, cy: 200, hitR: 34 },
      { bit: RETRO_BIT.Y, cx: 100, cy: 130, hitR: 34 },
    ];

    // Outside all hitboxes
    assert.equal(computeButtonClusterMask([{ x: 0, y: 0 }], hitboxes), 0);

    // Single hit (exact edge included)
    assert.equal(
      computeButtonClusterMask([{ x: 134, y: 200 }], hitboxes),
      1 << RETRO_BIT.B
    );

    // Inside A only (x=136 is 34px from 170, 36px from 100)
    assert.equal(
      computeButtonClusterMask([{ x: 136, y: 200 }], hitboxes),
      1 << RETRO_BIT.A
    );

    // Multi-touch B + Y simultaneously
    assert.equal(
      computeButtonClusterMask(
        [
          { x: 102, y: 202 },
          { x: 98, y: 128 },
        ],
        hitboxes
      ),
      (1 << RETRO_BIT.B) | (1 << RETRO_BIT.Y)
    );
  });
});
