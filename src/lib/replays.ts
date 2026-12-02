import {
  getPublicWebProfile,
  toReplayModalItem,
} from "@/lib/arcade-profile";
import {
  getPublicArcadeStats,
  type LatestReplayItem,
} from "@/lib/arcade-stats";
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
