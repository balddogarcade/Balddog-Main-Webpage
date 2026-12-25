"use client";

import * as React from "react";
import { Download, Flame, Gamepad2, Play } from "lucide-react";
import { GameImage } from "@/components/games/game-image";
import type { ArcadeGameStat } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";

export type MostDownloadedVariant = "bar" | "clean";

export interface StructuredMostDownloadedCardProps {
  game: ArcadeGameStat;
  rank: number;
  maxDownloads: number;
  variant?: MostDownloadedVariant;
}

function getSystemAccentText(system?: string | null): string {
  const s = (system || "").toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

function getRankAccent(rank: number): {
  text: string;
  icon: string;
} {
  if (rank === 1) {
    return { text: "text-arcade-magenta", icon: "text-arcade-magenta" };
  }
  if (rank === 2) {
    return { text: "text-pure-white", icon: "text-pure-white" };
  }
  if (rank === 3) {
    return { text: "text-silver-gray", icon: "text-silver-gray" };
  }
  return { text: "text-muted-gray", icon: "text-muted-gray" };
}

/**
 * Nuevo primitivo para Top 12 Más Descargados siguiendo la arquitectura flush
 * de ReplayCard y MostPlayedCard:
 * - Cabecera: icon.webp (izq) | Título + SISTEMA | NP (centro) | Flame + #rank (der).
 * - Centro: ingame.webp limpia (16:9, sin badges flotantes).
 * - Panel inferior flush: portada sobresaliente (izq) | descargas (V1 bar h-6 o V2 clean) + JUGAR (der).
 */
export function StructuredMostDownloadedCard({
  game,
  rank,
  maxDownloads,
  variant = "bar",
}: StructuredMostDownloadedCardProps) {
  const { locale, t } = useTranslation();
  const [iconFailed, setIconFailed] = React.useState(false);
  const [ingameFailed, setIngameFailed] = React.useState(false);

  const coverSrc = `/images/covers/${game.slug}.webp`;
  const ingameSrc = `/images/games/${game.slug}/ingame.webp`;
  const iconSrc = `/images/games/${game.slug}/icon.webp`;

  const numberLocale = locale === "en" ? "en-US" : "es-ES";
  const formattedDownloads = Math.max(0, Math.floor(game.download_count)).toLocaleString(
    numberLocale,
    { useGrouping: "always" }
  );
  const rawPct =
    maxDownloads > 0
      ? Math.round((Math.max(0, game.download_count) / maxDownloads) * 100)
      : 0;
  const clampedPct = Math.min(100, Math.max(0, rawPct));
  const visualPct = game.download_count > 0 ? Math.max(6, clampedPct) : 0;

  const rankAccent = getRankAccent(rank);
  const playersMeta = `${game.max_players}P${game.is_coop ? " Co-op" : ""}`;

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden">
      {/* Cabecera flush: Icono juego (izq) | Título + metadata | Flame + posición (der) */}
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-11 2xl:w-12 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {iconFailed ? (
            <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={iconSrc}
              alt=""
              onError={() => setIconFailed(true)}
              className="h-7 w-7 object-contain [image-rendering:pixelated]"
            />
          )}
        </div>

        <div className="flex-1 min-w-0 px-2.5 2xl:px-3 py-2 flex flex-col justify-center">
          <h3 className="font-display text-sm font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors">
            {game.title}
          </h3>
          <p className="font-mono text-[10px] text-muted-gray tabular-nums truncate mt-0.5">
            <span className={cn("font-bold uppercase", getSystemAccentText(game.system))}>
              {game.system}
            </span>
            <span className="mx-1.5 text-charcoal">|</span>
            <span>{playersMeta}</span>
          </p>
        </div>

        <div
          aria-label={`#${rank}`}
          className="shrink-0 px-2.5 2xl:px-3 border-l border-charcoal bg-obsidian flex items-center justify-center gap-1 font-mono tabular-nums"
        >
          <Flame
            className={cn("h-3.5 w-3.5 shrink-0", rankAccent.icon)}
            aria-hidden="true"
          />
          <span className={cn("text-xs 2xl:text-sm font-bold", rankAccent.text)}>
            #{rank}
          </span>
        </div>
      </header>

      {/* Captura in-game limpia (16:9) */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        {ingameFailed ? (
          <GameImage
            src={coverSrc}
            alt={`${game.title} — ${game.system}`}
            containerClassName="relative h-full w-full bg-obsidian"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ingameSrc}
            alt={`${game.title} gameplay`}
            loading="lazy"
            onError={() => setIngameFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>

      {/* Panel inferior flush: Portada sobresaliente | Métrica + JUGAR */}
      <div className="flex flex-1 items-stretch bg-carbon">
        <div className="relative z-20 -mt-12 w-[74px] 2xl:w-[82px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden">
          <GameImage
            src={coverSrc}
            alt={game.title}
            containerClassName="relative h-full w-full min-h-[108px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
          {variant === "bar" ? (
            <>
              {/* Descargas protagonistas + porcentaje al mismo tamaño exacto */}
              <div className="flex-1 px-2.5 2xl:px-3 py-2.5 bg-obsidian/70 flex items-center justify-between gap-2 font-mono tabular-nums">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Download
                    className="h-4 w-4 2xl:h-5 2xl:w-5 shrink-0 text-arcade-amber"
                    aria-hidden="true"
                  />
                  <span className="text-base xl:text-[17px] 2xl:text-xl font-bold leading-none text-pure-white truncate">
                    {formattedDownloads}
                  </span>
                </div>
                <span className="text-base xl:text-[17px] 2xl:text-xl font-bold leading-none text-silver-gray shrink-0">
                  {clampedPct}%
                </span>
              </div>

              {/* Barra de progreso ampliada h-6 */}
              <div
                role="progressbar"
                aria-valuenow={clampedPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${t.rankings.homeDownloadsAria}: ${clampedPct}%`}
                className="relative h-6 w-full bg-pure-black border-y border-charcoal overflow-hidden shrink-0"
              >
                <div
                  className="h-full bg-gradient-to-r from-arcade-amber to-arcade-magenta transition-[width] duration-500"
                  style={{ width: `${visualPct}%` }}
                />
              </div>
            </>
          ) : (
            <div className="flex-1 px-3 py-3 bg-obsidian/70 border-b border-charcoal flex items-center justify-between gap-2 font-mono tabular-nums">
              <div className="flex items-center gap-2 min-w-0">
                <Download
                  className="h-5 w-5 shrink-0 text-arcade-amber"
                  aria-hidden="true"
                />
                <span className="text-xl 2xl:text-2xl font-bold leading-none text-pure-white truncate">
                  {formattedDownloads}
                </span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-muted-gray shrink-0">
                {locale === "en" ? "DL" : "DESC."}
              </span>
            </div>
          )}

          {/* CTA flush pegado al borde inferior */}
          <button
            type="button"
            className="h-10 w-full shrink-0 inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:brightness-110 active:scale-[0.99] font-display text-[11px] font-bold uppercase tracking-[0.16em] text-pure-white transition-all rounded-none cursor-pointer"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{t.rankings.homePlay}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
