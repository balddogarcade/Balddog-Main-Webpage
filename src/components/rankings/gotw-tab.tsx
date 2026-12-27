"use client";

import * as React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { AlertCircle, Check, Loader2, RefreshCw, Trophy, Vote } from "lucide-react";
import { GotwBanner } from "@/components/gotw/gotw-banner";
import { GameImage } from "@/components/games/game-image";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { useAuth } from "@/components/auth/auth-context";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { computeGotwVoteShare } from "@/lib/gotw";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

interface GotwCandidateRow {
  game_id: string;
  slot_kind: "popular" | "underplayed" | "random";
  votes_count: number;
  games: {
    title?: string;
    slug?: string;
    system?: string;
    year?: string | null;
    genre?: string | null;
    cover_url?: string | null;
  } | null;
}

interface GotwLeaderboardEntry {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  clan_tag: string | null;
  score: number;
  achieved_at: string;
  rank: number;
  projected_medal: string;
}

interface GotwHistoryPodiumEntry {
  rank: number;
  user_id: string;
  username: string;
  avatar_seed: string | null;
  score: number;
  reward_ap: number;
  medal_id: string;
}

interface GotwHistoryWeek {
  week_id: string;
  iso_week: string;
  starts_at: string;
  ends_at: string;
  game_slug: string;
  game_title: string;
  cover_url?: string | null;
  url_icon?: string | null;
  podium: GotwHistoryPodiumEntry[];
}

function getMedalIcon(medalId: string): { icon: string; colorClass: string; labelEs: string; labelEn: string } {
  switch (medalId) {
    case "gotw_gold":
      return { icon: "game-icons:laurel-crown", colorClass: "text-arcade-amber", labelEs: "Oro", labelEn: "Gold" };
    case "gotw_silver":
      return { icon: "game-icons:podium-second", colorClass: "text-silver-gray", labelEs: "Plata", labelEn: "Silver" };
    case "gotw_bronze":
      return { icon: "game-icons:podium-third", colorClass: "text-amber-600", labelEs: "Bronce", labelEn: "Bronze" };
    default:
      return { icon: "game-icons:laurels", colorClass: "text-arcade-cyan", labelEs: "Participante", labelEn: "Participant" };
  }
}

export function GotwTab({
  locale = "es",
  hideBanner = false,
}: {
  locale?: Locale;
  hideBanner?: boolean;
}) {
  ensureGameIconsRegistered();
  const isEn = locale === "en";
  const numLocale = isEn ? "en-US" : "es-ES";
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [week, setWeek] = React.useState<{
    id: string;
    iso_week: string;
    ends_at: string;
    game_slug: string;
    game_title: string;
  } | null>(null);
  const [candidates, setCandidates] = React.useState<GotwCandidateRow[]>([]);
  const [leaderboard, setLeaderboard] = React.useState<GotwLeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = React.useState<GotwLeaderboardEntry | null>(null);
  const [totalPlayers, setTotalPlayers] = React.useState(0);
  const [myVote, setMyVote] = React.useState<string | null>(null);
  const [history, setHistory] = React.useState<GotwHistoryWeek[]>([]);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const userId = user?.id;
  const load = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: weekRow, error: weekError } = await supabase
        .from("gotw_weeks")
        .select("id, iso_week, ends_at, games!gotw_weeks_active_game_id_fkey(slug, title)")
        .eq("status", "active")
        .order("starts_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (weekError) {
        setErrorMsg(weekError.message);
        return;
      }

      if (!weekRow) {
        setWeek(null);
        setCandidates([]);
        setLeaderboard([]);
        setMyEntry(null);
        return;
      }

      const g = weekRow.games as unknown as { slug?: string; title?: string } | null;
      setWeek({
        id: String(weekRow.id),
        iso_week: String(weekRow.iso_week),
        ends_at: String(weekRow.ends_at),
        game_slug: g?.slug || "",
        game_title: g?.title || "Arcade",
      });

      const [candRes, lbRes, voteRes, histRes] = await Promise.all([
        supabase
          .from("gotw_candidates")
          .select("game_id, slot_kind, votes_count, games(title, slug, system, year, genre, cover_url)")
          .eq("week_id", weekRow.id)
          .order("votes_count", { ascending: false }),
        supabase.rpc("get_gotw_weekly_leaderboard", {
          p_week_id: weekRow.id,
          p_limit: 10,
        }),
        userId
          ? supabase
              .from("gotw_votes")
              .select("game_id")
              .eq("week_id", weekRow.id)
              .eq("user_id", userId)
              .maybeSingle()
          : Promise.resolve({ data: null, error: null }),
        supabase.rpc("get_gotw_history", { p_limit: 8 }),
      ]);

      if (candRes.error) {
        setErrorMsg(candRes.error.message);
        return;
      }
      if (Array.isArray(candRes.data)) {
        setCandidates(candRes.data as unknown as GotwCandidateRow[]);
      }

      if (!lbRes.error && lbRes.data) {
        const payload = lbRes.data as {
          entries?: GotwLeaderboardEntry[];
          my_entry?: GotwLeaderboardEntry | null;
          total_players?: number;
        };
        setLeaderboard(Array.isArray(payload.entries) ? payload.entries : []);
        setMyEntry(payload.my_entry ?? null);
        setTotalPlayers(Number(payload.total_players ?? 0));
      }

      setMyVote(voteRes.data?.game_id ? String(voteRes.data.game_id) : null);
      if (!histRes.error && Array.isArray(histRes.data)) {
        setHistory(histRes.data as GotwHistoryWeek[]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : isEn ? "Failed to load GOTW." : "Error al cargar GOTW.");
    } finally {
      setLoading(false);
    }
  }, [userId, isEn]);

  React.useEffect(() => {
    void Promise.resolve().then(() => load());
  }, [load]);

  const handleVote = async (gameId: string) => {
    if (!user) {
      openAuthModal("login", "gotw_vote");
      return;
    }
    if (!week) return;
    setFeedback(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("cast_gotw_vote", {
      p_week_id: week.id,
      p_game_id: gameId,
    });
    if (error) {
      setFeedback(error.message);
      return;
    }
    setFeedback(isEn ? "Vote saved!" : "¡Voto registrado!");
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 bg-carbon border border-charcoal">
        <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" />
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="bg-carbon border border-arcade-magenta/50 p-6 flex flex-col sm:flex-row items-center justify-between gap-4 rounded-none">
        <div className="flex items-center gap-3 text-sm text-silver-gray">
          <AlertCircle className="h-5 w-5 text-arcade-magenta shrink-0" aria-hidden="true" />
          <div>
            <p className="font-display font-bold text-pure-white">
              {isEn ? "Could not load Game of the Week" : "No se pudo cargar el Juego de la Semana"}
            </p>
            <p className="text-xs font-mono text-muted-gray mt-0.5">{errorMsg}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-obsidian border border-steel hover:border-arcade-amber text-xs font-mono text-pure-white uppercase rounded-none cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? "Retry" : "Reintentar"}
        </button>
      </div>
    );
  }

  if (!week) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
        {isEn ? "No active GOTW week right now." : "No hay semana GOTW activa por ahora."}
      </div>
    );
  }

  const userInTop = myEntry ? leaderboard.some((e) => e.user_id === myEntry.user_id) : false;

  return (
    <div className="space-y-6">
      {!hideBanner && (
        <GotwBanner
          isoWeek={week.iso_week}
          gameSlug={week.game_slug}
          gameTitle={week.game_title}
          endsAtIso={week.ends_at}
          locale={locale}
        />
      )}

      {/* Weekly Top 10 Leaderboard */}
      <section className="bg-carbon border border-charcoal rounded-none overflow-hidden">
        <div className="px-4 py-3 border-b border-charcoal flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white flex items-center gap-2">
            <Trophy className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
            {isEn ? `Weekly Leaderboard · ${week.iso_week}` : `Tabla Semanal · ${week.iso_week}`}
          </h3>
          <span className="font-mono text-[11px] text-muted-gray tabular-nums">
            {totalPlayers} {isEn ? "players this week" : "jugadores esta semana"}
          </span>
        </div>

        {leaderboard.length === 0 ? (
          <div className="p-6 text-center text-xs text-muted-gray">
            {isEn
              ? `No scores recorded yet this week. Be the first to set a run in ${week.game_title}!`
              : `Aún no hay puntajes esta semana. ¡Sé el primero en registrar una partida en ${week.game_title}!`}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-charcoal bg-obsidian/60 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                  <th className="py-2 px-3 w-12">#</th>
                  <th className="py-2 px-3">{isEn ? "Player" : "Jugador"}</th>
                  <th className="py-2 px-3">{isEn ? "Projected Medal" : "Medalla Proyectada"}</th>
                  <th className="py-2 px-3 text-right">{isEn ? "Score" : "Puntaje"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/70 text-xs">
                {leaderboard.map((entry) => {
                  const medal = getMedalIcon(entry.projected_medal);
                  const isMe = user?.id === entry.user_id;
                  return (
                    <tr
                      key={entry.user_id}
                      className={isMe ? "bg-arcade-amber/10" : "hover:bg-obsidian/40"}
                    >
                      <td className="py-2.5 px-3 font-mono font-bold text-pure-white tabular-nums">
                        {entry.rank}
                      </td>
                      <td className="py-2.5 px-3">
                        <Link
                          href={localizePath(`/u/${encodeURIComponent(entry.username)}`, locale)}
                          className="inline-flex items-center gap-2 hover:text-arcade-amber transition-colors"
                        >
                          <DiceBearAvatar seed={entry.avatar_seed || entry.username} size={22} />
                          <UsernameWithBadge
                            username={entry.username}
                            clanTag={entry.clan_tag}
                            className="font-mono text-pure-white"
                          />
                        </Link>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1 font-mono text-[11px] ${medal.colorClass}`}>
                          <Icon icon={medal.icon} width={15} height={15} aria-hidden="true" />
                          {isEn ? medal.labelEn : medal.labelEs}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-arcade-amber tabular-nums">
                        {Number(entry.score).toLocaleString(numLocale)}
                      </td>
                    </tr>
                  );
                })}
                {myEntry && !userInTop && (
                  <tr className="bg-arcade-amber/10 border-t-2 border-arcade-amber/40">
                    <td className="py-2.5 px-3 font-mono font-bold text-arcade-amber tabular-nums">
                      #{myEntry.rank}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-2 font-mono text-pure-white">
                        <DiceBearAvatar seed={myEntry.avatar_seed || myEntry.username} size={22} />
                        {myEntry.username} ({isEn ? "You" : "Tú"})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-arcade-cyan">
                      {isEn ? "Participant (+25 AP)" : "Participante (+25 AP)"}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-arcade-amber tabular-nums">
                      {Number(myEntry.score).toLocaleString(numLocale)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {feedback && (
        <p className="text-xs font-mono text-arcade-amber">{feedback}</p>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white flex items-center gap-2">
            <Vote className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
            {isEn ? "Vote for next week" : "Vota por la próxima semana"}
          </h3>
          <span className="font-mono text-[11px] text-muted-gray tabular-nums">
            {candidates.reduce((acc, item) => acc + Number(item.votes_count || 0), 0)}{" "}
            {isEn ? "total votes" : "votos totales"}
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(() => {
            const totalVotes = candidates.reduce((acc, item) => acc + Number(item.votes_count || 0), 0);
            return candidates.map((c) => {
              const isVoted = myVote === c.game_id;
              const pct = computeGotwVoteShare(Number(c.votes_count || 0), totalVotes);
              const gameSlug = c.games?.slug || "";
              const slotLabel =
                c.slot_kind === "popular"
                  ? isEn ? "Popular" : "Popular"
                  : c.slot_kind === "underplayed"
                    ? isEn ? "Hidden Gem" : "Joyita oculta"
                    : isEn ? "Random" : "Aleatorio";
              const slotClass =
                c.slot_kind === "popular"
                  ? "border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber"
                  : c.slot_kind === "underplayed"
                    ? "border-arcade-cyan/50 bg-arcade-cyan/10 text-arcade-cyan"
                    : "border-charcoal bg-obsidian text-muted-gray";
              const gameMeta = [c.games?.year, c.games?.genre].filter(Boolean).join(" · ");

              return (
                <div
                  key={c.game_id}
                  className={`bg-carbon border ${isVoted ? "border-emerald-500/60" : "border-charcoal hover:border-steel"} flex flex-col justify-between rounded-none overflow-hidden transition-colors`}
                >
                  <div className="relative h-28 w-full bg-obsidian border-b border-charcoal overflow-hidden">
                    <GameImage
                      src={c.games?.cover_url}
                      alt={c.games?.title || "Arcade"}
                      preferThumb
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute top-2 left-2 px-1.5 py-0.5 border font-mono text-[9px] font-bold uppercase tracking-wider ${slotClass}`}
                    >
                      {slotLabel}
                    </span>
                  </div>

                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1">
                      <span className="font-mono text-[10px] uppercase text-arcade-cyan">
                        {c.games?.system || "ARCADE"}
                      </span>
                      {gameSlug ? (
                        <Link
                          href={localizePath(`/games/${encodeURIComponent(gameSlug)}`, locale)}
                          className="block font-display text-sm font-bold text-pure-white hover:text-arcade-amber transition-colors line-clamp-1"
                        >
                          {c.games?.title || "Arcade"}
                        </Link>
                      ) : (
                        <div className="font-display text-sm font-bold text-pure-white line-clamp-1">
                          {c.games?.title || "Arcade"}
                        </div>
                      )}
                      {gameMeta && (
                        <p className="font-mono text-[10px] text-muted-gray line-clamp-1">
                          {gameMeta}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                          <span className="text-muted-gray">
                            {c.votes_count} {isEn ? "votes" : "votos"}
                          </span>
                          <span className="text-pure-white font-bold">{pct}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-obsidian border border-charcoal overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${isVoted ? "bg-emerald-400" : "bg-arcade-amber"}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleVote(c.game_id)}
                        className={`w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase rounded-none cursor-pointer ${
                          isVoted
                            ? "bg-emerald-500/20 border border-emerald-500/50 text-emerald-400"
                            : "bg-arcade-amber text-pure-black hover:opacity-90"
                        }`}
                      >
                        {isVoted && <Check className="h-3 w-3" />}
                        {isVoted ? (isEn ? "Voted" : "Votado") : isEn ? "Vote" : "Votar"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* Past GOTW Podiums / Hall of Fame */}
      <section className="bg-carbon border border-charcoal p-5 space-y-4 rounded-none">
        <div className="flex items-center justify-between gap-2 border-b border-charcoal pb-3 flex-wrap">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white flex items-center gap-2">
            <Icon icon="game-icons:laurel-crown" className="h-4 w-4 text-arcade-amber" aria-hidden="true" />
            {isEn ? "Past GOTW Podiums" : "Semanas Anteriores · Salón de la Fama"}
          </h3>
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-gray tabular-nums">
            {history.length} {isEn ? "closed weeks" : "semanas cerradas"}
          </span>
        </div>

        {history.length === 0 ? (
          <p className="text-xs text-muted-gray">
            {isEn
              ? "The first closed GOTW week will appear here with its Top 3 medal podium."
              : "La primera semana GOTW cerrada aparecerá aquí con su podio Top 3 y medallas."}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {history.map((hw) => (
              <article
                key={hw.week_id}
                className="bg-obsidian border border-charcoal p-3.5 space-y-3 rounded-none"
              >
                <div className="flex items-center gap-3">
                  <GameImage
                    src={hw.cover_url || ""}
                    alt={hw.game_title}
                    preferThumb
                    loading="lazy"
                    containerClassName="relative h-12 w-12 shrink-0 bg-pure-black border border-charcoal overflow-hidden"
                    className="h-full w-full object-cover"
                    fallbackText=""
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-mono text-[10px] uppercase text-arcade-amber">
                      {hw.iso_week}
                    </div>
                    <Link
                      href={localizePath(`/games/${encodeURIComponent(hw.game_slug)}`, locale)}
                      className="block font-display text-sm font-bold text-pure-white hover:text-arcade-amber truncate"
                    >
                      {hw.game_title}
                    </Link>
                  </div>
                </div>
                {hw.podium.length === 0 ? (
                  <p className="text-[11px] font-mono text-muted-gray">
                    {isEn ? "No scores recorded." : "Sin puntajes registrados."}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {hw.podium.map((entry) => {
                      const medal = getMedalIcon(entry.medal_id);
                      return (
                        <div
                          key={`${hw.week_id}-${entry.user_id}`}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 bg-carbon border border-charcoal text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <Icon
                              icon={medal.icon}
                              className={`h-4 w-4 shrink-0 ${medal.colorClass}`}
                              aria-label={isEn ? medal.labelEn : medal.labelEs}
                            />
                            <Link
                              href={localizePath(`/u/${encodeURIComponent(entry.username)}`, locale)}
                              className="font-mono text-pure-white hover:text-arcade-amber truncate"
                            >
                              @{entry.username}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono text-[10px] tabular-nums">
                            <span className="text-silver-gray">
                              {Number(entry.score).toLocaleString(numLocale)}
                            </span>
                            {entry.reward_ap > 0 && (
                              <span className="text-arcade-amber font-bold">
                                +{entry.reward_ap} AP
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
