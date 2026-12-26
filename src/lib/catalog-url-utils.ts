import type { PublicGame } from "@/types/game";

export const CATALOG_SORTS = [
  "title",
  "newest",
  "downloads",
  "playtime",
  "difficulty_asc",
  "difficulty_desc",
] as const;

export type CatalogSort = (typeof CATALOG_SORTS)[number];

export const CATALOG_DIFFICULTY_FILTERS = [
  "ALL",
  "accessible",
  "challenging",
  "hard",
  "brutal",
  "hell",
] as const;

export type CatalogDifficultyFilter = (typeof CATALOG_DIFFICULTY_FILTERS)[number];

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
  difficulty_asc: "difficulty_asc",
  "dificultad-asc": "difficulty_asc",
  easy: "difficulty_asc",
  difficulty_desc: "difficulty_desc",
  "dificultad-desc": "difficulty_desc",
  hard: "difficulty_desc",
};

export function resolveCatalogDifficultyFilter(
  param: string | null | undefined
): CatalogDifficultyFilter {
  const normalized = param?.trim().toLowerCase();
  if (!normalized) return "ALL";
  if ((CATALOG_DIFFICULTY_FILTERS as readonly string[]).includes(normalized)) {
    return normalized as CatalogDifficultyFilter;
  }
  return "ALL";
}

export function matchesDifficultyFilter(
  score: number | null | undefined,
  filter: CatalogDifficultyFilter
): boolean {
  if (filter === "ALL") return true;
  if (score === null || score === undefined || !Number.isFinite(score) || score <= 0) {
    return false;
  }
  switch (filter) {
    case "accessible":
      return score >= 1.0 && score < 2.0;
    case "challenging":
      return score >= 2.0 && score < 3.0;
    case "hard":
      return score >= 3.0 && score < 4.0;
    case "brutal":
      return score >= 4.0 && score < 4.6;
    case "hell":
      return score >= 4.6;
  }
}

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
  difficulty?: CatalogDifficultyFilter;
  query?: string | null;
}

/**
 * Builds a shareable/concatenable `/games/` URL preserving sort, genre, difficulty and search query.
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
  if (state.difficulty && state.difficulty !== "ALL") {
    params.set("difficulty", state.difficulty);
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
  T extends Pick<PublicGame, "title" | "created_at" | "download_count" | "total_play_seconds"> & {
    id?: string;
  },
>(
  games: readonly T[],
  sort: CatalogSort,
  difficultyMap?: Record<string, number>
): T[] {
  const copy = [...games];
  if (sort === "title") {
    return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
  if (sort === "difficulty_asc" || sort === "difficulty_desc") {
    return copy.sort((a, b) => {
      const da = a.id ? difficultyMap?.[a.id] : undefined;
      const db = b.id ? difficultyMap?.[b.id] : undefined;
      const hasA = typeof da === "number" && Number.isFinite(da) && da > 0;
      const hasB = typeof db === "number" && Number.isFinite(db) && db > 0;
      if (hasA && !hasB) return -1;
      if (!hasA && hasB) return 1;
      if (hasA && hasB && da !== db) {
        return sort === "difficulty_asc" ? da - db : db - da;
      }
      return a.title.localeCompare(b.title);
    });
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
