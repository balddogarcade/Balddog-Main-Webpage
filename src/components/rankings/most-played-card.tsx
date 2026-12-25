"use client";

import * as React from "react";
import { Clock, Gamepad2, Play, Trophy } from "lucide-react";
import { TrackedLink } from "@/components/tracked-link";
import { GameImage } from "@/components/games/game-image";
import { type ArcadeGameStat, formatPlayDuration } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { cn } from "@/lib/utils";

interface MostPlayedCardProps {
  game: ArcadeGameStat;
  rank: number;
  maxSeconds: number;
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
  trophy: string;
} {
  if (rank === 1) {
    return { text: "text-arcade-amber", trophy: "text-arcade-amber" };
  }
  if (rank === 2) {
    return { text: "text-pure-white", trophy: "text-pure-white" };
  }
  if (rank === 3) {
    return { text: "text-silver-gray", trophy: "text-silver-gray" };
  }
  return { text: "text-muted-gray", trophy: "text-muted-gray" };
}

export function MostPlayedCard({
  game,
  rank,
  maxSeconds,
}: MostPlayedCardProps) {
  const { locale, t } = useTranslation();
  const [iconFailed, setIconFailed] = React.useState(false);
  const [ingameFailed, setIngameFailed] = React.useState(false);

  const gameHref = localizePath(`/games/${encodeURIComponent(game.slug)}`, locale);
  const coverSrc = `/images/covers/${game.slug}.webp`;
  const ingameSrc = `/images/games/${game.slug}/ingame.webp`;
  const iconSrc = `/images/games/${game.slug}/icon.webp`;

  const rawPct =
    maxSeconds > 0
      ? Math.round((Math.max(0, game.total_play_seconds) / maxSeconds) * 100)
      : 0;
  const clampedPct = Math.min(100, Math.max(0, rawPct));
  const visualPct = game.total_play_seconds > 0 ? Math.max(6, clampedPct) : 0;

  const rankAccent = getRankAccent(rank);
  const durationLabel = formatPlayDuration(game.total_play_seconds);
  const playersMeta = `${game.max_players}P${game.is_coop ? " Co-op" : ""}`;

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-amber transition-colors overflow-hidden">
      {/* Cabecera flush: Icono juego (izq) | Título + metadata | Trofeo + posición (der) */}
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
          <TrackedLink
            href={gameHref}
            source="home_game_rankings"
            label={game.title}
            className="font-display text-sm font-bold leading-snug text-pure-white truncate group-hover:text-arcade-amber transition-colors block"
          >
            {game.title}
          </TrackedLink>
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
          <Trophy
            className={cn("h-3.5 w-3.5 shrink-0", rankAccent.trophy)}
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

      {/* Panel inferior flush: Portada sobresaliente | Tiempo + % | Barra h-3 | JUGAR */}
      <div className="flex flex-1 items-stretch bg-carbon">
        <TrackedLink
          href={gameHref}
          source="home_game_rankings"
          label={game.title}
          aria-label={game.title}
          className="relative z-20 -mt-12 w-[74px] 2xl:w-[82px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden block"
        >
          <GameImage
            src={coverSrc}
            alt={game.title}
            containerClassName="relative h-full w-full min-h-[108px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </TrackedLink>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Tiempo protagonista + porcentaje al mismo tamaño exacto */}
          <div className="flex-1 px-2.5 2xl:px-3 py-2.5 bg-obsidian/70 flex items-center justify-between gap-2 font-mono tabular-nums">
            <div className="flex items-center gap-1.5 min-w-0">
              <Clock
                className="h-4 w-4 2xl:h-5 2xl:w-5 shrink-0 text-arcade-amber"
                aria-hidden="true"
              />
              <span className="text-base xl:text-[17px] 2xl:text-xl font-bold leading-none text-pure-white truncate">
                {durationLabel}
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
            aria-label={`${t.rankings.homePlaytimeAria}: ${clampedPct}%`}
            className="relative h-6 w-full bg-pure-black border-y border-charcoal overflow-hidden shrink-0"
          >
            <div
              className="h-full bg-gradient-to-r from-arcade-amber to-arcade-magenta transition-[width] duration-500"
              style={{ width: `${visualPct}%` }}
            />
          </div>

          {/* CTA flush pegado al borde inferior */}
          <TrackedLink
            href={gameHref}
            source="home_game_rankings_play"
            label={game.title}
            className="h-10 w-full shrink-0 inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:brightness-110 active:scale-[0.99] font-display text-[11px] font-bold uppercase tracking-[0.16em] text-pure-white transition-all rounded-none"
          >
            <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            <span>{t.rankings.homePlay}</span>
          </TrackedLink>
        </div>
      </div>
    </article>
  );
}
