import {
  getGlobalPointsByUsernames,
  getPublicWebProfile,
  toReplayModalItem,
} from "@/lib/arcade-profile";
import {
  getGameCoverUrlsBySlugs,
  getPublicArcadeStats,
  type LatestReplayItem,
} from "@/lib/arcade-stats";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { getSupporterUsernames } from "@/lib/supporters";
export {
  buildLeaderboardReplayItem,
  type LeaderboardReplayRow,
} from "@/lib/replay-utils";

const USERNAME_GAME_ID_PATTERN =
  /^(.+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * Busca una repetición pública por su identificador único.
 * Primero consulta `latest_replays` de `getPublicArcadeStats()`, y si el ID tiene
 * formato `<username>-<game_uuid>` hace fallback a `getPublicWebProfile()`.
 */
export async function getPublicReplayById(
  id: string
): Promise<LatestReplayItem | null> {
  const normalizedId = id.trim();
  if (!normalizedId) {
    return null;
  }

  const stats = await getPublicArcadeStats();
  const replays = stats?.latest_replays;
  if (replays && replays.length > 0) {
    const directMatch = replays.find((item) => item.id === normalizedId);
    if (directMatch) {
      return directMatch;
    }
  }

  const compositeMatch = normalizedId.match(USERNAME_GAME_ID_PATTERN);
  if (compositeMatch) {
    const [, username, gameId] = compositeMatch;
    const profile = await getPublicWebProfile(username);
    if (profile && !profile.is_private) {
      const scoreItem = profile.high_scores.find(
        (item) => item.game_id.toLowerCase() === gameId.toLowerCase()
      );
      if (scoreItem) {
        return toReplayModalItem(profile, scoreItem);
      }
    }
  }

  return null;
}

export interface PublicReplaysPage {
  items: LatestReplayItem[];
  hasMore: boolean;
}

/**
 * Carga una página de repeticiones públicas ordenadas de más nueva a más antigua
 * mediante la RPC `get_public_replays`.
 */
export async function getPublicReplaysPage(
  limit = 24,
  offset = 0
): Promise<PublicReplaysPage> {
  if (!isSupabaseConfigured()) {
    return { items: [], hasMore: false };
  }

  const { url: supabaseUrl, anonKey: supabaseAnonKey } = getSupabaseConfig();
  const safeLimit = Math.max(1, Math.min(limit, 60));
  const safeOffset = Math.max(0, offset);

  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/get_public_replays`, {
    method: "POST",
    headers: {
      apikey: supabaseAnonKey,
      Authorization: `Bearer ${supabaseAnonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_limit: safeLimit, p_offset: safeOffset }),
  });

  if (!response.ok) {
    throw new Error(`get_public_replays failed with status ${response.status}`);
  }

  const raw = (await response.json()) as LatestReplayItem[];
  if (!Array.isArray(raw) || raw.length === 0) {
    return { items: [], hasMore: false };
  }

  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const usernames = raw.map((item) => item.username);
  const slugs = raw.map((item) => item.game_slug);
  const [supporters, globalPointsMap, coverUrlMap] = await Promise.all([
    getSupporterUsernames(usernames),
    getGlobalPointsByUsernames(usernames),
    getGameCoverUrlsBySlugs(slugs),
  ]);

  const items = raw.map((item) => ({
    ...item,
    cover_url: coverUrlMap.get(item.game_slug) ?? item.cover_url ?? null,
    is_supporter: supporters.has(item.username),
    global_points: globalPointsMap.get(item.username) ?? null,
    replay_url: `${baseUrl}/storage/v1/object/public/replays/${item.replay_path}`,
  }));

  return {
    items,
    hasMore: raw.length >= safeLimit,
  };
}
