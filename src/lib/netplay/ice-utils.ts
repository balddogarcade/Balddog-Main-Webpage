/**
 * Pure WebRTC ICE/negotiation helpers kept free of browser/Next path aliases
 * so they can be verified directly under Node's test runner.
 */
export function isPolitePeer(localSlot: number, remoteSlot: number): boolean {
  return localSlot > remoteSlot;
}

export function normalizeIceServers(payload: unknown): RTCIceServer[] {
  if (!payload || typeof payload !== "object") return [];
  const data = payload as {
    iceServers?: unknown;
    urls?: unknown;
    username?: unknown;
    credential?: unknown;
  };
  if (Array.isArray(data.iceServers) && data.iceServers.length > 0) {
    return data.iceServers as RTCIceServer[];
  }
  if (
    Array.isArray(data.urls) &&
    data.urls.length > 0 &&
    typeof data.username === "string" &&
    typeof data.credential === "string"
  ) {
    return [
      { urls: ["stun:stun.cloudflare.com:3478"] },
      {
        urls: data.urls.filter((u): u is string => typeof u === "string"),
        username: data.username,
        credential: data.credential,
      },
    ];
  }
  return [];
}
