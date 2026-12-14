import * as React from "react";
import Image from "next/image";
import { Gamepad2, Loader2, Trophy } from "lucide-react";
import { AndroidIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { TrackedLink } from "@/components/tracked-link";
import {
  type ArcadeSummaryStats,
  formatCompactNumber,
  estimateCoinsSavedUsd,
} from "@/lib/arcade-stats";

interface HeroProps {
  stats?: ArcadeSummaryStats | null;
  isLoadingStats?: boolean;
}

const EMPTY_SUMMARY_STATS: ArcadeSummaryStats = {
  total_users: 0,
  active_countries: 0,
  total_play_seconds: 0,
  total_sessions: 0,
  total_downloads: 0,
  total_games: 0,
  total_1cc_records: 0,
  verified_replays: 0,
};

export function Hero({ stats, isLoadingStats = false }: HeroProps) {
  const resolvedStats = !isLoadingStats && stats ? stats : EMPTY_SUMMARY_STATS;

  const avgSessionSeconds =
    resolvedStats.total_sessions > 0
      ? Math.round(resolvedStats.total_play_seconds / resolvedStats.total_sessions)
      : 0;

  const crtDays = (resolvedStats.total_play_seconds / 86400).toFixed(1);

  const communityMetrics = [
    {
      label: "Jugadores",
      numericValue: resolvedStats.total_users,
      format: "compact" as const,
      detail: `Activos en ${formatCompactNumber(Math.max(1, resolvedStats.active_countries))} ${
        resolvedStats.active_countries === 1 ? "país" : "países"
      }`,
      accent: "text-pure-white",
    },
    {
      label: "Tiempo en CRT",
      numericValue: resolvedStats.total_play_seconds,
      format: "duration" as const,
      detail: `${crtDays} días continuos de juego`,
      accent: "text-arcade-amber",
    },
    {
      label: "Partidas / Fichas",
      numericValue: resolvedStats.total_sessions,
      format: "compact" as const,
      detail: `~$${estimateCoinsSavedUsd(resolvedStats.total_sessions)} USD ahorrados`,
      accent: "text-pure-white",
    },
    {
      label: "Descargas",
      numericValue: resolvedStats.total_downloads,
      format: "compact" as const,
      detail: `${formatCompactNumber(resolvedStats.total_games)} juegos en catálogo`,
      accent: "text-arcade-magenta",
    },
    {
      label: "Récords 1CC",
      numericValue: resolvedStats.total_1cc_records,
      format: "compact" as const,
      detail: `${formatCompactNumber(resolvedStats.verified_replays)} replays verificados`,
      accent: "text-arcade-amber",
    },
    {
      label: "Promedio / Partida",
      numericValue: avgSessionSeconds,
      format: "duration" as const,
      detail: "Telemetría real en vivo",
      accent: "text-pure-white",
    },
  ];

  return (
    <section className="relative overflow-hidden -mt-16 min-h-[90svh] lg:min-h-[calc(100svh+80px)] flex items-center pt-24 pb-14 lg:pt-32 lg:pb-20 border-b border-charcoal/60 bg-obsidian">
      {/* Shared Full-Bleed Background Artwork (covers transparent Navbar + Hero) */}
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 z-0">
        <Image
          src="/images/hero_web_bg.webp"
          alt=""
          fill
          unoptimized
          priority
          sizes="100vw"
          className="object-cover object-right lg:object-center"
        />
        {/* Light mobile scrim for text legibility */}
        <div className="absolute inset-0 bg-obsidian/30 lg:bg-transparent" />
        {/* Left-only gradient behind copy (zero overlay on right 40%) */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-3/5 bg-gradient-to-r from-obsidian/70 via-obsidian/30 to-transparent" />
        {/* Top-edge fade restricted to Navbar zone */}
        <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-obsidian/85 to-transparent" />
        {/* Bottom-edge fade into next section */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-obsidian via-obsidian/45 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Left Column Only: Slogan, Headline, Description, CTAs & Community Stats */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-5 text-left">
            {/* Official Slogan Badge */}
            <div className="inline-flex items-center gap-2 rounded-none border border-arcade-magenta/50 bg-arcade-magenta/10 px-4 py-1.5 backdrop-blur-sm">
              <span className="flex h-2 w-2 rounded-none bg-arcade-magenta animate-pulse" />
              <span className="font-display text-xs sm:text-sm font-semibold tracking-wide text-pure-white">
                “El patio de recreo de los perros calvos.”
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-pure-white leading-[1.08]">
              Inserta tu ficha, juega en línea y domina el salón arcade.
            </h1>

            {/* Description */}
            <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed max-w-2xl">
              Lleva los clásicos de NeoGeo y CPS2 en tu celular con nuestra app Android. Disfruta partidas en solitario 100% offline, crea salas cooperativas en vivo con rollback netplay sin intermediarios o compite por la cima en rankings 1CC auditados contra trampas.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
              <TrackedLink href="#download" source="hero_cta" label="Descargar App Android">
                <Button variant="default" size="lg" className="gap-3 w-full sm:w-auto h-12 px-7 text-base">
                  <AndroidIcon className="h-5 w-5" />
                  <span>Descargar App Android</span>
                </Button>
              </TrackedLink>
              <TrackedLink href="/games" source="hero_cta" label="Explorar Catálogo">
                <Button variant="secondary" size="lg" className="gap-2.5 w-full sm:w-auto h-12 px-6 text-base">
                  <Gamepad2 className="h-5 w-5" />
                  <span>Jugar</span>
                </Button>
              </TrackedLink>
              <TrackedLink href="/rankings" source="hero_cta" label="Rankings 1CC">
                <Button
                  variant="secondary"
                  size="lg"
                  className="gap-2.5 w-full sm:w-auto h-12 px-6 text-base border-arcade-amber/40 hover:border-arcade-amber"
                >
                  <Trophy className="h-5 w-5 text-arcade-amber" />
                  <span>Rankings 1CC</span>
                </Button>
              </TrackedLink>
            </div>

            {/* Integrated Community Telemetry Strip (always visible; shows 0 + spinner while loading) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 w-full pt-2">
              {communityMetrics.map((item) => (
                <div
                  key={item.label}
                  className="rounded-none border border-charcoal/90 bg-carbon/75 backdrop-blur-sm px-3.5 py-2.5"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-muted-gray block">
                      {item.label}
                    </span>
                    {isLoadingStats && (
                      <Loader2
                        className="h-3 w-3 shrink-0 animate-spin text-muted-gray"
                        aria-label="Cargando estadísticas"
                      />
                    )}
                  </div>
                  <AnimatedCounter
                    value={item.numericValue}
                    format={item.format}
                    className={`font-display text-lg font-bold block ${item.accent}`}
                  />
                  <span className="text-[11px] text-muted-gray block truncate">
                    {item.detail}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
