"use client";

import * as React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { ArrowRight, BookOpen, Clock, Search } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getExpansionDictionary } from "@/i18n/expansion";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import type { WikiCategoryMeta, WikiSearchEntry } from "@/lib/wiki-content";

export interface WikiHubProps {
  locale: Locale;
  categories: WikiCategoryMeta[];
  entries: WikiSearchEntry[];
}

export function WikiHub({ locale, categories, entries }: WikiHubProps) {
  ensureGameIconsRegistered();
  const t = getExpansionDictionary(locale).wikiDocs;
  const [query, setQuery] = React.useState("");

  const filtered = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (entry) =>
        entry.title.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.slug.toLowerCase().includes(q)
    );
  }, [entries, query]);

  return (
    <div className="space-y-10">
      {/* Compact Docs Hero + Search */}
      <section className="bg-carbon border border-charcoal p-6 sm:p-8 space-y-4">
        <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-arcade-magenta">
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>bald.dog ARCADE · Wiki</span>
        </div>
        <p className="font-display text-2xl sm:text-3xl font-bold text-pure-white tracking-tight max-w-2xl">
          {locale === "en"
            ? "Documentation, Arcade Guides & Rules"
            : "Documentación, Guías Arcade y Reglas"}
        </p>
        <p className="text-sm sm:text-base text-silver-gray max-w-2xl leading-relaxed">
          {locale === "en"
            ? "Everything written in clean Markdown with quick navigation and table of contents."
            : "Toda la documentación escrita en Markdown claro, con búsqueda rápida y menú de títulos a la derecha."}
        </p>
        <div className="relative max-w-xl pt-1">
          <Search className="h-4 w-4 text-muted-gray absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-obsidian border border-steel focus:border-arcade-magenta pl-10 pr-4 py-2.5 text-sm text-pure-white placeholder:text-muted-gray rounded-none focus:outline-none"
          />
        </div>
      </section>

      {/* Category Sections */}
      {filtered.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
          {t.noResults}
        </div>
      ) : (
        <div className="space-y-10">
          {categories.map((category) => {
            const catItems = filtered.filter((e) => e.category === category.id);
            if (catItems.length === 0) return null;
            return (
              <section key={category.id} className="space-y-4">
                <div className="border-b border-charcoal pb-3">
                  <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
                    {category.label}
                  </h2>
                  <p className="text-sm text-muted-gray mt-0.5">
                    {category.description}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catItems.map((entry) => (
                    <Link
                      key={entry.slug}
                      href={localizePath(`/wiki/${entry.slug}`, locale)}
                      className="group bg-carbon border border-charcoal hover:border-steel p-5 flex flex-col justify-between gap-4 transition-colors rounded-none"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="h-8 w-8 border border-charcoal bg-obsidian flex items-center justify-center text-arcade-amber">
                            <Icon
                              icon={`game-icons:${entry.icon || "star-medal"}`}
                              width={18}
                              height={18}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-gray">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {entry.readTime}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-pure-white group-hover:text-arcade-cyan transition-colors leading-snug">
                          {entry.title}
                        </h3>
                        <p className="text-xs text-silver-gray leading-relaxed line-clamp-3">
                          {entry.summary}
                        </p>
                      </div>

                      <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-muted-gray group-hover:text-pure-white transition-colors">
                        <span>{locale === "en" ? "Read guide" : "Leer guía"}</span>
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
