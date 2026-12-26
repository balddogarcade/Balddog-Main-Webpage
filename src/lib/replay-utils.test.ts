import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  clampSeekFrame,
  formatFrameToTimestamp,
  parseTimestampToFrame,
} from "./replay-utils.ts";

describe("replay timestamp helpers", () => {
  it("parses MM:SS tokens into exact 60fps frames", () => {
    assert.equal(parseTimestampToFrame("Insane dodge at 02:15!"), 8100);
    assert.equal(parseTimestampToFrame("Check 0:30"), 1800);
    assert.equal(parseTimestampToFrame("No timestamp here"), null);
    assert.equal(parseTimestampToFrame("Invalid 01:99"), null);
  });

  it("formats frames to MM:SS and clamps seek targets safely", () => {
    assert.equal(formatFrameToTimestamp(8100), "02:15");
    assert.equal(formatFrameToTimestamp(-100), "00:00");
    assert.equal(clampSeekFrame(-5, 1000), 0);
    assert.equal(clampSeekFrame(500.9, 1000), 500);
    assert.equal(clampSeekFrame(5000, 1000), 1000);
  });
});
