import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { resolveWikiArticleId, WIKI_ARTICLES } from "./wiki.ts";

describe("wiki supporter article", () => {
  it("resolves supporter article by id and slug", () => {
    assert.equal(resolveWikiArticleId("supporter"), "supporter");
    assert.equal(resolveWikiArticleId("rol-supporter"), "supporter");
    assert.equal(resolveWikiArticleId("  SUPPORTER "), "supporter");
  });

  it("falls back to first article when param is missing or unknown", () => {
    const firstId = WIKI_ARTICLES[0]?.id ?? "";
    assert.equal(resolveWikiArticleId(null), firstId);
    assert.equal(resolveWikiArticleId(undefined), firstId);
    assert.equal(resolveWikiArticleId("inexistente"), firstId);
  });

  it("includes a direct CTA link to the profile supporter tab", () => {
    const supporterArticle = WIKI_ARTICLES.find((a) => a.id === "supporter");
    assert.ok(supporterArticle);
    const ctaSection = supporterArticle.sections.find((s) => Boolean(s.cta));
    assert.ok(ctaSection?.cta);
    assert.equal(ctaSection.cta.href, "/profile?tab=supporter");
  });
});
