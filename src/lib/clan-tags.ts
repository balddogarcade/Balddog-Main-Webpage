import type { SupabaseClient } from "@supabase/supabase-js";

export function normalizeUniqueStrings(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(
      values
        .map((v) => (typeof v === "string" ? v.trim() : ""))
        .filter((v) => v.length > 0)
    )
  );
}

export function formatNormalizedTag(tag?: string | null): string | null {
  if (!tag) return null;
  const clean = tag.trim().toUpperCase();
  return clean.length > 0 ? clean : null;
}

/**
 * Batch-fetches clan `[TAG]` strings for a list of user IDs in a single query.
 * Prevents N+1 queries on leaderboards, replays, and pulse feeds.
 */
export async function fetchClanTagsForUsers(
  supabase: SupabaseClient,
  userIds: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const uniqueIds = normalizeUniqueStrings(userIds);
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
      const rawTag = Array.isArray(clanObj) ? clanObj[0]?.tag : clanObj?.tag;
      const tag = formatNormalizedTag(rawTag);
      if (uid && tag) {
        map.set(uid, tag);
      }
    }
  } catch {
    // Non-fatal
  }

  return map;
}

/**
 * Batch-fetches clan `[TAG]` strings keyed by lowercase username.
 * Ideal for SSG replay feeds where only usernames are available initially.
 */
export async function fetchClanTagsByUsernames(
  supabase: SupabaseClient,
  usernames: Array<string | null | undefined>
): Promise<Map<string, string>> {
  const uniqueNames = normalizeUniqueStrings(usernames);
  const out = new Map<string, string>();
  if (uniqueNames.length === 0) return out;

  try {
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id, username")
      .in("username", uniqueNames);
    if (error || !Array.isArray(profiles) || profiles.length === 0) return out;

    const tagsById = await fetchClanTagsForUsers(
      supabase,
      profiles.map((p) => String(p.id))
    );
    for (const p of profiles) {
      const tag = tagsById.get(String(p.id));
      const uname = typeof p.username === "string" ? p.username.trim().toLowerCase() : "";
      if (uname && tag) {
        out.set(uname, tag);
      }
    }
  } catch {
    // Non-fatal
  }

  return out;
}
