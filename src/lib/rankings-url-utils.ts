export const RANKINGS_TABS = ["global", "game", "replays", "gotw", "bounties", "pulse", "stats"] as const;

export type RankingsTab = (typeof RANKINGS_TABS)[number];

export interface RankingsTabMeta {
  label: string;
  title: string;
  description: string;
}

export const RANKINGS_TAB_META: Record<RankingsTab, RankingsTabMeta> = {
  global: {
    label: "Ranking Global",
    title: "Ranking Global 1CC — Mejores Jugadores Arcade",
    description:
      "Clasificación global de jugadores en bald.dog ARCADE ordenada por puntos totales y récords 1CC verificados por RAM.",
  },
  game: {
    label: "Récords por Juego",
    title: "Récords 1CC por Juego — NeoGeo y CPS2",
    description:
      "Explora las tablas de récords 1CC verificados juego por juego en bald.dog ARCADE y reproduce sus partidas en el navegador.",
  },
  replays: {
    label: "Repeticiones",
    title: "Repeticiones Arcade Verificadas — Replays 1CC",
    description:
      "Mira repeticiones reales de partidas 1CC auditadas cuadro a cuadro directamente desde tu navegador en bald.dog ARCADE.",
  },
  gotw: {
    label: "GOTW",
    title: "Juego de la Semana (GOTW) — Ranking y Votación",
    description:
      "Participa en el Juego de la Semana autogestionado y vota por el próximo título clásico de bald.dog ARCADE.",
  },
  bounties: {
    label: "Bounties",
    title: "Tablón de Bounties — Retos en Arcade Points",
    description:
      "Explora recompensas comunitarias en Arcade Points (AP) con escrow automático y quema deflacionaria del 5%.",
  },
  pulse: {
    label: "Pulso",
    title: "Pulso del Arcade — Actividad en Vivo",
    description:
      "Actividad en vivo de bald.dog ARCADE: récords 1CC verificados, bounties activos, nuevos juegos y jugadores recientes.",
  },
  stats: {
    label: "Estadísticas",
    title: "Estadísticas de Comunidad y Telemetría Arcade",
    description:
      "Métricas en vivo de bald.dog ARCADE: países activos, rangos de jugadores, géneros más jugados y partidas diarias.",
  },
};

const TAB_ALIASES: Record<string, RankingsTab> = {
  global: "global",
  "ranking-global": "global",
  game: "game",
  "por-juego": "game",
  "1cc": "game",
  replays: "replays",
  repeticiones: "replays",
  gotw: "gotw",
  "juego-de-la-semana": "gotw",
  bounties: "bounties",
  recompensas: "bounties",
  pulse: "pulse",
  pulso: "pulse",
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
 * Builds the canonical static `/rankings/<tab>/` URL (plus `?game=` when on the game tab).
 */
export function buildRankingsUrl(
  _pathname: string,
  tab: RankingsTab,
  gameSlug?: string | null,
  locale?: "es" | "en"
): string {
  const prefix = locale ? `/${locale}` : "";
  const base = `${prefix}/rankings/${tab}/`;
  if (tab === "game" && gameSlug?.trim()) {
    const params = new URLSearchParams();
    params.set("game", gameSlug.trim());
    return `${base}?${params.toString()}`;
  }
  return base;
}
