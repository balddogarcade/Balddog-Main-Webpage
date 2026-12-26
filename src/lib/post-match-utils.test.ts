import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractTopReplayIdFromLeaderboard } from "./post-match-utils.ts";

describe("extractTopReplayIdFromLeaderboard", () => {
  it("returns null for empty or replay-less leaderboards", () => {
    assert.equal(extractTopReplayIdFromLeaderboard([], "g1"), null);
    assert.equal(
      extractTopReplayIdFromLeaderboard([{ user_id: "u1", replay_path: null }], "g1"),
      null
    );
  });

  it("returns composite game_user id for the highest ranked entry with a replay", () => {
    const id = extractTopReplayIdFromLeaderboard(
      [
        { user_id: "u1", replay_path: null },
        { user_id: "u2", replay_path: "replays/g1/u2.bsv.gz" },
      ],
      "g1"
    );
    assert.equal(id, "g1_u2");
  });

  it("prefers explicit row id when present", () => {
    const id = extractTopReplayIdFromLeaderboard(
      [{ id: "rep-123", user_id: "u1", replay_path: "replays/g1/u1.bsv.gz" }],
      "g1"
    );
    assert.equal(id, "rep-123");
  });
});
