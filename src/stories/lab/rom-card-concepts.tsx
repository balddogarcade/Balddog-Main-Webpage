"use client";

import * as React from "react";
import {
  Clock,
  Download,
  Gamepad2,
  HardDrive,
  Play,
  Users,
} from "lucide-react";
import type { PublicGame } from "@/types/game";
import { GameImage } from "@/components/games/game-image";

function getGameAssets(slug: string, coverUrl: string | null) {
  const base = `/images/games/${slug}`;
  return {
    cover: coverUrl || `/images/covers/${slug}.webp`,
    marquee: `${base}/marquee.webp`,
    ingame: `${base}/ingame.webp`,
    title: `${base}/title.webp`,
    flyer: `${base}/flyer.webp`,
    icon: `${base}/icon.webp`,
  };
}

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "0h";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "N/A";
  return `${Math.max(1, Math.round(bytes / (1024 * 1024)))} MB`;
}

function formatCompact(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(n);
}

/**
 * Deterministic decorative barcode derived from slug/crc so every ROM card
 * carries its own physical archival identifier strip.
 */
function ArchivalBarcode({ seed }: { seed: string }) {
  const bars = React.useMemo(() => {
    const out: number[] = [];
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) {
      hash ^= seed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    for (let i = 0; i < 18; i++) {
      hash ^= i + 17;
      hash = Math.imul(hash, 16777619);
      const w = (Math.abs(hash) % 3) + 1;
      out.push(w);
    }
    return out;
  }, [seed]);

  return (
    <div
      aria-hidden="true"
      className="flex h-5 items-stretch gap-[1.5px] opacity-60 group-hover:opacity-100 transition-opacity"
    >
      {bars.map((w, idx) => (
        <span
          key={idx}
          className={idx % 2 === 0 ? "bg-silver-gray" : "bg-muted-gray/40"}
          style={{ width: `${w}px` }}
        />
      ))}
    </div>
  );
}

const NOISE_BG_STYLE: React.CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.06'/%3E%3C/svg%3E\")",
};

const SCANLINE_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(0,0,0,0.22) 0px, rgba(0,0,0,0.22) 1px, transparent 1px, transparent 3px)",
};

function getSystemSpineAccent(system: string): {
  bar: string;
  text: string;
  dot: string;
} {
  const s = system.toUpperCase();
  if (s.includes("NEOGEO")) {
    return {
      bar: "border-l-arcade-amber",
      text: "text-arcade-amber",
      dot: "bg-arcade-amber",
    };
  }
  if (s.includes("CPS")) {
    return {
      bar: "border-l-arcade-magenta",
      text: "text-arcade-magenta",
      dot: "bg-arcade-magenta",
    };
  }
  if (s.includes("PGM")) {
    return {
      bar: "border-l-pure-white",
      text: "text-pure-white",
      dot: "bg-pure-white",
    };
  }
  return {
    bar: "border-l-silver-gray",
    text: "text-silver-gray",
    dot: "bg-silver-gray",
  };
}

interface ConceptCardProps {
  game: PublicGame;
  rank?: number;
}

/**
 * CONCEPTO 1 — "MVS Shockbox / Lomo de Colección"
 * Inspirado en cajas físicas NeoGeo MVS / Analogue Pocket:
 * - Lomo lateral vertical con sistema, serial CRC y acento por plataforma.
 * - Portada limpia enmarcada con textura grain sutil y marcas de registro.
 * - En hover hace cross-fade hacia la captura REAL `ingame.webp` con scanlines CRT.
 */
export function ShockboxCartridgeCard({ game, rank }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const accent = getSystemSpineAccent(game.system);
  const crc = (game.crc32 || game.slug.slice(0, 8)).toUpperCase();
  const hasRealFolder = Boolean(game.cover_url);

  return (
    <article className="group relative flex rounded-none border border-charcoal bg-carbon hover:border-pure-white/70 transition-all duration-300 overflow-hidden shadow-[0_12px_32px_-18px_rgba(0,0,0,0.9)]">
      {/* Grain texture overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-60 mix-blend-overlay"
        style={NOISE_BG_STYLE}
      />

      {/* Lomo vertical lateral estilo Shockbox */}
      <aside
        className={`relative z-10 w-8 shrink-0 border-r border-charcoal border-l-2 ${accent.bar} bg-pure-black flex flex-col items-center justify-between py-2.5 select-none`}
      >
        <span className={`h-1.5 w-1.5 rounded-none ${accent.dot}`} />
        <div className="flex items-center justify-center flex-1 overflow-hidden">
          <span
            className={`[writing-mode:vertical-rl] rotate-180 font-mono text-[9px] font-bold uppercase tracking-[0.26em] whitespace-nowrap ${accent.text}`}
          >
            {game.system} · {crc}
          </span>
        </div>
        <span className="font-mono text-[9px] font-bold text-muted-gray tabular-nums">
          {rank !== undefined ? String(rank).padStart(2, "0") : game.year?.slice(-2) || "9X"}
        </span>
      </aside>

      {/* Cuerpo principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Ventana de arte con cross-fade a screenshot real `ingame.webp` en hover */}
        <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden border-b border-charcoal">
          {/* Capa base: cover */}
          <GameImage
            src={assets.cover}
            alt={`${game.title} — ${game.system}`}
            className="h-full w-full object-cover object-center transition-all duration-500 group-hover:scale-105 group-hover:opacity-0"
          />

          {/* Capa hover: screenshot gameplay real con scanlines */}
          {hasRealFolder && (
            <div className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-obsidian">
              <GameImage
                src={assets.ingame}
                alt={`${game.title} gameplay`}
                className="h-full w-full object-cover object-center scale-105"
              />
              <div className="absolute inset-0" style={SCANLINE_STYLE} />
              <span className="absolute top-2 left-2 bg-arcade-magenta px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest text-pure-white">
                IN-GAME
              </span>
            </div>
          )}

          {/* Marcas de registro sutiles en esquinas */}
          <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t border-r border-pure-white/40" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l border-pure-white/40" />
        </div>

        {/* Placa archival inferior */}
        <div className="p-3 flex-1 flex flex-col justify-between gap-3 bg-gradient-to-b from-carbon to-obsidian">
          <div className="space-y-1">
            <h3 className="font-display text-[15px] font-bold leading-tight text-pure-white tracking-tight line-clamp-2 min-h-[2.35rem] group-hover:text-arcade-magenta transition-colors">
              {game.title}
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-gray truncate">
              {game.manufacturer || "ARCADE"} · {game.year || "----"}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 pt-2 border-t border-charcoal/80">
            <div className="flex items-center gap-2 font-mono text-[10px] text-silver-gray">
              <span className="inline-flex items-center gap-1">
                <Users className="h-3 w-3 text-muted-gray" />
                {game.nplayers || `${game.max_players}P`}
              </span>
              <span className="text-charcoal">|</span>
              <span>{formatSize(game.size_bytes)}</span>
            </div>

            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 px-2.5 border border-steel bg-obsidian text-[10px] font-display font-bold uppercase tracking-widest text-pure-white group-hover:bg-pure-white group-hover:text-pure-black group-hover:border-pure-white transition-colors rounded-none cursor-pointer"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              Play
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * CONCEPTO 2 — "Arcade Marquee Wide / Steam Deck Capsule"
 * Orientación horizontal totalmente distinta:
 * - Usa el `marquee.webp` real como marquesina retroiluminada superior.
 * - Muestra `ingame.webp` real en el cuerpo principal + `icon.webp` pixel.
 */
export function MarqueeCapsuleCard({ game, rank }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const accent = getSystemSpineAccent(game.system);
  const hasRealFolder = Boolean(game.cover_url);

  return (
    <article className="group relative flex flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-all duration-300 overflow-hidden shadow-[0_14px_36px_-18px_rgba(0,0,0,0.95)]">
      {/* Marquesina retroiluminada real */}
      <div className="relative h-14 w-full bg-pure-black border-b border-charcoal overflow-hidden">
        {hasRealFolder ? (
          <GameImage
            src={assets.marquee}
            alt={`${game.title} marquee`}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center font-display text-xs font-bold uppercase tracking-[0.2em] text-muted-gray">
            {game.system}
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-pure-white/10 via-transparent to-pure-black/60"
        />
        {rank !== undefined && (
          <span className="absolute top-1.5 left-1.5 bg-obsidian/90 border border-pure-white/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-pure-white">
            #{String(rank).padStart(2, "0")}
          </span>
        )}
        <span className={`absolute top-1.5 right-1.5 bg-obsidian/90 border border-charcoal px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest ${accent.text}`}>
          {game.system}
        </span>
      </div>

      {/* Captura in-game principal (landscape 16:9) */}
      <div className="relative aspect-[16/9] w-full bg-obsidian overflow-hidden border-b border-charcoal">
        <GameImage
          src={hasRealFolder ? assets.ingame : assets.cover}
          alt={`${game.title} gameplay`}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.06]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/90 via-obsidian/15 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={SCANLINE_STYLE}
        />

        {/* Botón Play centrado aparece con nitidez en hover */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="inline-flex items-center gap-1.5 bg-arcade-magenta px-4 py-2 font-display text-xs font-bold uppercase tracking-[0.16em] text-pure-white shadow-[0_0_24px_rgba(255,42,133,0.65)]">
            <Play className="h-3.5 w-3.5 fill-current" />
            Jugar ahora
          </span>
        </div>

        {/* Genre & year anchor */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-silver-gray">
          <span className="bg-obsidian/80 px-1.5 py-0.5 border border-charcoal/80">
            {game.genre || "Arcade"}
          </span>
          <span className="bg-obsidian/80 px-1.5 py-0.5 border border-charcoal/80 tabular-nums">
            {game.year || "----"}
          </span>
        </div>
      </div>

      {/* Consola de información inferior */}
      <div className="p-3 flex items-center justify-between gap-3 bg-carbon">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 shrink-0 border border-charcoal bg-obsidian p-0.5 overflow-hidden">
            {hasRealFolder ? (
              <GameImage
                src={assets.icon}
                alt={`${game.title} icon`}
                className="h-full w-full object-contain [image-rendering:pixelated]"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-[9px] font-mono text-muted-gray">
                ?
              </div>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-bold text-pure-white truncate group-hover:text-arcade-magenta transition-colors">
              {game.title}
            </h3>
            <p className="font-mono text-[10px] text-muted-gray truncate">
              {game.manufacturer || "Arcade"} · {game.nplayers || `${game.max_players}P`}
              {game.is_coop ? " Co-op" : ""}
            </p>
          </div>
        </div>

        <div className="shrink-0 text-right font-mono">
          <div className="text-xs font-bold text-arcade-amber tabular-nums inline-flex items-center gap-1">
            <Download className="h-3 w-3" />
            {formatCompact(game.download_count)}
          </div>
          <div className="text-[10px] text-muted-gray">{formatSize(game.size_bytes)}</div>
        </div>
      </div>
    </article>
  );
}

/**
 * CONCEPTO 2B — "Capsule Tags + Portada Vertical Grande + CTA Jugar"
 * - Cabecera sin imagen dedicada a TODAS las etiquetas del juego:
 *   rango, sistema, jugadores, descargas, tiempo jugado, peso ROM, año y género.
 * - Captura `ingame.webp` limpia con botón grande `JUGAR` abajo a la derecha.
 * - Portada vertical `cover.webp` más grande sobresaliendo sobre el borde
 *   inferior izquierdo de `ingame.webp`.
 * - Pie despejado con título amplio y fabricante.
 */
export function MarqueeCapsulePosterCard({ game, rank }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const accent = getSystemSpineAccent(game.system);
  const hasRealFolder = Boolean(game.cover_url);

  return (
    <article className="group relative flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden shadow-[0_14px_36px_-18px_rgba(0,0,0,0.95)]">
      {/* Cabecera de etiquetas en 2 filas fijas (alineación perfecta en desktop y móvil) */}
      <header className="px-2.5 py-2 bg-pure-black border-b border-charcoal flex flex-col gap-1.5 font-mono text-[9px] sm:text-[10px] tabular-nums">
        {/* Fila 1: Identidad (rango, sistema, género, año) */}
        <div className="flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {rank !== undefined && (
              <span className="shrink-0 bg-arcade-magenta text-pure-white px-1.5 py-0.5 font-bold tracking-wider">
                #{String(rank).padStart(2, "0")}
              </span>
            )}
            <span
              className={`shrink-0 bg-obsidian border border-charcoal px-1.5 py-0.5 font-bold uppercase tracking-wider ${accent.text}`}
            >
              {game.system}
            </span>
            {game.genre && (
              <span className="truncate bg-obsidian border border-charcoal px-1.5 py-0.5 uppercase tracking-wider text-silver-gray">
                {game.genre}
              </span>
            )}
          </div>
          {game.year && (
            <span className="shrink-0 bg-obsidian border border-charcoal px-1.5 py-0.5 text-silver-gray">
              {game.year}
            </span>
          )}
        </div>

        {/* Fila 2: Telemetría (jugadores, descargas, tiempo jugado, peso ROM) */}
        <div className="flex items-center gap-1.5 overflow-hidden">
          <span className="shrink-0 inline-flex items-center gap-1 bg-obsidian border border-charcoal px-1.5 py-0.5 text-pure-white">
            <Users className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
            {game.nplayers || `${game.max_players}P`}
            {game.is_coop ? " Co-op" : ""}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 bg-obsidian border border-charcoal px-1.5 py-0.5 text-arcade-amber font-bold">
            <Download className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
            {formatCompact(game.download_count)}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 bg-obsidian border border-charcoal px-1.5 py-0.5 text-silver-gray">
            <Clock className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
            {formatDuration(game.total_play_seconds)}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 bg-obsidian border border-charcoal px-1.5 py-0.5 text-silver-gray ml-auto">
            <HardDrive className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
            {formatSize(game.size_bytes)}
          </span>
        </div>
      </header>

      {/* Captura in-game principal (landscape 16:9) */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        <GameImage
          src={hasRealFolder ? assets.ingame : assets.cover}
          alt={`${game.title} gameplay`}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/85 via-obsidian/15 to-transparent"
        />

        {/* Botón grande JUGAR abajo a la derecha (en lugar de género y año) */}
        <button
          type="button"
          className="absolute bottom-2.5 right-2.5 inline-flex h-10 sm:h-11 items-center gap-2 bg-arcade-magenta hover:brightness-110 active:scale-[0.98] px-5 sm:px-6 font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-pure-white shadow-[0_6px_22px_rgba(255,42,133,0.55)] border border-pure-white/15 transition-all rounded-none cursor-pointer"
        >
          <Play className="h-3.5 w-3.5 sm:h-4 sm:w-4 fill-current" />
          Jugar
        </button>
      </div>

      {/* Pie limpio con portada vertical grande sobresaliendo y altura uniforme */}
      <div className="relative flex-1 px-3 pb-3.5 pt-2.5 flex items-end gap-3.5 bg-carbon">
        {/* Portada vertical grande sobresaliendo sobre ingame.webp */}
        <div className="relative z-20 -mt-20 sm:-mt-24 w-20 sm:w-24 aspect-[3/4] shrink-0 bg-obsidian border-2 border-carbon ring-1 ring-pure-white/25 shadow-[0_12px_28px_rgba(0,0,0,0.9)] overflow-hidden">
          <GameImage
            src={assets.cover}
            alt={`${game.title} portada`}
            containerClassName="relative h-full w-full bg-obsidian"
            className="h-full w-full object-cover object-top"
          />
        </div>

        <div className="min-w-0 flex-1 pb-0.5 space-y-1 flex flex-col justify-end min-h-[3.75rem]">
          <h3
            title={game.title}
            className="font-display text-base sm:text-lg font-bold leading-tight text-pure-white truncate group-hover:text-arcade-magenta transition-colors"
          >
            {game.title}
          </h3>
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-wider text-muted-gray truncate">
            {game.manufacturer || "Arcade"}
          </p>
        </div>
      </div>
    </article>
  );
}

/**
 * CONCEPTO 2C — "Structured ROM Card (Icono + Grid Flush + Portada Sobresaliente)"
 * - Cabecera: Icono pixel `icon.webp` (izq) + Título del ROM + fabricante.
 * - Centro: Captura `ingame.webp` limpia.
 * - Panel inferior:
 *   - Izquierda: portada vertical `cover.webp` sobresaliendo hacia arriba sobre `ingame.webp`.
 *   - Derecha: grid técnico con divisores hairline (sin etiquetas flotantes) + botón `JUGAR` pegado sin margen.
 */
export function StructuredRomCard({ game }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const accent = getSystemSpineAccent(game.system);
  const hasRealFolder = Boolean(game.cover_url);

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden shadow-[0_14px_36px_-18px_rgba(0,0,0,0.95)]">
      {/* Cabecera estructurada: Icono del juego + Título + fabricante */}
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-12 sm:w-14 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {hasRealFolder ? (
            <GameImage
              src={assets.icon}
              alt={`${game.title} icono`}
              containerClassName="relative h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center bg-transparent"
              className="h-full w-full object-contain [image-rendering:pixelated]"
            />
          ) : (
            <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center min-h-[3.5rem]">
          <h3
            title={game.title}
            className="font-display text-sm sm:text-[15px] font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors"
          >
            {game.title}
          </h3>
          <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-muted-gray truncate mt-0.5">
            {game.manufacturer || "Arcade"}
          </p>
        </div>
      </header>

      {/* Captura in-game limpia */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        <GameImage
          src={hasRealFolder ? assets.ingame : assets.cover}
          alt={`${game.title} gameplay`}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      {/* Panel inferior flush: Portada sobresaliente (izq) | Grid + JUGAR sin margen (der) */}
      <div className="flex flex-1 items-stretch bg-carbon">
        {/* Columna izquierda: Portada vertical sobresaliendo sobre ingame.webp, pegada al borde */}
        <div className="relative z-20 -mt-14 sm:-mt-16 w-[92px] sm:w-[104px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden">
          <GameImage
            src={assets.cover}
            alt={`${game.title} portada`}
            containerClassName="relative h-full w-full min-h-[120px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </div>

        {/* Columna derecha: Grid técnico flush + Botón JUGAR pegado sin margen */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Fila 1 del grid: Sistema | Género | Año */}
          <div className="grid grid-cols-[auto_1fr_auto] divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono text-[9px] sm:text-[10px] tabular-nums">
            <span
              className={`px-2 py-2 font-bold uppercase tracking-wider whitespace-nowrap ${accent.text}`}
            >
              {game.system}
            </span>
            <span className="px-2 py-2 uppercase tracking-wider text-silver-gray truncate text-center">
              {game.genre || "Arcade"}
            </span>
            <span className="px-2 py-2 text-silver-gray whitespace-nowrap">
              {game.year || "----"}
            </span>
          </div>

          {/* Fila 2 del grid: Jugadores | Descargas | Tiempo | Peso (con tooltips individuales) */}
          <div className="flex-1 grid grid-cols-3 sm:grid-cols-4 divide-x divide-charcoal bg-carbon font-mono text-[9px] sm:text-[10px] tabular-nums">
            <span
              tabIndex={0}
              title={`Jugadores: ${game.nplayers || `${game.max_players}P`}${game.is_coop ? " (Co-op)" : ""}`}
              aria-label={`Jugadores: ${game.nplayers || `${game.max_players}P`}${game.is_coop ? " cooperativo" : ""}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-pure-white whitespace-nowrap cursor-help focus-visible:outline-none focus-visible:bg-graphite"
            >
              <Users className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              {game.nplayers || `${game.max_players}P`}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100 transition-opacity shadow-lg"
              >
                Jugadores{game.is_coop ? " (Co-op)" : ""}
              </span>
            </span>

            <span
              tabIndex={0}
              title={`Descargas totales: ${game.download_count.toLocaleString("es-ES")}`}
              aria-label={`Descargas totales: ${game.download_count.toLocaleString("es-ES")}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-arcade-amber font-bold whitespace-nowrap cursor-help focus-visible:outline-none focus-visible:bg-graphite"
            >
              <Download className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              {formatCompact(game.download_count)}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100 transition-opacity shadow-lg"
              >
                Descargas ({game.download_count.toLocaleString("es-ES")})
              </span>
            </span>

            <span
              tabIndex={0}
              title={`Tiempo total jugado: ${formatDuration(game.total_play_seconds)}`}
              aria-label={`Tiempo total jugado: ${formatDuration(game.total_play_seconds)}`}
              className="group/tip relative hidden sm:flex px-1.5 py-2 items-center justify-center gap-1 text-silver-gray whitespace-nowrap cursor-help focus-visible:outline-none focus-visible:bg-graphite"
            >
              <Clock className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              {formatDuration(game.total_play_seconds)}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100 transition-opacity shadow-lg"
              >
                Tiempo jugado
              </span>
            </span>

            <span
              tabIndex={0}
              title={`Peso del ROM: ${formatSize(game.size_bytes)}`}
              aria-label={`Peso del ROM: ${formatSize(game.size_bytes)}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-silver-gray whitespace-nowrap cursor-help focus-visible:outline-none focus-visible:bg-graphite"
            >
              <HardDrive className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              {formatSize(game.size_bytes)}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full right-0 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 group-focus-visible/tip:opacity-100 transition-opacity shadow-lg"
              >
                Peso del ROM
              </span>
            </span>
          </div>

          {/* Botón grande JUGAR pegado sin margen a la portada y al borde inferior */}
          <button
            type="button"
            className="h-10 sm:h-11 w-full shrink-0 border-t border-charcoal inline-flex items-center justify-center gap-2 bg-arcade-magenta hover:brightness-110 active:scale-[0.99] font-display text-xs font-bold uppercase tracking-[0.18em] text-pure-white transition-all rounded-none cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Jugar
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * CONCEPTO 3 — "Industrial Spec Sheet / Preservation Dossier"
 * Inspirado en Teenage Engineering / archivos técnicos de preservación:
 * - Layout asimétrico horizontal (portada vertical izq + tabla técnica der).
 * - Esquinas con cruces de registro (+), tabla tabular y código de barras por CRC.
 */
export function SpecSheetRomCard({ game, rank }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const accent = getSystemSpineAccent(game.system);
  const serial = `BD-${game.system.slice(0, 3).toUpperCase()}-${(game.crc32 || "0000").slice(0, 4).toUpperCase()}`;

  return (
    <article className="group relative rounded-none border border-charcoal bg-carbon hover:border-pure-white/80 transition-colors overflow-hidden">
      {/* Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 opacity-40 mix-blend-overlay"
        style={NOISE_BG_STYLE}
      />

      {/* Franja superior tipo etiqueta de archivo */}
      <header className="relative z-20 flex items-center justify-between px-3 py-1.5 bg-pure-black border-b border-charcoal font-mono text-[9px] font-bold uppercase tracking-[0.2em]">
        <span className="inline-flex items-center gap-2 text-silver-gray">
          <span className={`h-1.5 w-1.5 ${accent.dot}`} />
          <span>{serial}</span>
          {rank !== undefined && (
            <span className="text-arcade-amber">RANK #{String(rank).padStart(2, "0")}</span>
          )}
        </span>
        <span className="text-muted-gray truncate max-w-[140px]">
          {game.rom_filename || `${game.slug}.zip`}
        </span>
      </header>

      {/* Layout asimétrico: Portada + Ficha técnica */}
      <div className="relative z-20 flex items-stretch">
        {/* Miniatura vertical */}
        <div className="relative w-28 sm:w-32 shrink-0 bg-obsidian border-r border-charcoal overflow-hidden">
          <GameImage
            src={assets.cover}
            alt={game.title}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
          />
        </div>

        {/* Tabla de especificaciones */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="p-3 border-b border-charcoal">
            <h3 className="font-display text-base font-bold leading-tight text-pure-white line-clamp-1 group-hover:text-arcade-magenta transition-colors">
              {game.title}
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted-gray mt-0.5 truncate">
              {game.manufacturer || "Unknown"} · {game.genre || "Arcade"}
            </p>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-charcoal border-b border-charcoal bg-obsidian/50 font-mono text-[10px]">
            <div className="px-2.5 py-2">
              <dt className="text-muted-gray text-[8px] uppercase tracking-widest">SYS / AÑO</dt>
              <dd className="text-pure-white font-bold mt-0.5 truncate">
                {game.system} · {game.year || "--"}
              </dd>
            </div>
            <div className="px-2.5 py-2">
              <dt className="text-muted-gray text-[8px] uppercase tracking-widest">PLAYERS</dt>
              <dd className="text-pure-white font-bold mt-0.5 inline-flex items-center gap-1">
                <Gamepad2 className="h-3 w-3 text-arcade-amber" />
                {game.nplayers || `${game.max_players}P`}
              </dd>
            </div>
            <div className="px-2.5 py-2">
              <dt className="text-muted-gray text-[8px] uppercase tracking-widest">SIZE</dt>
              <dd className="text-pure-white font-bold mt-0.5 inline-flex items-center gap-1">
                <HardDrive className="h-3 w-3 text-muted-gray" />
                {formatSize(game.size_bytes)}
              </dd>
            </div>
          </dl>

          {/* Pie con métricas, barcode y acción */}
          <div className="px-3 py-2 flex items-center justify-between gap-3 bg-carbon">
            <div className="flex items-center gap-3 min-w-0">
              <ArchivalBarcode seed={game.crc32 || game.slug} />
              <div className="hidden sm:flex items-center gap-2.5 font-mono text-[10px] text-silver-gray tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Download className="h-3 w-3 text-arcade-amber" />
                  {formatCompact(game.download_count)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3 text-muted-gray" />
                  {formatDuration(game.total_play_seconds)}
                </span>
              </div>
            </div>

            <button
              type="button"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 px-3 bg-pure-white text-pure-black group-hover:bg-arcade-magenta group-hover:text-pure-white font-display text-[11px] font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Cargar ROM
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/**
 * CONCEPTO 4 — "Showcase / Glass Drawer (Art-First)"
 * Inspirado en Playnite GridViewCards / Daijishō / Netflix:
 * - En reposo: prácticamente solo arte puro, sin cajas ni ruido.
 * - En hover: glow ambiental de la portada + drawer ahumado que sube desde abajo
 *   con preview `ingame.webp`, ficha rápida y CTA.
 */
export function GlassShowcaseCard({ game, rank }: ConceptCardProps) {
  const assets = getGameAssets(game.slug, game.cover_url);
  const hasRealFolder = Boolean(game.cover_url);

  return (
    <article className="group relative aspect-[3/4] w-full rounded-none bg-obsidian overflow-hidden border border-charcoal/80 hover:border-pure-white transition-all duration-500">
      {/* Arte puro a sangre */}
      <GameImage
        src={assets.cover}
        alt={game.title}
        className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-110"
      />

      {/* Sutil índice superior minimalista */}
      <div className="pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-between p-2.5 bg-gradient-to-b from-pure-black/75 to-transparent">
        <span className="font-mono text-[10px] font-bold tracking-[0.2em] text-pure-white/90">
          {rank !== undefined ? `#${String(rank).padStart(2, "0")}` : game.system}
        </span>
        <span className="font-mono text-[10px] text-silver-gray/90 tabular-nums">
          {game.year || ""}
        </span>
      </div>

      {/* Título limpio en reposo (desaparece cuando sube el drawer) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent transition-opacity duration-300 group-hover:opacity-0">
        <h3 className="font-display text-sm font-bold text-pure-white line-clamp-1">
          {game.title}
        </h3>
      </div>

      {/* Glass Drawer interactivo que emerge en hover */}
      <div className="absolute inset-x-0 bottom-0 translate-y-[102%] group-hover:translate-y-0 transition-transform duration-300 ease-out bg-obsidian/92 backdrop-blur-md border-t border-pure-white/25 p-3 space-y-2.5">
        {hasRealFolder && (
          <div className="relative h-16 w-full overflow-hidden border border-charcoal bg-pure-black">
            <GameImage
              src={assets.ingame}
              alt={`${game.title} preview`}
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0" style={SCANLINE_STYLE} />
          </div>
        )}

        <div>
          <p className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-arcade-magenta">
            {game.system} · {game.genre || "Arcade"}
          </p>
          <h3 className="font-display text-sm font-bold text-pure-white leading-tight mt-0.5 line-clamp-1">
            {game.title}
          </h3>
          <p className="font-mono text-[10px] text-muted-gray mt-0.5 truncate">
            {game.manufacturer || "Arcade"} · {game.nplayers || `${game.max_players}P`} · {formatSize(game.size_bytes)}
          </p>
        </div>

        <button
          type="button"
          className="flex h-8 w-full items-center justify-center gap-1.5 bg-arcade-magenta text-pure-white font-display text-[11px] font-bold uppercase tracking-[0.16em] hover:brightness-110 transition-all rounded-none cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Jugar
        </button>
      </div>
    </article>
  );
}
