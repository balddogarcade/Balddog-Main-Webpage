"use client";

import * as React from "react";
import Image from "next/image";
import { TrackedLink } from "@/components/tracked-link";
import { Download, Clock, Gamepad2, Flame, Trophy, Play, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CalculatorReadout } from "@/components/ui/calculator-readout";
import { MostPlayedCard } from "@/components/rankings/most-played-card";
import {
  type ArcadeGameStat,
  formatPlayDuration,
} from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface GameRankingsProps {
  topDownloaded: ArcadeGameStat[];
  topPlayed: ArcadeGameStat[];
}

function PlayActionButton({ slug, title }: { slug: string; title: string }) {
  const { locale, t } = useTranslation();
  return (
    <TrackedLink
      href={localizePath(`/games/${encodeURIComponent(slug)}`, locale)}
      source="home_game_rankings_play"
      label={title}
      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-none bg-arcade-magenta px-2.5 text-[11px] font-mono font-bold text-pure-white hover:opacity-90 transition-opacity"
    >
      <Play className="h-3 w-3 fill-current" />
      {t.rankings.homePlay}
    </TrackedLink>
  );
}

function GamePosterCard({
  game,
  rank,
  mode,
  maxSeconds,
}: {
  game: ArcadeGameStat;
  rank: number;
  mode: "downloads" | "playtime";
  maxSeconds: number;
}) {
  const { locale, t } = useTranslation();
  const isFirst = rank === 1;
  const progressPct =
    mode === "playtime" && maxSeconds > 0
      ? Math.max(8, Math.round((game.total_play_seconds / maxSeconds) * 100))
      : 0;

  return (
    <div className="group flex flex-col rounded-none border border-charcoal bg-carbon/90 overflow-hidden hover:border-steel hover:-translate-y-1 transition-all duration-300">
      {/* Poster 3:4 */}
      <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden">
        <Image
          src={`/images/covers/${game.slug}.webp`}
          alt={`${game.title} (${game.system})`}
          fill
          unoptimized
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 18vw"
        />

        {/* Rank & Players/Mode Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1">
          <span
            className={`inline-flex items-center justify-center rounded-none px-2.5 py-1 font-mono text-xs font-bold backdrop-blur-md border ${
              isFirst
                ? mode === "downloads"
                  ? "bg-arcade-magenta/90 text-pure-white border-arcade-magenta"
                  : "bg-arcade-amber/90 text-pure-black border-arcade-amber"
                : "bg-obsidian/85 text-pure-white border-charcoal"
            }`}
          >
            #{rank}
          </span>
          <span className="inline-flex items-center gap-1 rounded-none bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white backdrop-blur-md">
            <Gamepad2 className="h-3 w-3 shrink-0" aria-hidden="true" />
            {game.max_players}P
          </span>
          {game.is_coop && (
            <span className="inline-flex items-center rounded-none bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white backdrop-blur-md">
              Co-op
            </span>
          )}
        </div>

        {/* System Badge */}
        <div className="absolute top-2.5 right-2.5">
          <Badge variant="mono" className="bg-obsidian/85 backdrop-blur-md text-[10px]">
            {game.system}
          </Badge>
        </div>
      </div>

      {/* Metadata Footer */}
      <div className="p-3.5 flex flex-col justify-between flex-1 space-y-2.5">
        <div>
          <TrackedLink
            href={localizePath(`/games/${encodeURIComponent(game.slug)}`, locale)}
            source="home_game_rankings"
            label={game.title}
            className="font-display text-sm font-bold text-pure-white hover:text-arcade-magenta transition-colors line-clamp-1 block"
          >
            {game.title}
          </TrackedLink>
        </div>

        {mode === "downloads" ? (
          <div className="pt-2 border-t border-charcoal/70 flex items-center justify-between gap-2 text-xs font-mono">
            <CalculatorReadout
              value={game.download_count}
              icon={<Download className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
              ariaLabel={`${t.rankings.homeDownloadsAria}: ${Math.max(0, Math.floor(game.download_count)).toLocaleString(locale === "en" ? "en-US" : "es-ES", { useGrouping: "always" })}`}
            />
            <PlayActionButton slug={game.slug} title={game.title} />
          </div>
        ) : (
          <div className="pt-2 border-t border-charcoal/70 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-mono">
              <CalculatorReadout
                value={formatPlayDuration(game.total_play_seconds)}
                icon={<Clock className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
                ariaLabel={`${t.rankings.homePlaytimeAria}: ${formatPlayDuration(game.total_play_seconds)}`}
              />
              <PlayActionButton slug={game.slug} title={game.title} />
            </div>
            <div className="h-1 w-full rounded-none bg-graphite overflow-hidden">
              <div
                className="h-full rounded-none bg-gradient-to-r from-arcade-amber to-arcade-magenta"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function GameRankings({ topDownloaded, topPlayed }: GameRankingsProps) {
  const { locale, t } = useTranslation();
  if (topDownloaded.length === 0 && topPlayed.length === 0) {
    return null;
  }

  const maxPlayedSeconds =
    topPlayed.length > 0 ? Math.max(...topPlayed.map((g) => g.total_play_seconds)) : 0;

  return (
    <>
      {/* Top 12 Más Descargados */}
      {topDownloaded.length > 0 && (
        <section
          id="top-downloads"
          className="py-16 lg:py-24 border-b border-charcoal/60 bg-obsidian relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: "url('/images/bg_favoritos.webp')" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/65 via-obsidian/45 to-obsidian/75"
          />
          <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <Badge variant="mono" className="border-steel text-silver-gray px-3 py-1">
                  <Flame className="h-3 w-3 mr-1.5 text-arcade-magenta" />
                  <span>{t.rankings.homeTopDownloaded.toUpperCase()}</span>
                </Badge>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-pure-white">
                  {locale === "en" ? "Community favorites." : "Los favoritos de la comunidad."}
                </h2>
              </div>
              <TrackedLink
                href={localizePath("/games/?sort=downloads", locale)}
                source="home_top_downloads"
                label={t.rankings.homeViewMoreDownloaded}
              >
                <Button variant="secondary" size="sm" className="gap-2 font-mono text-xs uppercase tracking-wider">
                  <span>{t.rankings.homeViewMoreDownloaded}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </TrackedLink>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-5">
              {topDownloaded.slice(0, 12).map((game, idx) => (
                <GamePosterCard
                  key={game.slug}
                  game={game}
                  rank={idx + 1}
                  mode="downloads"
                  maxSeconds={0}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Top 12 Más Jugados por Tiempo */}
      {topPlayed.length > 0 && (
        <section
          id="most-played"
          className="py-16 lg:py-24 border-b border-charcoal/60 bg-carbon/25 relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-35"
            style={{ backgroundImage: "url('/images/bg_dondesequema.webp')" }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-obsidian/65 via-obsidian/45 to-obsidian/75"
          />
          <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div className="space-y-2">
                <Badge variant="mono" className="border-steel text-silver-gray px-3 py-1">
                  <Trophy className="h-3 w-3 mr-1.5 text-arcade-amber" />
                  <span>{t.rankings.homeTopPlayed.toUpperCase()}</span>
                </Badge>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-pure-white">
                  {locale === "en" ? "Where the most playtime is logged." : "Donde se acumulan más horas de juego."}
                </h2>
              </div>
              <TrackedLink
                href={localizePath("/games/?sort=playtime", locale)}
                source="home_most_played"
                label={t.rankings.homeViewMorePlayed}
              >
                <Button variant="secondary" size="sm" className="gap-2 font-mono text-xs uppercase tracking-wider">
                  <span>{t.rankings.homeViewMorePlayed}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </TrackedLink>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {topPlayed.slice(0, 12).map((game, idx) => (
                <MostPlayedCard
                  key={game.slug}
                  game={game}
                  rank={idx + 1}
                  maxSeconds={maxPlayedSeconds}
                />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
