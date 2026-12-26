# Wiki Authoring Guide (Markdown)

All user-facing documentation in **`bald.dog/wiki`** lives as plain Markdown files under:
- `content/wiki/es/<slug>.md` (Spanish)
- `content/wiki/en/<slug>.md` (English)

Files are parsed at **build time** by [`src/lib/wiki-markdown.ts`](../src/lib/wiki-markdown.ts) and loaded by [`src/lib/wiki-content.ts`](../src/lib/wiki-content.ts), shipping **0 KB of Markdown parser JS** to the browser.

## Required Frontmatter

```yaml
---
id: "arcade-points"
slug: "arcade-points"
category: "user-guides" # user-guides | arcade-guides | legal
order: 7
title: "Arcade Points (AP)"
summary: "Short summary shown in cards, search, and SEO meta tags."
readTime: "4 min"
updatedAt: "2026-12-26"
icon: "money-stack" # optional icon from src/lib/game-icons-data.ts
---
```

## Supported Markdown Features

- **Headings `##` / `###`:** Automatically generate anchor IDs and populate the sticky right-hand **Table of Contents (TOC)** with scroll-spy.
- **GFM Tables, fenced code blocks, ordered/unordered lists, horizontal rules.**
- **Callouts:** `> [!NOTE]`, `> [!TIP]`, `> [!IMPORTANT]`, `> [!WARNING]`, `> [!CAUTION]`.
- **Inline formatting:** `**bold**`, `*italic*`, `` `code` ``, `[label](url)`.

## Checklist When Adding a New Article

1. Create **both** `content/wiki/es/<slug>.md` and `content/wiki/en/<slug>.md` with the exact same `slug` and `category`.
2. Verify internal links point to valid routes (`/es/...`, `/en/...`, or `/games/<slug>/`).
3. Run `npm run lint && npm test && npm run build`.
4. New `.md` files automatically appear in `/wiki`, the left sidebar, `generateStaticParams`, and `sitemap.xml`.
