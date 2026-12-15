import type { SupabaseClient } from "@supabase/supabase-js";
import type { LatestReplayItem } from "@/lib/arcade-stats";

export interface RawMyHighScoreRow {
  id: string;
  game_id: string;
  score: number;
  achieved_at: string;
  updated_at?: string | null;
  rank: number;
  total_players: number;
  replay_path: string | null;
  replay_size_bytes: number | null;
  verification_status: string;
}

export interface RawMyMatchRow {
  id: string;
  game_id: string;
  mode: string;
  room_id: string | null;
  players_json: unknown;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number;
  score: number | null;
}

export interface GameMetaRow {
  id: string;
  slug: string;
  title: string;
  system: string;
  cover_url: string | null;
  rom_filename: string | null;
  ipfs_cid: string | null;
  size_bytes: number | null;
  sha256: string | null;
  crc32: string | null;
}

export interface EnrichedHighScore extends RawMyHighScoreRow {
  game_slug: string | null;
  game_title: string;
  system: string | null;
  cover_url: string | null;
  rom_filename: string | null;
  ipfs_cid: string | null;
  size_bytes: number | null;
  sha256: string | null;
  crc32: string | null;
}

export interface EnrichedMatch extends RawMyMatchRow {
  game_slug: string | null;
  game_title: string;
  system: string | null;
  cover_url: string | null;
  played_at: string;
  player_count: number;
}

export type ScoreStatusFilter = "all" | "verified" | "pending";
export type ScoreSortOption = "recent" | "score_desc" | "rank_asc";
export type HistoryModeFilter = "all" | "local" | "netplay";

const DEFAULT_COVERS_BASE =
  "https://ypsienauihfrzesknwvt.supabase.co/storage/v1/object/public/covers";

export function getGameCoverUrl(
  slug: string | null | undefined,
  coverUrl?: string | null
): string | null {
  if (coverUrl && coverUrl.trim().length > 0) {
    return coverUrl.trim();
  }
  if (slug && slug.trim().length > 0) {
    return `${DEFAULT_COVERS_BASE}/${encodeURIComponent(slug.trim())}.webp`;
  }
  return null;
}

export function extractPlayerCount(playersJson: unknown): number {
  if (Array.isArray(playersJson)) {
    return playersJson.length;
  }
  if (playersJson && typeof playersJson === "object") {
    const obj = playersJson as Record<string, unknown>;
    if (Array.isArray(obj.players)) {
      return obj.players.length;
    }
    return Object.keys(obj).length;
  }
  return 0;
}

export function enrichHighScores(
  rows: RawMyHighScoreRow[],
  gamesMap: Map<string, GameMetaRow>
): EnrichedHighScore[] {
  return rows.map((row) => {
    const game = gamesMap.get(row.game_id);
    return {
      ...row,
      score: Number(row.score ?? 0),
      rank: Number(row.rank ?? 0),
      total_players: Number(row.total_players ?? 0),
      game_slug: game?.slug ?? null,
      game_title: game?.title || game?.slug || "Juego arcade",
      system: game?.system ?? null,
      cover_url: getGameCoverUrl(game?.slug, game?.cover_url),
      rom_filename: game?.rom_filename ?? null,
      ipfs_cid: game?.ipfs_cid ?? null,
      size_bytes: game?.size_bytes ?? null,
      sha256: game?.sha256 ?? null,
      crc32: game?.crc32 ?? null,
    };
  });
}

export function enrichMatchHistory(
  rows: RawMyMatchRow[],
  gamesMap: Map<string, GameMetaRow>
): EnrichedMatch[] {
  return rows.map((row) => {
    const game = gamesMap.get(row.game_id);
    const playedAt = row.ended_at || row.started_at;
    return {
      ...row,
      duration_seconds: Math.max(0, Number(row.duration_seconds ?? 0)),
      score: row.score !== null && row.score !== undefined ? Number(row.score) : null,
      game_slug: game?.slug ?? null,
      game_title: game?.title || game?.slug || "Partida arcade",
      system: game?.system ?? null,
      cover_url: getGameCoverUrl(game?.slug, game?.cover_url),
      played_at: playedAt,
      player_count: extractPlayerCount(row.players_json),
    };
  });
}

export function filterAndSortScores(
  scores: EnrichedHighScore[],
  options: {
    query: string;
    status: ScoreStatusFilter;
    sort: ScoreSortOption;
  }
): EnrichedHighScore[] {
  const q = options.query.trim().toLowerCase();

  const filtered = scores.filter((item) => {
    if (q) {
      const titleMatch = item.game_title.toLowerCase().includes(q);
      const systemMatch = (item.system ?? "").toLowerCase().includes(q);
      if (!titleMatch && !systemMatch) return false;
    }
    if (options.status === "verified") {
      return item.verification_status === "verified";
    }
    if (options.status === "pending") {
      return item.verification_status !== "verified";
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === "score_desc") {
      return b.score - a.score;
    }
    if (options.sort === "rank_asc") {
      const rankA = a.rank > 0 ? a.rank : Number.MAX_SAFE_INTEGER;
      const rankB = b.rank > 0 ? b.rank : Number.MAX_SAFE_INTEGER;
      if (rankA !== rankB) return rankA - rankB;
      return b.score - a.score;
    }
    const dateA = new Date(a.updated_at || a.achieved_at).getTime();
    const dateB = new Date(b.updated_at || b.achieved_at).getTime();
    return dateB - dateA;
  });
}

export function filterMatches(
  matches: EnrichedMatch[],
  options: {
    query: string;
    mode: HistoryModeFilter;
  }
): EnrichedMatch[] {
  const q = options.query.trim().toLowerCase();

  return matches.filter((m) => {
    if (q) {
      const titleMatch = m.game_title.toLowerCase().includes(q);
      const systemMatch = (m.system ?? "").toLowerCase().includes(q);
      if (!titleMatch && !systemMatch) return false;
    }
    const normalizedMode = (m.mode || "").toLowerCase();
    if (options.mode === "local") {
      return normalizedMode === "local";
    }
    if (options.mode === "netplay") {
      return normalizedMode !== "local";
    }
    return true;
  });
}

export function computeScoresSummary(scores: EnrichedHighScore[]): {
  totalRecords: number;
  verifiedCount: number;
  podiumCount: number;
  firstPlacesCount: number;
  bestScore: number;
} {
  let verifiedCount = 0;
  let podiumCount = 0;
  let firstPlacesCount = 0;
  let bestScore = 0;

  for (const s of scores) {
    if (s.verification_status === "verified") verifiedCount += 1;
    if (s.rank > 0 && s.rank <= 3) podiumCount += 1;
    if (s.rank === 1) firstPlacesCount += 1;
    if (s.score > bestScore) bestScore = s.score;
  }

  return {
    totalRecords: scores.length,
    verifiedCount,
    podiumCount,
    firstPlacesCount,
    bestScore,
  };
}

export function computeHistorySummary(matches: EnrichedMatch[]): {
  totalMatches: number;
  totalDurationSeconds: number;
  uniqueGamesCount: number;
  netplayCount: number;
} {
  let totalDurationSeconds = 0;
  let netplayCount = 0;
  const gameIds = new Set<string>();

  for (const m of matches) {
    totalDurationSeconds += Math.max(0, m.duration_seconds);
    if ((m.mode || "").toLowerCase() !== "local") {
      netplayCount += 1;
    }
    if (m.game_id) {
      gameIds.add(m.game_id);
    }
  }

  return {
    totalMatches: matches.length,
    totalDurationSeconds,
    uniqueGamesCount: gameIds.size,
    netplayCount,
  };
}

export function formatRelativeDate(
  isoDate: string | null | undefined,
  locale: "es" | "en" = "es",
  nowMs: number = Date.now()
): string {
  if (!isoDate) return "";
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return "";

  const isEn = locale === "en";
  const diffMs = nowMs - ts;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return isEn ? "Just now" : "Hace un momento";
  if (diffMin < 60) return isEn ? `${diffMin}m ago` : `Hace ${diffMin}m`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return isEn ? `${diffHours}h ago` : `Hace ${diffHours}h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return isEn ? "Yesterday" : "Ayer";
  if (diffDays < 7) return isEn ? `${diffDays}d ago` : `Hace ${diffDays}d`;

  return new Intl.DateTimeFormat(isEn ? "en-US" : "es-ES", {
    day: "2-digit",
    month: "short",
    year: diffDays > 300 ? "numeric" : undefined,
  }).format(new Date(ts));
}

export function formatRelativeDateEs(
  isoDate: string | null | undefined,
  nowMs: number = Date.now()
): string {
  return formatRelativeDate(isoDate, "es", nowMs);
}

export function buildMyReplayModalItem(
  scoreItem: EnrichedHighScore,
  userProfile: {
    username: string;
    avatar_seed?: string | null;
    country_code?: string | null;
  },
  supabaseUrl: string
): LatestReplayItem | null {
  if (
    !scoreItem.replay_path ||
    !scoreItem.game_slug ||
    !scoreItem.rom_filename ||
    !scoreItem.ipfs_cid ||
    !scoreItem.size_bytes ||
    !scoreItem.sha256 ||
    !scoreItem.crc32
  ) {
    return null;
  }

  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  return {
    id: `${userProfile.username}-${scoreItem.game_id}`,
    score: scoreItem.score,
    replay_path: scoreItem.replay_path,
    replay_url: `${baseUrl}/storage/v1/object/public/replays/${scoreItem.replay_path}`,
    replay_size_bytes: scoreItem.replay_size_bytes,
    verification_status: scoreItem.verification_status,
    achieved_at: scoreItem.achieved_at,
    username: userProfile.username,
    country_code: userProfile.country_code ?? null,
    avatar_seed: userProfile.avatar_seed ?? null,
    game_slug: scoreItem.game_slug,
    game_title: scoreItem.game_title,
    system: scoreItem.system ?? "arcade",
    rom_filename: scoreItem.rom_filename,
    ipfs_cid: scoreItem.ipfs_cid,
    size_bytes: scoreItem.size_bytes,
    sha256: scoreItem.sha256,
    crc32: scoreItem.crc32,
    bios: null,
    parent: null,
  };
}

export async function fetchGamesMapByIds(
  supabase: SupabaseClient,
  gameIds: string[]
): Promise<Map<string, GameMetaRow>> {
  const uniqueIds = Array.from(new Set(gameIds.filter(Boolean)));
  const map = new Map<string, GameMetaRow>();
  if (uniqueIds.length === 0) return map;

  const { data, error } = await supabase
    .from("games")
    .select("id, slug, title, system, cover_url, rom_filename, ipfs_cid, size_bytes, sha256, crc32")
    .in("id", uniqueIds);

  if (error || !Array.isArray(data)) {
    return map;
  }

  for (const row of data as GameMetaRow[]) {
    map.set(row.id, row);
  }
  return map;
}
