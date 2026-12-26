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

export const ARCADE_PRESENCE_CHANNEL = "arcade:presence";

/**
 * Normalizes and deduplicates raw Supabase Realtime Presence state by `user_id`,
 * keeping the most recent session (`started_at`) per player.
 */
export function normalizePresenceState(
  rawState: Record<string, unknown[]>
): LivePresencePayload[] {
  const byUser = new Map<string, LivePresencePayload>();

  for (const entries of Object.values(rawState || {})) {
    if (!Array.isArray(entries)) continue;
    for (const raw of entries) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Partial<LivePresencePayload>;
      if (!item.user_id || !item.username || !item.game_slug) continue;
      const normalized: LivePresencePayload = {
        user_id: String(item.user_id),
        username: String(item.username),
        avatar_seed: item.avatar_seed ? String(item.avatar_seed) : null,
        game_slug: String(item.game_slug),
        game_title: String(item.game_title || item.game_slug),
        mode: item.mode === "1cc" ? "1cc" : "freeplay",
        started_at: item.started_at ? String(item.started_at) : new Date().toISOString(),
      };
      const prev = byUser.get(normalized.user_id);
      if (!prev || normalized.started_at >= prev.started_at) {
        byUser.set(normalized.user_id, normalized);
      }
    }
  }

  return Array.from(byUser.values()).sort((a, b) =>
    b.started_at.localeCompare(a.started_at)
  );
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

  const channel = supabase.channel(ARCADE_PRESENCE_CHANNEL, {
    config: { presence: { key: payload.user_id } },
  });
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

/**
 * Subscribes (read-only) to the shared `arcade:presence` channel and emits
 * the deduplicated list of currently playing users.
 */
export function subscribeArcadePresence(
  supabase: SupabaseClient,
  onUpdate: (players: LivePresencePayload[]) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  const channelName = `${ARCADE_PRESENCE_CHANNEL}:observer:${Math.random().toString(36).slice(2, 8)}`;
  const channel = supabase.channel(ARCADE_PRESENCE_CHANNEL, {
    config: { presence: { key: channelName } },
  });

  const emit = () => {
    try {
      const state = channel.presenceState() as Record<string, unknown[]>;
      onUpdate(normalizePresenceState(state));
    } catch {
      onUpdate([]);
    }
  };

  channel
    .on("presence", { event: "sync" }, emit)
    .on("presence", { event: "join" }, emit)
    .on("presence", { event: "leave" }, emit)
    .subscribe((status) => {
      onStatusChange?.(status === "SUBSCRIBED");
      if (status === "SUBSCRIBED") emit();
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}
