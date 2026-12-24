import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { RollbackEngine } from "./rollback-engine.ts";
import { StateRingBuffer } from "./state-ring-buffer.ts";

describe("netplay RollbackEngine", () => {
  it("plans rollback frames when late remote input disagrees with prediction", () => {
    const engine = new RollbackEngine({
      mode: "rollback",
      localSlot: 0,
      activeSlots: [0, 1],
      inputDelay: 1,
      maxRollbackFrames: 8,
    });

    // Step frames 0, 1, 2 while slot 1 is silent (predicted 0)
    engine.submitLocalInput(0x01);
    const s0 = engine.planNextStep();
    assert.equal(s0.action, "step");
    assert.equal(s0.currentFrame, 0);

    engine.submitLocalInput(0x02);
    const s1 = engine.planNextStep();
    assert.equal(s1.action, "step");
    assert.equal(s1.currentFrame, 1);

    engine.submitLocalInput(0x04);
    const s2 = engine.planNextStep();
    assert.equal(s2.action, "step");
    assert.equal(s2.currentFrame, 2);

    // Late packet arrives for slot 1 changing frame 1 to 0x80
    const earliest = engine.receiveRemoteBundle(1, 2, [0x80, 0x80]);
    assert.equal(earliest, 1);

    engine.submitLocalInput(0x08);
    const s3 = engine.planNextStep();
    assert.equal(s3.action, "step");
    assert.equal(s3.currentFrame, 3);
    assert.equal(s3.rollbackFromFrame, 1);
    assert.equal(s3.rollbackFrames?.length, 2); // re-simulate frames 1 and 2
    assert.equal(s3.rollbackFrames?.[0][1], 0x80);
    assert.equal(engine.rollbacks, 1);
  });

  it("stalls in delay mode until all active slots are confirmed", () => {
    const engine = new RollbackEngine({
      mode: "delay",
      localSlot: 0,
      activeSlots: [0, 1],
      inputDelay: 0,
      maxRollbackFrames: 8,
    });

    engine.submitLocalInput(0x01);
    const stalled = engine.planNextStep();
    assert.equal(stalled.action, "stall");
    assert.equal(stalled.stallReason, "waiting_remote");

    engine.receiveRemoteBundle(1, 0, [0x02]);
    const stepped = engine.planNextStep();
    assert.equal(stepped.action, "step");
    assert.deepEqual(stepped.currentInputs, [0x01, 0x02, 0, 0]);
  });

  it("stores and retrieves pre-allocated savestates in StateRingBuffer", () => {
    const ring = new StateRingBuffer(4, 3);
    ring.save(0, new Uint8Array([1, 2, 3]));
    ring.save(4, new Uint8Array([4, 5, 6])); // overwrites slot 0
    assert.equal(ring.load(0), null);
    assert.deepEqual(ring.load(4), new Uint8Array([4, 5, 6]));
  });
});
