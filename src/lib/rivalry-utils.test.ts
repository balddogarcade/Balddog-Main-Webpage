import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeHeadToHeadRivalry } from "./rivalry-utils.ts";

describe("computeHeadToHeadRivalry", () => {
  it("returns empty summary when there are no common games", () => {
    const res = computeHeadToHeadRivalry(
      [{ game_slug: "mslug", game_title: "Metal Slug", score: 50000 }],
      [{ game_slug: "kof98", game_title: "KOF 98", score: 80000 }]
    );
    assert.equal(res.commonGamesCount, 0);
    assert.equal(res.myWins, 0);
    assert.equal(res.theirWins, 0);
    assert.equal(res.ties, 0);
    assert.equal(res.biggestGap, null);
  });

  it("computes wins, losses, ties and biggest gap sorted descending", () => {
    const res = computeHeadToHeadRivalry(
      [
        { game_slug: "mslug", game_title: "Metal Slug", score: 120000 },
        { game_slug: "sf2", game_title: "SF2", score: 45000 },
        { game_slug: "kof98", game_title: "KOF 98", score: 100000 },
      ],
      [
        { game_slug: "mslug", game_title: "Metal Slug", score: 100000 },
        { game_slug: "sf2", game_title: "SF2", score: 95000 },
        { game_slug: "kof98", game_title: "KOF 98", score: 100000 },
      ]
    );
    assert.equal(res.commonGamesCount, 3);
    assert.equal(res.myWins, 1);
    assert.equal(res.theirWins, 1);
    assert.equal(res.ties, 1);
    assert.equal(res.biggestGap?.game_slug, "sf2");
    assert.equal(res.biggestGap?.winner, "them");
    assert.equal(res.biggestGap?.diff, -50000);
  });
});
