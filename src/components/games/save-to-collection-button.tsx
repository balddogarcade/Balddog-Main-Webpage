"use client";

import * as React from "react";
import { Bookmark, Check, Loader2, Plus, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface UserCollectionRow {
  id: string;
  title: string;
  slug: string;
}

export function SaveToCollectionButton({
  gameId,
  gameTitle,
  locale = "es",
}: {
  gameId: string;
  gameTitle: string;
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [collections, setCollections] = React.useState<UserCollectionRow[]>([]);
  const [memberOf, setMemberOf] = React.useState<Set<string>>(new Set());
  const [newTitle, setNewTitle] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const [colRes, itemRes] = await Promise.all([
        supabase
          .from("collections")
          .select("id, title, slug")
          .eq("owner_id", user.id)
          .order("created_at", { ascending: true }),
        supabase
          .from("collection_items")
          .select("collection_id")
          .eq("game_id", gameId),
      ]);
      if (Array.isArray(colRes.data)) {
        setCollections(colRes.data as UserCollectionRow[]);
      }
      if (Array.isArray(itemRes.data)) {
        setMemberOf(new Set(itemRes.data.map((r) => String(r.collection_id))));
      }
    } finally {
      setLoading(false);
    }
  }, [user?.id, gameId]);

  React.useEffect(() => {
    if (open) void Promise.resolve().then(() => load());
  }, [open, load]);

  const handleToggle = async (colId: string) => {
    const supabase = getSupabaseBrowserClient();
    if (memberOf.has(colId)) {
      await supabase
        .from("collection_items")
        .delete()
        .eq("collection_id", colId)
        .eq("game_id", gameId);
      setMemberOf((prev) => {
        const next = new Set(prev);
        next.delete(colId);
        return next;
      });
    } else {
      await supabase
        .from("collection_items")
        .insert({ collection_id: colId, game_id: gameId, position: 99 });
      setMemberOf((prev) => new Set(prev).add(colId));
    }
  };

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setMsg(null);
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.rpc("create_extra_collection", {
      p_title: newTitle.trim(),
      p_description: "",
    });
    if (error) {
      setMsg(
        error.message.includes("INSUFFICIENT_AP")
          ? isEn ? "Extra lists require 60 AP." : "Las listas extra requieren 60 AP."
          : error.message
      );
      return;
    }
    const newId = String((data as { id?: string } | null)?.id ?? "");
    if (newId) {
      await supabase
        .from("collection_items")
        .insert({ collection_id: newId, game_id: gameId, position: 1 });
    }
    setNewTitle("");
    setMsg(isEn ? "List created & game saved!" : "¡Lista creada y juego guardado!");
    await load();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (!user) {
            openAuthModal("login", `save_game_${gameId}`);
            return;
          }
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-obsidian border border-steel hover:border-arcade-amber text-silver-gray hover:text-pure-white font-mono text-xs uppercase rounded-none cursor-pointer"
      >
        <Bookmark className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
        {isEn ? "Save to List" : "Guardar en lista"}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-obsidian/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Save to Collection" : "Guardar en Colección"}
        >
          <div className="w-full max-w-sm bg-carbon border border-steel p-5 space-y-4 rounded-none">
            <div className="flex items-start justify-between gap-2 border-b border-charcoal pb-2">
              <div>
                <span className="font-mono text-[10px] uppercase text-arcade-amber">
                  {isEn ? "SAVE TO LIST" : "GUARDAR EN LISTA"}
                </span>
                <h3 className="font-display text-sm font-bold text-pure-white truncate max-w-[260px]">
                  {gameTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-muted-gray hover:text-pure-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loading ? (
              <div className="py-6 flex justify-center">
                <Loader2 className="h-4 w-4 animate-spin text-arcade-amber" />
              </div>
            ) : collections.length === 0 ? (
              <p className="text-xs font-mono text-muted-gray">
                {isEn
                  ? "Create your first list below (free!)."
                  : "Crea tu primera lista abajo (¡gratis!)."}
              </p>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {collections.map((col) => {
                  const saved = memberOf.has(col.id);
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => void handleToggle(col.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 border text-xs font-mono cursor-pointer ${
                        saved
                          ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-400"
                          : "bg-obsidian border-charcoal hover:border-steel text-silver-gray"
                      }`}
                    >
                      <span className="truncate">{col.title}</span>
                      {saved && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            <form onSubmit={(e) => void handleQuickCreate(e)} className="flex gap-2 pt-2 border-t border-charcoal">
              <input
                type="text"
                minLength={3}
                maxLength={60}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isEn ? "New list name..." : "Nueva lista..."}
                className="flex-1 bg-obsidian border border-charcoal px-2.5 py-1.5 text-xs text-pure-white rounded-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-arcade-amber text-pure-black font-mono text-xs font-bold uppercase rounded-none cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </form>

            {msg && <p className="text-[11px] font-mono text-arcade-amber">{msg}</p>}
          </div>
        </div>
      )}
    </>
  );
}
