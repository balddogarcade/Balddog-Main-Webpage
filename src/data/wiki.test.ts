import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  getWikiArticleBySlug,
  getWikiArticles,
  getWikiCategories,
  resolveWikiArticleId,
  WIKI_ARTICLES,
} from "./wiki.ts";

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

describe("wiki long-tail SEO articles", () => {
  it("resolves all 3 new long-tail guides by slug and includes internal links", () => {
    const slugs = [
      "arcade-cooperativo-android-rollback-netplay",
      "que-es-1cc-arcade-verificar-records",
      "mejores-juegos-neogeo-cps2-mando-bluetooth-android",
    ];
    for (const slug of slugs) {
      const article = getWikiArticleBySlug(slug);
      assert.ok(article, `Missing wiki article for slug ${slug}`);
      const hasLinks = article.sections.some((s) => (s.links?.length ?? 0) > 0);
      assert.ok(hasLinks, `Expected internal links in ${slug}`);
    }
  });

  it("keeps identical article slugs and categories across es and en", () => {
    const esArticles = getWikiArticles("es");
    const enArticles = getWikiArticles("en");
    assert.deepEqual(
      enArticles.map((a) => a.slug),
      esArticles.map((a) => a.slug),
    );
    assert.deepEqual(
      getWikiCategories("en").map((c) => c.id),
      getWikiCategories("es").map((c) => c.id),
    );
  });
});

describe("wiki legal articles", () => {
  it("resolves privacy, terms, and GPL-3.0 articles in the legal category for both locales", () => {
    const slugs = [
      "politica-de-privacidad",
      "terminos-de-servicio",
      "licencia-gpl-3",
    ];
    for (const locale of ["es", "en"] as const) {
      for (const slug of slugs) {
        const article = getWikiArticleBySlug(slug, locale);
        assert.ok(article, `Missing legal wiki article ${slug} for ${locale}`);
        assert.equal(article.category, "legal");
      }
    }
  });
});
