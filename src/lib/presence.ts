import type { SupabaseClient } from "@supabase/supabase-js";

export interface LivePresencePayload {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  game_slug: string;
  game_title: string;
  mode: "1cc" | "freeplay";
  started_at: string;
}

/**
 * Joins the global 1P/1CC Supabase Realtime Presence channel (`arcade:presence`).
 * Respects user privacy (`isPrivate` or `!showLivePresence`).
 */
export function joinArcadePresence(
  supabase: SupabaseClient,
  payload: LivePresencePayload,
  privacy: { isPrivate?: boolean; showLivePresence?: boolean }
): () => void {
  if (privacy.isPrivate || privacy.showLivePresence === false) {
    return () => {};
  }

  const channel = supabase.channel(`arcade:presence:${payload.user_id}`);
  channel.subscribe(async (status) => {
    if (status === "SUBSCRIBED") {
      await channel.track(payload);
    }
  });

  return () => {
    void channel.untrack().finally(() => {
      void supabase.removeChannel(channel);
    });
  };
}
