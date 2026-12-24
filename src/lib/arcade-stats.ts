export interface ArcadeGameStat {
  slug: string;
  title: string;
  system: string;
  max_players: number;
  is_coop: boolean;
  download_count: number;
  total_play_seconds: number;
}

export interface ArcadeSummaryStats {
  total_users: number;
  total_games: number;
  total_downloads: number;
  total_play_seconds: number;
  total_sessions: number;
  total_1cc_records: number;
  verified_replays: number;
  active_countries: number;
}

export interface ReplayAssetRef {
  rom_filename: string;
  ipfs_cid: string;
  size_bytes: number;
}

import { getGlobalPointsByUsernames } from "@/lib/arcade-profile";
import { getSupporterUsernames } from "@/lib/supporters";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";

export interface LatestReplayItem {
  id: string;
  score: number;
  replay_path: string;
  replay_url?: string;
  replay_size_bytes: number | null;
  verification_status: string;
  achieved_at: string;
  username: string;
  is_supporter?: boolean;
  global_points?: number | null;
  country_code: string | null;
  avatar_seed: string | null;
  game_slug: string;
  game_title: string;
  cover_url?: string | null;
  system: string;
  rom_filename: string;
  ipfs_cid: string;
  size_bytes: number;
  sha256: string;
  crc32: string;
  bios: ReplayAssetRef | null;
  parent: ReplayAssetRef | null;
}

export interface PublicArcadeStats {
  summary: ArcadeSummaryStats;
  top_downloaded: ArcadeGameStat[];
  top_played: ArcadeGameStat[];
  latest_replays?: LatestReplayItem[];
}

export async function getGameCoverUrlsBySlugs(
  slugs: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const coverMap = new Map<string, string>();
  if (!isSupabaseConfigured()) {
    return coverMap;
  }

  const unique = Array.from(
    new Set(
      slugs
        .filter((s): s is string => Boolean(s && s.trim()))
        .map((s) => s.trim())
    )
  );
  if (unique.length === 0) {
    return coverMap;
  }

  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseConfig();
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const inList = unique.map((s) => encodeURIComponent(s)).join(",");
    const response = await fetch(
      `${supabaseUrl}/rest/v1/games?select=slug,cover_url&slug=in.(${inList})`,
      {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (!response.ok) {
      return coverMap;
    }

    const rows = (await response.json()) as Array<{
      slug?: string;
      cover_url?: string | null;
    }>;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        const cleanUrl = row.cover_url?.trim();
        if (row.slug && cleanUrl) {
          coverMap.set(row.slug, cleanUrl);
        }
      }
    }
  } catch {
    // Mantener fallback por slug si falla la consulta de portadas
  }

  return coverMap;
}

export async function getPublicArcadeStats(): Promise<PublicArcadeStats | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }
  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseConfig();

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    const response = await fetch(
      `${supabaseUrl}/rest/v1/rpc/get_public_arcade_stats`,
      {
        method: "POST",
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          "Content-Type": "application/json",
        },
        body: "{}",
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as PublicArcadeStats;
    if (!data || !data.summary) {
      return null;
    }

    const baseUrl = supabaseUrl.replace(/\/+$/, "");
    if (Array.isArray(data.latest_replays)) {
      const replayUsernames = data.latest_replays.map((r) => r.username);
      const replaySlugs = data.latest_replays.map((r) => r.game_slug);
      const [supporters, globalPointsMap, coverUrlMap] = await Promise.all([
        getSupporterUsernames(replayUsernames),
        getGlobalPointsByUsernames(replayUsernames),
        getGameCoverUrlsBySlugs(replaySlugs),
      ]);
      data.latest_replays = data.latest_replays.map((item) => ({
        ...item,
        cover_url: coverUrlMap.get(item.game_slug) ?? item.cover_url ?? null,
        is_supporter: supporters.has(item.username),
        global_points: globalPointsMap.get(item.username) ?? null,
        replay_url: `${baseUrl}/storage/v1/object/public/replays/${item.replay_path}`,
      }));
    } else {
      data.latest_replays = [];
    }

    return data;
  } catch {
    return null;
  }
}

export function formatPlayDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < 60) {
    return `${safe}s`;
  }
  const minutes = Math.floor(safe / 60);
  if (minutes < 60) {
    const remSec = safe % 60;
    return remSec > 0 ? `${minutes}m ${remSec}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remMin = minutes % 60;
  return remMin > 0 ? `${hours.toLocaleString("es-ES")}h ${remMin}m` : `${hours.toLocaleString("es-ES")}h`;
}

export function formatCompactNumber(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString("es-ES");
}

export function estimateCoinsSavedUsd(totalSessions: number): string {
  const usd = Math.max(0, totalSessions) * 0.25;
  return usd.toLocaleString("es-ES", {
    minimumFractionDigits: usd % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}
