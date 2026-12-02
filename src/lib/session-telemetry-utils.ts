export interface PlaySessionRpcPayload {
  p_game_id: string;
  p_seconds: number;
  p_is_new_session: boolean;
}

export interface MatchHistoryRpcPayload {
  p_game_id: string;
  p_mode: "local";
  p_is_private: false;
  p_participant_ids: string[];
  p_started_at: string;
  p_ended_at: string;
  p_duration_seconds: number;
  p_score: number;
  p_client_session_id: string;
}

/**
 * Builds the exact JSON payload expected by `public.record_play_session(p_game_id, p_seconds, p_is_new_session)`.
 */
export function buildPlaySessionRpcPayload(
  gameId: string,
  durationSeconds: number,
  isNewSession = true
): PlaySessionRpcPayload {
  return {
    p_game_id: gameId,
    p_seconds: Math.floor(durationSeconds),
    p_is_new_session: isNewSession,
  };
}

/**
 * Builds the JSON payload for `public.record_match_history`, deriving `p_started_at` from `endedAt - durationSeconds`.
 */
export function buildMatchHistoryRpcPayload(params: {
  gameId: string;
  uid: string;
  durationSeconds: number;
  score: number;
  sessionUuid: string;
  endedAt?: Date;
}): MatchHistoryRpcPayload {
  const playSec = Math.max(0, Math.floor(params.durationSeconds));
  const endedAt = params.endedAt ?? new Date();
  const startedAt = new Date(endedAt.getTime() - playSec * 1000);
  return {
    p_game_id: params.gameId,
    p_mode: "local",
    p_is_private: false,
    p_participant_ids: [params.uid],
    p_started_at: startedAt.toISOString(),
    p_ended_at: endedAt.toISOString(),
    p_duration_seconds: playSec,
    p_score: params.score,
    p_client_session_id: params.sessionUuid,
  };
}

/**
 * Posts a Supabase RPC call and reports HTTP failures instead of silently swallowing 4xx/5xx responses.
 */
export async function postTelemetryRpc(params: {
  url: string;
  rpcName: string;
  headers: Record<string, string>;
  body: unknown;
  keepalive?: boolean;
  fetchImpl?: typeof fetch;
  onError?: (err: Error) => void;
}): Promise<boolean> {
  const fetchFn = params.fetchImpl ?? fetch;
  try {
    const res = await fetchFn(params.url, {
      method: "POST",
      headers: params.headers,
      keepalive: Boolean(params.keepalive),
      body: JSON.stringify(params.body),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      params.onError?.(
        new Error(`RPC ${params.rpcName} failed with HTTP ${res.status}${detail ? `: ${detail.slice(0, 200)}` : ""}`)
      );
      return false;
    }
    return true;
  } catch (err) {
    params.onError?.(err instanceof Error ? err : new Error(String(err)));
    return false;
  }
}
