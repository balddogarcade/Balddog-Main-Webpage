import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function getSupporterUsernames(
  usernames: Array<string | null | undefined>
): Promise<Set<string>> {
  const unique = Array.from(
    new Set(usernames.filter((u): u is string => Boolean(u && u.trim())))
  );
  if (unique.length === 0) return new Set();

  try {
    const { url, anonKey } = getSupabaseConfig();
    const supabase = createClient(url, anonKey);
    const { data } = await supabase
      .from("profiles")
      .select("username")
      .in("username", unique)
      .eq("is_supporter", true);

    return new Set(
      (data ?? [])
        .map((r) => (r as { username?: string }).username)
        .filter((u): u is string => Boolean(u))
    );
  } catch {
    return new Set();
  }
}
