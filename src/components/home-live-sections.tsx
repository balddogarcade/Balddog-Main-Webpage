"use client";

import * as React from "react";
import { Hero } from "@/components/hero";
import { GameRankings } from "@/components/game-rankings";
import { LatestReplays } from "@/components/latest-replays";
import {
  getPublicArcadeStats,
  type PublicArcadeStats,
} from "@/lib/arcade-stats";

interface HomeLiveSectionsProps {
  initialStats: PublicArcadeStats | null;
  gameSlugs?: string[];
}

export function HomeLiveSections({
  initialStats,
  gameSlugs = [],
}: HomeLiveSectionsProps) {
  const [stats, setStats] = React.useState<PublicArcadeStats | null>(initialStats);
  const [isLoadingStats, setIsLoadingStats] = React.useState(!initialStats);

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
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <Hero
        stats={stats?.summary ?? null}
        isLoadingStats={isLoadingStats}
        gameSlugs={gameSlugs}
      />
      <GameRankings
        topDownloaded={stats?.top_downloaded ?? []}
        topPlayed={stats?.top_played ?? []}
      />
      <LatestReplays replays={stats?.latest_replays ?? []} />
    </>
  );
}
