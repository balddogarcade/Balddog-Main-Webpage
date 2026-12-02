import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractFollowingUserIds,
  isUserFollowed,
  updateFollowingSet,
} from "./follow-utils.ts";

describe("follow-utils", () => {
  it("extractFollowingUserIds extracts non-empty string user_ids and ignores invalid entries", () => {
    const result = extractFollowingUserIds([
      { user_id: "u1", username: "alice" },
      { user_id: "u2", username: "bob" },
      { user_id: "u1", username: "alice" },
      { user_id: "" },
      { user_id: "   " },
      { user_id: null },
      null,
      "invalid",
    ]);

    assert.deepEqual(Array.from(result), ["u1", "u2"]);
  });

  it("extractFollowingUserIds returns empty set for non-array input", () => {
    assert.equal(extractFollowingUserIds(null).size, 0);
    assert.equal(extractFollowingUserIds(undefined).size, 0);
    assert.equal(extractFollowingUserIds({}).size, 0);
  });

  it("isUserFollowed returns true when either rowIsFollowing or followingIds matches", () => {
    const followingIds = new Set(["u2"]);

    assert.equal(isUserFollowed("u1", true, followingIds), true);
    assert.equal(isUserFollowed("u2", false, followingIds), true);
    assert.equal(isUserFollowed("u2", undefined, followingIds), true);
    assert.equal(isUserFollowed("u3", false, followingIds), false);
    assert.equal(isUserFollowed("u3", undefined, followingIds), false);
  });

  it("updateFollowingSet immutably adds or removes targetUserId", () => {
    const initial = new Set(["u1"]);

    const added = updateFollowingSet(initial, "u2", true);
    assert.deepEqual(Array.from(initial), ["u1"]);
    assert.deepEqual(Array.from(added), ["u1", "u2"]);

    const removed = updateFollowingSet(added, "u1", false);
    assert.deepEqual(Array.from(added), ["u1", "u2"]);
    assert.deepEqual(Array.from(removed), ["u2"]);
  });
});
