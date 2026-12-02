"use client";

import * as React from "react";
import Link from "next/link";
import { Gamepad2, Globe, Loader2, Trophy } from "lucide-react";
import { CountryFlag } from "@/components/country-flag";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useAuth } from "@/components/auth/auth-context";
import { FollowButton } from "@/components/social/follow-button";
import { getArcadeRank, getGlobalPointsByUsernames } from "@/lib/arcade-profile";
import { recordNonFatal } from "@/lib/diagnostics";
import {
  extractFollowingUserIds,
  isUserFollowed,
  updateFollowingSet,
} from "@/lib/follow-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { PublicGame } from "@/types/game";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { getSupporterUsernames } from "@/lib/supporters";

interface GlobalLeaderRow {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
  global_points: number;
  total_1cc: number;
  is_following?: boolean;
  is_supporter?: boolean;
}

interface GameLeaderRow {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
  score: number;
  verification_status: string;
  is_following?: boolean;
  is_supporter?: boolean;
  global_points?: number | null;
}

const EMPTY_FOLLOWING_IDS = new Set<string>();

export function RankingsView({ games }: { games: PublicGame[] }) {
  const { user } = useAuth();
  const rankedGames = React.useMemo(
    () => games.filter((g) => Boolean(g.score_config?.lboard?.trim())),
    [games]
  );
  const [mode, setMode] = React.useState<"global" | "game">("global");
  const [selectedGameId, setSelectedGameId] = React.useState<string>(
    rankedGames[0]?.id ?? ""
  );
  const [globalRows, setGlobalRows] = React.useState<GlobalLeaderRow[]>([]);
  const [gameRows, setGameRows] = React.useState<GameLeaderRow[]>([]);
  const [followingIds, setFollowingIds] = React.useState<Set<string>>(() => new Set());
  const [loading, setLoading] = React.useState(true);
  const activeFollowingIds = user?.id ? followingIds : EMPTY_FOLLOWING_IDS;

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
    let active = true;
    const supabase = getSupabaseBrowserClient();

    async function load() {
      setLoading(true);
      try {
        if (mode === "global") {
          const { data, error } = await supabase.rpc("get_global_leaderboard");
          if (error) throw error;
          if (active && Array.isArray(data)) {
            const rows = data as GlobalLeaderRow[];
            const supporters = await getSupporterUsernames(rows.map((r) => r.username));
            setGlobalRows(
              rows.map((r) => ({ ...r, is_supporter: supporters.has(r.username) }))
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
            const [supporters, globalPointsMap] = await Promise.all([
              getSupporterUsernames(rowUsernames),
              getGlobalPointsByUsernames(rowUsernames),
            ]);
            if (active) {
              setGameRows(
                rows.map((r) => ({
                  ...r,
                  is_supporter: supporters.has(r.username),
                  global_points: globalPointsMap.get(r.username) ?? null,
                }))
              );
            }
          }
        }
      } catch (err) {
        recordNonFatal(err, { area: "rankings", action: mode });
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [mode, selectedGameId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode("global")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border ${
              mode === "global"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Ranking Global
          </button>
          <button
            type="button"
            onClick={() => setMode("game")}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-mono uppercase border ${
              mode === "game"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-carbon text-silver-gray border-charcoal hover:border-steel"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            Por Juego (1CC)
          </button>
        </div>

        {mode === "game" && rankedGames.length > 0 && (
          <select
            value={selectedGameId}
            onChange={(e) => setSelectedGameId(e.target.value)}
            className="bg-carbon border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none focus:border-steel"
          >
            {rankedGames.map((g) => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.system})
              </option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-arcade-magenta" />
        </div>
      ) : mode === "global" ? (
        <div className="bg-carbon border border-charcoal divide-y divide-charcoal">
          {globalRows.length === 0 ? (
            <p className="p-6 text-xs font-mono text-muted-gray">
              No hay jugadores en el ranking global todavía.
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
                      href={`/u/${encodeURIComponent(row.username)}`}
                      className="text-pure-white font-bold hover:text-arcade-magenta truncate"
                    >
                      @<UsernameWithBadge username={row.username} isSupporter={row.is_supporter} globalPoints={row.global_points} />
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
                      followingLabel="Amigos"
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
              Aún no hay puntajes 1CC registrados para este juego.
            </p>
          ) : (
            gameRows.map((row, idx) => (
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
            ))
          )}
        </div>
      )}
    </div>
  );
}
