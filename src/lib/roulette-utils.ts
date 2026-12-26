/**
 * Pure filtering and selection helpers for the Arcade Roulette ("Dame una ficha").
 */

export interface RouletteCandidate {
  id: string;
  slug: string;
  title: string;
  system: string;
  genre?: string | null;
  has_leaderboard?: boolean;
  cover_url?: string | null;
}

export interface RouletteFilterOptions {
  system?: string;
  genre?: string;
  only1cc?: boolean;
  excludeSlugs?: ReadonlySet<string>;
  lastPickedSlug?: string | null;
}

export function filterRouletteCandidates<T extends RouletteCandidate>(
  games: T[],
  options: RouletteFilterOptions = {}
): T[] {
  const sys = options.system?.trim().toLowerCase();
  const genre = options.genre?.trim().toLowerCase();

  return games.filter((g) => {
    if (options.only1cc && !g.has_leaderboard) return false;
    if (sys && sys !== "all" && g.system.toLowerCase() !== sys) return false;
    if (genre && genre !== "all" && !(g.genre ?? "").toLowerCase().includes(genre)) {
      return false;
    }
    if (options.excludeSlugs && options.excludeSlugs.has(g.slug)) return false;
    return true;
  });
}

export function pickRandomRouletteGame<T extends RouletteCandidate>(
  candidates: T[],
  lastPickedSlug?: string | null,
  rng: () => number = Math.random
): T | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];

  const pool = lastPickedSlug
    ? candidates.filter((c) => c.slug !== lastPickedSlug)
    : candidates;
  const activePool = pool.length > 0 ? pool : candidates;
  const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * activePool.length);
  return activePool[idx] ?? activePool[0];
}
