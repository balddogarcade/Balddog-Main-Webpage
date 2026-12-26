import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatNormalizedTag, normalizeUniqueStrings } from "./clan-tags.ts";

describe("clan-tags helpers", () => {
  it("deduplicates and trims string lists safely", () => {
    assert.deepEqual(
      normalizeUniqueStrings(["  neo ", "neo", null, "", "trinity", undefined]),
      ["neo", "trinity"]
    );
  });

  it("normalizes clan tags to uppercase", () => {
    assert.equal(formatNormalizedTag("bdog"), "BDOG");
    assert.equal(formatNormalizedTag("  k1 "), "K1");
    assert.equal(formatNormalizedTag(""), null);
    assert.equal(formatNormalizedTag(null), null);
  });
});
