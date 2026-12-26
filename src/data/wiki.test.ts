import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const WIKI_ROOT = path.join(process.cwd(), "content", "wiki");

function listSlugs(locale: "es" | "en"): string[] {
  const dir = path.join(WIKI_ROOT, locale);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => f.replace(/\.md$/, ""))
    .sort();
}

describe("wiki markdown content", () => {
  it("keeps identical markdown slugs across es and en", () => {
    const es = listSlugs("es");
    const en = listSlugs("en");
    assert.ok(es.length >= 15, `Expected at least 15 wiki articles, got ${es.length}`);
    assert.deepEqual(en, es);
  });

  it("includes required supporter, legal and SEO articles with frontmatter", () => {
    const required = [
      "rol-supporter",
      "politica-de-privacidad",
      "terminos-de-servicio",
      "licencia-gpl-3",
      "arcade-cooperativo-android-rollback-netplay",
      "que-es-1cc-arcade-verificar-records",
      "mejores-juegos-neogeo-cps2-mando-bluetooth-android",
    ];
    for (const locale of ["es", "en"] as const) {
      for (const slug of required) {
        const filePath = path.join(WIKI_ROOT, locale, `${slug}.md`);
        assert.ok(fs.existsSync(filePath), `Missing ${locale}/${slug}.md`);
        const content = fs.readFileSync(filePath, "utf8");
        assert.ok(content.startsWith("---"), `Missing frontmatter in ${locale}/${slug}.md`);
        assert.ok(content.includes("title:"), `Missing title in ${locale}/${slug}.md`);
        assert.ok(content.includes("category:"), `Missing category in ${locale}/${slug}.md`);
      }
    }
  });
});
