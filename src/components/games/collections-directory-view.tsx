"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import { Loader2 } from "lucide-react";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  is_official: boolean;
  icon_name: string;
}

export function CollectionsDirectoryView({ locale }: { locale: Locale }) {
  ensureGameIconsRegistered();
  const [items, setItems] = React.useState<CollectionRow[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase
          .from("collections")
          .select("id, slug, title, description, is_official, icon_name")
          .eq("is_public", true)
          .order("is_official", { ascending: false })
          .order("title", { ascending: true });
        if (!error && active && Array.isArray(data)) {
          setItems(data as CollectionRow[]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((col) => (
        <article
          key={col.id}
          className="bg-carbon border border-charcoal hover:border-steel p-5 space-y-3 rounded-none"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="h-9 w-9 bg-obsidian border border-charcoal flex items-center justify-center text-arcade-amber">
              <Icon icon={`game-icons:${col.icon_name || "star-medal"}`} width={20} height={20} aria-hidden="true" />
            </span>
            <span className="px-2 py-0.5 bg-obsidian border border-charcoal font-mono text-[10px] uppercase tracking-wider text-arcade-cyan">
              {col.is_official
                ? locale === "en" ? "Official" : "Oficial"
                : locale === "en" ? "Community" : "Comunidad"}
            </span>
          </div>
          <h3 className="font-display text-base font-bold text-pure-white">{col.title}</h3>
          <p className="text-xs text-silver-gray leading-relaxed">{col.description}</p>
        </article>
      ))}
    </div>
  );
}
