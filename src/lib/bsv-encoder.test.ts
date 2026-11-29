import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { encodeBsv1, parseCrc32Hex } from "./bsv-encoder.ts";

describe("bsv-encoder", () => {
  it("parses CRC32 hex strings safely", () => {
    assert.equal(parseCrc32Hex("cbf43926"), 0xcbf43926);
    assert.equal(parseCrc32Hex("0xdeadbeef"), 0xdeadbeef);
    assert.equal(parseCrc32Hex(null), 0);
  });

  it("encodes valid BSV1 header and little-endian frames", () => {
    const encoded = encodeBsv1(0x12345678, [
      [0x0010, 0x0000, 0, 0],
      [0x0104, 0x0001, 0, 0],
    ]);
    assert.equal(encoded.byteLength, 16 + 2 * 8);
    assert.equal(String.fromCharCode(encoded[0], encoded[1], encoded[2], encoded[3]), "BSV1");
    const view = new DataView(encoded.buffer);
    assert.equal(view.getUint32(4, true), 0x12345678);
    assert.equal(view.getUint32(8, true), 0);
    assert.equal(view.getUint16(16, true), 0x0010);
    assert.equal(view.getUint16(24, true), 0x0104);
    assert.equal(view.getUint16(26, true), 0x0001);
  });
});
