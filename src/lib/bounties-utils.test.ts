import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isEligibleBountyClaim } from "./bounties-utils.ts";

describe("bounties anti-abuse rules", () => {
  it("blocks creators from self-claiming their own bounties", () => {
    assert.equal(
      isEligibleBountyClaim({
        creatorId: "u1",
        winnerId: "u1",
        bountyType: "target_score",
        score: 500000,
        targetScore: 100000,
      }),
      false
    );
  });

  it("blocks dethrone_rank1 when there is no other player to dethrone", () => {
    assert.equal(
      isEligibleBountyClaim({
        creatorId: "u1",
        winnerId: "u2",
        bountyType: "dethrone_rank1",
        score: 200000,
        prevOtherTopScore: 0,
        hadOtherPlayers: false,
      }),
      false
    );
    assert.equal(
      isEligibleBountyClaim({
        creatorId: "u1",
        winnerId: "u2",
        bountyType: "dethrone_rank1",
        score: 200000,
        prevOtherTopScore: 250000,
        hadOtherPlayers: true,
      }),
      false
    );
  });

  it("allows valid target_score and dethrone_rank1 claims", () => {
    assert.equal(
      isEligibleBountyClaim({
        creatorId: "u1",
        winnerId: "u2",
        bountyType: "target_score",
        score: 150000,
        targetScore: 150000,
      }),
      true
    );
    assert.equal(
      isEligibleBountyClaim({
        creatorId: "u1",
        winnerId: "u2",
        bountyType: "dethrone_rank1",
        score: 250001,
        prevOtherTopScore: 250000,
        hadOtherPlayers: true,
      }),
      true
    );
  });
});
