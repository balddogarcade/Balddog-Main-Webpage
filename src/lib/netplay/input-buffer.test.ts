import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { InputBuffer } from "./input-buffer.ts";

describe("netplay InputBuffer", () => {
  it("predicts missing active slots by repeating last confirmed input", () => {
    const buf = new InputBuffer([0, 1]);
    buf.setConfirmed(0, 0, 0x0010);
    buf.setConfirmed(1, 0, 0x0020);
    buf.setConfirmed(0, 1, 0x0011);

    const res = buf.resolveFrame(1);
    assert.deepEqual(res.inputs, [0x0011, 0x0020, 0, 0]);
    assert.deepEqual(res.predictedSlots, [1]);
    assert.equal(buf.hasAllConfirmed(1), false);
  });

  it("flags misprediction when a confirmed remote input differs from prediction", () => {
    const buf = new InputBuffer([0, 1]);
    buf.setConfirmed(0, 0, 0);
    buf.setConfirmed(1, 0, 0x0001);
    buf.resolveFrame(1); // predicts 0x0001 for slot 1

    assert.equal(buf.setConfirmed(1, 1, 0x0001), false); // matched prediction
    buf.resolveFrame(2); // predicts 0x0001 for slot 1
    assert.equal(buf.setConfirmed(1, 2, 0x0004), true); // mispredicted!
  });

  it("builds newest-first redundant input bundles", () => {
    const buf = new InputBuffer([0, 1]);
    buf.setConfirmed(0, 0, 1);
    buf.setConfirmed(0, 1, 2);
    buf.setConfirmed(0, 2, 3);
    assert.deepEqual(buf.buildLocalBundle(0, 2, 4), [3, 2, 1]);
  });
});
