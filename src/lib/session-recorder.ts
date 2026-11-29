import { trackGameSessionEnd, trackLeaderboardSubmit } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { computeSha256Hex } from "@/lib/ipfs-utils";
import { measureAsync } from "@/lib/performance";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";

const MAX_REPLAY_BYTES = 5 * 1024 * 1024; // 5 MiB Storage limit

/**
 * Ensures an active access token, refreshing the Supabase session if needed.
 */
export async function ensureFreshAccessToken(forceRefresh = false): Promise<string | null> {
  const supabase = getSupabaseBrowserClient();
  if (forceRefresh) {
    const { data } = await supabase.auth.refreshSession();
    return data.session?.access_token ?? null;
  }
  const { data } = await supabase.auth.getSession();
  if (data.session?.access_token) {
    return data.session.access_token;
  }
  const { data: refreshed } = await supabase.auth.refreshSession();
  return refreshed.session?.access_token ?? null;
}

/**
 * Records play session and match history when duration >= 5 seconds.
 * Supports `keepalive: true` for pagehide / visibilitychange flushes (< 64 KB).
 */
export async function flushPlaySessionTelemetry(params: {
  gameId: string;
  gameSlug: string;
  uid: string;
  durationSeconds: number;
  score: number;
  is1cc: boolean;
  sessionUuid: string;
  keepalive?: boolean;
}): Promise<void> {
  const playSec = Math.floor(params.durationSeconds);
  if (playSec < 5) return;

  trackGameSessionEnd(params.gameSlug, playSec, params.score, params.is1cc);
  addBreadcrumb("session", `flush_${params.gameSlug}_${playSec}s`);

  const { url, anonKey } = getSupabaseConfig();
  if (!url || !anonKey) return;

  try {
    const token = await ensureFreshAccessToken(false);
    if (!token) return;

    const base = url.replace(/\/+$/, "");
    const headers = {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    await Promise.allSettled([
      fetch(`${base}/rest/v1/rpc/record_play_session`, {
        method: "POST",
        headers,
        keepalive: Boolean(params.keepalive),
        body: JSON.stringify({
          p_game_id: params.gameId,
          p_play_seconds: playSec,
        }),
      }),
      fetch(`${base}/rest/v1/rpc/record_match_history`, {
        method: "POST",
        headers,
        keepalive: Boolean(params.keepalive),
        body: JSON.stringify({
          p_game_id: params.gameId,
          p_mode: "local",
          p_is_private: false,
          p_participant_ids: [params.uid],
          p_duration_seconds: playSec,
          p_score: params.score,
          p_client_session_id: params.sessionUuid,
        }),
      }),
    ]);
  } catch (err) {
    recordNonFatal(err, { area: "session", action: "flush_telemetry" });
  }
}

export interface Submit1ccParams {
  gameId: string;
  gameSlug: string;
  romSha256: string;
  uid: string;
  score: number;
  replayBytes: Uint8Array;
  format: "zstd" | "gzip";
}

export interface Submit1ccResult {
  submitted: boolean;
  reason?: string;
}

/**
 * Checks currentBest via get_my_game_rank, uploads .bsv.zst/.bsv.gz if score >= currentBest,
 * and invokes submit_high_score with automatic 401 session refresh retry.
 */
export async function submit1ccScoreIfBest(
  params: Submit1ccParams
): Promise<Submit1ccResult> {
  return measureAsync(
    "replay_upload_submit",
    async () => {
      if (params.replayBytes.byteLength === 0) {
        return { submitted: false, reason: "Replay vacío" };
      }
      if (params.replayBytes.byteLength > MAX_REPLAY_BYTES) {
        return { submitted: false, reason: "Replay excede límite de 5 MB" };
      }

      const supabase = getSupabaseBrowserClient();

      // 1. Check current personal best
      let { data: rankData, error: rankErr } = await supabase.rpc(
        "get_my_game_rank",
        { p_game_id: params.gameId }
      );
      if (rankErr) {
        await ensureFreshAccessToken(true);
        const retry = await supabase.rpc("get_my_game_rank", {
          p_game_id: params.gameId,
        });
        rankData = retry.data;
        rankErr = retry.error;
      }
      if (rankErr) {
        recordNonFatal(rankErr, { area: "1cc", action: "get_my_game_rank" });
      }

      const rankRow = Array.isArray(rankData) ? rankData[0] : rankData;
      const currentBest = Number(
        (rankRow as { best_score?: number; score?: number } | null)?.best_score ??
          (rankRow as { score?: number } | null)?.score ??
          0
      );

      if (currentBest > 0 && params.score < currentBest) {
        return {
          submitted: false,
          reason: `Puntaje (${params.score}) menor a tu récord actual (${currentBest})`,
        };
      }

      // 2. Upload replay
      const ext = params.format === "zstd" ? "bsv.zst" : "bsv.gz";
      const contentType =
        params.format === "zstd" ? "application/zstd" : "application/gzip";
      const replayPath = `${params.gameId}/${params.uid}/${crypto.randomUUID()}.${ext}`;
      const replaySha256 = await computeSha256Hex(params.replayBytes);
      const blob = new Blob([params.replayBytes as unknown as BlobPart], {
        type: contentType,
      });

      let { error: uploadErr } = await supabase.storage
        .from("replays")
        .upload(replayPath, blob, { contentType, upsert: false });

      if (uploadErr) {
        await ensureFreshAccessToken(true);
        const retryUpload = await supabase.storage
          .from("replays")
          .upload(replayPath, blob, { contentType, upsert: false });
        uploadErr = retryUpload.error;
      }

      if (uploadErr) {
        recordNonFatal(uploadErr, { area: "1cc", action: "storage_upload" });
        return { submitted: false, reason: "Error subiendo replay a Storage" };
      }

      // 3. Submit high score
      const { error: submitErr } = await supabase.rpc("submit_high_score", {
        p_game_id: params.gameId,
        p_score: params.score,
        p_rom_sha256: params.romSha256,
        p_credits_used: 1,
        p_is_hardcore: true,
        p_replay_path: replayPath,
        p_replay_size_bytes: params.replayBytes.byteLength,
        p_replay_sha256: replaySha256,
      });

      if (submitErr) {
        recordNonFatal(submitErr, { area: "1cc", action: "submit_high_score" });
        return { submitted: false, reason: submitErr.message };
      }

      trackLeaderboardSubmit(params.gameSlug, params.score, params.score > currentBest);
      addBreadcrumb("1cc", `submitted_${params.gameSlug}_${params.score}`);
      return { submitted: true };
    },
    { game_slug: params.gameSlug }
  );
}
