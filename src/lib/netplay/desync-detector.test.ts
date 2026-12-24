import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DesyncDetector } from "./desync-detector.ts";

describe("netplay DesyncDetector", () => {
  it("reports desync only when two peers report differing hashes for the same frame", () => {
    const detector = new DesyncDetector();
    assert.equal(detector.recordHash(60, 0, 0xdeadbeef).checked, false);
    const match = detector.recordHash(60, 1, 0xdeadbeef);
    assert.equal(match.checked, true);
    assert.equal(match.desynced, false);

    assert.equal(detector.recordHash(120, 0, 0x11111111).checked, false);
    const mismatch = detector.recordHash(120, 1, 0x22222222);
    assert.equal(mismatch.checked, true);
    assert.equal(mismatch.desynced, true);
    assert.equal(mismatch.expectedHash, 0x11111111);
    assert.equal(mismatch.actualHash, 0x22222222);
    assert.equal(detector.desyncCount, 1);
  });
});
