"use client";

import * as React from "react";
import Link from "next/link";
import { Dices, ExternalLink, Play, RefreshCw, X } from "lucide-react";
import { GameImage } from "@/components/games/game-image";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import {
  filterRouletteCandidates,
  pickRandomRouletteGame,
  type RouletteCandidate,
} from "@/lib/roulette-utils";
import { Button } from "@/components/ui/button";
import { trackMissionEvent } from "@/lib/mission-events";
import { cn } from "@/lib/utils";

export interface ArcadeRouletteModalProps {
  games: RouletteCandidate[];
  playedSlugs?: string[];
  locale?: Locale;
  isAuthenticated?: boolean;
  onRequireAuth?: () => void;
  onPlayGame?: (game: RouletteCandidate) => void;
  onClose: () => void;
}

export function ArcadeRouletteModal({
  games,
  playedSlugs = [],
  locale = "es",
  isAuthenticated,
  onRequireAuth,
  onPlayGame,
  onClose,
}: ArcadeRouletteModalProps) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).roulette;
  const [only1cc, setOnly1cc] = React.useState(false);
  const [onlyUnplayed, setOnlyUnplayed] = React.useState(false);
  const [guestHint, setGuestHint] = React.useState(false);
  const [system, setSystem] = React.useState("all");
  const [genre, setGenre] = React.useState("all");
  const [spinning, setSpinning] = React.useState(false);
  const [picked, setPicked] = React.useState<RouletteCandidate | null>(() =>
    pickRandomRouletteGame(games)
  );

  const systems = React.useMemo(() => {
    const set = new Set<string>();
    for (const g of games) set.add(g.system);
    return ["all", ...Array.from(set).sort()];
  }, [games]);

  const genres = React.useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      if (g.genre) set.add(g.genre);
    }
    return ["all", ...Array.from(set).sort()];
  }, [games]);

  const matchingPool = React.useMemo(
    () =>
      filterRouletteCandidates(games, {
        only1cc,
        system,
        genre,
        excludeSlugs: onlyUnplayed ? new Set(playedSlugs) : undefined,
      }),
    [games, only1cc, system, genre, onlyUnplayed, playedSlugs]
  );

  const handleSpin = () => {
    const pool = matchingPool;
    setSpinning(true);
    window.setTimeout(() => {
      if (pool.length === 0) {
        setPicked(null);
        setSpinning(false);
        return;
      }
      const next = pickRandomRouletteGame(pool, picked?.slug ?? null);
      setPicked(next);
      setSpinning(false);
      if (next) trackMissionEvent("roulette_spin", { game_slug: next.slug });
    }, 550);
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-obsidian/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <div className="w-full max-w-md bg-carbon border border-steel shadow-2xl rounded-none overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-charcoal bg-pure-black">
          <div className="flex items-center gap-2">
            <Dices className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-pure-white">
              {t.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 text-muted-gray hover:text-pure-white border border-charcoal bg-carbon rounded-none cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs text-silver-gray">{t.subtitle}</p>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setOnly1cc(false)}
              className={cn(
                "px-2.5 py-1 border font-mono text-[11px] uppercase rounded-none cursor-pointer",
                !only1cc
                  ? "border-arcade-magenta bg-arcade-magenta/15 text-pure-white"
                  : "border-charcoal bg-obsidian text-muted-gray hover:text-pure-white"
              )}
            >
              {t.filterAll}
            </button>
            <button
              type="button"
              onClick={() => setOnly1cc(true)}
              className={cn(
                "px-2.5 py-1 border font-mono text-[11px] uppercase rounded-none cursor-pointer",
                only1cc
                  ? "border-arcade-amber bg-arcade-amber/15 text-arcade-amber"
                  : "border-charcoal bg-obsidian text-muted-gray hover:text-pure-white"
              )}
            >
              {t.filter1ccOnly}
            </button>
            <button
              type="button"
              onClick={() => {
                if (isAuthenticated === false) {
                  if (onRequireAuth) {
                    onRequireAuth();
                  } else {
                    setGuestHint(true);
                  }
                  return;
                }
                setGuestHint(false);
                setOnlyUnplayed((v) => !v);
              }}
              className={cn(
                "px-2.5 py-1 border font-mono text-[11px] uppercase rounded-none cursor-pointer",
                onlyUnplayed
                  ? "border-arcade-cyan bg-arcade-cyan/15 text-arcade-cyan"
                  : "border-charcoal bg-obsidian text-muted-gray hover:text-pure-white"
              )}
            >
              {t.filterUnplayed}
            </button>
            <span
              className={cn(
                "ml-auto font-mono text-[10px] uppercase tracking-wider tabular-nums px-2 py-0.5 border",
                matchingPool.length === 0
                  ? "border-arcade-magenta/60 text-arcade-magenta bg-arcade-magenta/10"
                  : "border-charcoal text-silver-gray bg-obsidian"
              )}
            >
              {matchingPool.length}{" "}
              {isEn ? "matching games" : "juegos coinciden"}
            </span>
          </div>

          {guestHint && (
            <p className="text-[11px] font-mono text-arcade-amber bg-obsidian border border-arcade-amber/40 px-2.5 py-1.5">
              {isEn
                ? "Sign in to filter by games you have not played yet."
                : "Inicia sesión para filtrar por juegos que aún no has jugado."}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label={isEn ? "System" : "Sistema"}
              value={system}
              onChange={(e) => setSystem(e.target.value)}
              className="w-full bg-obsidian border border-charcoal px-2.5 py-1.5 font-mono text-[11px] text-pure-white rounded-none focus:outline-none"
            >
              {systems.map((s) => (
                <option key={s} value={s}>
                  {s === "all" ? (isEn ? "All systems" : "Todos los sistemas") : s}
                </option>
              ))}
            </select>
            <select
              aria-label={isEn ? "Genre" : "Género"}
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full bg-obsidian border border-charcoal px-2.5 py-1.5 font-mono text-[11px] text-pure-white rounded-none focus:outline-none"
            >
              {genres.map((g) => (
                <option key={g} value={g}>
                  {g === "all" ? (isEn ? "All genres" : "Todos los géneros") : g}
                </option>
              ))}
            </select>
          </div>

          {/* Result card */}
          <div className="bg-obsidian border border-charcoal p-4 text-center space-y-2.5 min-h-[156px] flex flex-col items-center justify-center">
            {spinning ? (
              <div className="flex items-center gap-2 font-mono text-xs text-arcade-amber">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span>{t.spinning}</span>
              </div>
            ) : picked ? (
              <>
                {picked.cover_url && (
                  <GameImage
                    src={picked.cover_url}
                    alt={picked.title}
                    preferThumb
                    loading="lazy"
                    containerClassName="relative h-20 w-20 bg-pure-black border border-charcoal overflow-hidden"
                    className="h-full w-full object-cover"
                    fallbackText=""
                  />
                )}
                <span className="font-mono text-[10px] uppercase tracking-wider text-arcade-cyan">
                  {picked.system}
                  {picked.has_leaderboard ? " · 1CC" : ""}
                </span>
                <div className="font-display text-xl font-bold text-pure-white leading-tight">
                  {picked.title}
                </div>
                {picked.genre && (
                  <span className="font-mono text-[11px] text-muted-gray">
                    {picked.genre}
                  </span>
                )}
              </>
            ) : (
              <span className="text-xs font-mono text-muted-gray">
                {isEn
                  ? "No games match these filters. Try relaxing them."
                  : "Ningún juego coincide con estos filtros. Prueba relajándolos."}
              </span>
            )}
          </div>

          {/* 3 Direct Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {picked && onPlayGame ? (
              <Button
                type="button"
                onClick={() => onPlayGame(picked)}
                className="justify-center gap-1.5 bg-arcade-magenta hover:bg-arcade-magenta/90 text-pure-white text-xs font-display font-bold uppercase rounded-none"
              >
                <Play className="h-3.5 w-3.5" />
                {t.playNow}
              </Button>
            ) : (
              <Link
                href={picked ? localizePath(`/games/${picked.slug}`, locale) : localizePath("/games", locale)}
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:bg-arcade-magenta/90 text-pure-white px-3 py-2 text-xs font-display font-bold uppercase rounded-none"
              >
                <Play className="h-3.5 w-3.5" />
                {t.playNow}
              </Link>
            )}

            <Link
              href={picked ? localizePath(`/games/${picked.slug}`, locale) : localizePath("/games", locale)}
              onClick={onClose}
              className="inline-flex items-center justify-center gap-1.5 border border-charcoal bg-obsidian hover:border-steel px-3 py-2 text-xs font-mono text-silver-gray hover:text-pure-white rounded-none transition-colors"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t.viewGame}
            </Link>

            <Button
              type="button"
              variant="outline"
              onClick={handleSpin}
              className="justify-center gap-1.5 text-xs font-mono rounded-none"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {t.spinAgain}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
