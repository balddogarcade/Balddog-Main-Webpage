import type { RealtimeChannel } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type { SignalingEnvelope, SignalingPayload } from "@/lib/netplay/types";

export interface SignalingHandlers {
  onEnvelope: (envelope: SignalingEnvelope) => void;
  onStatusChange?: (status: "SUBSCRIBED" | "CLOSED" | "CHANNEL_ERROR" | "TIMED_OUT") => void;
}

/**
 * Ephemeral WebRTC signaling channel over Supabase Realtime Broadcast.
 * Never persists SDP offers/answers or ICE candidates in Postgres.
 */
export class NetplaySignalingClient {
  readonly roomId: string;
  readonly localUserId: string;
  private localSlot: number;
  private channel: RealtimeChannel | null = null;
  private readonly handlers: SignalingHandlers;

  constructor(
    roomId: string,
    localUserId: string,
    localSlot: number,
    handlers: SignalingHandlers
  ) {
    this.roomId = roomId;
    this.localUserId = localUserId;
    this.localSlot = localSlot;
    this.handlers = handlers;
  }

  setLocalSlot(slot: number): void {
    this.localSlot = slot;
  }

  async connect(): Promise<void> {
    if (this.channel) return;
    const supabase = getSupabaseBrowserClient();
    const channel = supabase.channel(`netplay-signal:${this.roomId}`, {
      config: {
        broadcast: { self: false, ack: false },
      },
    });

    channel.on("broadcast", { event: "signal" }, (event: { payload?: unknown }) => {
      const env = event.payload as SignalingEnvelope | undefined;
      if (!env || env.roomId !== this.roomId) return;
      if (env.fromUserId === this.localUserId) return;
      if (env.toSlot !== null && env.toSlot !== this.localSlot) return;
      this.handlers.onEnvelope(env);
    });

    this.channel = channel;

    await new Promise<void>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve();
        }
      }, 4000);

      channel.subscribe((status: string) => {
        if (
          status === "SUBSCRIBED" ||
          status === "CLOSED" ||
          status === "CHANNEL_ERROR" ||
          status === "TIMED_OUT"
        ) {
          this.handlers.onStatusChange?.(status);
        }
        if (status === "SUBSCRIBED" && !settled) {
          settled = true;
          clearTimeout(timer);
          resolve();
        }
      });
    });
  }

  async send(toSlot: number | null, payload: SignalingPayload): Promise<void> {
    if (!this.channel) return;
    const envelope: SignalingEnvelope = {
      roomId: this.roomId,
      fromSlot: this.localSlot,
      fromUserId: this.localUserId,
      toSlot,
      sentAt: Date.now(),
      payload,
    };
    await this.channel.send({
      type: "broadcast",
      event: "signal",
      payload: envelope,
    });
  }

  disconnect(): void {
    if (!this.channel) return;
    const ch = this.channel;
    this.channel = null;
    try {
      const supabase = getSupabaseBrowserClient();
      void supabase.removeChannel(ch);
    } catch {
      // ignore teardown errors
    }
  }
}

export { isPolitePeer } from "@/lib/netplay/ice-utils";
