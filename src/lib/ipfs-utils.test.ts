import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildRomCacheKey,
  computeCrc32,
  computeSha256Hex,
  formatCrc32Hex,
  selectLruEvictionKeys,
  verifyAssetIntegrity,
} from "./ipfs-utils.ts";

describe("ipfs-utils", () => {
  it("computes standard IEEE 802.3 CRC32 for '123456789'", () => {
    const data = new TextEncoder().encode("123456789");
    assert.equal(formatCrc32Hex(computeCrc32(data)), "cbf43926");
  });

  it("verifies size, CRC32, and SHA-256 integrity", async () => {
    const data = new TextEncoder().encode("balddog-arcade");
    const sha256 = await computeSha256Hex(data);
    const crc32 = formatCrc32Hex(computeCrc32(data));

    const valid = await verifyAssetIntegrity(data, {
      sizeBytes: data.byteLength,
      sha256: sha256.toUpperCase(),
      crc32: crc32.toUpperCase(),
    });
    assert.equal(valid.ok, true);

    const badSize = await verifyAssetIntegrity(data, { sizeBytes: 999 });
    assert.equal(badSize.ok, false);

    const badCrc = await verifyAssetIntegrity(data, { crc32: "deadbeef" });
    assert.equal(badCrc.ok, false);
  });

  it("builds deterministic ROM cache keys", () => {
    assert.equal(
      buildRomCacheKey("mslug3.zip", "ABCD", "QmCid"),
      "mslug3.zip:abcd"
    );
    assert.equal(buildRomCacheKey("mslug3.zip", null, "QmCid"), "mslug3.zip:QmCid");
  });

  it("selects oldest entries first for LRU eviction", () => {
    const keys = selectLruEvictionKeys(
      [
        { key: "b", sizeBytes: 100, lastAccessedAt: 200 },
        { key: "a", sizeBytes: 150, lastAccessedAt: 100 },
        { key: "c", sizeBytes: 200, lastAccessedAt: 300 },
      ],
      220,
      "c"
    );
    assert.deepEqual(keys, ["a", "b"]);
  });
});
