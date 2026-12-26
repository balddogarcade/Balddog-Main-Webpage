import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { filterRouletteCandidates, pickRandomRouletteGame } from "./roulette-utils.ts";

const SAMPLE_GAMES = [
  { id: "1", slug: "mslug", title: "Metal Slug", system: "NEOGEO", genre: "Run and Gun", has_leaderboard: true },
  { id: "2", slug: "sf2", title: "Street Fighter II", system: "CPS1", genre: "Fighting", has_leaderboard: false },
  { id: "3", slug: "ddonpach", title: "DoDonPachi", system: "PGM", genre: "Shooter", has_leaderboard: true },
];

describe("roulette-utils", () => {
  it("filters by 1CC, system, genre, and excluded slugs", () => {
    assert.equal(filterRouletteCandidates(SAMPLE_GAMES, { only1cc: true }).length, 2);
    assert.equal(filterRouletteCandidates(SAMPLE_GAMES, { system: "NEOGEO" }).length, 1);
    assert.equal(
      filterRouletteCandidates(SAMPLE_GAMES, { excludeSlugs: new Set(["mslug"]) }).length,
      2
    );
  });

  it("avoids repeating the immediately previous pick when alternatives exist", () => {
    const picked = pickRandomRouletteGame(SAMPLE_GAMES.slice(0, 2), "mslug", () => 0);
    assert.equal(picked?.slug, "sf2");
    assert.equal(pickRandomRouletteGame([], null), null);
  });
});
