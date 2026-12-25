"use client";

import * as React from "react";
import { TrackedLink } from "@/components/tracked-link";
import { Flame, Trophy, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MostDownloadedCard } from "@/components/rankings/most-downloaded-card";
import { MostPlayedCard } from "@/components/rankings/most-played-card";
import type { ArcadeGameStat } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface GameRankingsProps {
  topDownloaded: ArcadeGameStat[];
  topPlayed: ArcadeGameStat[];
}

export function GameRankings({ topDownloaded, topPlayed }: GameRankingsProps) {
  const { locale, t } = useTranslation();
  if (topDownloaded.length === 0 && topPlayed.length === 0) {
    return null;
  }

  const maxDownloadedCount =
    topDownloaded.length > 0
      ? Math.max(...topDownloaded.map((g) => g.download_count))
      : 0;
  const maxPlayedSeconds =
    topPlayed.length > 0
      ? Math.max(...topPlayed.map((g) => g.total_play_seconds))
      : 0;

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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {topDownloaded.slice(0, 12).map((game, idx) => (
                <MostDownloadedCard
                  key={game.slug}
                  game={game}
                  rank={idx + 1}
                  maxDownloads={maxDownloadedCount}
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
