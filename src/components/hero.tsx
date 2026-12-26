"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Clock,
  Coins,
  Dices,
  Download,
  Loader2,
  Smartphone,
  Timer,
  Trophy,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { TrackedLink } from "@/components/tracked-link";
import { trackNavigation, trackPlayWebCtaClick } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import {
  type ArcadeSummaryStats,
  formatCompactNumber,
  estimateCoinsSavedUsd,
} from "@/lib/arcade-stats";

interface HeroProps {
  stats?: ArcadeSummaryStats | null;
  isLoadingStats?: boolean;
  gameSlugs?: string[];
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

export function Hero({
  stats,
  isLoadingStats = false,
  gameSlugs = [],
}: HeroProps) {
  const { locale, t } = useTranslation();
  const router = useRouter();
  const resolvedStats = !isLoadingStats && stats ? stats : EMPTY_SUMMARY_STATS;

  const handleRandomGameClick = () => {
    const validSlugs = gameSlugs.filter(Boolean);
    const randomSlug =
      validSlugs.length > 0
        ? validSlugs[Math.floor(Math.random() * validSlugs.length)]
        : null;
    const destination = randomSlug
      ? localizePath(`/games/${encodeURIComponent(randomSlug)}`, locale)
      : localizePath("/games", locale);

    trackNavigation(destination, "hero_cta", t.home.hero.play, false);
    trackPlayWebCtaClick("hero_cta", t.home.hero.play);
    router.push(destination);
  };

  const avgSessionSeconds =
    resolvedStats.total_sessions > 0
      ? Math.round(resolvedStats.total_play_seconds / resolvedStats.total_sessions)
      : 0;

  const crtDays = (resolvedStats.total_play_seconds / 86400).toFixed(1);

  const communityMetrics = [
    {
      label: t.home.hero.metricPlayers,
      icon: Users,
      iconColor: "text-silver-gray",
      numericValue: resolvedStats.total_users,
      format: "compact" as const,
      detail: `${t.home.hero.metricActiveIn} ${formatCompactNumber(Math.max(1, resolvedStats.active_countries))} ${
        resolvedStats.active_countries === 1
          ? t.home.hero.metricCountrySingular
          : t.home.hero.metricCountryPlural
      }`,
      accent: "text-pure-white",
    },
    {
      label: t.home.hero.metricCrtTime,
      icon: Clock,
      iconColor: "text-arcade-amber",
      numericValue: resolvedStats.total_play_seconds,
      format: "duration" as const,
      detail: `${crtDays} ${t.home.hero.metricContinuousDays}`,
      accent: "text-arcade-amber",
    },
    {
      label: t.home.hero.metricMatchesCoins,
      icon: Coins,
      iconColor: "text-silver-gray",
      numericValue: resolvedStats.total_sessions,
      format: "compact" as const,
      detail: `~$${estimateCoinsSavedUsd(resolvedStats.total_sessions)} ${t.home.hero.metricUsdSaved}`,
      accent: "text-pure-white",
    },
    {
      label: t.home.hero.metricDownloads,
      icon: Download,
      iconColor: "text-arcade-magenta",
      numericValue: resolvedStats.total_downloads,
      format: "compact" as const,
      detail: `${formatCompactNumber(resolvedStats.total_games)} ${t.home.hero.metricGamesInCatalog}`,
      accent: "text-arcade-magenta",
    },
    {
      label: t.home.hero.metric1ccRecords,
      icon: Trophy,
      iconColor: "text-arcade-amber",
      numericValue: resolvedStats.total_1cc_records,
      format: "compact" as const,
      detail: `${formatCompactNumber(resolvedStats.verified_replays)} ${t.home.hero.metricVerifiedReplays}`,
      accent: "text-arcade-amber",
    },
    {
      label: t.home.hero.metricAvgPerMatch,
      icon: Timer,
      iconColor: "text-silver-gray",
      numericValue: avgSessionSeconds,
      format: "duration" as const,
      detail: t.home.hero.metricLiveTelemetry,
      accent: "text-pure-white",
    },
  ];

  return (
    <section className="relative overflow-hidden -mt-16 min-h-[100svh] flex flex-col justify-between pt-20 lg:pt-28 border-b border-charcoal/60 bg-obsidian">
      {/* Shared Full-Bleed Background Artwork (covers transparent Navbar + Hero) */}
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 z-0">
        <Image
          src="/images/hero_web_bg.webp"
          alt=""
          fill
          unoptimized
          priority
          fetchPriority="high"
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

      <div className="relative z-10 mx-auto w-full flex-1 flex items-center py-6 lg:py-8 max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center w-full">
          {/* Left Column Only: Slogan, Headline, Description, CTAs & Community Stats */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-5 text-left">
            {/* Official Slogan Badge */}
            <div className="inline-flex items-center gap-2 rounded-none border border-arcade-magenta/50 bg-arcade-magenta/10 px-4 py-1.5 backdrop-blur-sm">
              <span className="flex h-2 w-2 rounded-none bg-arcade-magenta animate-pulse" />
              <span className="font-display text-xs sm:text-sm font-semibold tracking-wide text-pure-white">
                {t.home.hero.slogan}
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-pure-white leading-[1.08]">
              {t.home.hero.headline}
            </h1>

            {/* Description */}
            <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed max-w-2xl">
              {t.home.hero.description}
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto pt-1">
              <TrackedLink
                href={localizePath("/games", locale)}
                source="hero_cta"
                label={t.home.hero.mobileWeb}
              >
                <Button variant="default" size="lg" className="gap-3 w-full sm:w-auto h-12 px-7 text-base">
                  <Smartphone className="h-5 w-5" />
                  <span>{t.home.hero.mobileWeb}</span>
                </Button>
              </TrackedLink>
              <Button
                type="button"
                variant="secondary"
                size="lg"
                onClick={handleRandomGameClick}
                className="gap-2.5 w-full sm:w-auto h-12 px-6 text-base"
              >
                <Dices className="h-5 w-5" />
                <span>{t.home.hero.play}</span>
              </Button>
              <TrackedLink href={localizePath("/rankings", locale)} source="hero_cta" label={t.home.hero.rankings1cc}>
                <Button
                  variant="secondary"
                  size="lg"
                  className="gap-2.5 w-full sm:w-auto h-12 px-6 text-base border-arcade-amber/40 hover:border-arcade-amber"
                >
                  <Trophy className="h-5 w-5 text-arcade-amber" />
                  <span>{t.home.hero.rankings1cc}</span>
                </Button>
              </TrackedLink>
            </div>
          </div>
        </div>
      </div>

      {/* Edge-Docked Community Telemetry Grid (flush to left page edge & Hero bottom) */}
      <div className="relative z-10 w-full lg:w-[58.333%]">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-px border-t border-r border-charcoal/45 bg-charcoal/45 backdrop-blur-sm">
          {communityMetrics.map((item, idx) => {
            const Icon = item.icon;
            const rowTone =
              idx < 3
                ? "bg-obsidian/20 sm:bg-obsidian/20"
                : "bg-obsidian/20 sm:bg-carbon/25";
            return (
              <div
                key={item.label}
                className={`rounded-none ${rowTone} px-6 sm:px-7 lg:px-9 py-6 sm:py-8 lg:py-10 min-h-[132px] sm:min-h-[152px] lg:min-h-[172px] flex flex-col justify-between gap-3 transition-colors hover:bg-graphite/85`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-[10px] sm:text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-muted-gray min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${item.iconColor}`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {isLoadingStats && (
                    <Loader2
                      className="h-3.5 w-3.5 shrink-0 animate-spin text-muted-gray"
                      aria-label={t.home.hero.loadingStatsAria}
                    />
                  )}
                </div>
                <AnimatedCounter
                  value={item.numericValue}
                  format={item.format}
                  className={`font-display text-2xl sm:text-3xl lg:text-[2.25rem] font-bold tabular-nums leading-none block ${item.accent}`}
                />
                <span className="text-xs font-mono text-silver-gray/65 block truncate">
                  {item.detail}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
