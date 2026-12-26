"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Layers, Loader2, Search } from "lucide-react";
import { useInView } from "react-intersection-observer";
import type { CatalogGameSummary } from "@/types/game";
import { GameCard } from "@/components/games/game-card";
import { trackFilter, trackSearch } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  buildCatalogUrl,
  matchesDifficultyFilter,
  normalizeGenreParam,
  resolveCatalogDifficultyFilter,
  resolveCatalogSort,
  sortCatalogGames,
  type CatalogDifficultyFilter,
  type CatalogSort,
} from "@/lib/catalog-url-utils";

const PAGE_SIZE = 12;

export function CatalogGrid({ games }: { games: CatalogGameSummary[] }) {
  const { locale, t } = useTranslation();
  const [officialCols, setOfficialCols] = React.useState<Array<{ slug: string; title: string }>>([]);

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .from("collections")
      .select("slug, title")
      .eq("is_official", true)
      .order("title", { ascending: true })
      .limit(6)
      .then(
        ({ data }) => {
          if (active && Array.isArray(data)) {
            setOfficialCols(data as Array<{ slug: string; title: string }>);
          }
        },
        () => {
          // Non-fatal
        }
      );
    return () => {
      active = false;
    };
  }, []);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const sortParam = searchParams.get("sort");
  const genreParam = searchParams.get("genre");
  const diffParam = searchParams.get("difficulty");
  const queryParam = searchParams.get("q");

  const genres = React.useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      if (g.genre) set.add(g.genre);
    }
    return ["ALL", ...Array.from(set).sort()];
  }, [games]);

  const resolveGenre = React.useCallback(
    (param: string | null) => {
      const normalized = normalizeGenreParam(param)?.toLowerCase();
      if (!normalized) return "ALL";
      const match = genres.find((g) => g.toLowerCase() === normalized);
      return match ?? "ALL";
    },
    [genres]
  );

  const [query, setQuery] = React.useState(queryParam ?? "");
  const [selectedSort, setSelectedSort] = React.useState<CatalogSort>(() =>
    resolveCatalogSort(sortParam)
  );
  const [selectedGenre, setSelectedGenre] = React.useState(() =>
    resolveGenre(genreParam)
  );
  const [selectedDifficulty, setSelectedDifficulty] = React.useState<CatalogDifficultyFilter>(() =>
    resolveCatalogDifficultyFilter(diffParam)
  );

  const [prevSortParam, setPrevSortParam] = React.useState<string | null>(sortParam);
  const [prevGenreParam, setPrevGenreParam] = React.useState<string | null>(genreParam);
  const [prevDiffParam, setPrevDiffParam] = React.useState<string | null>(diffParam);
  const [prevQueryParam, setPrevQueryParam] = React.useState<string | null>(queryParam);
  const [visibleCount, setVisibleCount] = React.useState(PAGE_SIZE);
  const [difficultyMap, setDifficultyMap] = React.useState<Record<string, number>>({});
  const fetchedDiffIdsRef = React.useRef<Set<string>>(new Set());

  if (sortParam !== prevSortParam) {
    setPrevSortParam(sortParam);
    setSelectedSort(resolveCatalogSort(sortParam));
    setVisibleCount(PAGE_SIZE);
  }
  if (genreParam !== prevGenreParam) {
    setPrevGenreParam(genreParam);
    setSelectedGenre(resolveGenre(genreParam));
    setVisibleCount(PAGE_SIZE);
  }
  if (diffParam !== prevDiffParam) {
    setPrevDiffParam(diffParam);
    setSelectedDifficulty(resolveCatalogDifficultyFilter(diffParam));
    setVisibleCount(PAGE_SIZE);
  }
  if (queryParam !== prevQueryParam) {
    setPrevQueryParam(queryParam);
    setQuery(queryParam ?? "");
    setVisibleCount(PAGE_SIZE);
  }

  const { ref: sentinelRef, inView } = useInView({
    rootMargin: "300px 0px",
  });

  const syncUrl = React.useCallback(
    (next: { sort?: CatalogSort; genre?: string; difficulty?: CatalogDifficultyFilter; query?: string }) => {
      const nextSort = next.sort ?? selectedSort;
      const nextGenre = next.genre ?? selectedGenre;
      const nextDiff = next.difficulty ?? selectedDifficulty;
      const nextQuery = next.query ?? query;
      router.replace(
        buildCatalogUrl(pathname, {
          sort: nextSort,
          genre: nextGenre,
          difficulty: nextDiff,
          query: nextQuery,
        }),
        { scroll: false }
      );
    },
    [pathname, query, router, selectedDifficulty, selectedGenre, selectedSort]
  );

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const timer = setTimeout(() => {
      trackSearch(trimmed, games.length);
    }, 600);
    return () => clearTimeout(timer);
  }, [query, games.length]);

  const filteredAndSorted = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = games.filter((g) => {
      const matchesGenre = selectedGenre === "ALL" || g.genre === selectedGenre;
      if (!matchesGenre) return false;
      if (selectedDifficulty !== "ALL" && !matchesDifficultyFilter(difficultyMap[g.id], selectedDifficulty)) {
        return false;
      }
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        (g.manufacturer?.toLowerCase().includes(q) ?? false) ||
        (g.serie?.toLowerCase().includes(q) ?? false)
      );
    });
    return sortCatalogGames(filtered, selectedSort, difficultyMap);
  }, [difficultyMap, games, query, selectedDifficulty, selectedGenre, selectedSort]);

  const hasMore = visibleCount < filteredAndSorted.length;
  const visibleGames = filteredAndSorted.slice(0, visibleCount);
  const visibleIdsKey = visibleGames.map((g) => g.id).join(",");
  const needsFullDifficultyBatch =
    selectedDifficulty !== "ALL" ||
    selectedSort === "difficulty_asc" ||
    selectedSort === "difficulty_desc";

  React.useEffect(() => {
    const sourceIds = needsFullDifficultyBatch
      ? games.map((g) => g.id)
      : visibleGames.map((g) => g.id);
    const missingIds = sourceIds.filter((id) => !fetchedDiffIdsRef.current.has(id));
    if (missingIds.length === 0) return;

    for (const id of missingIds) fetchedDiffIdsRef.current.add(id);
    let active = true;
    const supabase = getSupabaseBrowserClient();
    supabase
      .rpc("get_games_1cc_difficulty_batch", { p_game_ids: missingIds })
      .then(
        ({ data }) => {
          if (!active || !data || typeof data !== "object") return;
          const incoming = data as Record<string, number | string>;
          setDifficultyMap((prev) => {
            const next = { ...prev };
            for (const [gid, val] of Object.entries(incoming)) {
              const num = Number(val);
              if (Number.isFinite(num) && num > 0) next[gid] = num;
            }
            return next;
          });
        },
        () => {
          // Non-fatal
        }
      );

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleIdsKey, needsFullDifficultyBatch]);

  React.useEffect(() => {
    if (!inView || !hasMore) return;
    const id = requestAnimationFrame(() => {
      setVisibleCount((prev) =>
        Math.min(prev + PAGE_SIZE, filteredAndSorted.length),
      );
    });
    return () => cancelAnimationFrame(id);
  }, [inView, hasMore, filteredAndSorted.length]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-gray" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const nextQuery = e.target.value;
              setQuery(nextQuery);
              setVisibleCount(PAGE_SIZE);
              syncUrl({ query: nextQuery });
            }}
            placeholder={t.games.searchPlaceholder}
            className="w-full bg-carbon border border-charcoal focus:border-steel outline-none pl-10 pr-4 py-2.5 text-sm font-mono text-pure-white placeholder:text-muted-gray rounded-none"
          />
        </div>
        <select
          aria-label={t.games.sortAriaLabel}
          value={selectedSort}
          onChange={(e) => {
            const nextSort = resolveCatalogSort(e.target.value);
            setSelectedSort(nextSort);
            setVisibleCount(PAGE_SIZE);
            trackFilter("sort", nextSort, "games_catalog");
            syncUrl({ sort: nextSort });
          }}
          className="bg-carbon border border-charcoal focus:border-steel outline-none px-4 py-2.5 text-sm font-mono text-silver-gray rounded-none cursor-pointer"
        >
          <option value="title">{t.games.sortTitle}</option>
          <option value="newest">{t.games.sortNewest}</option>
          <option value="downloads">{t.games.sortDownloads}</option>
          <option value="playtime">{t.games.sortPlaytime}</option>
          <option value="difficulty_asc">
            {locale === "en" ? "1CC: Easiest first" : "1CC: Más accesibles"}
          </option>
          <option value="difficulty_desc">
            {locale === "en" ? "1CC: Hardest first" : "1CC: Infierno primero"}
          </option>
        </select>
        <select
          aria-label={locale === "en" ? "Filter by 1CC difficulty" : "Filtrar por dificultad 1CC"}
          value={selectedDifficulty}
          onChange={(e) => {
            const nextDiff = resolveCatalogDifficultyFilter(e.target.value);
            setSelectedDifficulty(nextDiff);
            setVisibleCount(PAGE_SIZE);
            trackFilter("difficulty", nextDiff, "games_catalog");
            syncUrl({ difficulty: nextDiff });
          }}
          className="bg-carbon border border-charcoal focus:border-steel outline-none px-4 py-2.5 text-sm font-mono text-silver-gray rounded-none cursor-pointer"
        >
          <option value="ALL">
            {locale === "en" ? "All 1CC levels" : "Dificultad 1CC: Todas"}
          </option>
          <option value="accessible">{locale === "en" ? "Accessible (1.0–1.9)" : "Accesible (1.0–1.9)"}</option>
          <option value="challenging">{locale === "en" ? "Challenging (2.0–2.9)" : "Retador (2.0–2.9)"}</option>
          <option value="hard">{locale === "en" ? "Hard (3.0–3.9)" : "Duro (3.0–3.9)"}</option>
          <option value="brutal">{locale === "en" ? "Brutal (4.0–4.5)" : "Brutal (4.0–4.5)"}</option>
          <option value="hell">{locale === "en" ? "1CC Hell (4.6–5.0)" : "Infierno 1CC (4.6–5.0)"}</option>
        </select>
        <select
          aria-label={t.games.filterGenreAriaLabel}
          value={selectedGenre}
          onChange={(e) => {
            const nextGenre = e.target.value;
            setSelectedGenre(nextGenre);
            setVisibleCount(PAGE_SIZE);
            trackFilter("genre", nextGenre, "games_catalog");
            syncUrl({ genre: nextGenre });
          }}
          className="bg-carbon border border-charcoal focus:border-steel outline-none px-4 py-2.5 text-sm font-mono text-silver-gray rounded-none cursor-pointer"
        >
          <option value="ALL">{t.games.allGenresLabel} ({games.length})</option>
          {genres
            .filter((g) => g !== "ALL")
            .map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
        </select>
      </div>

      {officialCols.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray shrink-0">
            <Layers className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
            {locale === "en" ? "Curated" : "Curadas"}:
          </span>
          {officialCols.map((col) => (
            <Link
              key={col.slug}
              href={localizePath(`/collections?collection=${encodeURIComponent(col.slug)}`, locale)}
              className="px-2.5 py-1 bg-carbon border border-charcoal hover:border-arcade-amber font-mono text-[11px] text-silver-gray hover:text-pure-white whitespace-nowrap shrink-0 rounded-none transition-colors"
            >
              {col.title}
            </Link>
          ))}
        </div>
      )}

      {filteredAndSorted.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-10 text-center text-sm font-mono text-muted-gray rounded-none">
          {t.games.noGamesFound}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleGames.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                difficultyScore={difficultyMap[game.id] ?? null}
              />
            ))}
          </div>

          {hasMore && (
            <div ref={sentinelRef} className="py-6 flex justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
