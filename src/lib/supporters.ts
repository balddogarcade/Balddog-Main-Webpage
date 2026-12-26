import { createClient } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function getSupporterUsernames(
  usernames: Array<string | null | undefined>
): Promise<Set<string>> {
  const unique = Array.from(
    new Set(usernames.filter((u): u is string => Boolean(u && u.trim())))
  );
  if (unique.length === 0) return new Set();

  try {
    const supabase =
      typeof window !== "undefined"
        ? getSupabaseBrowserClient()
        : (() => {
            const { url, anonKey } = getSupabaseConfig();
            return createClient(url, anonKey, {
              auth: {
                persistSession: false,
                autoRefreshToken: false,
                detectSessionInUrl: false,
              },
            });
          })();

    const { data } = await supabase.rpc("get_supporter_usernames", {
      p_usernames: unique,
    });

    const rows = (data ?? []) as Array<{ username?: string }>;
    return new Set(
      rows
        .map((r) => r.username)
        .filter((u): u is string => Boolean(u))
    );
  } catch {
    return new Set();
  }
}
