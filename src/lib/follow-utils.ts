/**
 * Pure helpers for resolving and updating follow relationships in leaderboards.
 */

export interface FollowListRow {
  user_id?: string | null;
  username?: string | null;
}

/**
 * Extracts a deduplicated set of valid `user_id` values from `get_follow_list` RPC rows.
 */
export function extractFollowingUserIds(rows: unknown): Set<string> {
  const ids = new Set<string>();
  if (!Array.isArray(rows)) return ids;

  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const userId = (row as FollowListRow).user_id;
    if (typeof userId === "string" && userId.trim().length > 0) {
      ids.add(userId);
    }
  }

  return ids;
}

/**
 * Determines whether a target user is already followed by combining the row flag
 * (if present) with the logged-in user's resolved `followingIds` set.
 */
export function isUserFollowed(
  userId: string,
  rowIsFollowing: boolean | undefined,
  followingIds: ReadonlySet<string>
): boolean {
  return Boolean(rowIsFollowing) || followingIds.has(userId);
}

/**
 * Returns a new `Set<string>` reflecting a follow/unfollow toggle for `targetUserId`.
 */
export function updateFollowingSet(
  prev: ReadonlySet<string>,
  targetUserId: string,
  isNowFollowing: boolean
): Set<string> {
  const next = new Set(prev);
  if (isNowFollowing) {
    next.add(targetUserId);
  } else {
    next.delete(targetUserId);
  }
  return next;
}
