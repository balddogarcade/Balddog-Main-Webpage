"use client";

import * as React from "react";
import { Hero } from "@/components/hero";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { GameRankings } from "@/components/game-rankings";
import { LatestReplays } from "@/components/latest-replays";
import { ArcadePulseBento } from "@/components/pulse/arcade-pulse-bento";
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import { useArcadePresence } from "@/hooks/use-arcade-presence";
import { localizePath } from "@/i18n/routing";
import { getActiveGotwWeek, type ActiveGotwSummary } from "@/lib/gotw";
import {
  parseArcadePulsePayload,
  type ArcadePulsePayload,
} from "@/lib/pulse-utils";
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
  const { user, openAuthModal } = useAuth();
  const { livePlayers, liveCount } = useArcadePresence();
  const [stats, setStats] = React.useState<PublicArcadeStats | null>(initialStats);
  const [isLoadingStats, setIsLoadingStats] = React.useState(!initialStats);
  const [activeGotw, setActiveGotw] = React.useState<ActiveGotwSummary | null>(null);
  const [pulseScope, setPulseScope] = React.useState<"global" | "following" | "clan">("global");
  const [scopeUserIds, setScopeUserIds] = React.useState<Set<string> | null>(null);
  const [pulseData, setPulseData] = React.useState<ArcadePulsePayload | null>(null);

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

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    const userId = user?.id;
    if (pulseScope === "following" && userId) {
      void supabase
        .from("user_follows")
        .select("following_id")
        .eq("follower_id", userId)
        .then(({ data: fRows }) => {
          if (active) setScopeUserIds(new Set((fRows ?? []).map((r) => String(r.following_id))));
        });
    } else if (pulseScope === "clan" && userId) {
      void supabase
        .from("clan_members")
        .select("clan_id")
        .eq("user_id", userId)
        .maybeSingle()
        .then(({ data: myClan }) => {
          if (!myClan?.clan_id) {
            if (active) setScopeUserIds(new Set());
            return;
          }
          void supabase
            .from("clan_members")
            .select("user_id")
            .eq("clan_id", myClan.clan_id)
            .then(({ data: members }) => {
              if (active) setScopeUserIds(new Set((members ?? []).map((m) => String(m.user_id))));
            });
        });
    } else {
      void Promise.resolve().then(() => {
        if (active) setScopeUserIds(null);
      });
    }
    supabase
      .rpc("get_arcade_pulse", { p_scope: pulseScope })
      .then(
        ({ data }) => {
          if (!active) return;
          setPulseData(
            parseArcadePulsePayload(
              data,
              locale,
              (slug) => localizePath(`/games/${slug}`, locale),
              localizePath("/games/bounties", locale),
              localizePath("/rankings", locale)
            )
          );
        },
        () => {
          // Non-fatal fallback to stats
        }
      );
    return () => {
      active = false;
    };
  }, [locale, pulseScope, user?.id]);

  const filteredLivePlayers = React.useMemo(() => {
    if (!scopeUserIds) return livePlayers;
    return livePlayers.filter((p) => scopeUserIds.has(p.user_id));
  }, [livePlayers, scopeUserIds]);

  const numLocale = locale === "en" ? "en-US" : "es-ES";
  const fallbackRecent1cc = React.useMemo(
    () =>
      (stats?.latest_replays ?? []).slice(0, 4).map((r) => ({
        id: r.id,
        title: r.game_title,
        username: r.username,
        score: r.score.toLocaleString(numLocale),
        href: localizePath(`/replays/${encodeURIComponent(r.id)}`, locale),
        coverUrl: r.cover_url ?? null,
      })),
    [stats?.latest_replays, locale, numLocale]
  );

  const fallbackNewGames = React.useMemo(
    () =>
      (stats?.top_played ?? []).slice(0, 3).map((g) => ({
        slug: g.slug,
        title: g.title,
        system: g.system,
        coverUrl: (g as { cover_url?: string | null }).cover_url ?? null,
      })),
    [stats?.top_played]
  );

  const fallbackDownloads = React.useMemo(
    () =>
      (stats?.top_downloaded ?? []).slice(0, 4).map((g) => ({
        slug: g.slug,
        title: g.title,
        system: g.system,
        downloadCount: g.download_count,
        coverUrl: (g as { cover_url?: string | null }).cover_url ?? null,
      })),
    [stats?.top_downloaded]
  );

  const handleScopeChange = (next: "global" | "following" | "clan") => {
    if (next !== "global" && !user) {
      openAuthModal("login", `pulse_${next}`);
      return;
    }
    setPulseScope(next);
  };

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
          scope={pulseScope}
          onScopeChange={handleScopeChange}
          liveCount={scopeUserIds ? filteredLivePlayers.length : liveCount}
          livePlayers={filteredLivePlayers}
          recent1cc={pulseData?.recent1cc?.length ? pulseData.recent1cc : fallbackRecent1cc}
          hotBounties={pulseData?.hotBounties ?? []}
          recentMedals={pulseData?.recentMedals ?? []}
          recentRanks={pulseData?.recentRanks ?? []}
          recentPlays={pulseData?.recentPlays ?? []}
          recentDownloads={pulseData?.recentDownloads?.length ? pulseData.recentDownloads : fallbackDownloads}
          newGames={pulseData?.newGames?.length ? pulseData.newGames : fallbackNewGames}
          newPlayers={pulseData?.newPlayers ?? []}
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
