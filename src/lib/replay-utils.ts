import type { LatestReplayItem, ReplayAssetRef } from "@/lib/arcade-stats";
import type { CatalogGameSummary } from "@/types/game";

export interface LeaderboardReplayRow {
  id?: string | null;
  replay_id?: string | null;
  user_id: string;
  username: string;
  avatar_seed: string | null;
  country_code: string | null;
  score: number;
  verification_status: string;
  is_supporter?: boolean;
  global_points?: number | null;
  replay_path?: string | null;
  replay_size_bytes?: number | null;
  achieved_at?: string | null;
  bios?: ReplayAssetRef | null;
  parent?: ReplayAssetRef | null;
}

/**
 * Construye un `LatestReplayItem` reproducible y compartible a partir de una fila
 * del ranking por juego (`get_game_leaderboard_v2`) y la ficha del juego.
 * Retorna `null` si la fila no tiene `replay_path`, si el juego carece de ROM IPFS
 * o si no hay URL base de Supabase configurada.
 */
export function buildLeaderboardReplayItem(
  row: LeaderboardReplayRow,
  game: CatalogGameSummary | undefined,
  supabaseBaseUrl?: string
): LatestReplayItem | null {
  const replayPath = row.replay_path?.trim();
  if (!replayPath || !game || !game.rom_filename || !game.ipfs_cid) {
    return null;
  }

  const baseUrl = (supabaseBaseUrl ?? "").replace(/\/+$/, "");
  if (!baseUrl) {
    return null;
  }

  const cleanPath = replayPath.replace(/^\/+/, "");
  const replayId = `${row.username}-${game.id}`;

  return {
    id: replayId,
    score: row.score,
    replay_path: cleanPath,
    replay_url: `${baseUrl}/storage/v1/object/public/replays/${cleanPath}`,
    replay_size_bytes: row.replay_size_bytes ?? null,
    verification_status: row.verification_status,
    achieved_at: row.achieved_at ?? "",
    username: row.username,
    is_supporter: row.is_supporter,
    global_points: row.global_points,
    country_code: row.country_code,
    avatar_seed: row.avatar_seed,
    game_slug: game.slug,
    game_title: game.title,
    cover_url: game.cover_url ?? null,
    system: game.system,
    rom_filename: game.rom_filename,
    ipfs_cid: game.ipfs_cid,
    size_bytes: game.size_bytes ?? 0,
    sha256: game.sha256 ?? "",
    crc32: game.crc32 ?? "",
    bios: row.bios ?? null,
    parent: row.parent ?? null,
  };
}
