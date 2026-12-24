"use client";

import * as React from "react";
import { Download, HardDrive, Play, Users } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { GameImage } from "@/components/games/game-image";

function getAssets(slug: string, coverUrl: string | null) {
  const base = `/images/games/${slug}`;
  return {
    cover: coverUrl || `/images/covers/${slug}.webp`,
    ingame: `${base}/ingame.webp`,
    icon: `${base}/icon.webp`,
    hasAssets: Boolean(coverUrl),
  };
}

function formatSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "—";
  return `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;
}

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

function systemAccentDot(system: string): string {
  const s = system.toUpperCase();
  if (s.includes("NEOGEO")) return "bg-arcade-amber";
  if (s.includes("CPS")) return "bg-arcade-magenta";
  return "bg-pure-white/80";
}

interface VerticalCardProps {
  game: PublicGame;
}

/**
 * V1 — "Tríptico Editorial"
 * - Portada vertical principal arriba (aspect 4/5) con un solo sello discreto.
 * - Tira de gameplay real `ingame.webp` justo debajo, separada por un corte fino.
 * - Identidad con `icon.webp` pixel junto al título y metadata tabular alineada.
 * - Cero dependencias de hover: todo visible y legible en móvil.
 */
export function TriptychDossierCard({ game }: VerticalCardProps) {
  const assets = getAssets(game.slug, game.cover_url);
  const dot = systemAccentDot(game.system);

  return (
    <article className="flex flex-col h-full rounded-none bg-[#121215] border border-white/[0.08] overflow-hidden">
      {/* Portada principal */}
      <div className="relative aspect-[4/5] w-full bg-[#0A0A0D] overflow-hidden">
        <GameImage
          src={assets.cover}
          alt={`${game.title} — portada`}
          className="h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/65 to-transparent"
        />
        <div className="absolute top-2 left-2 flex items-center gap-1.5 bg-[#0A0A0D]/88 border border-white/[0.12] px-1.5 py-0.5">
          <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} />
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-white/90">
            {game.system}
          </span>
        </div>
      </div>

      {/* Tira de gameplay real visible en reposo */}
      <div className="relative h-14 sm:h-16 w-full bg-[#09090B] border-y border-white/[0.08] overflow-hidden shrink-0">
        {assets.hasAssets ? (
          <GameImage
            src={assets.ingame}
            alt={`${game.title} — captura interna`}
            className="h-full w-full object-cover object-center"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center font-mono text-[9px] tracking-widest text-muted-gray">
            SIN CAPTURA
          </div>
        )}
        <span className="pointer-events-none absolute bottom-1 right-1.5 bg-black/75 px-1 py-px font-mono text-[8px] uppercase tracking-widest text-white/75">
          IN-GAME
        </span>
      </div>

      {/* Bloque de identidad con icono pixel */}
      <div className="p-2.5 sm:p-3 flex flex-1 flex-col justify-between gap-2.5">
        <div className="flex items-start gap-2 min-w-0">
          <div className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 bg-[#0A0A0D] border border-white/[0.1] p-0.5 overflow-hidden">
            {assets.hasAssets ? (
              <GameImage
                src={assets.icon}
                alt={`${game.title} — icono`}
                className="h-full w-full object-contain [image-rendering:pixelated]"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center font-mono text-[9px] text-muted-gray">
                —
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[13px] sm:text-sm font-semibold leading-snug text-white/95 line-clamp-2">
              {game.title}
            </h3>
            <p className="font-mono text-[9px] sm:text-[10px] text-white/50 truncate mt-0.5">
              {game.year || "----"} · {game.genre || "Arcade"}
            </p>
          </div>
        </div>

        {/* Metadata en grilla limpia */}
        <div className="grid grid-cols-3 border border-white/[0.06] bg-[#0D0D10] divide-x divide-white/[0.06] font-mono text-[9px] sm:text-[10px] text-white/75 tabular-nums">
          <span className="flex items-center justify-center gap-1 py-1.5">
            <Users className="h-2.5 w-2.5 text-white/45 shrink-0" />
            {game.nplayers || `${game.max_players}P`}
          </span>
          <span className="flex items-center justify-center gap-1 py-1.5">
            <HardDrive className="h-2.5 w-2.5 text-white/45 shrink-0" />
            {formatSize(game.size_bytes)}
          </span>
          <span className="flex items-center justify-center gap-1 py-1.5 text-arcade-amber/90">
            <Download className="h-2.5 w-2.5 shrink-0" />
            {formatCompact(game.download_count)}
          </span>
        </div>

        {/* Acción principal cómoda para pulgar en móvil */}
        <button
          type="button"
          className="h-9 sm:h-10 w-full flex items-center justify-center gap-1.5 bg-white/[0.07] hover:bg-pure-white hover:text-pure-black active:scale-[0.99] border border-white/[0.12] text-white/95 font-display text-[11px] font-semibold uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Jugar
        </button>
      </div>
    </article>
  );
}

/**
 * V2 — "Bento Collage Vertical"
 * - Cabecera minimalista con `icon.webp`, sistema y año.
 * - Mosaico 60/40: `cover.webp` vertical a la izquierda + `ingame.webp`
 *   y celda técnica de datos apilados a la derecha.
 * - Aprovecha el 100% del ancho sin dejar zonas vacías en móvil ni desktop.
 */
export function BentoCollageCard({ game }: VerticalCardProps) {
  const assets = getAssets(game.slug, game.cover_url);
  const dot = systemAccentDot(game.system);

  return (
    <article className="flex flex-col h-full rounded-none bg-[#121215] border border-white/[0.08] p-2 sm:p-2.5 gap-2 sm:gap-2.5">
      {/* Cabecera fina */}
      <header className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="h-5 w-5 shrink-0 bg-[#0A0A0D] border border-white/[0.1] p-px overflow-hidden">
            {assets.hasAssets ? (
              <GameImage
                src={assets.icon}
                alt={`${game.title} — icono`}
                className="h-full w-full object-contain [image-rendering:pixelated]"
              />
            ) : null}
          </div>
          <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} />
          <span className="font-mono text-[9px] sm:text-[10px] font-bold uppercase tracking-wider text-white/80 truncate">
            {game.system}
          </span>
        </div>
        <span className="font-mono text-[9px] sm:text-[10px] text-white/45 tabular-nums shrink-0">
          {game.year || "----"}
        </span>
      </header>

      {/* Bento visual: Cover (62%) + In-game & Mini-Spec (38%) */}
      <div className="grid grid-cols-12 gap-1.5">
        <div className="col-span-7 relative aspect-[3/4] bg-[#0A0A0D] border border-white/[0.07] overflow-hidden">
          <GameImage
            src={assets.cover}
            alt={`${game.title} — portada`}
            className="h-full w-full object-cover object-center"
          />
        </div>

        <div className="col-span-5 flex flex-col gap-1.5">
          <div className="relative flex-1 min-h-0 bg-[#0A0A0D] border border-white/[0.07] overflow-hidden">
            {assets.hasAssets ? (
              <GameImage
                src={assets.ingame}
                alt={`${game.title} — captura`}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center font-mono text-[8px] text-muted-gray">
                N/A
              </div>
            )}
          </div>

          <div className="bg-[#0D0D10] border border-white/[0.07] p-1.5 sm:p-2 flex flex-col justify-center gap-1 font-mono tabular-nums">
            <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
              <span className="text-white/45">PLY</span>
              <span className="text-white/90 font-medium">
                {game.nplayers || `${game.max_players}P`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
              <span className="text-white/45">ROM</span>
              <span className="text-white/90 font-medium">{formatSize(game.size_bytes)}</span>
            </div>
            <div className="flex items-center justify-between text-[9px] sm:text-[10px]">
              <span className="text-white/45">DL</span>
              <span className="text-arcade-amber font-semibold">
                {formatCompact(game.download_count)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pie de título y acción */}
      <div className="flex-1 flex flex-col justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          <h3 className="font-display text-[13px] sm:text-sm font-semibold leading-snug text-white/95 line-clamp-2 min-h-[2.25rem]">
            {game.title}
          </h3>
          <p className="font-mono text-[9px] sm:text-[10px] text-white/45 truncate mt-0.5">
            {game.manufacturer || "Arcade"} · {game.genre || "Classic"}
          </p>
        </div>

        <button
          type="button"
          className="h-9 sm:h-10 w-full flex items-center justify-center gap-1.5 bg-pure-white text-pure-black hover:bg-arcade-magenta hover:text-pure-white active:scale-[0.99] font-display text-[11px] font-bold uppercase tracking-[0.12em] transition-colors rounded-none cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Jugar
        </button>
      </div>
    </article>
  );
}

/**
 * V3 — "Museum Plaque (Ventana Flotante)"
 * - Portada `cover.webp` limpia a sangre.
 * - Ventana `ingame.webp` recortada y superpuesta en la esquina inferior derecha
 *   (visible siempre, sin hover) + `icon.webp` anclado a la izquierda.
 * - Placa inferior elegante con separación tonal y botón sobrio.
 */
export function InsetPreviewCard({ game }: VerticalCardProps) {
  const assets = getAssets(game.slug, game.cover_url);
  const dot = systemAccentDot(game.system);

  return (
    <article className="flex flex-col h-full rounded-none bg-[#141418] border border-white/[0.08] overflow-hidden">
      {/* Portada héroe */}
      <div className="relative aspect-[3/4] w-full bg-[#0A0A0D] overflow-visible">
        <div className="h-full w-full overflow-hidden">
          <GameImage
            src={assets.cover}
            alt={`${game.title} — portada`}
            className="h-full w-full object-cover object-center"
          />
        </div>

        {/* Sombra sutil abajo para asentar el recorte */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#141418]/90 via-[#141418]/30 to-transparent"
        />

        {/* Icono pixel anclado abajo a la izquierda */}
        <div className="absolute -bottom-4 left-2.5 sm:left-3 h-10 w-10 sm:h-11 sm:w-11 bg-[#0B0B0E] border-2 border-[#141418] ring-1 ring-white/[0.14] p-0.5 overflow-hidden shadow-md">
          {assets.hasAssets ? (
            <GameImage
              src={assets.icon}
              alt={`${game.title} — icono`}
              className="h-full w-full object-contain [image-rendering:pixelated]"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center font-mono text-[9px] text-muted-gray">
              —
            </div>
          )}
        </div>

        {/* Mini-ventana de captura `ingame.webp` flotando en la base derecha */}
        <div className="absolute -bottom-4 right-2.5 sm:right-3 w-[46%] max-w-[112px] aspect-[4/3] bg-[#0B0B0E] border-2 border-[#141418] ring-1 ring-white/[0.16] overflow-hidden shadow-lg">
          {assets.hasAssets ? (
            <GameImage
              src={assets.ingame}
              alt={`${game.title} — captura`}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center font-mono text-[8px] text-muted-gray">
              NO IMG
            </div>
          )}
        </div>
      </div>

      {/* Placa editorial inferior (respeta el espacio del recorte con pt-6) */}
      <div className="pt-6 sm:pt-7 p-2.5 sm:p-3 flex flex-1 flex-col justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-white/50">
            <span className={`h-1.5 w-1.5 shrink-0 ${dot}`} />
            <span className="truncate">{game.system}</span>
            <span>·</span>
            <span className="tabular-nums">{game.year || "----"}</span>
          </div>
          <h3 className="font-display text-[13px] sm:text-[15px] font-semibold leading-snug text-white/95 line-clamp-2 min-h-[2.3rem]">
            {game.title}
          </h3>
          <p className="font-mono text-[9px] sm:text-[10px] text-white/45 truncate">
            {game.genre || "Arcade"} · {game.nplayers || `${game.max_players}P`}
            {game.is_coop ? " Co-op" : ""}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
          <div className="font-mono text-[9px] sm:text-[10px] text-white/60 tabular-nums truncate">
            <span className="text-arcade-amber/95 font-medium">
              {formatCompact(game.download_count)}
            </span>
            <span className="mx-1 text-white/25">·</span>
            <span>{formatSize(game.size_bytes)}</span>
          </div>
          <button
            type="button"
            className="h-8 sm:h-9 px-3 shrink-0 inline-flex items-center gap-1 bg-white/[0.08] hover:bg-arcade-magenta border border-white/[0.14] hover:border-arcade-magenta text-white/95 font-display text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
          >
            <Play className="h-2.5 w-2.5 fill-current" />
            Jugar
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * V4 — "Storefront App Card (Mobile-First)"
 * - Captura `ingame.webp` grande arriba (aspect 16/10): se reconoce al instante en móvil.
 * - Fila de identidad estilo tienda digital: mini-póster `cover.webp` vertical
 *   junto a título + género + estudio.
 * - Línea técnica con `icon.webp`, sistema, jugadores y tamaño.
 */
export function StorefrontVerticalCard({ game }: VerticalCardProps) {
  const assets = getAssets(game.slug, game.cover_url);
  const dot = systemAccentDot(game.system);

  return (
    <article className="flex flex-col h-full rounded-none bg-[#121215] border border-white/[0.08] overflow-hidden">
      {/* Gameplay protagonista arriba */}
      <div className="relative aspect-[16/10] w-full bg-[#09090B] overflow-hidden border-b border-white/[0.07]">
        <GameImage
          src={assets.hasAssets ? assets.ingame : assets.cover}
          alt={`${game.title} — gameplay`}
          className="h-full w-full object-cover object-center"
        />
        <span className="absolute bottom-1.5 left-1.5 bg-[#0A0A0D]/88 border border-white/[0.12] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-white/90 inline-flex items-center gap-1">
          <span className={`h-1.5 w-1.5 ${dot}`} />
          {game.system}
        </span>
      </div>

      {/* Cuerpo vertical con mini-portada + info ordenada */}
      <div className="p-2.5 sm:p-3 flex flex-1 flex-col justify-between gap-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          {/* Mini-póster cover.webp */}
          <div className="w-11 sm:w-12 aspect-[3/4] shrink-0 bg-[#0A0A0D] border border-white/[0.1] overflow-hidden">
            <GameImage
              src={assets.cover}
              alt={`${game.title} — portada`}
              className="h-full w-full object-cover object-center"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="font-display text-[13px] sm:text-sm font-semibold leading-snug text-white/95 line-clamp-2">
              {game.title}
            </h3>
            <p className="font-mono text-[9px] sm:text-[10px] text-white/50 truncate">
              {game.manufacturer || "Arcade"}
            </p>
            <div className="flex items-center gap-1.5 font-mono text-[9px] text-white/60">
              <span>{game.year || "----"}</span>
              <span className="text-white/25">·</span>
              <span className="truncate">{game.genre || "Classic"}</span>
            </div>
          </div>
        </div>

        {/* Barra de datos con icono pixel */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06] font-mono text-[9px] sm:text-[10px] text-white/65 tabular-nums">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="h-4 w-4 shrink-0 bg-[#0A0A0D] border border-white/[0.1] overflow-hidden">
              {assets.hasAssets ? (
                <GameImage
                  src={assets.icon}
                  alt=""
                  className="h-full w-full object-contain [image-rendering:pixelated]"
                />
              ) : null}
            </div>
            <span className="truncate">
              {game.nplayers || `${game.max_players}P`} · {formatSize(game.size_bytes)}
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-arcade-amber/95 shrink-0">
            <Download className="h-2.5 w-2.5" />
            {formatCompact(game.download_count)}
          </span>
        </div>

        {/* CTA táctil móvil */}
        <button
          type="button"
          className="h-9 sm:h-10 w-full flex items-center justify-center gap-1.5 bg-arcade-magenta/90 hover:bg-arcade-magenta active:scale-[0.99] text-pure-white font-display text-[11px] font-bold uppercase tracking-[0.14em] transition-colors rounded-none cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Jugar
        </button>
      </div>
    </article>
  );
}
