import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildPerfMarkName,
  computeDurationMs,
  sanitizePerfAttributes,
} from "./performance-utils.ts";

describe("web performance helpers", () => {
  it("sanitizePerfAttributes cleans keys and trims values", () => {
    assert.deepEqual(
      sanitizePerfAttributes({
        "game-slug": "  mslug3  ",
        empty: undefined,
      }),
      { game_slug: "mslug3" }
    );
  });

  it("buildPerfMarkName formats deterministic mark names", () => {
    assert.equal(buildPerfMarkName("rom_load", "start", 123.7), "bd:rom_load:start:124");
    assert.equal(buildPerfMarkName("rom_load", "end", 450.2), "bd:rom_load:end:450");
  });

  it("computeDurationMs clamps negative deltas to zero", () => {
    assert.equal(computeDurationMs(100, 245.6), 146);
    assert.equal(computeDurationMs(300, 100), 0);
  });
});
