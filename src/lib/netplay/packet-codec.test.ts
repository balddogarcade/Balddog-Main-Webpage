import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decodeBase64ToBytes,
  decodeNetplayPacket,
  encodeBytesToBase64,
  encodeInputBundle,
  encodePing,
  encodePong,
} from "./packet-codec.ts";

describe("netplay packet-codec", () => {
  it("round-trips an INPUT_BUNDLE with redundant frames", () => {
    const encoded = encodeInputBundle({
      type: "input_bundle",
      playerSlot: 2,
      latestFrame: 1205,
      ackFrame: 1199,
      frameAdvantage: -3,
      inputs: [0x0105, 0x0104, 0x0004, 0x0000],
    });
    assert.equal(encoded.byteLength, 11 + 8);
    const decoded = decodeNetplayPacket(encoded);
    assert.deepEqual(decoded, {
      type: "input_bundle",
      playerSlot: 2,
      latestFrame: 1205,
      ackFrame: 1199,
      frameAdvantage: -3,
      inputs: [0x0105, 0x0104, 0x0004, 0x0000],
    });
  });

  it("clamps frameAdvantage and redundant input count", () => {
    const encoded = encodeInputBundle({
      type: "input_bundle",
      playerSlot: 0,
      latestFrame: 100,
      ackFrame: 98,
      frameAdvantage: 999,
      inputs: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    });
    const decoded = decodeNetplayPacket(encoded);
    assert.ok(decoded && decoded.type === "input_bundle");
    assert.equal(decoded.frameAdvantage, 127);
    assert.equal(decoded.inputs.length, 8);
    assert.deepEqual(decoded.inputs, [1, 2, 3, 4, 5, 6, 7, 8]);
  });

  it("round-trips PING and PONG packets", () => {
    const ping = encodePing({
      type: "ping",
      playerSlot: 1,
      seq: 42,
      sentAtMs: 1735000000123.5,
    });
    assert.deepEqual(decodeNetplayPacket(ping), {
      type: "ping",
      playerSlot: 1,
      seq: 42,
      sentAtMs: 1735000000123.5,
    });

    const pong = encodePong({
      type: "pong",
      playerSlot: 3,
      seq: 42,
      sentAtMs: 1735000000123.5,
    });
    assert.deepEqual(decodeNetplayPacket(pong), {
      type: "pong",
      playerSlot: 3,
      seq: 42,
      sentAtMs: 1735000000123.5,
    });
  });

  it("rejects truncated, invalid-type, or invalid-slot packets", () => {
    assert.equal(decodeNetplayPacket(new Uint8Array([])), null);
    assert.equal(decodeNetplayPacket(new Uint8Array([0x01, 0x00, 0x01])), null);
    assert.equal(decodeNetplayPacket(new Uint8Array([0xff, 0x00, 0x00, 0x00])), null);
    assert.throws(() =>
      encodeInputBundle({
        type: "input_bundle",
        playerSlot: 4,
        latestFrame: 0,
        ackFrame: 0,
        frameAdvantage: 0,
        inputs: [],
      })
    );
  });

  it("round-trips base64 byte chunks for resync snapshots", () => {
    const sample = new Uint8Array([0, 1, 2, 127, 128, 254, 255]);
    const b64 = encodeBytesToBase64(sample);
    assert.deepEqual(decodeBase64ToBytes(b64), sample);
  });
});
