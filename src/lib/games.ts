import type {
  CatalogGameSummary,
  GameScoreConfig,
  PublicGame,
} from "@/types/game";

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const PUBLIC_GAME_SELECT = [
  "id",
  "slug",
  "title",
  "system",
  "cover_url",
  "max_players",
  "is_coop",
  "download_count",
  "total_play_seconds",
  "rom_filename",
  "ipfs_cid",
  "sha256",
  "crc32",
  "size_bytes",
  "max_valid_score",
  "score_config",
  "game_name",
  "adb_title",
  "short_title",
  "manufacturer",
  "year",
  "genre",
  "serie",
  "players",
  "nplayers",
  "emulator_name",
  "input_controls",
  "input_buttons",
  "buttons_colors",
  "history",
  "youtube_video_id",
  "url_image_ingame",
  "url_image_title",
  "url_image_marquee",
  "url_image_cabinet",
  "url_image_flyer",
  "url_icon",
  "created_at",
].join(",");

const CATALOG_SUMMARY_SELECT = [
  "id",
  "slug",
  "title",
  "system",
  "cover_url",
  "max_players",
  "is_coop",
  "download_count",
  "total_play_seconds",
  "rom_filename",
  "ipfs_cid",
  "sha256",
  "crc32",
  "size_bytes",
  "score_config",
  "manufacturer",
  "year",
  "genre",
  "serie",
  "players",
  "nplayers",
  "url_image_ingame",
  "url_image_title",
  "url_image_flyer",
  "url_icon",
  "created_at",
].join(",");

async function fetchGamesFromSupabase<T = PublicGame>(query: string): Promise<T[]> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return [];

  const res = await fetch(`${SUPABASE_URL}/rest/v1/games?${query}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
  });

  if (!res.ok) return [];
  const data = (await res.json()) as T[];
  return Array.isArray(data) ? data : [];
}

export async function getPublicGameSlugs(): Promise<string[]> {
  const rows = await fetchGamesFromSupabase<{ slug?: string | null }>(
    "select=slug&order=slug.asc"
  );
  return rows
    .map((row) => (typeof row.slug === "string" ? row.slug.trim() : ""))
    .filter(Boolean);
}

export async function getPublicCatalog(): Promise<PublicGame[]> {
  return fetchGamesFromSupabase<PublicGame>(
    `select=${PUBLIC_GAME_SELECT}&order=title.asc`
  );
}

export async function getPublicCatalogSummary(): Promise<CatalogGameSummary[]> {
  const rows = await fetchGamesFromSupabase<
    CatalogGameSummary & { score_config?: GameScoreConfig | null }
  >(`select=${CATALOG_SUMMARY_SELECT}&order=title.asc`);

  return rows.map((row) => {
    const { score_config, ...rest } = row;
    return {
      ...rest,
      has_leaderboard: Boolean(score_config?.lboard?.trim()),
    };
  });
}

export async function getPublicGameBySlug(slug: string): Promise<PublicGame | null> {
  const rows = await fetchGamesFromSupabase(
    `select=${PUBLIC_GAME_SELECT}&slug=eq.${encodeURIComponent(slug)}&limit=1`
  );
  return rows[0] ?? null;
}

/**
 * Obtiene en tiempo de ejecución el `score_config` más reciente desde Supabase
 * para evitar expresiones `lboard` desactualizadas en páginas estáticas.
 */
export async function getLiveGameScoreConfig(
  slug: string
): Promise<GameScoreConfig | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !slug) return null;

  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/games?select=score_config&slug=eq.${encodeURIComponent(slug)}&limit=1`,
      {
        cache: "no-store",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        },
      }
    );
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{ score_config?: GameScoreConfig | null }>;
    return rows[0]?.score_config ?? null;
  } catch {
    return null;
  }
}
