import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { measureAsync } from "@/lib/performance";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";
import { ensureFreshAccessToken } from "@/lib/session-recorder";

interface CachedTurnCredentials {
  iceServers: RTCIceServer[];
  expiresAtEpochSecs: number;
  roomId: string | null;
}

const FALLBACK_STUN_SERVERS: RTCIceServer[] = [
  { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] },
];

let cachedTurn: CachedTurnCredentials | null = null;

export function clearTurnCredentialsCache(): void {
  cachedTurn = null;
}

import { normalizeIceServers } from "@/lib/netplay/ice-utils";
export { normalizeIceServers } from "@/lib/netplay/ice-utils";

/**
 * Fetches ephemeral Cloudflare TURN/STUN credentials via Supabase Edge Function
 * `turn-credentials` with in-memory caching and graceful STUN fallback.
 */
export async function fetchIceServers(roomId?: string): Promise<RTCIceServer[]> {
  const nowSecs = Math.floor(Date.now() / 1000);
  const normalizedRoom = roomId?.trim() || null;

  if (
    cachedTurn &&
    cachedTurn.roomId === normalizedRoom &&
    cachedTurn.expiresAtEpochSecs - 120 > nowSecs
  ) {
    return cachedTurn.iceServers;
  }

  if (!isSupabaseConfigured()) {
    return FALLBACK_STUN_SERVERS;
  }

  return measureAsync("netplay_turn_fetch", async () => {
    try {
      const token = await ensureFreshAccessToken();
      if (!token) {
        return FALLBACK_STUN_SERVERS;
      }
      const { url, anonKey } = getSupabaseConfig();
      const resp = await fetch(`${url}/functions/v1/turn-credentials`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          apikey: anonKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(normalizedRoom ? { room_id: normalizedRoom } : {}),
      });

      if (!resp.ok) {
        addBreadcrumb("netplay", `turn_fallback:${resp.status}`);
        return FALLBACK_STUN_SERVERS;
      }

      const json = (await resp.json()) as { expires_at?: number };
      const servers = normalizeIceServers(json);
      if (servers.length === 0) {
        return FALLBACK_STUN_SERVERS;
      }

      cachedTurn = {
        iceServers: servers,
        expiresAtEpochSecs:
          typeof json.expires_at === "number" ? json.expires_at : nowSecs + 3000,
        roomId: normalizedRoom,
      };
      addBreadcrumb("netplay", `turn_ready:${servers.length}`);
      return servers;
    } catch (err) {
      recordNonFatal(err, { area: "netplay", action: "turn_fetch" });
      return FALLBACK_STUN_SERVERS;
    }
  });
}
