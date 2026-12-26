"use client";

import * as React from "react";
import { Hero } from "@/components/hero";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { GameRankings } from "@/components/game-rankings";
import { LatestReplays } from "@/components/latest-replays";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { getActiveGotwWeek, type ActiveGotwSummary } from "@/lib/gotw";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getPublicArcadeStats,
  type PublicArcadeStats,
} from "@/lib/arcade-stats";

interface HomeLiveSectionsProps {
  initialStats: PublicArcadeStats | null;
  gameSlugs?: string[];
}

export function HomeLiveSections({ initialStats, gameSlugs }: HomeLiveSectionsProps) {
  const { locale } = useTranslation();
  const [stats, setStats] = React.useState<PublicArcadeStats | null>(initialStats);
  const [isLoadingStats, setIsLoadingStats] = React.useState(!initialStats);
  const [activeGotw, setActiveGotw] = React.useState<ActiveGotwSummary | null>(null);

  React.useEffect(() => {
    let active = true;
    getPublicArcadeStats()
      .then((fresh) => {
        if (active && fresh) {
          setStats(fresh);
        }
      })
      .catch(() => {
        // Mantener snapshot SSG inicial si falla la red
      })
      .finally(() => {
        if (active) {
          setIsLoadingStats(false);
        }
      });

    const supabase = getSupabaseBrowserClient();
    getActiveGotwWeek(supabase as unknown as Parameters<typeof getActiveGotwWeek>[0])
      .then((row) => {
        if (active && row) setActiveGotw(row);
      })
      .catch(() => {
        // Non-fatal
      });

    return () => {
      active = false;
    };
  }, []);

  const numLocale = locale === "en" ? "en-US" : "es-ES";
  const recent1cc = React.useMemo(
    () =>
      (stats?.latest_replays ?? []).slice(0, 4).map((r) => ({
        id: r.id,
        title: r.game_title,
        username: r.username,
        score: r.score.toLocaleString(numLocale),
        href: localizePath(`/replays/${encodeURIComponent(r.id)}`, locale),
      })),
    [stats?.latest_replays, locale, numLocale]
  );

  const newGames = React.useMemo(
    () =>
      (stats?.top_played ?? []).slice(0, 3).map((g) => ({
        slug: g.slug,
        title: g.title,
        system: g.system,
      })),
    [stats?.top_played]
  );

  return (
    <>
      <Hero
        stats={stats?.summary ?? null}
        isLoadingStats={isLoadingStats}
        gameSlugs={gameSlugs}
      />
      {activeGotw && (
        <div className="mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 pt-8 sm:pt-10">
          <GotwBanner
            isoWeek={activeGotw.iso_week}
            gameSlug={activeGotw.game_slug}
            gameTitle={activeGotw.game_title}
            endsAtIso={activeGotw.ends_at}
            locale={locale}
          />
        </div>
      )}
      <div className="mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 pt-8 sm:pt-10">
        <ArcadePulseBento
          locale={locale}
          recent1cc={recent1cc}
          newGames={newGames}
        />
      </div>
      <GameRankings
        topDownloaded={stats?.top_downloaded ?? []}
        topPlayed={stats?.top_played ?? []}
      />
      <LatestReplays replays={stats?.latest_replays ?? []} />
    </>
  );
}
