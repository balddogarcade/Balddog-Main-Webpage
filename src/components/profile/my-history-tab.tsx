"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  Gamepad2,
  History,
  Loader2,
  Monitor,
  RefreshCw,
  Search,
  Users,
  Wifi,
} from "lucide-react";
import { formatPlayDuration } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import {
  computeHistorySummary,
  filterMatches,
  formatRelativeDate,
  type EnrichedMatch,
  type HistoryModeFilter,
} from "@/lib/profile-data";

interface MyHistoryTabProps {
  matches: EnrichedMatch[];
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  onRetry: () => void;
  onLoadMore: () => void;
}

export function MyHistoryTab({
  matches,
  loading,
  loadingMore,
  hasMore,
  error,
  onRetry,
  onLoadMore,
}: MyHistoryTabProps) {
  const { locale, t } = useTranslation();
  const [query, setQuery] = React.useState("");
  const [modeFilter, setModeFilter] = React.useState<HistoryModeFilter>("all");

  const summary = React.useMemo(() => computeHistorySummary(matches), [matches]);
  const filtered = React.useMemo(
    () => filterMatches(matches, { query, mode: modeFilter }),
    [matches, query, modeFilter]
  );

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
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-16 bg-carbon border border-charcoal animate-pulse"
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
            Error cargando el historial de partidas
          </p>
          <p className="text-xs font-mono text-silver-gray">{error}</p>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 border border-steel bg-obsidian hover:border-pure-white px-3 py-2 text-xs font-mono uppercase text-pure-white cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Reintentar
        </button>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="bg-carbon border border-charcoal p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 bg-obsidian border border-charcoal flex items-center justify-center">
          <History className="h-6 w-6 text-arcade-magenta" />
        </div>
        <div className="space-y-1">
          <h3 className="font-display text-base font-bold uppercase text-pure-white">
            {t.profile.history.emptyTitle}
          </h3>
          <p className="text-xs font-mono text-muted-gray max-w-md mx-auto">
            {t.profile.history.emptyDesc}
          </p>
        </div>
        <Link
          href={localizePath("/games", locale)}
          className="inline-flex items-center gap-2 bg-pure-white text-pure-black hover:bg-silver-gray px-4 py-2 text-xs font-display font-bold uppercase tracking-wider transition-colors"
        >
          <Gamepad2 className="h-3.5 w-3.5" />
          {t.profile.history.goToCatalog}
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
            {t.profile.history.kpiLoaded}
          </div>
          <div className="font-display text-xl font-bold text-pure-white">
            {summary.totalMatches}
            {hasMore && (
              <span className="ml-1 text-xs font-mono font-normal text-muted-gray">+</span>
            )}
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.history.kpiPlaytime}
          </div>
          <div className="font-display text-xl font-bold text-pure-white">
            {formatPlayDuration(summary.totalDurationSeconds)}
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.history.kpiUniqueGames}
          </div>
          <div className="font-display text-xl font-bold text-arcade-amber">
            {summary.uniqueGamesCount}
          </div>
        </div>

        <div className="bg-carbon border border-charcoal p-3.5 space-y-1">
          <div className="text-[10px] font-mono uppercase text-muted-gray">
            {t.profile.history.kpiNetplay}
          </div>
          <div className="font-display text-xl font-bold text-arcade-magenta">
            {summary.netplayCount}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-carbon border border-charcoal p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="h-3.5 w-3.5 text-muted-gray absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.profile.history.filterPlaceholder}
            className="w-full bg-obsidian border border-charcoal pl-8 pr-3 py-1.5 text-xs font-mono text-pure-white placeholder:text-muted-gray outline-none focus:border-steel"
          />
        </div>

        <div className="inline-flex border border-charcoal bg-obsidian self-start sm:self-auto">
          {(
            [
              { id: "all", label: t.profile.history.filterAll },
              { id: "local", label: t.profile.history.filterLocal },
              { id: "netplay", label: t.profile.history.filterNetplay },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setModeFilter(opt.id)}
              className={`px-3 py-1.5 text-[11px] font-mono uppercase transition-colors cursor-pointer ${
                modeFilter === opt.id
                  ? "bg-pure-white text-pure-black font-bold"
                  : "text-silver-gray hover:text-pure-white"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Match Rows */}
      {filtered.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-6 text-center text-xs font-mono text-muted-gray">
          {t.profile.history.noFilteredResults}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((m) => {
            const isNetplay = (m.mode || "").toLowerCase() !== "local";
            const dateLabel = formatRelativeDate(m.played_at, locale);
            const hasScore = m.score !== null && m.score > 0;

            return (
              <div
                key={m.id}
                className="bg-carbon border border-charcoal hover:border-steel transition-colors p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <Link
                    href={m.game_slug ? `/games/${encodeURIComponent(m.game_slug)}` : "/games"}
                    className="relative h-12 w-9 shrink-0 bg-obsidian border border-charcoal overflow-hidden flex items-center justify-center"
                  >
                    {m.cover_url ? (
                      <Image
                        src={m.cover_url}
                        alt={m.game_title}
                        fill
                        unoptimized
                        className="object-contain"
                        sizes="36px"
                      />
                    ) : (
                      <Gamepad2 className="h-4 w-4 text-muted-gray" />
                    )}
                  </Link>

                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {m.game_slug ? (
                        <Link
                          href={`/games/${encodeURIComponent(m.game_slug)}`}
                          className="font-display text-sm font-bold text-pure-white hover:text-arcade-magenta transition-colors truncate"
                        >
                          {m.game_title}
                        </Link>
                      ) : (
                        <span className="font-display text-sm font-bold text-pure-white truncate">
                          {m.game_title}
                        </span>
                      )}
                      {m.system && (
                        <span className="bg-obsidian border border-charcoal px-1.5 py-0.5 text-[10px] font-mono uppercase text-muted-gray">
                          {m.system}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-gray">
                      {isNetplay ? (
                        <span className="inline-flex items-center gap-1 bg-arcade-magenta/15 border border-arcade-magenta/40 px-1.5 py-0.5 text-[10px] font-bold uppercase text-arcade-magenta">
                          <Wifi className="h-3 w-3" />
                          {m.mode.toUpperCase()}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 bg-obsidian border border-charcoal px-1.5 py-0.5 text-[10px] font-bold uppercase text-silver-gray">
                          <Monitor className="h-3 w-3" />
                          LOCAL
                        </span>
                      )}

                      {isNetplay && m.player_count > 1 && (
                        <span className="inline-flex items-center gap-1 text-[10px] text-silver-gray">
                          <Users className="h-3 w-3" />
                          {m.player_count} jugadores
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatPlayDuration(m.duration_seconds)}
                      </span>

                      {dateLabel && <span>· {dateLabel}</span>}
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {hasScore ? (
                    <span className="font-mono text-sm font-bold text-pure-white">
                      {m.score!.toLocaleString("es-ES")}{" "}
                      <span className="text-[10px] text-muted-gray">PTS</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[11px] uppercase text-muted-gray">
                      Sin puntaje
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Load More */}
      {hasMore && (
        <div className="pt-1 flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={onLoadMore}
            className="inline-flex items-center gap-2 border border-steel bg-carbon hover:border-pure-white px-4 py-2 text-xs font-mono uppercase text-pure-white disabled:opacity-50 cursor-pointer"
          >
            {loadingMore && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loadingMore ? t.common.loading : t.profile.history.loadMore}
          </button>
        </div>
      )}
    </div>
  );
}
