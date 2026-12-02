import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildMatchHistoryRpcPayload,
  buildPlaySessionRpcPayload,
  postTelemetryRpc,
} from "./session-telemetry-utils.ts";

describe("session-telemetry-utils", () => {
  it("builds record_play_session payload with p_seconds and p_is_new_session", () => {
    const payload = buildPlaySessionRpcPayload("game-uuid-1", 145.9, true);
    assert.deepEqual(payload, {
      p_game_id: "game-uuid-1",
      p_seconds: 145,
      p_is_new_session: true,
    });
    assert.equal("p_play_seconds" in payload, false);
  });

  it("builds record_match_history payload with p_started_at before p_ended_at", () => {
    const endedAt = new Date("2026-12-02T00:07:53.000Z");
    const payload = buildMatchHistoryRpcPayload({
      gameId: "game-uuid-1",
      uid: "user-uuid-1",
      durationSeconds: 145,
      score: 9900,
      sessionUuid: "session-uuid-1",
      endedAt,
    });
    assert.equal(payload.p_ended_at, "2026-12-02T00:07:53.000Z");
    assert.equal(payload.p_started_at, "2026-12-02T00:05:28.000Z");
    assert.equal(payload.p_duration_seconds, 145);
    assert.deepEqual(payload.p_participant_ids, ["user-uuid-1"]);
  });

  it("reports non-OK HTTP responses via onError instead of silently ignoring 404s", async () => {
    const errors: Error[] = [];
    const ok = await postTelemetryRpc({
      url: "https://example.supabase.co/rest/v1/rpc/record_play_session",
      rpcName: "record_play_session",
      headers: { "Content-Type": "application/json" },
      body: buildPlaySessionRpcPayload("game-1", 30, true),
      keepalive: true,
      fetchImpl: async () =>
        new Response("Could not find function", { status: 404 }),
      onError: (err) => errors.push(err),
    });

    assert.equal(ok, false);
    assert.equal(errors.length, 1);
    assert.match(errors[0].message, /record_play_session.*HTTP 404/);
  });

  it("returns true and emits no errors on HTTP 204", async () => {
    const errors: Error[] = [];
    const ok = await postTelemetryRpc({
      url: "https://example.supabase.co/rest/v1/rpc/record_play_session",
      rpcName: "record_play_session",
      headers: { "Content-Type": "application/json" },
      body: buildPlaySessionRpcPayload("game-1", 30, true),
      fetchImpl: async () => new Response(null, { status: 204 }),
      onError: (err) => errors.push(err),
    });

    assert.equal(ok, true);
    assert.equal(errors.length, 0);
  });
});
