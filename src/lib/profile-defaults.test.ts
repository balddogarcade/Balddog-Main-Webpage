import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildDefaultProfilePayload } from "./profile-defaults.ts";

describe("buildDefaultProfilePayload", () => {
  it("uses valid metadata username when present", () => {
    const payload = buildDefaultProfilePayload(
      "12345678-90ab-cdef-1234-567890abcdef",
      "  arcade_pro99  "
    );
    assert.deepEqual(payload, {
      id: "12345678-90ab-cdef-1234-567890abcdef",
      username: "arcade_pro99",
      avatar_seed: "av_12345678",
      is_anonymous: false,
    });
  });

  it("falls back to player_<8chars> when metadata username is invalid or missing", () => {
    const payloadMissing = buildDefaultProfilePayload(
      "abcdef12-3456-7890-abcd-ef1234567890"
    );
    assert.equal(payloadMissing.username, "player_abcdef12");
    assert.equal(payloadMissing.avatar_seed, "av_abcdef12");
    assert.equal(payloadMissing.is_anonymous, false);

    const payloadInvalid = buildDefaultProfilePayload(
      "abcdef12-3456-7890-abcd-ef1234567890",
      "a b!"
    );
    assert.equal(payloadInvalid.username, "player_abcdef12");
  });
});
