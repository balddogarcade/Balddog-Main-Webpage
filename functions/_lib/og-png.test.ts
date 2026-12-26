import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { renderOgPng } from "./og-png.ts";

describe("renderOgPng", () => {
  it("produces a valid PNG with RFC 2083 magic signature and IEND chunk", () => {
    const bytes = renderOgPng("#FF8A00");
    assert.ok(bytes.length > 100);
    // 89 50 4E 47 0D 0A 1A 0A
    assert.deepEqual(
      Array.from(bytes.subarray(0, 8)),
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
    );
    const tail = new TextDecoder().decode(bytes.subarray(bytes.length - 8, bytes.length - 4));
    assert.equal(tail, "IEND");
  });
});
