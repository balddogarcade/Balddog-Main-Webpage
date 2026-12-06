import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildRankingsUrl,
  resolveRankingsGameId,
  resolveRankingsTab,
} from "./rankings-url-utils.ts";

describe("rankings-url-utils", () => {
  it("resolves canonical tab slugs and aliases, defaulting to global", () => {
    assert.equal(resolveRankingsTab(null), "global");
    assert.equal(resolveRankingsTab(""), "global");
    assert.equal(resolveRankingsTab("unknown"), "global");
    assert.equal(resolveRankingsTab("global"), "global");
    assert.equal(resolveRankingsTab("ranking-global"), "global");
    assert.equal(resolveRankingsTab("game"), "game");
    assert.equal(resolveRankingsTab("por-juego"), "game");
    assert.equal(resolveRankingsTab(" 1CC "), "game");
    assert.equal(resolveRankingsTab("replays"), "replays");
    assert.equal(resolveRankingsTab("repeticiones"), "replays");
    assert.equal(resolveRankingsTab("stats"), "stats");
    assert.equal(resolveRankingsTab("estadisticas"), "stats");
  });

  it("resolves game id from slug or id with fallback to first game", () => {
    const games = [
      { id: "g1", slug: "kof98" },
      { id: "g2", slug: "mslug3" },
    ];
    assert.equal(resolveRankingsGameId(games, "mslug3"), "g2");
    assert.equal(resolveRankingsGameId(games, " MSLUG3 "), "g2");
    assert.equal(resolveRankingsGameId(games, "g2"), "g2");
    assert.equal(resolveRankingsGameId(games, "missing"), "g1");
    assert.equal(resolveRankingsGameId(games, null), "g1");
    assert.equal(resolveRankingsGameId([], "mslug3"), "");
  });

  it("builds shareable URLs for each tab", () => {
    assert.equal(buildRankingsUrl("/rankings/", "global"), "/rankings/?tab=global");
    assert.equal(buildRankingsUrl("/rankings/", "replays"), "/rankings/?tab=replays");
    assert.equal(buildRankingsUrl("/rankings/", "stats"), "/rankings/?tab=stats");
    assert.equal(buildRankingsUrl("/rankings/", "game"), "/rankings/?tab=game");
    assert.equal(
      buildRankingsUrl("/rankings/", "game", "kof98"),
      "/rankings/?tab=game&game=kof98"
    );
  });
});
