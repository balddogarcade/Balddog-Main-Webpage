/**
 * Build-time Markdown parser & TOC extractor for the bald.dog ARCADE Wiki.
 * Zero client-side JS dependency: runs in Server Components and unit tests.
 */

export type WikiDocCategoryId = "user-guides" | "arcade-guides" | "legal";

export type WikiCalloutType = "note" | "tip" | "important" | "warning" | "caution";

export interface WikiTocItem {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface WikiDocFrontmatter {
  id: string;
  slug: string;
  category: WikiDocCategoryId;
  order: number;
  title: string;
  summary: string;
  readTime: string;
  updatedAt: string;
  icon?: string;
}

export type WikiBlock =
  | { type: "heading"; level: 2 | 3 | 4; id: string; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "code"; lang: string; code: string }
  | { type: "callout"; variant: WikiCalloutType; title: string; body: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "hr" };

export interface ParsedWikiDocument {
  meta: WikiDocFrontmatter;
  blocks: WikiBlock[];
  toc: WikiTocItem[];
  rawMarkdown: string;
}

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[`*_~[\]()]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-") || "section";
}

export function parseFrontmatter(raw: string): {
  data: Record<string, string>;
  body: string;
} {
  const normalized = raw.replace(/\r\n/g, "\n");
  if (!normalized.startsWith("---\n")) {
    return { data: {}, body: normalized };
  }
  const endIdx = normalized.indexOf("\n---\n", 4);
  if (endIdx === -1) {
    return { data: {}, body: normalized };
  }

  const header = normalized.slice(4, endIdx);
  const body = normalized.slice(endIdx + 5).replace(/^\n+/, "");
  const data: Record<string, string> = {};

  for (const line of header.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const colon = trimmed.indexOf(":");
    if (colon === -1) continue;
    const key = trimmed.slice(0, colon).trim();
    let value = trimmed.slice(colon + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }

  return { data, body };
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split("|").map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = splitTableRow(line);
  return (
    cells.length > 0 &&
    cells.every((c) => /^:?-{2,}:?$/.test(c))
  );
}

const CALLOUT_DEFAULT_TITLES: Record<WikiCalloutType, string> = {
  note: "Nota",
  tip: "Consejo",
  important: "Importante",
  warning: "Atención",
  caution: "Precaución",
};

export function parseMarkdownBlocks(markdown: string): {
  blocks: WikiBlock[];
  toc: WikiTocItem[];
} {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: WikiBlock[] = [];
  const toc: WikiTocItem[] = [];
  const seenIds = new Map<string, number>();

  const uniqueId = (text: string): string => {
    const base = slugifyHeading(text);
    const count = seenIds.get(base) ?? 0;
    seenIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    // Fenced code block
    const fenceMatch = trimmed.match(/^```([a-zA-Z0-9_-]*)$/);
    if (fenceMatch) {
      const lang = fenceMatch[1] || "text";
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    // Headings H2-H4 (H1 is reserved for document title in layout)
    const headingMatch = trimmed.match(/^(#{2,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 2 | 3 | 4;
      const text = headingMatch[2].trim();
      const id = uniqueId(text);
      blocks.push({ type: "heading", level, id, text });
      if (level === 2 || level === 3) {
        toc.push({ id, level, text });
      }
      i += 1;
      continue;
    }

    // Blockquote / GitHub-style Callout
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      const first = quoteLines[0] ?? "";
      const calloutMatch = first.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(.*)$/i);
      if (calloutMatch) {
        const variant = calloutMatch[1].toLowerCase() as WikiCalloutType;
        const customTitle = calloutMatch[2]?.trim();
        const body = quoteLines.slice(1).filter((l) => l.trim().length > 0);
        blocks.push({
          type: "callout",
          variant,
          title: customTitle || CALLOUT_DEFAULT_TITLES[variant],
          body: body.length > 0 ? body : [first],
        });
      } else {
        blocks.push({
          type: "callout",
          variant: "note",
          title: CALLOUT_DEFAULT_TITLES.note,
          body: quoteLines.filter((l) => l.trim().length > 0),
        });
      }
      continue;
    }

    // GFM Table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      lines[i + 1].trim().includes("|") &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = splitTableRow(lines[i]);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim().length > 0) {
        rows.push(splitTableRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: false, items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push({ type: "list", ordered: true, items });
      continue;
    }

    // Paragraph (join contiguous plain lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i].trim();
      if (
        !cur ||
        cur.startsWith("#") ||
        cur.startsWith(">") ||
        cur.startsWith("```") ||
        /^[-*]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur) ||
        /^(-{3,}|\*{3,}|_{3,})$/.test(cur) ||
        (cur.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(cur);
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: "paragraph", text: paraLines.join(" ") });
    }
  }

  return { blocks, toc };
}

export function parseWikiDocument(raw: string): ParsedWikiDocument {
  const { data, body } = parseFrontmatter(raw);
  const { blocks, toc } = parseMarkdownBlocks(body);

  const validCategory: WikiDocCategoryId =
    data.category === "arcade-guides" || data.category === "legal"
      ? data.category
      : "user-guides";

  const meta: WikiDocFrontmatter = {
    id: data.id || data.slug || "doc",
    slug: data.slug || data.id || "doc",
    category: validCategory,
    order: Number.isFinite(Number(data.order)) ? Number(data.order) : 99,
    title: data.title || "Untitled",
    summary: data.summary || "",
    readTime: data.readTime || "3 min",
    updatedAt: data.updatedAt || "2026-12-26",
    icon: data.icon || undefined,
  };

  return { meta, blocks, toc, rawMarkdown: body };
}
