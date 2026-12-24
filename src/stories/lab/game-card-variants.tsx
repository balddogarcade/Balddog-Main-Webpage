"use client";

import * as React from "react";
import {
  Clock,
  Coins,
  Download,
  Gamepad2,
  HardDrive,
  Play,
  Share2,
  ShieldCheck,
} from "lucide-react";
import type { PublicGame } from "@/types/game";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { GameImage } from "@/components/games/game-image";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { CalculatorReadout } from "@/components/ui/calculator-readout";

function formatCompactDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "—";
}

function formatSizeMb(sizeBytes: number | null): string | null {
  if (!sizeBytes || sizeBytes <= 0) return null;
  return `${Math.max(1, Math.round(sizeBytes / (1024 * 1024)))}MB`;
}

function formatCompactNumber(value: number): string {
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(value);
}

interface LabGameCardProps {
  game: PublicGame;
  rank?: number;
  imageFit?: "cover" | "contain";
}

/**
 * Variante A — Poster Limpio + Zócalo Técnico
 * Solo 1 badge mínimo en la portada. Todo el ruido de metadatos baja a un
 * riel inferior estructurado con bordes hairline y botón invertido en hover.
 */
export function EditorialRailCard({
  game,
  rank,
  imageFit = "cover",
}: LabGameCardProps) {
  const imageSrc =
    game.cover_url || game.url_image_title || game.url_icon || game.url_image_ingame;
  const sizeMb = formatSizeMb(game.size_bytes);
  const isFirst = rank === 1;

  return (
    <article className="group flex flex-col rounded-none border border-charcoal bg-carbon hover:border-pure-white/70 transition-colors overflow-hidden">
      <div
        className={`relative aspect-[3/4] w-full bg-obsidian overflow-hidden border-b border-charcoal ${
          imageFit === "contain" ? "p-2" : ""
        }`}
      >
        <GameImage
          src={imageSrc}
          alt={`${game.title} — ${game.system}`}
          loading="lazy"
          className={`h-full w-full ${
            imageFit === "contain" ? "object-contain" : "object-cover object-center"
          } transition-transform duration-300 group-hover:scale-[1.03]`}
        />

        {/* Único badge sobre la imagen */}
        <div className="absolute top-0 left-0">
          {rank !== undefined ? (
            <span
              className={`inline-flex items-center px-2.5 py-1 font-mono text-[11px] font-bold tracking-wider rounded-none ${
                isFirst
                  ? "bg-arcade-magenta text-pure-white"
                  : "bg-obsidian/90 text-pure-white border-r border-b border-charcoal"
              }`}
            >
              #{rank}
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-1 bg-obsidian/90 border-r border-b border-charcoal font-mono text-[10px] font-bold uppercase tracking-widest text-silver-gray rounded-none">
              {game.system}
            </span>
          )}
        </div>
      </div>

      {/* Zócalo técnico */}
      <div className="flex flex-1 flex-col justify-between">
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-muted-gray">
            <span className="truncate">{rank !== undefined ? game.system : game.year || game.genre}</span>
            <span className="shrink-0 text-silver-gray">
              {game.nplayers || `${game.max_players}P`}
              {game.is_coop ? " · CO-OP" : ""}
            </span>
          </div>

          <h3 className="font-display text-sm font-bold leading-snug text-pure-white group-hover:text-arcade-magenta transition-colors line-clamp-2 min-h-[2.5rem]">
            {game.title}
          </h3>
        </div>

        <div className="border-t border-charcoal grid grid-cols-3 divide-x divide-charcoal bg-obsidian/70 text-[10px] font-mono text-silver-gray">
          <span className="flex items-center justify-center gap-1 py-1.5" title="Descargas">
            <Download className="h-3 w-3 text-arcade-amber shrink-0" />
            {formatCompactNumber(game.download_count)}
          </span>
          <span className="flex items-center justify-center gap-1 py-1.5" title="Tamaño ROM">
            <HardDrive className="h-3 w-3 text-muted-gray shrink-0" />
            {sizeMb ?? "—"}
          </span>
          <span className="flex items-center justify-center gap-1 py-1.5" title="Tiempo jugado">
            <Clock className="h-3 w-3 text-muted-gray shrink-0" />
            {formatCompactDuration(game.total_play_seconds)}
          </span>
        </div>

        <button
          type="button"
          className="flex h-9 w-full items-center justify-center gap-1.5 border-t border-charcoal bg-graphite text-[11px] font-display font-bold uppercase tracking-[0.14em] text-pure-white group-hover:bg-pure-white group-hover:text-pure-black transition-colors rounded-none cursor-pointer"
        >
          <Play className="h-3 w-3 fill-current" />
          Jugar
        </button>
      </div>
    </article>
  );
}

/**
 * Variante B — Ficha Brutalista con Header Externo
 * Cero elementos flotantes sobre la portada. Cabezal técnico arriba de la
 * imagen, arte 100% limpio y readout tipo calculadora abajo.
 */
export function BrutalistHeaderCard({
  game,
  rank,
  imageFit = "cover",
}: LabGameCardProps) {
  const imageSrc =
    game.cover_url || game.url_image_title || game.url_icon || game.url_image_ingame;
  const isFirst = rank === 1;

  return (
    <article
      className={`group flex flex-col rounded-none border bg-carbon transition-colors overflow-hidden ${
        isFirst
          ? "border-arcade-magenta"
          : "border-charcoal hover:border-steel"
      }`}
    >
      {/* Header externo: cero badges sobre el arte */}
      <header
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-b font-mono text-[10px] font-bold uppercase tracking-wider ${
          isFirst
            ? "bg-arcade-magenta text-pure-white border-arcade-magenta"
            : "bg-obsidian text-silver-gray border-charcoal"
        }`}
      >
        <span className="inline-flex items-center gap-1.5 truncate">
          {rank !== undefined && <span className="text-pure-white">#{rank}</span>}
          <span>{game.system}</span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0">
          <Gamepad2 className="h-3 w-3" />
          {game.nplayers || `${game.max_players}P`}
          {game.is_coop && !isFirst ? (
            <span className="text-arcade-amber ml-0.5">CO-OP</span>
          ) : null}
        </span>
      </header>

      {/* Portada 100% despejada */}
      <div
        className={`relative aspect-[3/4] w-full bg-pure-black overflow-hidden border-b border-charcoal ${
          imageFit === "contain" ? "p-2" : ""
        }`}
      >
        <GameImage
          src={imageSrc}
          alt={`${game.title} — ${game.system}`}
          loading="lazy"
          className={`h-full w-full ${
            imageFit === "contain" ? "object-contain" : "object-cover object-center"
          } transition-transform duration-300 group-hover:scale-[1.03]`}
        />
      </div>

      {/* Pie brutalista */}
      <div className="p-3 flex flex-1 flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold leading-snug text-pure-white line-clamp-2 min-h-[2.5rem] group-hover:text-arcade-magenta transition-colors">
            {game.title}
          </h3>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-gray truncate">
            {game.manufacturer || "ARCADE"} {game.year ? `· ${game.year}` : ""}
          </p>
        </div>

        <div className="flex items-center gap-1.5 pt-2 border-t border-charcoal">
          <CalculatorReadout
            value={game.download_count}
            icon={<Download className="h-3.5 w-3.5 shrink-0 text-arcade-amber" aria-hidden="true" />}
            ariaLabel={`Descargas: ${game.download_count}`}
          />
          <button
            type="button"
            className="inline-flex h-8 shrink-0 items-center gap-1 px-3 bg-arcade-magenta text-pure-white font-display font-bold text-[11px] uppercase tracking-wider hover:brightness-110 transition-all rounded-none cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            Play
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Variante C — Poster Cinematográfico Denso
 * Pensada para grillas de 5–6 columnas: degradado inferior controlado,
 * título integrado sobre el borde oscuro y acción compacta.
 */
export function DenseScrimCard({
  game,
  rank,
  imageFit = "cover",
}: LabGameCardProps) {
  const imageSrc =
    game.cover_url || game.url_image_title || game.url_icon || game.url_image_ingame;
  const isFirst = rank === 1;

  return (
    <article className="group relative flex flex-col rounded-none border border-charcoal bg-obsidian hover:border-arcade-magenta transition-colors overflow-hidden">
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <GameImage
          src={imageSrc}
          alt={`${game.title} — ${game.system}`}
          loading="lazy"
          className={`h-full w-full ${
            imageFit === "contain" ? "object-contain p-2" : "object-cover object-center"
          } transition-transform duration-500 group-hover:scale-105`}
        />

        {/* Scrim oscuro editorial inferior */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-obsidian via-obsidian/80 to-transparent"
        />

        {/* Etiqueta mínima superior */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2">
          {rank !== undefined ? (
            <span
              className={`px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider rounded-none ${
                isFirst
                  ? "bg-arcade-amber text-pure-black"
                  : "bg-obsidian/85 border border-steel/80 text-pure-white"
              }`}
            >
              #{rank}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 bg-obsidian/85 border border-charcoal font-mono text-[9px] font-bold uppercase tracking-widest text-silver-gray">
              {game.system}
            </span>
          )}
          <span className="px-1.5 py-0.5 bg-obsidian/85 border border-charcoal font-mono text-[9px] font-bold text-pure-white">
            {game.nplayers || `${game.max_players}P`}
          </span>
        </div>

        {/* Contenido anclado al fondo sobre el scrim */}
        <div className="absolute inset-x-0 bottom-0 p-3 space-y-2">
          <h3 className="font-display text-sm font-bold leading-tight text-pure-white line-clamp-2 drop-shadow-sm">
            {game.title}
          </h3>

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-pure-white/15">
            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-arcade-amber">
              <Download className="h-3 w-3 shrink-0" />
              {formatCompactNumber(game.download_count)}
            </span>
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 px-2.5 bg-pure-white text-pure-black group-hover:bg-arcade-magenta group-hover:text-pure-white font-display font-bold text-[10px] uppercase tracking-wider transition-colors rounded-none cursor-pointer"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              Jugar
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

interface LabReplayCardProps {
  item: LatestReplayItem;
}

/**
 * Variante A — Replay Card Editorial Brutalista
 */
export function EditorialReplayCard({ item }: LabReplayCardProps) {
  const isVerified = item.verification_status === "verified";
  return (
    <article className="group flex flex-col rounded-none border border-charcoal bg-carbon hover:border-pure-white/70 transition-colors overflow-hidden">
      <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden border-b border-charcoal">
        <GameImage
          src={item.cover_url}
          alt={item.game_title}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute top-0 left-0">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-pure-white text-pure-black font-mono text-[10px] font-bold uppercase tracking-wider rounded-none">
              <ShieldCheck className="h-3 w-3" />
              VERIFICADO
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-arcade-amber text-pure-black font-mono text-[10px] font-bold uppercase tracking-wider rounded-none">
              1CC
            </span>
          )}
        </div>
      </div>

      <div className="p-3 flex flex-1 flex-col justify-between gap-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-muted-gray uppercase tracking-wider">
            <span>{item.system}</span>
          </div>
          <h3 className="font-display text-sm font-bold text-pure-white line-clamp-1 group-hover:text-arcade-magenta transition-colors">
            {item.game_title}
          </h3>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-silver-gray">
            <DiceBearAvatar
              seed={item.avatar_seed}
              fallbackSeed={item.username}
              size={16}
              alt={item.username}
            />
            <UsernameWithBadge
              username={item.username}
              isSupporter={item.is_supporter}
              globalPoints={item.global_points}
              interactiveCrown={false}
            />
          </div>
        </div>

        <div className="pt-2 border-t border-charcoal flex items-center gap-1.5">
          <CalculatorReadout
            value={item.score}
            icon={<Coins className="h-3.5 w-3.5 shrink-0 text-arcade-amber" aria-hidden="true" />}
            ariaLabel={`Puntaje: ${item.score}`}
          />
          <button
            type="button"
            aria-label="Compartir replay"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center border border-charcoal bg-obsidian text-silver-gray hover:border-pure-white hover:text-pure-white transition-colors rounded-none cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            className="inline-flex h-8 shrink-0 items-center gap-1 px-2.5 bg-arcade-magenta text-pure-white font-display font-bold text-[11px] uppercase tracking-wider hover:brightness-110 transition-all rounded-none cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            Ver
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Variante B — Replay Card con Header Externo
 */
export function BrutalistHeaderReplayCard({ item }: LabReplayCardProps) {
  const isVerified = item.verification_status === "verified";
  return (
    <article
      className={`group flex flex-col rounded-none border bg-carbon overflow-hidden transition-colors ${
        isVerified ? "border-steel hover:border-pure-white" : "border-charcoal hover:border-arcade-amber"
      }`}
    >
      <header
        className={`flex items-center justify-between px-2.5 py-1.5 border-b font-mono text-[10px] font-bold uppercase tracking-wider ${
          isVerified
            ? "bg-obsidian text-pure-white border-charcoal"
            : "bg-arcade-amber/15 text-arcade-amber border-arcade-amber/40"
        }`}
      >
        <span className="inline-flex items-center gap-1">
          {isVerified ? <ShieldCheck className="h-3 w-3 text-arcade-magenta" /> : null}
          {isVerified ? "RAM OK" : "1CC PEND."}
        </span>
        <span className="text-muted-gray">{item.system}</span>
      </header>

      <div className="relative aspect-[3/4] w-full bg-pure-black overflow-hidden border-b border-charcoal">
        <GameImage
          src={item.cover_url}
          alt={item.game_title}
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>

      <div className="p-3 flex flex-1 flex-col justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-pure-white line-clamp-1">
          {item.game_title}
        </h3>
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-silver-gray">
          <DiceBearAvatar
            seed={item.avatar_seed}
            fallbackSeed={item.username}
            size={16}
            alt={item.username}
          />
          <UsernameWithBadge
            username={item.username}
            isSupporter={item.is_supporter}
            globalPoints={item.global_points}
            interactiveCrown={false}
          />
        </div>
        <CalculatorReadout
          value={item.score}
          icon={<Coins className="h-3.5 w-3.5 shrink-0 text-arcade-amber" aria-hidden="true" />}
          ariaLabel={`Puntaje: ${item.score}`}
        />
        <div className="grid grid-cols-[1fr_auto] gap-1.5 pt-1">
          <button
            type="button"
            className="inline-flex h-8 items-center justify-center gap-1 bg-pure-white text-pure-black group-hover:bg-arcade-magenta group-hover:text-pure-white font-display font-bold text-[11px] uppercase tracking-wider transition-colors rounded-none cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" />
            Ver replay
          </button>
          <button
            type="button"
            aria-label="Compartir replay"
            className="inline-flex h-8 w-8 items-center justify-center border border-charcoal bg-obsidian text-silver-gray hover:border-pure-white hover:text-pure-white transition-colors rounded-none cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}

/**
 * Variante C — Replay Card Cinematográfica Densa
 */
export function DenseScrimReplayCard({ item }: LabReplayCardProps) {
  const isVerified = item.verification_status === "verified";
  return (
    <article className="group relative flex flex-col rounded-none border border-charcoal bg-obsidian hover:border-arcade-magenta transition-colors overflow-hidden">
      <div className="relative aspect-[3/4] w-full overflow-hidden">
        <GameImage
          src={item.cover_url}
          alt={item.game_title}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-obsidian via-obsidian/85 to-transparent"
        />
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
          <span
            className={`px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider ${
              isVerified ? "bg-pure-white text-pure-black" : "bg-arcade-amber text-pure-black"
            }`}
          >
            {isVerified ? "VERIFICADO" : "1CC"}
          </span>
          <span className="px-1.5 py-0.5 bg-obsidian/85 border border-charcoal font-mono text-[9px] font-bold text-silver-gray">
            {item.system}
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3 space-y-1.5">
          <h3 className="font-display text-sm font-bold text-pure-white line-clamp-1">
            {item.game_title}
          </h3>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-silver-gray">
            <DiceBearAvatar
              seed={item.avatar_seed}
              fallbackSeed={item.username}
              size={14}
              alt={item.username}
            />
            <span className="truncate">{item.username}</span>
            {item.is_supporter ? <span aria-hidden="true">👑</span> : null}
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-pure-white/15">
            <span className="font-mono text-xs font-bold tabular-nums text-arcade-amber">
              {item.score.toLocaleString("es-ES", { useGrouping: "always" })}
            </span>
            <button
              type="button"
              className="inline-flex h-7 items-center gap-1 px-2.5 bg-pure-white text-pure-black group-hover:bg-arcade-magenta group-hover:text-pure-white font-display font-bold text-[10px] uppercase tracking-wider transition-colors rounded-none cursor-pointer"
            >
              <Play className="h-2.5 w-2.5 fill-current" />
              Ver
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
