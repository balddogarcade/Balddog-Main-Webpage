"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Activity, BarChart3, Check, Film, Gamepad2, Globe, Loader2, Play, Share2, Trophy } from "lucide-react";
import { CountryFlag } from "@/components/country-flag";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useAuth } from "@/components/auth/auth-context";
import { PlatformStatsTab } from "@/components/rankings/platform-stats-tab";
import { PulseLiveView } from "@/components/pulse/pulse-live-view";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { getActiveGotwWeek, type ActiveGotwSummary } from "@/lib/gotw";

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);
import { ReplaysTab } from "@/components/rankings/replays-tab";
import { FollowButton } from "@/components/social/follow-button";
import { trackFilter, trackModal, trackShare } from "@/lib/analytics";
import { trackMissionEvent } from "@/lib/mission-events";
import { buildShareUrlWithRef } from "@/lib/share-url";
import { copyShareUrlWithTracking } from "@/lib/share-tracking";
import { getArcadeRank, getGlobalPointsByUsernames } from "@/lib/arcade-profile";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { recordNonFatal } from "@/lib/diagnostics";
import {
  extractFollowingUserIds,
  isUserFollowed,
  updateFollowingSet,
} from "@/lib/follow-utils";
import {
  buildLeaderboardReplayItem,
  type LeaderboardReplayRow,
} from "@/lib/replay-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import type { CatalogGameSummary } from "@/types/game";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { getSupporterUsernames } from "@/lib/supporters";
import { fetchClanTagsForUsers } from "@/lib/clan-tags";
import {
  buildRankingsUrl,
  resolveRankingsGameId,
  resolveRankingsTab,
  type RankingsTab,
} from "@/lib/rankings-url-utils";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface GlobalLeaderRow {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
  global_points: number;
  total_1cc: number;
  is_following?: boolean;
  is_supporter?: boolean;
  clan_tag?: string | null;
}

type GameLeaderRow = LeaderboardReplayRow & {
  is_following?: boolean;
  clan_tag?: string | null;
};

const EMPTY_FOLLOWING_IDS = new Set<string>();

export function RankingsView({
  games,
  initialTab,
}: {
  games: CatalogGameSummary[];
  initialTab?: RankingsTab;
}) {
  const { locale, t } = useTranslation();
  const { user, profile: myProfile } = useAuth();
  const myUsername = myProfile?.username ?? null;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rankedGames = React.useMemo(
    () => games.filter((g) => Boolean(g.has_leaderboard)),
    [games]
  );

  const tabParam = searchParams.get("tab");
  const gameParam = searchParams.get("game");
  const resolvedTab = tabParam
    ? resolveRankingsTab(tabParam)
    : initialTab ?? "global";
  const resolvedGameId = React.useMemo(
    () => resolveRankingsGameId(rankedGames, gameParam),
    [rankedGames, gameParam]
  );

  const [mode, setMode] = React.useState<RankingsTab>(resolvedTab);
  const [activeGotw, setActiveGotw] = React.useState<ActiveGotwSummary | null>(null);

  React.useEffect(() => {
    let active = true;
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
  const [selectedGameId, setSelectedGameId] = React.useState<string>(resolvedGameId);
  const [prevTabKey, setPrevTabKey] = React.useState<string>(
    `${tabParam ?? ""}|${initialTab ?? ""}`
  );
  const [prevGameParam, setPrevGameParam] = React.useState<string | null>(gameParam);

  const currentTabKey = `${tabParam ?? ""}|${initialTab ?? ""}`;
  if (currentTabKey !== prevTabKey) {
    setPrevTabKey(currentTabKey);
    if (tabParam !== null) {
      setMode(resolveRankingsTab(tabParam));
    } else if (initialTab) {
      setMode(initialTab);
    }
  }

  if (gameParam !== prevGameParam) {
    setPrevGameParam(gameParam);
    if (gameParam !== null) {
      setSelectedGameId(resolveRankingsGameId(rankedGames, gameParam));
    }
  }

  const handleSelectTab = (nextTab: RankingsTab) => {
    setMode(nextTab);
    trackFilter("rankings_tab", nextTab, "rankings");
    const currentGameSlug =
      nextTab === "game"
        ? rankedGames.find((g) => g.id === selectedGameId)?.slug
        : null;
    router.push(buildRankingsUrl(pathname, nextTab, currentGameSlug, locale), {
      scroll: false,
    });
  };

  const handleSelectGame = (nextGameId: string) => {
    setSelectedGameId(nextGameId);
    const nextGameSlug = rankedGames.find((g) => g.id === nextGameId)?.slug;
    router.replace(buildRankingsUrl(pathname, "game", nextGameSlug, locale), {
      scroll: false,
    });
  };
  const [globalRows, setGlobalRows] = React.useState<GlobalLeaderRow[]>([]);
  const [gameRows, setGameRows] = React.useState<GameLeaderRow[]>([]);
  const [followingIds, setFollowingIds] = React.useState<Set<string>>(() => new Set());
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [activeReplay, setActiveReplay] = React.useState<LatestReplayItem | null>(null);
  const [copiedReplayId, setCopiedReplayId] = React.useState<string | null>(null);
  const activeFollowingIds = user?.id ? followingIds : EMPTY_FOLLOWING_IDS;
  const isAuthenticated = Boolean(user?.id);

  const selectedGame = React.useMemo(
    () => rankedGames.find((g) => g.id === selectedGameId),
    [rankedGames, selectedGameId]
  );
  const supabaseUrl = React.useMemo(() => getSupabaseConfig().url, []);

  const handleShareReplay = async (item: LatestReplayItem) => {
    const rawUrl = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(item.id)}`, locale)}`;
    const url = buildShareUrlWithRef(rawUrl, myUsername);
    const text = t.home.latestReplays.shareTextTemplate
      .replace("{username}", item.username)
      .replace("{game}", item.game_title)
      .replace("{score}", item.score.toLocaleString(locale === "en" ? "en-US" : "es-ES"));
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${item.game_title} — bald.dog ARCADE`, text, url });
        if (myUsername) trackMissionEvent("share_link", { source: "rankings_replay" });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await copyShareUrlWithTracking(rawUrl, myUsername, "rankings_replay");
    setCopiedReplayId(item.id);
    setTimeout(() => setCopiedReplayId((prev) => (prev === item.id ? null : prev)), 2000);
  };

  React.useEffect(() => {
    const userId = user?.id;
    if (!userId) return;

    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function loadFollowing() {
      try {
        const { data, error } = await supabase.rpc("get_follow_list", {
          p_user_id: userId,
          p_kind: "following",
        });
        if (error) throw error;
        if (active) {
          setFollowingIds(extractFollowingUserIds(data));
        }
      } catch (err) {
        recordNonFatal(err, { area: "rankings", action: "load_following" });
      }
    }

    void loadFollowing();
    return () => {
      active = false;
    };
  }, [user?.id]);

  React.useEffect(() => {
    if (mode === "stats" || mode === "replays" || mode === "pulse") {
      return;
    }
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function load() {
      setLoading(true);
      setLoadError(null);
      if (mode === "global") {
        setGlobalRows([]);
      } else {
        setGameRows([]);
      }
      try {
        if (mode === "global") {
          const { data, error } = await supabase.rpc("get_global_leaderboard");
          if (error) throw error;
          if (active && Array.isArray(data)) {
            const rows = data as GlobalLeaderRow[];
            const [supporters, clanTags] = await Promise.all([
              getSupporterUsernames(rows.map((r) => r.username)),
              fetchClanTagsForUsers(supabase, rows.map((r) => r.user_id)),
            ]);
            setGlobalRows(
              rows.map((r) => ({
                ...r,
                is_supporter: supporters.has(r.username),
                clan_tag: clanTags.get(r.user_id) ?? null,
              }))
            );
          }
        } else if (selectedGameId) {
          const { data, error } = await supabase.rpc("get_game_leaderboard_v2", {
            p_game_id: selectedGameId,
          });
          if (error) throw error;
          if (active && Array.isArray(data)) {
            const rows = data as GameLeaderRow[];
            const rowUsernames = rows.map((r) => r.username);
            const missingReplayPaths = isAuthenticated && rows.some((r) => !r.replay_path);

            const [supporters, globalPointsMap, clanTags, fallbackScores] = await Promise.all([
              getSupporterUsernames(rowUsernames),
              getGlobalPointsByUsernames(rowUsernames),
              fetchClanTagsForUsers(supabase, rows.map((r) => r.user_id)),
              missingReplayPaths
                ? supabase
                    .from("high_scores")
                    .select("user_id, replay_path, replay_size_bytes, achieved_at")
                    .eq("game_id", selectedGameId)
                    .then(({ data: hsData }) =>
                      Array.isArray(hsData)
                        ? new Map(
                            hsData.map((h) => [
                              h.user_id as string,
                              h as {
                                user_id: string;
                                replay_path: string | null;
                                replay_size_bytes: number | null;
                                achieved_at: string | null;
                              },
                            ])
                          )
                        : new Map()
                    )
                : Promise.resolve(new Map()),
            ]);
            if (active) {
              setGameRows(
                rows.map((r) => {
                  const hs = fallbackScores.get(r.user_id);
                  return {
                    ...r,
                    replay_path: r.replay_path ?? hs?.replay_path ?? null,
                    replay_size_bytes: r.replay_size_bytes ?? hs?.replay_size_bytes ?? null,
                    achieved_at: r.achieved_at ?? hs?.achieved_at ?? null,
                    is_supporter: supporters.has(r.username),
                    global_points: globalPointsMap.get(r.username) ?? null,
                    clan_tag: clanTags.get(r.user_id) ?? null,
                  };
                })
              );
            }
          }
        }
      } catch (err) {
        recordNonFatal(err, { area: "rankings", action: mode });
        if (active) {
          setLoadError("No se pudieron cargar los rankings en este momento.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [mode, selectedGameId, isAuthenticated]);

  return (
    <div className="space-y-6">
      {activeGotw && (
        <GotwBanner
          isoWeek={activeGotw.iso_week}
          gameSlug={activeGotw.game_slug}
          gameTitle={activeGotw.game_title}
          endsAtIso={activeGotw.ends_at}
          locale={locale}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectTab("global")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "global"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            {t.rankings.tabs.global.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("game")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "game"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            {t.rankings.tabs.game.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("replays")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "replays"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            {t.rankings.tabs.replays.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("pulse")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "pulse"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            {t.rankings.tabs.pulse.label}
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab("stats")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border cursor-pointer ${
              mode === "stats"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            {t.rankings.tabs.stats.label}
          </button>
        </div>

        {mode === "game" && rankedGames.length > 0 && (
          <select
            value={selectedGameId}
            onChange={(e) => handleSelectGame(e.target.value)}
            className="bg-carbon border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none focus:border-steel cursor-pointer"
          >
            {rankedGames.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.system})
              </option>
            ))}
          </select>
        )}
      </div>

      {mode === "stats" ? (
        <PlatformStatsTab games={games} />
      ) : mode === "pulse" ? (
        <PulseLiveView locale={locale} />
      ) : mode === "replays" ? (
        <ReplaysTab />
      ) : loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-arcade-magenta" />
        </div>
      ) : loadError ? (
        <div className="bg-carbon border border-charcoal p-6 text-xs font-mono text-red-400">
          {loadError}
        </div>
      ) : mode === "global" ? (
        <div className="bg-carbon border border-charcoal divide-y divide-charcoal">
          {globalRows.length === 0 ? (
            <p className="p-6 text-xs font-mono text-muted-gray">
              {t.rankings.noDataYet}
            </p>
          ) : (
            globalRows.map((row, idx) => {
              const rank = getArcadeRank(row.global_points ?? 0);
              return (
                <div
                  key={row.user_id}
                  className="px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 text-muted-gray font-bold">#{idx + 1}</span>
                    <DiceBearAvatar
                      seed={row.avatar_seed || row.username}
                      size={28}
                    />
                    <CountryFlag code={row.country_code} />
                    <Link
                      href={localizePath(`/u/${encodeURIComponent(row.username)}`, locale)}
                      className="text-pure-white font-bold hover:text-arcade-magenta truncate"
                    >
                      @<UsernameWithBadge username={row.username} clanTag={row.clan_tag} isSupporter={row.is_supporter} globalPoints={row.global_points} />
                    </Link>
                    <span className="hidden sm:inline-block px-2 py-0.5 bg-obsidian border border-charcoal text-[10px] uppercase text-silver-gray">
                      {rank.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-arcade-amber font-bold">
                      {Number(row.global_points ?? 0).toLocaleString("es-ES")} PTS
                    </span>
                    <FollowButton
                      targetUserId={row.user_id}
                      targetUsername={row.username}
                      initialFollowing={isUserFollowed(row.user_id, row.is_following, activeFollowingIds)}
                      followingLabel={t.rankings.friendsLabel}
                      source="rankings_global"
                      compact
                      onFollowChange={(isNowFollowing) =>
                        setFollowingIds((prev) =>
                          updateFollowingSet(prev, row.user_id, isNowFollowing)
                        )
                      }
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="bg-carbon border border-charcoal divide-y divide-charcoal">
          {gameRows.length === 0 ? (
            <p className="p-6 text-xs font-mono text-muted-gray">
              {t.rankings.noGameScoresYet}
            </p>
          ) : (
            gameRows.map((row, idx) => {
              const replayItem = buildLeaderboardReplayItem(row, selectedGame, supabaseUrl);
              return (
              <div
                key={row.user_id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs font-mono"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-7 text-muted-gray font-bold">#{idx + 1}</span>
                  <DiceBearAvatar
                    seed={row.avatar_seed || row.username}
                    size={28}
                  />
                  <CountryFlag code={row.country_code} />
                  <Link
                    href={`/u/${encodeURIComponent(row.username)}`}
                    className="text-pure-white font-bold hover:text-arcade-magenta truncate"
                  >
                    @<UsernameWithBadge
                      username={row.username}
                      clanTag={row.clan_tag}
                      isSupporter={row.is_supporter}
                      globalPoints={row.global_points}
                    />
                  </Link>
                  <span className="hidden sm:inline-block text-[10px] uppercase text-muted-gray">
                    {row.verification_status}
                  </span>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="inline-flex items-center gap-1 text-arcade-amber font-bold">
                    <Trophy className="h-3.5 w-3.5" />
                    {Number(row.score ?? 0).toLocaleString("es-ES")}
                  </span>
                  {replayItem && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          void handleShareReplay(replayItem);
                          trackShare("replay", replayItem.id, "clipboard");
                        }}
                        title={t.replays.shareAria}
                        aria-label={t.replays.shareAria}
                        className="inline-flex items-center justify-center rounded-none border border-steel bg-obsidian px-2 py-1.5 text-[11px] font-mono text-silver-gray hover:text-pure-white hover:border-pure-white transition-colors cursor-pointer"
                      >
                        {copiedReplayId === replayItem.id ? (
                          <Check className="h-3 w-3 text-arcade-emerald" />
                        ) : (
                          <Share2 className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReplay(replayItem);
                          trackModal("replay_player", "open", replayItem.game_slug);
                        }}
                        className="inline-flex items-center gap-1 rounded-none bg-arcade-magenta px-2.5 py-1.5 text-[11px] font-mono font-bold text-pure-white hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Ver
                      </button>
                    </div>
                  )}
                  <FollowButton
                    targetUserId={row.user_id}
                    targetUsername={row.username}
                    initialFollowing={isUserFollowed(row.user_id, row.is_following, activeFollowingIds)}
                    followingLabel="Amigos"
                    source="rankings_game"
                    compact
                    onFollowChange={(isNowFollowing) =>
                      setFollowingIds((prev) =>
                        updateFollowingSet(prev, row.user_id, isNowFollowing)
                      )
                    }
                  />
                </div>
              </div>
              );
            })
          )}
        </div>
      )}

      {activeReplay && (
        <ReplayPlayerModal
          replay={activeReplay}
          onClose={() => setActiveReplay(null)}
        />
      )}
    </div>
  );
}
