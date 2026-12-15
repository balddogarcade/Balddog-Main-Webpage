"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Check,
  Clock,
  Gamepad2,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import {
  buildMyReplayModalItem,
  computeScoresSummary,
  filterAndSortScores,
  formatRelativeDate,
  type EnrichedHighScore,
  type ScoreSortOption,
  type ScoreStatusFilter,
} from "@/lib/profile-data";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface MyScoresTabProps {
  scores: EnrichedHighScore[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  userProfile: {
    username: string;
    avatar_seed?: string | null;
    country_code?: string | null;
  };
  supabaseUrl: string;
  onPlayReplay: (replay: LatestReplayItem) => void;
}

function getRankBadgeClasses(rank: number): string {
  if (rank === 1) {
    return "bg-arcade-amber/15 border-arcade-amber/60 text-arcade-amber";
  }
  if (rank === 2 || rank === 3) {
    return "bg-pure-white/10 border-steel text-pure-white";
  }
  return "bg-obsidian border-charcoal text-silver-gray";
}

function VerificationBadge({ status }: { status: string }) {
  if (status === "verified") {
    return (
      <span className="inline-flex items-center gap-1 bg-emerald-500/15 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase text-emerald-300 rounded-none">
        <ShieldCheck className="h-3 w-3" />
        Replay Verificado
      </span>
    );
  }
  if (status === "verifying") {
    return (
      <span className="inline-flex items-center gap-1 bg-arcade-amber/15 border border-arcade-amber/40 px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase text-arcade-amber rounded-none">
        <Loader2 className="h-3 w-3 animate-spin" />
        Verificando
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 bg-graphite border border-charcoal px-1.5 py-0.5 text-[10px] font-mono font-bold uppercase text-silver-gray rounded-none">
      <Clock className="h-3 w-3" />
      1CC Pendiente
    </span>
  );
}

export function MyScoresTab({
  scores,
  loading,
  error,
  onRetry,
  userProfile,
  supabaseUrl,
  onPlayReplay,
}: MyScoresTabProps) {
  const { locale, t } = useTranslation();
  const [query, setQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<ScoreStatusFilter>("all");
  const [sortBy, setSortBy] = React.useState<ScoreSortOption>("recent");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const summary = React.useMemo(() => computeScoresSummary(scores), [scores]);
  const filtered = React.useMemo(
    () =>
      filterAndSortScores(scores, {
        query,
        status: statusFilter,
        sort: sortBy,
      }),
    [scores, query, statusFilter, sortBy]
  );

  const handleShare = async (replay: LatestReplayItem) => {
    const url = `${window.location.origin}${localizePath(`/replays/${encodeURIComponent(replay.id)}`, locale)}`;
    const text = t.profile.scores.shareTemplate
      .replace("{game}", replay.game_title)
      .replace("{score}", replay.score.toLocaleString(locale === "en" ? "en-US" : "es-ES"));

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: `${replay.game_title} — bald.dog ARCADE`, text, url });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(replay.id);
      setTimeout(() => setCopiedId((prev) => (prev === replay.id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-20 bg-carbon border border-charcoal animate-pulse"
            />
          ))}
        </div>
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-20 bg-carbon border border-charcoal animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-carbon border border-arcade-magenta/60 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="font-display text-sm font-bold uppercase text-arcade-magenta">
            {t.profile.scores.loadErrorTitle}
          </p>
          <p className="text-xs font-mono text-silver-gray">{error}</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 border border-steel bg-obsidian hover:border-pure-white px-3 py-2 text-xs font-mono uppercase text-pure-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t.common.retry}
        </button>
      </div>
    );
  }

  if (scores.length === 0) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 bg-obsidian border border-charcoal flex items-center justify-center">
          <Trophy className="h-6 w-6 text-arcade-amber" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold uppercase text-pure-white">
            {t.profile.scores.emptyTitle}
          </h3>
          <p className="text-xs font-mono text-muted-gray max-w-md mx-auto">
            {t.profile.scores.emptyDesc}
          </p>
        </div>
        <Link
          href={localizePath("/games", locale)}
          className="inline-flex items-center gap-2 bg-pure-white text-pure-black hover:bg-silver-gray px-4 py-2 text-xs font-display font-bold uppercase tracking-wider transition-colors"
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          {t.profile.scores.exploreCatalog}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.scores.kpiRecords}
          </div>
          <div className="font-display text-xl font-bold text-pure-white">
            {summary.totalRecords}
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.scores.kpiVerified}
          </div>
          <div className="font-display text-xl font-bold text-emerald-400">
            {summary.verifiedCount}
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.scores.kpiPodiums}
          </div>
          <div className="font-display text-xl font-bold text-arcade-amber">
            {summary.podiumCount}
            <span className="ml-1.5 text-xs font-mono font-normal text-muted-gray">
              ({summary.firstPlacesCount} × #1)
            </span>
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.scores.kpiBestScore}
          </div>
          <div className="font-mono text-lg sm:text-xl font-bold text-pure-white truncate">
            {summary.bestScore.toLocaleString(locale === "en" ? "en-US" : "es-ES")}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-carbon border border-charcoal p-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-3.5 w-3.5 text-muted-gray absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.profile.scores.searchPlaceholder}
            className="w-full bg-obsidian border border-charcoal pl-8 pr-3 py-1.5 text-xs font-mono text-pure-white placeholder:text-muted-gray outline-none focus:border-steel"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex border border-charcoal bg-obsidian">
            {(
              [
                { id: "all", label: t.profile.scores.filterAll },
                { id: "verified", label: t.profile.scores.filterVerified },
                { id: "pending", label: t.profile.scores.filterPending },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                className={`px-2.5 py-1.5 text-[11px] font-mono uppercase transition-colors cursor-pointer ${
                  statusFilter === opt.id
                    ? "bg-pure-white text-pure-black font-bold"
                    : "text-silver-gray hover:text-pure-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ScoreSortOption)}
            aria-label={t.profile.scores.sortAria}
            className="bg-obsidian border border-charcoal px-2.5 py-1.5 text-[11px] font-mono uppercase text-silver-gray outline-none focus:border-steel"
          >
            <option value="recent">{t.profile.scores.sortRecent}</option>
            <option value="score_desc">{t.profile.scores.sortScoreDesc}</option>
            <option value="rank_asc">Best Rank</option>
          </select>
        </div>
      </div>

      {/* Records List */}
      {filtered.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-6 text-center text-xs font-mono text-muted-gray">
          {t.profile.scores.noFilteredResults}
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((item) => {
            const replayItem = buildMyReplayModalItem(item, userProfile, supabaseUrl);
            const dateLabel = formatRelativeDate(item.updated_at || item.achieved_at, locale);

            return (
              <div
                key={item.id}
                className="bg-carbon border border-charcoal hover:border-steel transition-colors p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Link
                    href={item.game_slug ? `/games/${encodeURIComponent(item.game_slug)}` : "/games"}
                    className="relative h-14 w-11 shrink-0 bg-obsidian border border-charcoal overflow-hidden flex items-center justify-center"
                  >
                    {item.cover_url ? (
                      <Image
                        src={item.cover_url}
                        alt={item.game_title}
                        fill
                        unoptimized
                        className="object-contain"
                        sizes="44px"
                      />
                    ) : (
                      <Gamepad2 className="h-5 w-5 text-muted-gray" />
                    )}
                  </Link>

                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.game_slug ? (
                        <Link
                          href={`/games/${encodeURIComponent(item.game_slug)}`}
                          className="font-display text-sm sm:text-base font-bold text-pure-white hover:text-arcade-magenta transition-colors truncate"
                        >
                          {item.game_title}
                        </Link>
                      ) : (
                        <span className="font-display text-sm sm:text-base font-bold text-pure-white truncate">
                          {item.game_title}
                        </span>
                      )}
                      {item.system && (
                        <span className="bg-obsidian border border-charcoal px-1.5 py-0.5 text-[10px] font-mono uppercase text-muted-gray">
                          {item.system}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      {item.rank > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-bold ${getRankBadgeClasses(item.rank)}`}
                        >
                          <Trophy className="h-3 w-3" />
                          #{item.rank} de {item.total_players}
                        </span>
                      )}
                      <VerificationBadge status={item.verification_status} />
                      {dateLabel && (
                        <span className="text-[10px] text-muted-gray">{dateLabel}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 border-t sm:border-t-0 border-charcoal pt-2.5 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-base sm:text-lg font-bold text-arcade-amber">
                      {item.score.toLocaleString("es-ES")} PTS
                    </div>
                  </div>

                  {replayItem && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleShare(replayItem)}
                        title={t.profile.scores.shareReplayAria}
                        aria-label={t.profile.scores.shareReplayAria}
                        className="inline-flex items-center justify-center border border-steel bg-obsidian text-silver-gray hover:text-pure-white hover:border-pure-white px-2.5 py-1.5 text-[11px] font-mono transition-colors cursor-pointer"
                      >
                        {copiedId === replayItem.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlayReplay(replayItem)}
                        className="inline-flex items-center gap-1.5 bg-pure-white text-pure-black hover:bg-silver-gray px-3 py-1.5 text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Replay
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
