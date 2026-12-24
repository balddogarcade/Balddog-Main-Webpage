import {
  computeMaxRollbackFrames,
  computeRecommendedInputDelay,
  selectEffectiveNetplayMode,
} from "@/lib/netplay/delay-policy";
import { DesyncDetector } from "@/lib/netplay/desync-detector";
import {
  decodeBase64ToBytes,
  encodeBytesToBase64,
} from "@/lib/netplay/packet-codec";
import { RollbackEngine } from "@/lib/netplay/rollback-engine";
import { NetplaySignalingClient } from "@/lib/netplay/signaling";
import { fetchIceServers } from "@/lib/netplay/turn-client";
import {
  DESYNC_HASH_INTERVAL_FRAMES,
  SNAPSHOT_CHUNK_BYTES,
  type ControlMessage,
  type NetplayConnectionType,
  type NetplayMetrics,
  type NetplayMode,
  type NetplayModePreference,
  type NetplayPeerState,
} from "@/lib/netplay/types";
import { WebRtcTransport } from "@/lib/netplay/webrtc-transport";

interface SnapshotAssembly {
  frame: number;
  format: "zstd" | "raw";
  total: number;
  received: number;
  chunks: Array<string | null>;
}

export interface SessionControllerOptions {
  roomId: string;
  localUserId: string;
  localSlot: number;
  activeSlots: number[];
  wasmVersion: string;
  romCrc32: string;
  biosCrc32?: string;
  modePreference: NetplayModePreference;
  initialInputDelay: number;
  hasNetplayState: boolean;
  stateSizeBytes: number;
  forceRelay?: boolean;
  onPeersUpdated?: (peers: NetplayPeerState[]) => void;
  onMetricsUpdated?: (metrics: NetplayMetrics) => void;
  onResyncRequired?: (frame: number) => void;
  onSnapshotReceived?: (frame: number, data: ArrayBuffer, format: "zstd" | "raw") => void;
  onPauseChanged?: (paused: boolean, reason?: string) => void;
  onPeerLeft?: (slot: number) => void;
  onError?: (message: string) => void;
}

/**
 * Coordinates WebRTC DataChannels, Supabase Realtime signaling, Rollback/Delay
 * scheduling, FNV-1a desync detection, and chunked Zstd resync snapshots for
 * 2-4 player browser sessions.
 */
export class NetplaySessionController {
  readonly opts: SessionControllerOptions;
  readonly mode: NetplayMode;
  readonly engine: RollbackEngine;
  readonly desyncDetector: DesyncDetector;
  private signaling: NetplaySignalingClient | null = null;
  private transport: WebRtcTransport | null = null;
  private readonly peerStates = new Map<number, NetplayPeerState>();
  private readonly incomingSnapshots = new Map<string, SnapshotAssembly>();
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private resyncCount = 0;
  private paused = false;

  constructor(opts: SessionControllerOptions) {
    this.opts = opts;
    this.mode = selectEffectiveNetplayMode({
      preference: opts.modePreference,
      hasNetplayState: opts.hasNetplayState,
      stateSizeBytes: opts.stateSizeBytes,
    });
    this.engine = new RollbackEngine({
      mode: this.mode,
      localSlot: opts.localSlot,
      activeSlots: opts.activeSlots,
      inputDelay: opts.initialInputDelay,
      maxRollbackFrames: computeMaxRollbackFrames(opts.stateSizeBytes),
    });
    this.desyncDetector = new DesyncDetector();
  }

  get isHost(): boolean {
    return this.opts.localSlot === 0;
  }

  async connect(): Promise<void> {
    const iceServers = await fetchIceServers(this.opts.roomId);

    this.transport = new WebRtcTransport({
      localSlot: this.opts.localSlot,
      iceServers,
      forceRelay: this.opts.forceRelay,
      callbacks: {
        onSignal: (remoteSlot, payload) => {
          void this.signaling?.send(remoteSlot, payload);
        },
        onPacket: (remoteSlot, packet) => {
          if (packet.type === "input_bundle") {
            this.engine.receiveRemoteBundle(
              packet.playerSlot,
              packet.latestFrame,
              packet.inputs
            );
            this.engine.recordRemoteAdvantage(packet.frameAdvantage);
            const peer = this.peerStates.get(remoteSlot);
            if (peer) {
              peer.confirmedFrame = Math.max(peer.confirmedFrame, packet.latestFrame);
              peer.frameAdvantage = packet.frameAdvantage;
            }
          }
        },
        onControl: (remoteSlot, msg) => {
          this.handleControlMessage(remoteSlot, msg);
        },
        onStateChange: (remoteSlot, state) => {
          const existing = this.peerStates.get(remoteSlot) ?? {
            slot: remoteSlot,
            userId: "",
            username: `P${remoteSlot + 1}`,
            connectionType: "connecting" as NetplayConnectionType,
            rttMs: 0,
            packetLossPct: 0,
            jitterMs: 0,
            frameAdvantage: 0,
            confirmedFrame: -1,
          };
          existing.connectionType = state.connectionType;
          existing.rttMs = state.rttMs;
          existing.packetLossPct = state.packetLossPct;
          existing.jitterMs = state.jitterMs;
          this.peerStates.set(remoteSlot, existing);
          this.opts.onPeersUpdated?.([...this.peerStates.values()]);

          if (state.dataOpen) {
            this.transport?.sendControl(remoteSlot, {
              kind: "handshake",
              protocolVersion: "web-v1",
              wasmVersion: this.opts.wasmVersion,
              romCrc32: this.opts.romCrc32,
              biosCrc32: this.opts.biosCrc32 ?? "",
              slot: this.opts.localSlot,
              userId: this.opts.localUserId,
              mode: this.mode,
              inputDelay: this.engine.inputDelay,
            });
          }
        },
      },
    });

    this.signaling = new NetplaySignalingClient(
      this.opts.roomId,
      this.opts.localUserId,
      this.opts.localSlot,
      {
        onEnvelope: (env) => {
          if (env.payload.type === "sdp" || env.payload.type === "ice") {
            void this.transport?.handleSignal(env.fromSlot, env.payload);
          }
        },
      }
    );

    await this.signaling.connect();

    // Initiate connections to all other active peers (full-mesh 2-4P)
    for (const slot of this.opts.activeSlots) {
      if (slot !== this.opts.localSlot) {
        this.transport.ensurePeer(slot);
      }
    }

    this.pingTimer = setInterval(() => {
      this.transport?.sendPingAll();
      this.emitMetrics();
    }, 1500);
  }

  areAllPeersConnected(): boolean {
    return Boolean(this.transport?.areAllOpen(this.opts.activeSlots));
  }

  submitAndStep(localMask: number) {
    if (this.paused) {
      return { action: "stall" as const, currentFrame: this.engine.currentFrame, currentInputs: [0, 0, 0, 0] as [number, number, number, number], frameAdvantage: 0, stallReason: "waiting_remote" as const };
    }
    const targetFrame = this.engine.submitLocalInput(localMask);
    const bundle = this.engine.inputBuffer.buildLocalBundle(
      this.opts.localSlot,
      targetFrame,
      5
    );
    this.transport?.sendInputBundle(this.opts.activeSlots, {
      latestFrame: targetFrame,
      ackFrame: Math.max(0, this.engine.confirmedFrame),
      frameAdvantage: this.engine.getLocalFrameAdvantage(),
      inputs: bundle,
    });
    return this.engine.planNextStep();
  }

  reportRamHash(frame: number, hash: number): void {
    if (frame <= 0 || frame % DESYNC_HASH_INTERVAL_FRAMES !== 0) return;
    this.desyncDetector.recordHash(frame, this.opts.localSlot, hash);
    this.transport?.sendControl(null, {
      kind: "ram_hash",
      frame,
      hash: hash >>> 0,
      slot: this.opts.localSlot,
    });
  }

  sendSnapshotChunks(
    frame: number,
    data: Uint8Array,
    format: "zstd" | "raw"
  ): void {
    const b64 = encodeBytesToBase64(data);
    const total = Math.max(1, Math.ceil(b64.length / SNAPSHOT_CHUNK_BYTES));
    const transferId = `${frame}-${Date.now()}`;
    for (let i = 0; i < total; i++) {
      const slice = b64.slice(
        i * SNAPSHOT_CHUNK_BYTES,
        (i + 1) * SNAPSHOT_CHUNK_BYTES
      );
      this.transport?.sendControl(null, {
        kind: "resync_chunk",
        frame,
        transferId,
        index: i,
        total,
        format,
        payloadBase64: slice,
      });
    }
  }

  sendPause(paused: boolean, reason?: string): void {
    this.paused = paused;
    this.transport?.sendControl(null, {
      kind: paused ? "pause" : "resume",
      slot: this.opts.localSlot,
      reason,
    });
    this.opts.onPauseChanged?.(paused, reason);
  }

  private handleControlMessage(remoteSlot: number, msg: ControlMessage): void {
    switch (msg.kind) {
      case "handshake": {
        const compatible =
          msg.protocolVersion === "web-v1" &&
          msg.romCrc32.toLowerCase() === this.opts.romCrc32.toLowerCase();
        this.transport?.sendControl(remoteSlot, {
          kind: "handshake_ack",
          slot: this.opts.localSlot,
          compatible,
          reason: compatible
            ? undefined
            : "Versión de ROM incompatible entre jugadores",
        });
        if (!compatible) {
          this.opts.onError?.("Versión de ROM incompatible entre jugadores");
        }
        break;
      }
      case "ram_hash": {
        const check = this.desyncDetector.recordHash(msg.frame, msg.slot, msg.hash);
        if (check.desynced) {
          if (this.isHost) {
            this.opts.onResyncRequired?.(msg.frame);
          } else {
            this.transport?.sendControl(0, {
              kind: "resync_request",
              frame: msg.frame,
              reason: "ram_hash_mismatch",
              slot: this.opts.localSlot,
            });
          }
        }
        break;
      }
      case "resync_request": {
        if (this.isHost) {
          this.opts.onResyncRequired?.(msg.frame);
        }
        break;
      }
      case "resync_chunk": {
        let assembly = this.incomingSnapshots.get(msg.transferId);
        if (!assembly) {
          assembly = {
            frame: msg.frame,
            format: msg.format,
            total: msg.total,
            received: 0,
            chunks: Array.from({ length: msg.total }, () => null),
          };
          this.incomingSnapshots.set(msg.transferId, assembly);
        }
        if (assembly.chunks[msg.index] === null) {
          assembly.chunks[msg.index] = msg.payloadBase64;
          assembly.received += 1;
        }
        if (assembly.received >= assembly.total) {
          this.incomingSnapshots.delete(msg.transferId);
          const merged = assembly.chunks.join("");
          const bytes = decodeBase64ToBytes(merged);
          this.resyncCount += 1;
          this.engine.reset(assembly.frame);
          this.opts.onSnapshotReceived?.(
            assembly.frame,
            bytes.buffer as ArrayBuffer,
            assembly.format
          );
        }
        break;
      }
      case "pause":
        this.paused = true;
        this.opts.onPauseChanged?.(true, msg.reason);
        break;
      case "resume":
        this.paused = false;
        this.opts.onPauseChanged?.(false, msg.reason);
        break;
      case "leave":
        this.transport?.closePeer(remoteSlot);
        this.peerStates.delete(remoteSlot);
        this.opts.onPeerLeft?.(remoteSlot);
        break;
      default:
        break;
    }
  }

  getRecommendedDelay(): number {
    const maxRtt = Math.max(
      0,
      ...[...this.peerStates.values()].map((p) => p.rttMs)
    );
    return computeRecommendedInputDelay(maxRtt, this.mode);
  }

  emitMetrics(fps = 60): void {
    const peers = [...this.peerStates.values()];
    const maxRtt = peers.length ? Math.max(...peers.map((p) => p.rttMs)) : 0;
    const avgJitter = peers.length
      ? Math.round(peers.reduce((s, p) => s + p.jitterMs, 0) / peers.length)
      : 0;
    const maxLoss = peers.length
      ? Math.max(...peers.map((p) => p.packetLossPct))
      : 0;
    const connectionType: NetplayConnectionType = peers.some(
      (p) => p.connectionType === "relay"
    )
      ? "relay"
      : peers.some((p) => p.connectionType === "p2p")
        ? "p2p"
        : peers.length === 0
          ? "disconnected"
          : "connecting";

    this.opts.onMetricsUpdated?.({
      mode: this.mode,
      connectionType,
      rttMs: maxRtt,
      jitterMs: avgJitter,
      packetLossPct: maxLoss,
      inputDelay: this.engine.inputDelay,
      rollbacks: this.engine.rollbacks,
      maxRollbackDepth: this.engine.maxRollbackDepth,
      stallFrames: this.engine.stallFrames,
      desyncCount: this.desyncDetector.desyncCount,
      resyncCount: this.resyncCount,
      stateSizeBytes: this.opts.stateSizeBytes,
      frameAdvantage: this.engine.getLocalFrameAdvantage(),
      fps,
    });
  }

  close(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.transport?.sendControl(null, {
      kind: "leave",
      slot: this.opts.localSlot,
    });
    this.transport?.closeAll();
    this.transport = null;
    this.signaling?.disconnect();
    this.signaling = null;
    this.peerStates.clear();
    this.incomingSnapshots.clear();
  }
}
