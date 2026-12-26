"use client";

import * as React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { ArrowDown, ArrowUp, ExternalLink, Loader2, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { GameImage } from "@/components/games/game-image";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface CollectionRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  owner_id: string | null;
  is_official: boolean;
  is_public: boolean;
  icon_name: string;
  collection_items?: Array<{ count?: number }> | null;
}

interface CollectionGameItem {
  game_id: string;
  position: number;
  games: {
    id: string;
    slug: string;
    title: string;
    system: string;
    cover_url: string | null;
  } | null;
}

export function CollectionsDirectoryView({ locale }: { locale: Locale }) {
  ensureGameIconsRegistered();
  const isEn = locale === "en";
  const { user, openAuthModal } = useAuth();
  const userId = user?.id;
  const [items, setItems] = React.useState<CollectionRow[]>([]);
  const [filterTab, setFilterTab] = React.useState<"all" | "official" | "community" | "mine">("all");
  const [loading, setLoading] = React.useState(true);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [msg, setMsg] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<CollectionRow | null>(null);
  const [selectedGames, setSelectedGames] = React.useState<CollectionGameItem[]>([]);
  const [loadingItems, setLoadingItems] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [editTitle, setEditTitle] = React.useState("");
  const [editDesc, setEditDesc] = React.useState("");
  const [editIsPublic, setEditIsPublic] = React.useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [busyOwnerAction, setBusyOwnerAction] = React.useState(false);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      let query = supabase
        .from("collections")
        .select("id, slug, title, description, owner_id, is_official, is_public, icon_name, collection_items(count)")
        .order("is_official", { ascending: false })
        .order("title", { ascending: true });
      if (userId) {
        query = query.or(`is_public.eq.true,owner_id.eq.${userId}`);
      } else {
        query = query.eq("is_public", true);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        const list = data as unknown as CollectionRow[];
        setItems(list);
        if (typeof window !== "undefined") {
          const qs = new URLSearchParams(window.location.search).get("collection");
          if (qs) {
            const found = list.find((c) => c.slug === qs);
            if (found) setSelected(found);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [userId]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const loadCollectionGames = React.useCallback(async (colId: string) => {
    setLoadingItems(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase
        .from("collection_items")
        .select("game_id, position, games(id, slug, title, system, cover_url)")
        .eq("collection_id", colId)
        .order("position", { ascending: true });
      if (Array.isArray(data)) {
        setSelectedGames(data as unknown as CollectionGameItem[]);
      } else {
        setSelectedGames([]);
      }
    } finally {
      setLoadingItems(false);
    }
  }, []);

  React.useEffect(() => {
    void Promise.resolve().then(() => {
      if (!selected) {
        setSelectedGames([]);
        return;
      }
      return loadCollectionGames(selected.id);
    });
  }, [selected, loadCollectionGames]);

  const handleRemoveGame = async (gameId: string) => {
    if (!selected) return;
    const supabase = getSupabaseBrowserClient();
    await supabase
      .from("collection_items")
      .delete()
      .eq("collection_id", selected.id)
      .eq("game_id", gameId);
    await loadCollectionGames(selected.id);
    await load();
  };

  const handleMoveGame = async (index: number, direction: -1 | 1) => {
    if (!selected) return;
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= selectedGames.length) return;
    const reordered = [...selectedGames];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIdx, 0, moved);
    const updated = reordered.map((it, idx) => ({ ...it, position: idx }));
    setSelectedGames(updated);
    const supabase = getSupabaseBrowserClient();
    const itemA = updated[index];
    const itemB = updated[targetIdx];
    await Promise.all([
      itemA
        ? supabase
            .from("collection_items")
            .update({ position: itemA.position })
            .eq("collection_id", selected.id)
            .eq("game_id", itemA.game_id)
        : Promise.resolve(),
      itemB
        ? supabase
            .from("collection_items")
            .update({ position: itemB.position })
            .eq("collection_id", selected.id)
            .eq("game_id", itemB.game_id)
        : Promise.resolve(),
    ]);
  };

  const handleUpdateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBusyOwnerAction(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("update_my_collection", {
        p_collection_id: selected.id,
        p_title: editTitle.trim(),
        p_description: editDesc.trim(),
        p_is_public: editIsPublic,
      });
      if (error) {
        setMsg(error.message);
        return;
      }
      const nextTitle = editTitle.trim();
      const nextDesc = editDesc.trim();
      setSelected({
        ...selected,
        title: nextTitle,
        description: nextDesc,
        is_public: editIsPublic,
      });
      setEditing(false);
      setMsg(isEn ? "Collection updated." : "Colección actualizada.");
      await load();
    } finally {
      setBusyOwnerAction(false);
    }
  };

  const handleDeleteCollection = async (colId: string) => {
    if (confirmDeleteId !== colId) {
      setConfirmDeleteId(colId);
      return;
    }
    setBusyOwnerAction(true);
    setMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.rpc("delete_my_collection", {
        p_collection_id: colId,
      });
      if (error) {
        setMsg(error.message);
        return;
      }
      setConfirmDeleteId(null);
      setSelected(null);
      setEditing(false);
      setMsg(isEn ? "Collection deleted." : "Colección eliminada.");
      await load();
    } finally {
      setBusyOwnerAction(false);
    }
  };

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

  const visibleItems = React.useMemo(
    () =>
      items.filter((col) => {
        if (filterTab === "official") return col.is_official;
        if (filterTab === "community") return !col.is_official;
        if (filterTab === "mine") return Boolean(userId && col.owner_id === userId);
        return true;
      }),
    [items, filterTab, userId]
  );

  const filterTabs: Array<{ id: "all" | "official" | "community" | "mine"; labelEs: string; labelEn: string }> = [
    { id: "all", labelEs: "Todas", labelEn: "All" },
    { id: "official", labelEs: "Oficiales", labelEn: "Official" },
    { id: "community", labelEs: "Comunidad", labelEn: "Community" },
    ...(userId ? [{ id: "mine" as const, labelEs: "Mis listas", labelEn: "My lists" }] : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex border border-charcoal bg-obsidian p-0.5 gap-0.5 flex-wrap">
            {filterTabs.map((ft) => (
              <button
                key={ft.id}
                type="button"
                onClick={() => setFilterTab(ft.id)}
                className={`px-2.5 py-1 font-mono text-[10px] uppercase rounded-none cursor-pointer ${
                  filterTab === ft.id
                    ? "bg-arcade-amber text-pure-black font-bold"
                    : "text-muted-gray hover:text-pure-white"
                }`}
              >
                {isEn ? ft.labelEn : ft.labelEs}
              </button>
            ))}
          </div>
          <span className="font-mono text-xs text-muted-gray tabular-nums">
            {visibleItems.length} {isEn ? "collections" : "colecciones"}
          </span>
        </div>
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
      ) : visibleItems.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-8 text-center text-xs font-mono text-muted-gray">
          {isEn
            ? "No collections match this filter yet."
            : "No hay colecciones en este filtro todavía."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleItems.map((col) => {
            const count = Number(col.collection_items?.[0]?.count ?? 0);
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelected(col)}
                className="text-left bg-carbon border border-charcoal hover:border-arcade-amber p-5 space-y-3 rounded-none transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="h-9 w-9 bg-obsidian border border-charcoal flex items-center justify-center text-arcade-amber">
                    <Icon icon={`game-icons:${col.icon_name || "star-medal"}`} width={20} height={20} aria-hidden="true" />
                  </span>
                  <div className="flex items-center gap-1.5">
                    {!col.is_public && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-obsidian border border-arcade-magenta/50 font-mono text-[10px] uppercase tracking-wider text-arcade-magenta">
                        <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                        {isEn ? "Private" : "Privada"}
                      </span>
                    )}
                    <span className="px-2 py-0.5 bg-obsidian border border-charcoal font-mono text-[10px] text-silver-gray tabular-nums">
                      {count} {isEn ? "games" : "juegos"}
                    </span>
                    <span className="px-2 py-0.5 bg-obsidian border border-charcoal font-mono text-[10px] uppercase tracking-wider text-arcade-cyan">
                      {col.is_official
                        ? isEn ? "Official" : "Oficial"
                        : isEn ? "Community" : "Comunidad"}
                    </span>
                  </div>
                </div>
                <h3 className="font-display text-base font-bold text-pure-white">{col.title}</h3>
                <p className="text-xs text-silver-gray leading-relaxed line-clamp-2">{col.description}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Collection Detail Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-[115] flex items-center justify-center bg-obsidian/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={selected.title}
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-carbon border border-steel p-5 space-y-4 rounded-none">
            <div className="flex items-start justify-between gap-3 border-b border-charcoal pb-3">
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-lg font-bold text-pure-white">{selected.title}</h3>
                {selected.description && (
                  <p className="text-xs text-silver-gray mt-0.5">{selected.description}</p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {Boolean(user?.id && selected.owner_id === user.id && !selected.is_official) && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditTitle(selected.title);
                        setEditDesc(selected.description || "");
                        setEditIsPublic(selected.is_public);
                        setEditing((prev) => !prev);
                        setConfirmDeleteId(null);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-obsidian border border-charcoal hover:border-arcade-amber text-[10px] font-mono uppercase text-silver-gray hover:text-pure-white cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      {isEn ? "Edit" : "Editar"}
                    </button>
                    <button
                      type="button"
                      disabled={busyOwnerAction}
                      onClick={() => void handleDeleteCollection(selected.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 border text-[10px] font-mono uppercase cursor-pointer ${
                        confirmDeleteId === selected.id
                          ? "bg-arcade-magenta/20 border-arcade-magenta text-arcade-magenta font-bold"
                          : "bg-obsidian border-charcoal text-muted-gray hover:border-arcade-magenta hover:text-arcade-magenta"
                      }`}
                    >
                      <Trash2 className="h-3 w-3" />
                      {confirmDeleteId === selected.id
                        ? isEn ? "Confirm?" : "¿Confirmar?"
                        : isEn ? "Delete" : "Eliminar"}
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelected(null);
                    setEditing(false);
                    setConfirmDeleteId(null);
                  }}
                  className="text-muted-gray hover:text-pure-white cursor-pointer"
                  aria-label={isEn ? "Close" : "Cerrar"}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {editing && (
              <form
                onSubmit={(e) => void handleUpdateCollection(e)}
                className="bg-obsidian border border-charcoal p-3 space-y-2.5"
              >
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={80}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder={isEn ? "Collection title" : "Título de la colección"}
                  className="w-full bg-carbon border border-charcoal px-2.5 py-1.5 text-xs text-pure-white rounded-none"
                />
                <textarea
                  rows={2}
                  maxLength={240}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  placeholder={isEn ? "Short description (optional)" : "Descripción breve (opcional)"}
                  className="w-full bg-carbon border border-charcoal px-2.5 py-1.5 text-xs text-pure-white rounded-none"
                />
                <label className="flex items-center gap-2 text-xs font-mono text-silver-gray cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={editIsPublic}
                    onChange={(e) => setEditIsPublic(e.target.checked)}
                    className="accent-arcade-amber"
                  />
                  <span>
                    {isEn
                      ? "Public collection (visible to everyone)"
                      : "Lista pública (visible para toda la comunidad)"}
                  </span>
                </label>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="px-2.5 py-1 border border-charcoal text-[10px] font-mono uppercase text-muted-gray hover:text-pure-white cursor-pointer"
                  >
                    {isEn ? "Cancel" : "Cancelar"}
                  </button>
                  <button
                    type="submit"
                    disabled={busyOwnerAction}
                    className="px-3 py-1 bg-arcade-amber text-pure-black font-mono text-[10px] font-bold uppercase cursor-pointer"
                  >
                    {isEn ? "Save" : "Guardar"}
                  </button>
                </div>
              </form>
            )}

            {loadingItems ? (
              <div className="py-10 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" />
              </div>
            ) : selectedGames.length === 0 ? (
              <p className="text-xs font-mono text-muted-gray py-6 text-center">
                {isEn
                  ? "This collection has no games yet. Add titles from any game page!"
                  : "Esta colección aún no tiene juegos. ¡Agrega títulos desde cualquier ficha de juego!"}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedGames.map((item, idx) => {
                  const g = item.games;
                  if (!g) return null;
                  const canEdit = Boolean(user?.id && selected.owner_id === user.id);
                  return (
                    <div
                      key={item.game_id}
                      className="flex items-center gap-3 bg-obsidian border border-charcoal p-2.5"
                    >
                      <div className="h-14 w-14 shrink-0 bg-pure-black border border-charcoal overflow-hidden">
                        <GameImage
                          src={g.cover_url}
                          alt={g.title}
                          preferThumb
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link
                          href={localizePath(`/games/${encodeURIComponent(g.slug)}`, locale)}
                          onClick={() => setSelected(null)}
                          className="font-display text-xs font-bold text-pure-white hover:text-arcade-amber inline-flex items-center gap-1 truncate max-w-full"
                        >
                          <span className="truncate">{g.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </Link>
                        <div className="font-mono text-[10px] text-arcade-cyan uppercase">
                          {g.system}
                        </div>
                      </div>
                      {canEdit && (
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => void handleMoveGame(idx, -1)}
                            className="text-muted-gray hover:text-pure-white disabled:opacity-30 p-1 cursor-pointer disabled:cursor-not-allowed"
                            title={isEn ? "Move up" : "Subir"}
                            aria-label={isEn ? "Move up" : "Subir"}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === selectedGames.length - 1}
                            onClick={() => void handleMoveGame(idx, 1)}
                            className="text-muted-gray hover:text-pure-white disabled:opacity-30 p-1 cursor-pointer disabled:cursor-not-allowed"
                            title={isEn ? "Move down" : "Bajar"}
                            aria-label={isEn ? "Move down" : "Bajar"}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRemoveGame(item.game_id)}
                            className="text-muted-gray hover:text-arcade-magenta p-1 cursor-pointer"
                            title={isEn ? "Remove from list" : "Quitar de la lista"}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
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
