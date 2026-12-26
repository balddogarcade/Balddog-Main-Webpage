import fs from "node:fs";
import path from "node:path";
import type { Locale } from "@/i18n/config";
import {
  parseWikiDocument,
  type ParsedWikiDocument,
  type WikiDocCategoryId,
  type WikiDocFrontmatter,
} from "./wiki-markdown";

export interface WikiCategoryMeta {
  id: WikiDocCategoryId;
  label: string;
  description: string;
}

export interface WikiSearchEntry {
  slug: string;
  title: string;
  summary: string;
  category: WikiDocCategoryId;
  readTime: string;
  updatedAt: string;
  icon?: string;
}

const WIKI_CONTENT_ROOT = path.join(process.cwd(), "content", "wiki");

const CATEGORIES_BY_LOCALE: Record<Locale, WikiCategoryMeta[]> = {
  es: [
    {
      id: "user-guides",
      label: "Guías de Usuario",
      description: "Todo lo que necesitas para jugar, competir y dominar la plataforma.",
    },
    {
      id: "arcade-guides",
      label: "Guías Arcade",
      description: "Conceptos 1CC, preservación, controles y sistemas clásicos.",
    },
    {
      id: "legal",
      label: "Legal y Licencias",
      description: "Privacidad, términos de uso y licencia GPL-3.0.",
    },
  ],
  en: [
    {
      id: "user-guides",
      label: "User Guides",
      description: "Everything you need to play, compete, and master the platform.",
    },
    {
      id: "arcade-guides",
      label: "Arcade Guides",
      description: "1CC concepts, preservation, controllers, and classic systems.",
    },
    {
      id: "legal",
      label: "Legal & Licenses",
      description: "Privacy, terms of service, and GPL-3.0 license.",
    },
  ],
};

export function getWikiDocCategories(locale: Locale = "es"): WikiCategoryMeta[] {
  return CATEGORIES_BY_LOCALE[locale] ?? CATEGORIES_BY_LOCALE.es;
}

export function getAllWikiDocuments(locale: Locale = "es"): ParsedWikiDocument[] {
  const dir = path.join(WIKI_CONTENT_ROOT, locale);
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort();

  const docs = files.map((file) => {
    const raw = fs.readFileSync(path.join(dir, file), "utf8");
    const parsed = parseWikiDocument(raw);
    const fallbackSlug = file.replace(/\.md$/, "");
    return {
      ...parsed,
      meta: {
        ...parsed.meta,
        slug: parsed.meta.slug || fallbackSlug,
        id: parsed.meta.id || fallbackSlug,
      },
    };
  });

  const catOrder: Record<WikiDocCategoryId, number> = {
    "user-guides": 0,
    "arcade-guides": 1,
    legal: 2,
  };

  return docs.sort((a, b) => {
    const catDiff = catOrder[a.meta.category] - catOrder[b.meta.category];
    if (catDiff !== 0) return catDiff;
    if (a.meta.order !== b.meta.order) return a.meta.order - b.meta.order;
    return a.meta.title.localeCompare(b.meta.title);
  });
}

export function getWikiDocumentBySlug(
  slug: string,
  locale: Locale = "es"
): ParsedWikiDocument | null {
  const clean = slug.trim();
  if (!clean) return null;
  const docs = getAllWikiDocuments(locale);
  return docs.find((d) => d.meta.slug === clean || d.meta.id === clean) ?? null;
}

export function getWikiNavIndex(locale: Locale = "es"): WikiDocFrontmatter[] {
  return getAllWikiDocuments(locale).map((doc) => doc.meta);
}

export function getWikiSearchIndex(locale: Locale = "es"): WikiSearchEntry[] {
  return getAllWikiDocuments(locale).map((doc) => ({
    slug: doc.meta.slug,
    title: doc.meta.title,
    summary: doc.meta.summary,
    category: doc.meta.category,
    readTime: doc.meta.readTime,
    updatedAt: doc.meta.updatedAt,
    icon: doc.meta.icon,
  }));
}

export function getWikiPrevNext(
  slug: string,
  locale: Locale = "es"
): { prev: WikiDocFrontmatter | null; next: WikiDocFrontmatter | null } {
  const list = getWikiNavIndex(locale);
  const idx = list.findIndex((item) => item.slug === slug);
  if (idx === -1) return { prev: null, next: null };
  return {
    prev: idx > 0 ? list[idx - 1] : null,
    next: idx < list.length - 1 ? list[idx + 1] : null,
  };
}
