import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { measureAsync, startTrace } from "./performance.ts";

describe("web performance helpers", () => {
  it("startTrace returns null outside browser environments", () => {
    assert.equal(startTrace("rom_load", { game_slug: "mslug3" }), null);
  });

  it("measureAsync resolves result and preserves rejection without browser globals", async () => {
    const value = await measureAsync("test_op", async () => 42, {
      area: "unit",
    });
    assert.equal(value, 42);

    await assert.rejects(
      () =>
        measureAsync("test_fail", async () => {
          throw new Error("boom");
        }),
      /boom/
    );
  });
});
