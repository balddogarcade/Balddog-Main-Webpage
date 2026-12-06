export const RANKINGS_TABS = ["global", "game", "replays", "stats"] as const;

export type RankingsTab = (typeof RANKINGS_TABS)[number];

const TAB_ALIASES: Record<string, RankingsTab> = {
  global: "global",
  "ranking-global": "global",
  game: "game",
  "por-juego": "game",
  "1cc": "game",
  replays: "replays",
  repeticiones: "replays",
  stats: "stats",
  estadisticas: "stats",
};

/**
 * Resolves a `?tab=` query parameter (including friendly Spanish aliases)
 * into a valid RankingsTab, defaulting to `"global"`.
 */
export function resolveRankingsTab(param: string | null | undefined): RankingsTab {
  const normalized = param?.trim().toLowerCase();
  if (!normalized) return "global";
  return TAB_ALIASES[normalized] ?? "global";
}

/**
 * Resolves a `?game=` query parameter (matching either `slug` or `id`)
 * against the available ranked games list, falling back to the first game.
 */
export function resolveRankingsGameId(
  games: ReadonlyArray<{ id: string; slug: string }>,
  param: string | null | undefined
): string {
  const normalized = param?.trim().toLowerCase();
  if (normalized) {
    const match = games.find(
      (g) => g.slug.toLowerCase() === normalized || g.id.toLowerCase() === normalized
    );
    if (match) return match.id;
  }
  return games[0]?.id ?? "";
}

/**
 * Builds the shareable `/rankings` URL with `?tab=` (and `&game=` when on the game tab).
 */
export function buildRankingsUrl(
  pathname: string,
  tab: RankingsTab,
  gameSlug?: string | null
): string {
  const params = new URLSearchParams();
  params.set("tab", tab);
  if (tab === "game" && gameSlug?.trim()) {
    params.set("game", gameSlug.trim());
  }
  return `${pathname}?${params.toString()}`;
}
