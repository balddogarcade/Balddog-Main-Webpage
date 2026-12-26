import type { PublicGame } from "@/types/game";

export const CATALOG_SORTS = ["title", "newest", "downloads", "playtime"] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

const SORT_ALIASES: Record<string, CatalogSort> = {
  title: "title",
  az: "title",
  alfabetico: "title",
  newest: "newest",
  "mas-nuevo": "newest",
  "mas-nuevos": "newest",
  nuevos: "newest",
  recent: "newest",
  downloads: "downloads",
  descargas: "downloads",
  "mas-descargados": "downloads",
  playtime: "playtime",
  tiempo: "playtime",
  "tiempo-jugado": "playtime",
  "mas-jugados": "playtime",
};

const GENRE_ALIASES: Record<string, string> = {
  "shooter / flying vertical": "Shooter / Flying",
  "shooter / flying horizontal": "Shooter / Flying",
  "shooter / flying diagonal": "Shooter / Flying",
  "shooter / flying (chase view)": "Shooter / Flying",
};

/**
 * Normalizes a `?genre=` query parameter, mapping legacy flying shooter subgenres
 * to the canonical `"Shooter / Flying"` genre.
 */
export function normalizeGenreParam(param: string | null | undefined): string | null {
  const trimmed = param?.trim();
  if (!trimmed) return null;
  return GENRE_ALIASES[trimmed.toLowerCase()] ?? trimmed;
}

/**
 * Resolves a `?sort=` query parameter (including Spanish aliases) into a valid CatalogSort,
 * defaulting to `"title"`.
 */
export function resolveCatalogSort(param: string | null | undefined): CatalogSort {
  const normalized = param?.trim().toLowerCase();
  if (!normalized) return "title";
  return SORT_ALIASES[normalized] ?? "title";
}

export interface CatalogUrlState {
  sort?: CatalogSort;
  genre?: string | null;
  query?: string | null;
}

/**
 * Builds a shareable/concatenable `/games/` URL preserving sort, genre and search query.
 */
export function buildCatalogUrl(pathname: string, state: CatalogUrlState): string {
  const params = new URLSearchParams();
  if (state.sort && state.sort !== "title") {
    params.set("sort", state.sort);
  }
  const genre = state.genre?.trim();
  if (genre && genre !== "ALL") {
    params.set("genre", genre);
  }
  const query = state.query?.trim();
  if (query) {
    params.set("q", query);
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/**
 * Returns a new sorted array of catalog games according to the active sort mode.
 */
export function sortCatalogGames<
  T extends Pick<PublicGame, "title" | "created_at" | "download_count" | "total_play_seconds">,
>(games: readonly T[], sort: CatalogSort): T[] {
  const copy = [...games];
  if (sort === "title") {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sort === "newest") {
    return copy.sort((a, b) => {
      const timeA = Date.parse(a.created_at || "") || 0;
      const timeB = Date.parse(b.created_at || "") || 0;
      if (timeB !== timeA) return timeB - timeA;
      return a.title.localeCompare(b.title);
    });
  }
  if (sort === "downloads") {
    return copy.sort((a, b) => {
      const diff = (b.download_count ?? 0) - (a.download_count ?? 0);
      if (diff !== 0) return diff;
      return a.title.localeCompare(b.title);
    });
  }
  return copy.sort((a, b) => {
    const diff = (b.total_play_seconds ?? 0) - (a.total_play_seconds ?? 0);
    if (diff !== 0) return diff;
    return a.title.localeCompare(b.title);
  });
}
