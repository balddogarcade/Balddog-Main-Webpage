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
  const [pulseData, setPulseData] = React.useState<{
    hotBounties: Array<{ id: string; title: string; potAp: number; href: string }>;
    recentMedals: Array<{ id: string; label: string; username: string }>;
    newPlayers: Array<{ username: string; tag?: string }>;
    newGames: Array<{ slug: string; title: string; system: string }>;
    recent1cc: Array<{ id: string; title: string; username: string; score: string; href: string }>;
  } | null>(null);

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
    const numLocale = locale === "en" ? "en-US" : "es-ES";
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
          if (!active || !data || typeof data !== "object") return;
          const pulse = data as {
            recent_1cc?: Array<{ id?: string; title?: string; slug?: string; username?: string; score?: number }>;
            hot_bounties?: Array<{ id?: string; title?: string; slug?: string; pot_ap?: number }>;
            recent_medals?: Array<{ id?: string; label?: string; username?: string }>;
            new_games?: Array<{ slug?: string; title?: string; system?: string }>;
            new_players?: Array<{ username?: string; tag?: string }>;
          };
          setPulseData({
            recent1cc: (pulse.recent_1cc ?? []).map((r, i) => ({
              id: String(r.id ?? i),
              title: String(r.title ?? "Arcade"),
              username: String(r.username ?? "player"),
              score: Number(r.score ?? 0).toLocaleString(numLocale),
              href: r.slug ? localizePath(`/games/${r.slug}`, locale) : localizePath("/rankings", locale),
            })),
            hotBounties: (pulse.hot_bounties ?? []).map((b, i) => ({
              id: String(b.id ?? i),
              title: String(b.title ?? "Arcade"),
              potAp: Number(b.pot_ap ?? 0),
              href: b.slug ? localizePath(`/games/${b.slug}`, locale) : localizePath("/bounties", locale),
            })),
            recentMedals: (pulse.recent_medals ?? []).map((m, i) => ({
              id: String(m.id ?? i),
              label: String(m.label ?? "Medal"),
              username: String(m.username ?? "player"),
            })),
            newGames: (pulse.new_games ?? []).map((g) => ({
              slug: String(g.slug ?? ""),
              title: String(g.title ?? "Arcade"),
              system: String(g.system ?? "ARCADE"),
            })),
            newPlayers: (pulse.new_players ?? [])
              .filter((p) => Boolean(p.username))
              .map((p) => ({ username: String(p.username), tag: p.tag ?? undefined })),
          });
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
      })),
    [stats?.latest_replays, locale, numLocale]
  );

  const fallbackNewGames = React.useMemo(
    () =>
      (stats?.top_played ?? []).slice(0, 3).map((g) => ({
        slug: g.slug,
        title: g.title,
        system: g.system,
      })),
    [stats?.top_played]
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
