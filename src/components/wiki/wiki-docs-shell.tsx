"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  List,
  Menu,
  Search,
  X,
} from "lucide-react";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { WikiCategoryMeta } from "@/lib/wiki-content";
import type { WikiDocFrontmatter, WikiTocItem } from "@/lib/wiki-markdown";
import { cn } from "@/lib/utils";

export interface WikiDocsShellProps {
  locale: Locale;
  activeSlug: string;
  articleMeta: WikiDocFrontmatter;
  categories: WikiCategoryMeta[];
  navItems: WikiDocFrontmatter[];
  toc: WikiTocItem[];
  prev: WikiDocFrontmatter | null;
  next: WikiDocFrontmatter | null;
  children: React.ReactNode;
}

export function WikiDocsShell({
  locale,
  activeSlug,
  articleMeta,
  categories,
  navItems,
  toc,
  prev,
  next,
  children,
}: WikiDocsShellProps) {
  const t = getExpansionDictionary(locale).wikiDocs;
  const [search, setSearch] = React.useState("");
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [activeTocId, setActiveTocId] = React.useState<string>(toc[0]?.id ?? "");

  React.useEffect(() => {
    if (toc.length === 0) return;
    const elements = toc
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveTocId(visible[0].target.id);
        }
      },
      { rootMargin: "-80px 0px -65% 0px", threshold: 0.1 }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [toc]);

  const filteredByCategory = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories
      .map((category) => ({
        category,
        items: navItems.filter((item) => {
          if (item.category !== category.id) return false;
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, navItems, search]);

  const sidebarContent = (
    <div className="space-y-5">
      <div className="relative">
        <Search className="h-3.5 w-3.5 text-muted-gray absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full bg-carbon border border-charcoal focus:border-steel pl-8 pr-3 py-2 text-xs font-sans text-pure-white placeholder:text-muted-gray rounded-none focus:outline-none"
        />
      </div>

      {filteredByCategory.length === 0 ? (
        <p className="text-xs text-muted-gray font-sans px-1">{t.noResults}</p>
      ) : (
        <nav aria-label={t.categoriesTitle} className="space-y-5">
          {filteredByCategory.map(({ category, items }) => (
            <div key={category.id} className="space-y-1.5">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-muted-gray px-2">
                {category.label}
              </div>
              <ul className="space-y-0.5">
                {items.map((item) => {
                  const isActive = item.slug === activeSlug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={localizePath(`/wiki/${item.slug}`, locale)}
                        onClick={() => setMobileNavOpen(false)}
                        className={cn(
                          "block px-2.5 py-1.5 text-xs leading-snug border-l-2 transition-colors rounded-none",
                          isActive
                            ? "border-arcade-magenta bg-arcade-magenta/10 text-pure-white font-semibold"
                            : "border-transparent text-silver-gray hover:text-pure-white hover:bg-carbon/70 hover:border-steel"
                        )}
                      >
                        {item.title}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Mobile controls bar */}
      <div className="flex lg:hidden items-center justify-between gap-2 pb-3 border-b border-charcoal">
        <button
          type="button"
          onClick={() => setMobileNavOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 bg-carbon border border-charcoal hover:border-steel px-3 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-white rounded-none"
        >
          {mobileNavOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
          {mobileNavOpen ? t.closeMenu : t.openMenu}
        </button>
        {toc.length > 0 && (
          <a
            href={`#${toc[0].id}`}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-gray hover:text-pure-white"
          >
            <List className="h-3.5 w-3.5" />
            {t.onThisPage}
          </a>
        )}
      </div>

      {/* Mobile collapsible sidebar */}
      {mobileNavOpen && (
        <div className="lg:hidden bg-pure-black border border-charcoal p-4">
          {sidebarContent}
        </div>
      )}

      {/* 3-Column Documentation Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_220px] gap-8 items-start">
        {/* Left Sidebar */}
        <aside className="hidden lg:block sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pr-2">
          {sidebarContent}
        </aside>

        {/* Center Markdown Content */}
        <article className="min-w-0 max-w-3xl">
          <header className="mb-8 pb-6 border-b border-charcoal space-y-3">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-arcade-magenta">
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {categories.find((c) => c.id === articleMeta.category)?.label ??
                  articleMeta.category}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-pure-white leading-tight">
              {articleMeta.title}
            </h1>
            {articleMeta.summary && (
              <p className="text-base text-silver-gray leading-relaxed">
                {articleMeta.summary}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs text-muted-gray">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {t.readTimeLabel}: {articleMeta.readTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {t.updatedLabel}: {articleMeta.updatedAt}
              </span>
            </div>
          </header>

          {children}

          {/* Previous / Next Navigation */}
          {(prev || next) && (
            <nav
              aria-label="Navegación entre artículos"
              className="mt-12 pt-6 border-t border-charcoal grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              {prev ? (
                <Link
                  href={localizePath(`/wiki/${prev.slug}`, locale)}
                  className="group bg-carbon border border-charcoal hover:border-steel p-4 transition-colors rounded-none flex flex-col gap-1"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                    <ArrowLeft className="h-3 w-3" />
                    {t.previous}
                  </span>
                  <span className="font-display text-sm font-bold text-pure-white group-hover:text-arcade-cyan transition-colors">
                    {prev.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
              {next ? (
                <Link
                  href={localizePath(`/wiki/${next.slug}`, locale)}
                  className="group bg-carbon border border-charcoal hover:border-steel p-4 transition-colors rounded-none flex flex-col items-end text-right gap-1"
                >
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                    {t.next}
                    <ArrowRight className="h-3 w-3" />
                  </span>
                  <span className="font-display text-sm font-bold text-pure-white group-hover:text-arcade-cyan transition-colors">
                    {next.title}
                  </span>
                </Link>
              ) : (
                <div />
              )}
            </nav>
          )}
        </article>

        {/* Right Sticky Table of Contents */}
        <aside className="hidden xl:block sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto pl-4 border-l border-charcoal">
          {toc.length > 0 && (
            <div className="space-y-3">
              <div className="font-display text-[11px] font-bold uppercase tracking-wider text-pure-white">
                {t.onThisPage}
              </div>
              <ul className="space-y-1.5">
                {toc.map((item) => {
                  const isActive = item.id === activeTocId;
                  return (
                    <li key={item.id}>
                      <a
                        href={`#${item.id}`}
                        onClick={() => setActiveTocId(item.id)}
                        className={cn(
                          "block text-xs leading-snug transition-colors",
                          item.level === 3 && "pl-3 text-[11px]",
                          isActive
                            ? "text-arcade-magenta font-semibold"
                            : "text-muted-gray hover:text-pure-white"
                        )}
                      >
                        {item.text}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
