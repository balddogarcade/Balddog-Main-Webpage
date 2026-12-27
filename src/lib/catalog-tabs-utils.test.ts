import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCatalogTabUrl,
  CATALOG_TAB_META,
  CATALOG_TABS,
  resolveCatalogTab,
} from "./catalog-tabs-utils.ts";

describe("catalog-tabs-utils", () => {
  it("resolves canonical tab slugs and aliases, defaulting to catalog", () => {
    assert.equal(resolveCatalogTab(null), "catalog");
    assert.equal(resolveCatalogTab(""), "catalog");
    assert.equal(resolveCatalogTab("unknown"), "catalog");
    assert.equal(resolveCatalogTab("catalog"), "catalog");
    assert.equal(resolveCatalogTab("catalogo"), "catalog");
    assert.equal(resolveCatalogTab("gotw"), "gotw");
    assert.equal(resolveCatalogTab(" GOTW "), "gotw");
    assert.equal(resolveCatalogTab("collections"), "collections");
    assert.equal(resolveCatalogTab("colecciones"), "collections");
    assert.equal(resolveCatalogTab("bounties"), "bounties");
  });

  it("builds independent static URLs for every catalog tab", () => {
    assert.equal(buildCatalogTabUrl("catalog"), "/games/");
    assert.equal(buildCatalogTabUrl("gotw"), "/games/gotw/");
    assert.equal(buildCatalogTabUrl("collections"), "/games/collections/");
    assert.equal(buildCatalogTabUrl("bounties"), "/games/bounties/");

    assert.equal(buildCatalogTabUrl("catalog", "es"), "/es/games/");
    assert.equal(buildCatalogTabUrl("gotw", "en"), "/en/games/gotw/");
    assert.equal(buildCatalogTabUrl("collections", "es"), "/es/games/collections/");
    assert.equal(buildCatalogTabUrl("bounties", "en"), "/en/games/bounties/");
  });

  it("provides ES and EN SEO metadata for every catalog tab in order", () => {
    assert.deepEqual([...CATALOG_TABS], ["catalog", "gotw", "collections", "bounties"]);
    for (const locale of ["es", "en"] as const) {
      for (const tab of CATALOG_TABS) {
        assert.ok(CATALOG_TAB_META[locale][tab].label);
        assert.ok(CATALOG_TAB_META[locale][tab].title);
        assert.ok(CATALOG_TAB_META[locale][tab].description);
      }
    }
  });
});
