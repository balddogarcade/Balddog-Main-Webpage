import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseFrontmatter,
  parseMarkdownBlocks,
  parseWikiDocument,
  slugifyHeading,
} from "./wiki-markdown.ts";

describe("wiki-markdown", () => {
  it("slugifies accented headings deterministically", () => {
    assert.equal(slugifyHeading("¿Cómo jugar 1CC?"), "como-jugar-1cc");
    assert.equal(slugifyHeading("Reglas de `Arcade Points`"), "reglas-de-arcade-points");
  });

  it("parses YAML frontmatter and trims body", () => {
    const raw = `---
id: "arcade-points"
slug: "arcade-points"
category: "user-guides"
order: 2
title: "Arcade Points"
summary: "Cómo funcionan los AP."
readTime: "4 min"
updatedAt: "2026-12-26"
---

## Resumen
Texto de prueba.
`;
    const { data, body } = parseFrontmatter(raw);
    assert.equal(data.slug, "arcade-points");
    assert.equal(data.order, "2");
    assert.ok(body.startsWith("## Resumen"));
  });

  it("extracts TOC for H2/H3, deduplicates IDs, and parses callouts/tables/code", () => {
    const md = `## Sección A
Párrafo inicial.

### Detalle
- Uno
- Dos

## Sección A
> [!TIP] Consejo Pro
> Juega con un solo crédito.

| Col 1 | Col 2 |
| --- | --- |
| A | B |

\`\`\`sql
SELECT 1;
\`\`\`
`;
    const { blocks, toc } = parseMarkdownBlocks(md);
    assert.equal(toc.length, 3);
    assert.deepEqual(
      toc.map((t) => t.id),
      ["seccion-a", "detalle", "seccion-a-2"]
    );
    assert.ok(blocks.some((b) => b.type === "callout" && b.variant === "tip"));
    assert.ok(blocks.some((b) => b.type === "table" && b.rows.length === 1));
    assert.ok(blocks.some((b) => b.type === "code" && b.lang === "sql"));
  });

  it("parses a full wiki document into metadata, blocks, and toc", () => {
    const doc = parseWikiDocument(`---
slug: test-doc
category: arcade-guides
order: 1
title: Test Doc
summary: Summary text
---

## Heading One
Hello world.
`);
    assert.equal(doc.meta.slug, "test-doc");
    assert.equal(doc.meta.category, "arcade-guides");
    assert.equal(doc.toc.length, 1);
  });
});
