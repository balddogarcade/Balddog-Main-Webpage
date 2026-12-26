import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Batch-fetches clan `[TAG]` strings for a list of user IDs in a single query.
 * Prevents N+1 queries on leaderboards, replays, and pulse feeds.
 */
export async function fetchClanTagsForUsers(
  supabase: SupabaseClient,
  userIds: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const uniqueIds = Array.from(
    new Set(userIds.filter((id): id is string => Boolean(id && id.trim())))
  );
  const map = new Map<string, string>();
  if (uniqueIds.length === 0) return map;

  try {
    const { data, error } = await supabase
      .from("clan_members")
      .select("user_id, clans(tag)")
      .in("user_id", uniqueIds);

    if (error || !Array.isArray(data)) return map;

    for (const row of data) {
      const uid = String((row as { user_id?: string }).user_id ?? "");
      const clanObj = (row as { clans?: { tag?: string } | Array<{ tag?: string }> | null }).clans;
      const tag = Array.isArray(clanObj) ? clanObj[0]?.tag : clanObj?.tag;
      if (uid && tag) {
        map.set(uid, String(tag).toUpperCase());
      }
    }
  } catch {
    // Non-fatal
  }

  return map;
}
