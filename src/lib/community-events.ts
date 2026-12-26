import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type CommunityEventType =
  | "bounty_created"
  | "bounty_settled"
  | "clan_created"
  | "clan_tier_up"
  | "milestone_rank"
  | "milestone_streak"
  | "content_reported";

/**
 * Fire-and-forget dispatcher to `/api/community-event` for English Discord embeds.
 * Silently ignores errors so UX is never blocked.
 */
export function dispatchCommunityEvent(params: {
  type: CommunityEventType;
  title: string;
  description: string;
  url?: string;
}): void {
  if (typeof window === "undefined") return;
  try {
    const supabase = getSupabaseBrowserClient();
    void supabase.auth.getSession().then(({ data }) => {
      const token = data.session?.access_token;
      if (!token) return;
      void fetch("/api/community-event", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(params),
      }).catch(() => undefined);
    });
  } catch {
    // Non-fatal
  }
}
