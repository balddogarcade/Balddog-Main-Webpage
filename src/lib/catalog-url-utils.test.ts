import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCatalogUrl,
  matchesDifficultyFilter,
  normalizeGenreParam,
  resolveCatalogDifficultyFilter,
  resolveCatalogSort,
  sortCatalogGames,
} from "./catalog-url-utils.ts";

describe("catalog-url-utils", () => {
  it("resolves canonical sort slugs and Spanish aliases, defaulting to title", () => {
    assert.equal(resolveCatalogSort(null), "title");
    assert.equal(resolveCatalogSort(""), "title");
    assert.equal(resolveCatalogSort("unknown"), "title");
    assert.equal(resolveCatalogSort("newest"), "newest");
    assert.equal(resolveCatalogSort(" mas-nuevo "), "newest");
    assert.equal(resolveCatalogSort("downloads"), "downloads");
    assert.equal(resolveCatalogSort("descargas"), "downloads");
    assert.equal(resolveCatalogSort("playtime"), "playtime");
    assert.equal(resolveCatalogSort("tiempo-jugado"), "playtime");
  });

  it("normalizes legacy flying shooter genre params to Shooter / Flying", () => {
    assert.equal(normalizeGenreParam(null), null);
    assert.equal(normalizeGenreParam("   "), null);
    assert.equal(
      normalizeGenreParam("Shooter / Flying Vertical"),
      "Shooter / Flying"
    );
    assert.equal(
      normalizeGenreParam("shooter / flying horizontal"),
      "Shooter / Flying"
    );
    assert.equal(
      normalizeGenreParam("Shooter / Flying Diagonal"),
      "Shooter / Flying"
    );
    assert.equal(
      normalizeGenreParam("Shooter / Flying (chase view)"),
      "Shooter / Flying"
    );
    assert.equal(normalizeGenreParam("Shooter / Flying"), "Shooter / Flying");
    assert.equal(normalizeGenreParam("Fighter / 2.5D"), "Fighter / 2.5D");
  });

  it("builds concatenable catalog URLs omitting default values", () => {
    assert.equal(buildCatalogUrl("/games/", {}), "/games/");
    assert.equal(
      buildCatalogUrl("/games/", { sort: "title", genre: "ALL", query: "" }),
      "/games/"
    );
    assert.equal(
      buildCatalogUrl("/games/", { sort: "downloads" }),
      "/games/?sort=downloads"
    );
    assert.equal(
      buildCatalogUrl("/games/", {
        sort: "playtime",
        genre: "Fighting",
        query: "kof",
      }),
      "/games/?sort=playtime&genre=Fighting&q=kof"
    );
  });

  it("sorts games by newest, downloads, playtime, and title", () => {
    const sample = [
      {
        title: "Beta",
        created_at: "2026-01-01T00:00:00Z",
        download_count: 50,
        total_play_seconds: 100,
      },
      {
        title: "Alpha",
        created_at: "2026-03-01T00:00:00Z",
        download_count: 10,
        total_play_seconds: 500,
      },
      {
        title: "Gamma",
        created_at: "2026-02-01T00:00:00Z",
        download_count: 200,
        total_play_seconds: 250,
      },
    ];

    assert.deepEqual(
      sortCatalogGames(sample, "title").map((g) => g.title),
      ["Alpha", "Beta", "Gamma"]
    );
    assert.deepEqual(
      sortCatalogGames(sample, "newest").map((g) => g.title),
      ["Alpha", "Gamma", "Beta"]
    );
    assert.deepEqual(
      sortCatalogGames(sample, "downloads").map((g) => g.title),
      ["Gamma", "Beta", "Alpha"]
    );
    assert.deepEqual(
      sortCatalogGames(sample, "playtime").map((g) => g.title),
      ["Alpha", "Gamma", "Beta"]
    );
  });

  it("filters and sorts games by estimated 1CC difficulty", () => {
    assert.equal(resolveCatalogDifficultyFilter("brutal"), "brutal");
    assert.equal(resolveCatalogDifficultyFilter("unknown"), "ALL");
    assert.equal(matchesDifficultyFilter(1.5, "accessible"), true);
    assert.equal(matchesDifficultyFilter(4.8, "hell"), true);
    assert.equal(matchesDifficultyFilter(null, "accessible"), false);
    assert.equal(matchesDifficultyFilter(null, "ALL"), true);

    const sample = [
      { id: "1", title: "Hard", created_at: "", download_count: 0, total_play_seconds: 0 },
      { id: "2", title: "Unrated", created_at: "", download_count: 0, total_play_seconds: 0 },
      { id: "3", title: "Easy", created_at: "", download_count: 0, total_play_seconds: 0 },
    ];
    const diffMap = { "1": 4.7, "3": 1.6 };
    assert.deepEqual(
      sortCatalogGames(sample, "difficulty_asc", diffMap).map((g) => g.title),
      ["Easy", "Hard", "Unrated"]
    );
    assert.deepEqual(
      sortCatalogGames(sample, "difficulty_desc", diffMap).map((g) => g.title),
      ["Hard", "Easy", "Unrated"]
    );
  });
});
