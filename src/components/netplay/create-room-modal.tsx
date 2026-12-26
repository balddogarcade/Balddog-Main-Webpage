"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Loader2, Lock, Globe, Search, Users, X, Zap } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import { NetplayHintTooltip } from "@/components/netplay/netplay-hint-tooltip";
import { Button } from "@/components/ui/button";
import { localizePath } from "@/i18n/routing";
import { trackEvent } from "@/lib/analytics";
import { getPublicCatalog } from "@/lib/games";
import { createWebRoom } from "@/lib/netplay/rooms-service";
import type { NetplayMode } from "@/lib/netplay/types";

interface CreateRoomModalProps {
  open: boolean;
  initialGame?: PublicGame | null;
  onClose: () => void;
}

export function CreateRoomModal({
  open,
  initialGame = null,
  onClose,
}: CreateRoomModalProps) {
  const router = useRouter();
  const { locale } = useTranslation();
  const { user, openAuthModal } = useAuth();
  const isEn = locale === "en";

  const [catalog, setCatalog] = React.useState<PublicGame[]>([]);
  const [loadingCatalog, setLoadingCatalog] = React.useState(false);
  const [selectedGameId, setSelectedGameId] = React.useState(
    initialGame?.id ?? ""
  );
  const [search, setSearch] = React.useState("");
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [highlightedIdx, setHighlightedIdx] = React.useState(0);
  const comboboxRef = React.useRef<HTMLDivElement | null>(null);
  const [maxPlayers, setMaxPlayers] = React.useState<number>(() =>
    initialGame
      ? Math.max(2, Math.min(4, Number(initialGame.max_players ?? 2)))
      : 2
  );
  const [isPrivate, setIsPrivate] = React.useState(false);
  const [netplayMode, setNetplayMode] = React.useState<NetplayMode>("rollback");
  const [inputDelay, setInputDelay] = React.useState<number>(2);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open || initialGame) return;
    let active = true;
    void Promise.resolve().then(() => {
      if (active) setLoadingCatalog(true);
    });
    void getPublicCatalog()
      .then((games) => {
        if (!active) return;
        const multi = games.filter((g) => (g.max_players ?? 2) >= 2);
        const list = multi.length > 0 ? multi : games;
        setCatalog(list);
        if (!selectedGameId && list[0]) {
          setSelectedGameId(list[0].id);
        }
      })
      .finally(() => {
        if (active) setLoadingCatalog(false);
      });
    return () => {
      active = false;
    };
  }, [open, initialGame, selectedGameId]);

  React.useEffect(() => {
    if (!dropdownOpen) return;
    const handleOutside = (ev: MouseEvent) => {
      if (
        comboboxRef.current &&
        !comboboxRef.current.contains(ev.target as Node)
      ) {
        setDropdownOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [dropdownOpen]);

  if (!open) return null;

  const filteredGames = catalog
    .filter((g) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        g.system.toLowerCase().includes(q)
      );
    })
    .slice(0, 120);

  const activeGame =
    initialGame ?? catalog.find((g) => g.id === selectedGameId) ?? null;

  const selectGame = (game: PublicGame) => {
    setSelectedGameId(game.id);
    setSearch("");
    setDropdownOpen(false);
    setHighlightedIdx(0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.is_anonymous) {
      openAuthModal();
      return;
    }
    if (!activeGame) {
      setError(
        isEn ? "Select a game first." : "Selecciona un juego primero."
      );
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const room = await createWebRoom({
        gameId: activeGame.id,
        maxPlayers,
        isPrivate,
        netplayMode,
        inputDelay,
        romCrc32: activeGame.crc32 ?? null,
      });
      trackEvent("netplay_room_created", {
        game_slug: activeGame.slug,
        mode: netplayMode,
        max_players: maxPlayers,
        is_private: isPrivate,
      });
      onClose();
      router.push(localizePath(`/room/${room.id}`, locale));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not create room."
            : "No se pudo crear la sala."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? "Create Netplay Room" : "Crear Sala Netplay"}
    >
      <div className="w-full max-w-lg border border-steel bg-carbon text-pure-white">
        <div className="flex items-center justify-between border-b border-charcoal px-5 py-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-arcade-magenta" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider">
              {isEn ? "Create Web Netplay Room" : "Crear Sala Netplay Web"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? "Close" : "Cerrar"}
            className="text-muted-gray hover:text-pure-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {!user || user.is_anonymous ? (
            <div className="border border-arcade-magenta/50 bg-obsidian p-4 text-xs text-silver-gray space-y-3">
              <p>
                {isEn
                  ? "Sign in with a registered account to create or host a Web Netplay room."
                  : "Inicia sesión con una cuenta registrada para crear y hospedar una sala Netplay Web."}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={() => openAuthModal()}
              >
                {isEn ? "Sign in" : "Iniciar sesión"}
              </Button>
            </div>
          ) : null}

          {/* Unified searchable game combobox */}
          <div className="space-y-2">
            <label className="block font-mono text-xs uppercase text-muted-gray">
              {isEn ? "Game" : "Juego"}
            </label>
            {initialGame ? (
              <div className="border border-charcoal bg-obsidian px-3 py-2.5 text-sm font-medium text-pure-white">
                {initialGame.title}
                <span className="ml-2 font-mono text-xs text-muted-gray">
                  {initialGame.system}
                </span>
              </div>
            ) : loadingCatalog ? (
              <div className="flex items-center gap-2 border border-charcoal bg-obsidian px-3 py-2.5 text-xs text-muted-gray">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {isEn ? "Loading catalog..." : "Cargando catálogo..."}
              </div>
            ) : (
              <div ref={comboboxRef} className="relative">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-gray" />
                  <input
                    type="text"
                    role="combobox"
                    aria-controls="create-room-game-listbox"
                    aria-expanded={dropdownOpen}
                    aria-autocomplete="list"
                    aria-label={isEn ? "Search and select game" : "Buscar y seleccionar juego"}
                    value={
                      dropdownOpen
                        ? search
                        : activeGame
                          ? `${activeGame.title} (${activeGame.system})`
                          : ""
                    }
                    placeholder={
                      activeGame && dropdownOpen
                        ? `${activeGame.title} (${activeGame.system})`
                        : isEn
                          ? "Search or select a game..."
                          : "Buscar o seleccionar juego..."
                    }
                    onFocus={() => {
                      setDropdownOpen(true);
                      setSearch("");
                      setHighlightedIdx(0);
                    }}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setDropdownOpen(true);
                      setHighlightedIdx(0);
                    }}
                    onKeyDown={(e) => {
                      if (!dropdownOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
                        e.preventDefault();
                        setDropdownOpen(true);
                        return;
                      }
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setHighlightedIdx((idx) =>
                          filteredGames.length > 0
                            ? (idx + 1) % filteredGames.length
                            : 0
                        );
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setHighlightedIdx((idx) =>
                          filteredGames.length > 0
                            ? (idx - 1 + filteredGames.length) % filteredGames.length
                            : 0
                        );
                      } else if (e.key === "Enter" && dropdownOpen) {
                        e.preventDefault();
                        const chosen = filteredGames[highlightedIdx];
                        if (chosen) selectGame(chosen);
                      } else if (e.key === "Escape") {
                        setDropdownOpen(false);
                        setSearch("");
                      }
                    }}
                    className="w-full border border-charcoal bg-obsidian pl-9 pr-14 py-2.5 text-sm text-pure-white placeholder:text-muted-gray focus:border-pure-white focus:outline-none"
                  />
                  <div className="absolute right-2 flex items-center gap-1">
                    {dropdownOpen && search.length > 0 ? (
                      <button
                        type="button"
                        aria-label={isEn ? "Clear search" : "Limpiar búsqueda"}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSearch("");
                          setHighlightedIdx(0);
                        }}
                        className="p-1 text-muted-gray hover:text-pure-white"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={isEn ? "Toggle game list" : "Abrir lista de juegos"}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setDropdownOpen((prev) => {
                          const next = !prev;
                          if (next) {
                            setSearch("");
                            setHighlightedIdx(0);
                          }
                          return next;
                        });
                      }}
                      className="p-1 text-muted-gray hover:text-pure-white"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          dropdownOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </div>
                </div>

                {dropdownOpen ? (
                  <ul
                    id="create-room-game-listbox"
                    role="listbox"
                    className="absolute left-0 right-0 z-50 mt-1 max-h-56 overflow-y-auto border border-steel bg-pure-black shadow-xl"
                  >
                    {filteredGames.length === 0 ? (
                      <li className="px-3 py-3 text-xs font-mono text-muted-gray">
                        {isEn ? "No matching games." : "Sin resultados."}
                      </li>
                    ) : (
                      filteredGames.map((g, idx) => {
                        const isSelected = g.id === selectedGameId;
                        const isActive = idx === highlightedIdx;
                        return (
                          <li
                            key={g.id}
                            role="option"
                            aria-selected={isSelected}
                            onMouseEnter={() => setHighlightedIdx(idx)}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              selectGame(g);
                            }}
                            className={`flex items-center justify-between gap-2 px-3 py-2 text-sm cursor-pointer transition-colors ${
                              isActive
                                ? "bg-arcade-magenta/20 text-pure-white"
                                : isSelected
                                  ? "bg-carbon text-pure-white"
                                  : "text-silver-gray hover:bg-carbon hover:text-pure-white"
                            }`}
                          >
                            <span className="truncate">{g.title}</span>
                            <span className="shrink-0 font-mono text-[10px] uppercase text-muted-gray">
                              {g.system}
                            </span>
                          </li>
                        );
                      })
                    )}
                  </ul>
                ) : null}
              </div>
            )}
          </div>

          {/* Players & Visibility */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="flex items-center gap-1.5 font-mono text-xs uppercase text-muted-gray">
                <Users className="h-3.5 w-3.5" />
                {isEn ? "Max players" : "Jugadores máx."}
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {[2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setMaxPlayers(n)}
                    className={`border py-2 font-mono text-xs font-bold transition-colors ${
                      maxPlayers === n
                        ? "border-pure-white bg-pure-white text-pure-black"
                        : "border-charcoal bg-obsidian text-silver-gray hover:border-steel"
                    }`}
                  >
                    {n}P
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-mono text-xs uppercase text-muted-gray">
                {isEn ? "Visibility" : "Visibilidad"}
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsPrivate(false)}
                  className={`flex items-center justify-center gap-1 border py-2 font-mono text-xs transition-colors ${
                    !isPrivate
                      ? "border-pure-white bg-pure-white text-pure-black font-bold"
                      : "border-charcoal bg-obsidian text-silver-gray hover:border-steel"
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  {isEn ? "Public" : "Pública"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrivate(true)}
                  className={`flex items-center justify-center gap-1 border py-2 font-mono text-xs transition-colors ${
                    isPrivate
                      ? "border-pure-white bg-pure-white text-pure-black font-bold"
                      : "border-charcoal bg-obsidian text-silver-gray hover:border-steel"
                  }`}
                >
                  <Lock className="h-3.5 w-3.5" />
                  {isEn ? "Private" : "Privada"}
                </button>
              </div>
            </div>
          </div>

          {/* Sync Mode & Delay */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-xs uppercase text-muted-gray">
                <span>{isEn ? "Sync mode" : "Sincronización"}</span>
                <NetplayHintTooltip
                  text={
                    isEn
                      ? "How players stay in sync online. Rollback feels most responsive; Delay is more stable on slow devices or heavy ROMs."
                      : "Cómo se sincronizan los jugadores online. Rollback responde más rápido; Delay es más estable en equipos lentos o juegos pesados."
                  }
                />
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(["rollback", "delay"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    title={
                      m === "rollback"
                        ? isEn
                          ? "Predicts remote inputs and corrects late packets. Best for 30–150 ms ping."
                          : "Predice controles remotos y corrige paquetes tardíos. Ideal para ping de 30–150 ms."
                        : isEn
                          ? "Waits for all players' inputs each frame. More stable on heavy games or high jitter."
                          : "Espera el input de todos en cada frame. Más estable en juegos pesados o redes con jitter."
                    }
                    onClick={() => setNetplayMode(m)}
                    className={`border py-2 font-mono text-xs uppercase transition-colors ${
                      netplayMode === m
                        ? "border-arcade-magenta bg-arcade-magenta/15 text-pure-white font-bold"
                        : "border-charcoal bg-obsidian text-silver-gray hover:border-steel"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-xs uppercase text-muted-gray">
                <label>
                  {isEn
                    ? `Input delay: ${inputDelay}f`
                    : `Delay inicial: ${inputDelay}f`}
                </label>
                <NetplayHintTooltip
                  align="right"
                  text={
                    isEn
                      ? "Extra frames (~16.7 ms each) before your inputs take effect. Lower feels snappier; higher reduces rollback corrections on high ping."
                      : "Frames extra (~16.7 ms c/u) antes de aplicar tus controles. Menor valor responde antes; mayor valor suaviza la partida con ping alto."
                  }
                />
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                value={inputDelay}
                onChange={(e) => setInputDelay(Number(e.target.value))}
                className="w-full accent-arcade-magenta"
              />
              <div className="flex justify-between font-mono text-[10px] text-muted-gray">
                <span>0f</span>
                <span>2f</span>
                <span>6f</span>
              </div>
            </div>
          </div>

          {error ? (
            <div className="border border-red-500/60 bg-red-950/40 px-3 py-2 text-xs text-red-200">
              {error}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-charcoal pt-4">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              {isEn ? "Cancel" : "Cancelar"}
            </Button>
            <Button type="submit" size="sm" disabled={submitting || !activeGame}>
              {submitting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  {isEn ? "Creating..." : "Creando..."}
                </>
              ) : isEn ? (
                "Create Room"
              ) : (
                "Crear Sala"
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
