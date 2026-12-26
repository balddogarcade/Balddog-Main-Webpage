"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import { Loader2, Plus, X } from "lucide-react";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { useAuth } from "@/components/auth/auth-context";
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
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [items, setItems] = React.useState<CollectionRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase
        .from("collections")
        .select("id, slug, title, description, is_official, icon_name")
        .eq("is_public", true)
        .order("is_official", { ascending: false })
        .order("title", { ascending: true });
      if (!error && Array.isArray(data)) {
        setItems(data as CollectionRow[]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_extra_collection", {
      p_title: title.trim(),
      p_description: desc.trim(),
    });
    if (error) {
      setMsg(
        error.message.includes("INSUFFICIENT_AP")
          ? isEn ? "Extra lists require 60 AP." : "Las listas adicionales requieren 60 AP."
          : error.message
      );
      return;
    }
    const burned = Number((data as { burned_ap?: number } | null)?.burned_ap ?? 0);
    setModalOpen(false);
    setTitle("");
    setDesc("");
    setMsg(
      burned > 0
        ? isEn ? `Collection created (${burned} AP burned)!` : `¡Lista creada (${burned} AP quemados)!`
        : isEn ? "Your free list is ready!" : "¡Tu lista gratuita fue creada!"
    );
    await load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <span className="font-mono text-xs text-muted-gray">
          {items.length} {isEn ? "public collections" : "colecciones públicas"}
        </span>
        <button
          type="button"
          onClick={() => {
            if (!user) openAuthModal("login", "create_collection");
            else setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-arcade-amber text-pure-black font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 rounded-none cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? "New Public List" : "Nueva Lista Pública"}
        </button>
      </div>

      {msg && <p className="text-xs font-mono text-arcade-amber">{msg}</p>}

      {loading ? (
        <div className="flex items-center justify-center py-16 bg-carbon border border-charcoal">
          <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" aria-hidden="true" />
        </div>
      ) : (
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
                    ? isEn ? "Official" : "Oficial"
                    : isEn ? "Community" : "Comunidad"}
                </span>
              </div>
              <h3 className="font-display text-base font-bold text-pure-white">{col.title}</h3>
              <p className="text-xs text-silver-gray leading-relaxed">{col.description}</p>
            </article>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-obsidian/85 p-4">
          <form
            onSubmit={(e) => void handleCreate(e)}
            className="w-full max-w-md bg-carbon border border-steel p-5 space-y-3 rounded-none"
          >
            <div className="flex items-center justify-between border-b border-charcoal pb-2">
              <h3 className="font-display text-sm font-bold uppercase text-pure-white">
                {isEn ? "New Public Collection" : "Nueva Colección Pública"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-muted-gray hover:text-pure-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-[11px] font-mono text-muted-gray">
              {isEn
                ? "Your first list is free. Extra public lists burn 60 AP."
                : "Tu primera lista es gratis. Las listas públicas extra queman 60 AP."}
            </p>
            <input
              required
              minLength={3}
              maxLength={60}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isEn ? "List title" : "Nombre de la lista"}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
            />
            <textarea
              maxLength={240}
              rows={2}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={isEn ? "Short description" : "Descripción corta"}
              className="w-full bg-obsidian border border-charcoal px-3 py-2 text-xs text-pure-white rounded-none"
            />
            <button
              type="submit"
              className="w-full py-2 bg-arcade-amber text-pure-black font-display text-xs font-bold uppercase rounded-none cursor-pointer"
            >
              {isEn ? "Create Collection" : "Crear Colección"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
