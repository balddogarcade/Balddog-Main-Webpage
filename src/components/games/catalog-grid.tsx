"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { GameCard } from "@/components/games/game-card";
import { trackEvent, trackFilter } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  buildCatalogUrl,
  resolveCatalogSort,
  sortCatalogGames,
  type CatalogSort,
} from "@/lib/catalog-url-utils";

export function CatalogGrid({ games }: { games: PublicGame[] }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const sortParam = searchParams.get("sort");
  const genreParam = searchParams.get("genre");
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
      if (!param) return "ALL";
      const normalized = param.trim().toLowerCase();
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

  const [prevSortParam, setPrevSortParam] = React.useState<string | null>(sortParam);
  const [prevGenreParam, setPrevGenreParam] = React.useState<string | null>(genreParam);
  const [prevQueryParam, setPrevQueryParam] = React.useState<string | null>(queryParam);

  if (sortParam !== prevSortParam) {
    setPrevSortParam(sortParam);
    setSelectedSort(resolveCatalogSort(sortParam));
  }
  if (genreParam !== prevGenreParam) {
    setPrevGenreParam(genreParam);
    setSelectedGenre(resolveGenre(genreParam));
  }
  if (queryParam !== prevQueryParam) {
    setPrevQueryParam(queryParam);
    setQuery(queryParam ?? "");
  }

  const syncUrl = React.useCallback(
    (next: { sort?: CatalogSort; genre?: string; query?: string }) => {
      const nextSort = next.sort ?? selectedSort;
      const nextGenre = next.genre ?? selectedGenre;
      const nextQuery = next.query ?? query;
      router.replace(
        buildCatalogUrl(pathname, {
          sort: nextSort,
          genre: nextGenre,
          query: nextQuery,
        }),
        { scroll: false }
      );
    },
    [pathname, query, router, selectedGenre, selectedSort]
  );

  React.useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;
    const timer = setTimeout(() => {
      trackEvent("catalog_search", {
        search_term: trimmed,
        results_count: games.length,
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [query, games.length]);

  const filteredAndSorted = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = games.filter((g) => {
      const matchesGenre = selectedGenre === "ALL" || g.genre === selectedGenre;
      if (!matchesGenre) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.slug.toLowerCase().includes(q) ||
        (g.manufacturer?.toLowerCase().includes(q) ?? false) ||
        (g.serie?.toLowerCase().includes(q) ?? false)
      );
    });
    return sortCatalogGames(filtered, selectedSort);
  }, [games, query, selectedGenre, selectedSort]);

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
            trackFilter("sort", nextSort, "games_catalog");
            syncUrl({ sort: nextSort });
          }}
          className="bg-carbon border border-charcoal focus:border-steel outline-none px-4 py-2.5 text-sm font-mono text-silver-gray rounded-none cursor-pointer"
        >
          <option value="title">{t.games.sortTitle}</option>
          <option value="newest">{t.games.sortNewest}</option>
          <option value="downloads">{t.games.sortDownloads}</option>
          <option value="playtime">{t.games.sortPlaytime}</option>
        </select>
        <select
          aria-label={t.games.filterGenreAriaLabel}
          value={selectedGenre}
          onChange={(e) => {
            const nextGenre = e.target.value;
            setSelectedGenre(nextGenre);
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

      {filteredAndSorted.length === 0 ? (
        <div className="bg-carbon border border-charcoal p-10 text-center text-sm font-mono text-muted-gray rounded-none">
          {t.games.noGamesFound}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filteredAndSorted.map((game) => (
            <GameCard key={game.id} game={game} />
          ))}
        </div>
      )}
    </div>
  );
}
