import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export type MissionEventType = "share_link" | "roulette_spin" | "play_session_3min";

/**
 * Records a real user mission event (idempotent per UTC day).
 * Fire-and-forget safe for UI flows; silently no-ops for guests.
 */
export function trackMissionEvent(
  eventType: MissionEventType,
  meta?: Record<string, unknown>
): void {
  try {
    const supabase = getSupabaseBrowserClient();
    void supabase
      .rpc("record_mission_event", {
        p_event_type: eventType,
        p_meta: meta ?? {},
      })
      .then(() => undefined, () => undefined);
  } catch {
    // Non-fatal
  }
}
