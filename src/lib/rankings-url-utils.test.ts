import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildRankingsUrl,
  RANKINGS_TAB_META,
  RANKINGS_TABS,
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
    assert.equal(resolveRankingsTab("pulse"), "pulse");
    assert.equal(resolveRankingsTab("pulso"), "pulse");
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

  it("builds shareable static URLs for each tab", () => {
    assert.equal(buildRankingsUrl("/rankings/", "global"), "/rankings/global/");
    assert.equal(buildRankingsUrl("/rankings/", "replays"), "/rankings/replays/");
    assert.equal(buildRankingsUrl("/rankings/", "pulse"), "/rankings/pulse/");
    assert.equal(buildRankingsUrl("/rankings/", "stats"), "/rankings/stats/");
    assert.equal(buildRankingsUrl("/rankings/", "game"), "/rankings/game/");
    assert.equal(
      buildRankingsUrl("/rankings/", "game", "kof98"),
      "/rankings/game/?game=kof98"
    );
  });

  it("provides SEO metadata for every rankings tab", () => {
    for (const tab of RANKINGS_TABS) {
      assert.ok(RANKINGS_TAB_META[tab].label);
      assert.ok(RANKINGS_TAB_META[tab].title);
      assert.ok(RANKINGS_TAB_META[tab].description);
    }
  });
});
