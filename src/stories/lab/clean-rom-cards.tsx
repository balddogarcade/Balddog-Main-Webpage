"use client";

import * as React from "react";
import { Download, Gamepad2 } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { GameImage } from "@/components/games/game-image";

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function resolveArtSrc(game: PublicGame, useHdFlyer: boolean): string | null {
  if (!game.cover_url) return null;
  if (useHdFlyer) return `/images/games/${game.slug}/flyer.webp`;
  return game.cover_url;
}

const FALLBACK_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
  backgroundSize: "20px 20px",
};

interface CleanCardProps {
  game: PublicGame;
  useHdFlyer?: boolean;
  /** Muestra `PLAYERS` (ej. 3P) en lugar del año en la línea secundaria */
  showPlayersInsteadOfYear?: boolean;
}

/**
 * Arquetipo 1 — CleanPosterCard (Pulido tras auditoría visual en /browser)
 *
 * Cambios aplicados sobre píxeles reales:
 * - Usa `covers/` por defecto (los `flyer.webp` resultaron ser folletos blancos
 *   de operador que chocan con el dark mode y meten ruido de texto).
 * - Full-bleed `object-cover object-top` con `ring-1 ring-inset ring-white/10`
 *   para evitar marcos vacíos y que las portadas oscuras se fundan con el fondo.
 * - Fallback `SIN PORTADA` intencional con retícula sutil e icono arcade.
 * - Pie ultra limpio de 2 líneas: Título + `SISTEMA · AÑO/PLY` | `↓ descargas`.
 * - Cero badges tapando el arte (en producción `GameCard` tapa los logos).
 */
export function CleanPosterCard({
  game,
  useHdFlyer = false,
  showPlayersInsteadOfYear = false,
}: CleanCardProps) {
  const artSrc = resolveArtSrc(game, useHdFlyer);
  const secondaryMeta = showPlayersInsteadOfYear
    ? `${game.system} · ${game.nplayers || `${game.max_players}P`}`
    : `${game.system}${game.year ? ` · ${game.year}` : ""}`;

  return (
    <a
      href={`#game-${game.slug}`}
      onClick={(e) => e.preventDefault()}
      className="group flex flex-col h-full rounded-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcade-magenta"
    >
      {/* Marco 3:4 full-bleed limpio */}
      <div className="relative aspect-[3/4] w-full bg-[#101014] overflow-hidden ring-1 ring-inset ring-white/[0.10] group-hover:ring-white/[0.32] transition-all">
        {artSrc ? (
          <GameImage
            src={artSrc}
            alt={`${game.title} — ${game.system}`}
            containerClassName="relative h-full w-full bg-[#101014]"
            className="h-full w-full object-cover object-top brightness-[0.96] group-hover:brightness-105 transition-[filter,transform] duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className="h-full w-full flex flex-col items-center justify-center gap-2.5 bg-[#0E0E12] text-white/35 px-3 text-center"
            style={FALLBACK_GRID_STYLE}
          >
            <Gamepad2 className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em]">
              SIN PORTADA
            </span>
          </div>
        )}
      </div>

      {/* Pie ultra limpio: exactamente 2 líneas */}
      <div className="pt-2.5 space-y-1">
        <h3 className="font-display text-[13px] sm:text-sm font-semibold leading-snug text-white/95 group-hover:text-arcade-magenta transition-colors line-clamp-1">
          {game.title}
        </h3>
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] text-white/50 tabular-nums">
          <span className="truncate uppercase tracking-wider">{secondaryMeta}</span>
          <span className="inline-flex items-center gap-1 shrink-0 text-white/70">
            <Download className="h-2.5 w-2.5 text-arcade-amber/95" aria-hidden="true" />
            {formatCompact(game.download_count)}
          </span>
        </div>
      </div>
    </a>
  );
}

/**
 * Arquetipo 2 — CuratedArcadeCard (Versión refinada con icono solo desde `sm:`)
 *
 * En móvil (2 columnas ~170px), el icono robaba demasiado ancho al título.
 * Ahora se oculta en pantallas ultra-angostas (`hidden sm:flex`) y mantiene
 * el icono `↓` junto a las descargas para claridad inmediata.
 */
export function CuratedArcadeCard({
  game,
  useHdFlyer = false,
  showPlayersInsteadOfYear = true,
}: CleanCardProps) {
  const artSrc = resolveArtSrc(game, useHdFlyer);
  const iconSrc = game.cover_url ? `/images/games/${game.slug}/icon.webp` : null;
  const secondaryMeta = showPlayersInsteadOfYear
    ? `${game.system} · ${game.nplayers || `${game.max_players}P`}`
    : `${game.system}${game.year ? ` · ${game.year}` : ""}`;

  return (
    <a
      href={`#game-${game.slug}`}
      onClick={(e) => e.preventDefault()}
      className="group flex flex-col h-full rounded-none bg-[#121216] border border-white/[0.08] hover:border-white/[0.26] transition-colors overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcade-magenta"
    >
      {/* Arte full-bleed limpio */}
      <div className="relative aspect-[3/4] w-full bg-[#0D0D11] overflow-hidden border-b border-white/[0.07]">
        {artSrc ? (
          <GameImage
            src={artSrc}
            alt={`${game.title} — ${game.system}`}
            containerClassName="relative h-full w-full bg-[#0D0D11]"
            className="h-full w-full object-cover object-top brightness-[0.96] group-hover:brightness-105 transition-[filter,transform] duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className="h-full w-full flex flex-col items-center justify-center gap-2.5 bg-[#0E0E12] text-white/35 px-3 text-center"
            style={FALLBACK_GRID_STYLE}
          >
            <Gamepad2 className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em]">
              SIN PORTADA
            </span>
          </div>
        )}
      </div>

      {/* Zócalo sobrio: icono pixel solo cuando hay ancho suficiente (`sm:`) */}
      <div className="p-2.5 sm:p-3 flex items-center gap-2.5 min-w-0">
        {iconSrc && (
          <div className="hidden sm:flex h-7 w-7 shrink-0 bg-[#0A0A0D] border border-white/[0.10] p-0.5 items-center justify-center overflow-hidden">
            <GameImage
              src={iconSrc}
              alt=""
              containerClassName="relative h-full w-full flex items-center justify-center bg-transparent"
              className="h-full w-full object-contain [image-rendering:pixelated]"
            />
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-0.5">
          <h3 className="font-display text-[13px] font-semibold leading-tight text-white/95 group-hover:text-arcade-magenta transition-colors truncate">
            {game.title}
          </h3>
          <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-white/50 tabular-nums">
            <span className="truncate uppercase tracking-wider">{secondaryMeta}</span>
            <span className="inline-flex items-center gap-1 shrink-0 text-white/70">
              <Download className="h-2.5 w-2.5 text-arcade-amber/95" aria-hidden="true" />
              {formatCompact(game.download_count)}
            </span>
          </div>
        </div>
      </div>
    </a>
  );
}
