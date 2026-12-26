import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

const GLOBAL_CLIENT_KEY = "__balddogSupabaseBrowserClient";

type GlobalWithSupabase = typeof globalThis & {
  [GLOBAL_CLIENT_KEY]?: SupabaseClient;
};

/**
 * Returns the singleton Supabase browser client using @supabase/ssr cookies.
 * Cached on `globalThis` so multiple Turbopack/Next.js chunks share one GoTrueClient instance.
 */
export function getSupabaseBrowserClient(): SupabaseClient {
  const g = globalThis as GlobalWithSupabase;
  if (typeof window !== "undefined" && g[GLOBAL_CLIENT_KEY]) {
    return g[GLOBAL_CLIENT_KEY] as SupabaseClient;
  }

  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) {
    throw new Error(
      "Supabase public environment variables (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured."
    );
  }

  const client = createBrowserClient(url, anonKey);
  if (typeof window !== "undefined") {
    g[GLOBAL_CLIENT_KEY] = client;
  }
  return client;
}
