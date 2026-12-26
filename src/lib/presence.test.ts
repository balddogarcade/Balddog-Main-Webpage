import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { normalizePresenceState } from "./presence.ts";

describe("arcade presence helpers", () => {
  it("deduplicates by user_id keeping latest session and ignores malformed items", () => {
    const result = normalizePresenceState({
      u1: [
        {
          user_id: "u1",
          username: "neo",
          avatar_seed: "s1",
          game_slug: "mslug",
          game_title: "Metal Slug",
          mode: "1cc",
          started_at: "2026-12-26T10:00:00Z",
        },
        {
          user_id: "u1",
          username: "neo",
          avatar_seed: "s1",
          game_slug: "sf2",
          game_title: "Street Fighter II",
          mode: "freeplay",
          started_at: "2026-12-26T10:05:00Z",
        },
      ],
      bad: [{ username: "no-id" }],
      u2: [
        {
          user_id: "u2",
          username: "trinity",
          avatar_seed: null,
          game_slug: "kof98",
          game_title: "KOF '98",
          mode: "1cc",
          started_at: "2026-12-26T10:10:00Z",
        },
      ],
    });

    assert.equal(result.length, 2);
    assert.equal(result[0]?.username, "trinity");
    assert.equal(result[1]?.game_slug, "sf2");
    assert.equal(result[1]?.mode, "freeplay");
  });
});
