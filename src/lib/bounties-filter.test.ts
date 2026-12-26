import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatBountyStatusLabel, mergeUserBountyIds } from "./bounties-filter.ts";

describe("bounties-filter", () => {
  it("merges created and contributed bounty IDs without duplicates or blanks", () => {
    const merged = mergeUserBountyIds(["b1", "b2", "  "], ["b2", "b3", ""]);
    assert.deepEqual(merged, ["b1", "b2", "b3"]);
  });

  it("formats bounty status labels in es and en", () => {
    assert.equal(formatBountyStatusLabel("active", false), "Activo");
    assert.equal(formatBountyStatusLabel("settled", true), "Claimed");
    assert.equal(formatBountyStatusLabel("expired", false), "Expirado");
  });
});
