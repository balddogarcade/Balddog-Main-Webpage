import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isPolitePeer, normalizeIceServers } from "./ice-utils.ts";

describe("netplay signaling & turn-client", () => {
  it("assigns polite role deterministically by higher player slot", () => {
    assert.equal(isPolitePeer(1, 0), true);
    assert.equal(isPolitePeer(0, 1), false);
    assert.equal(isPolitePeer(3, 2), true);
    assert.equal(isPolitePeer(1, 2), false);
  });

  it("normalizes Cloudflare iceServers array and legacy flat TURN payloads", () => {
    const modern = normalizeIceServers({
      iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }],
    });
    assert.equal(modern.length, 1);

    const legacy = normalizeIceServers({
      urls: ["turn:turn.cloudflare.com:3478?transport=udp"],
      username: "u",
      credential: "c",
    });
    assert.equal(legacy.length, 2);
    assert.equal(legacy[1].username, "u");
    assert.equal(legacy[1].credential, "c");

    assert.deepEqual(normalizeIceServers({}), []);
  });
});
