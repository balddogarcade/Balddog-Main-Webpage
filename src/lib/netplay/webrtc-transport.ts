import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import {
  decodeNetplayPacket,
  encodeInputBundle,
  encodePing,
  encodePong,
} from "@/lib/netplay/packet-codec";
import { isPolitePeer } from "@/lib/netplay/signaling";
import type {
  BinaryNetplayPacket,
  ControlMessage,
  NetplayConnectionType,
} from "@/lib/netplay/types";

export interface PeerLinkCallbacks {
  onSignal: (
    remoteSlot: number,
    payload:
      | { type: "sdp"; description: RTCSessionDescriptionInit }
      | { type: "ice"; candidate: RTCIceCandidateInit }
  ) => void;
  onPacket: (remoteSlot: number, packet: BinaryNetplayPacket) => void;
  onControl: (remoteSlot: number, msg: ControlMessage) => void;
  onStateChange: (
    remoteSlot: number,
    state: {
      connectionType: NetplayConnectionType;
      rttMs: number;
      packetLossPct: number;
      jitterMs: number;
      dataOpen: boolean;
    }
  ) => void;
}

interface ManagedPeer {
  slot: number;
  polite: boolean;
  pc: RTCPeerConnection;
  inputsDc: RTCDataChannel | null;
  controlDc: RTCDataChannel | null;
  makingOffer: boolean;
  ignoreOffer: boolean;
  connectionType: NetplayConnectionType;
  rttMs: number;
  packetLossPct: number;
  jitterMs: number;
  statsTimer: ReturnType<typeof setInterval> | null;
  iceRestartTimer: ReturnType<typeof setTimeout> | null;
  pendingIce: RTCIceCandidateInit[];
}

export class WebRtcTransport {
  private readonly localSlot: number;
  private iceServers: RTCIceServer[];
  private readonly forceRelay: boolean;
  private readonly callbacks: PeerLinkCallbacks;
  private readonly peers = new Map<number, ManagedPeer>();
  private pingSeq = 0;

  constructor(opts: {
    localSlot: number;
    iceServers: RTCIceServer[];
    forceRelay?: boolean;
    callbacks: PeerLinkCallbacks;
  }) {
    this.localSlot = opts.localSlot;
    this.iceServers = opts.iceServers;
    this.forceRelay = Boolean(opts.forceRelay);
    this.callbacks = opts.callbacks;
  }

  updateIceServers(servers: RTCIceServer[]): void {
    this.iceServers = servers;
  }

  getPeerSlots(): number[] {
    return [...this.peers.keys()].sort((a, b) => a - b);
  }

  isPeerOpen(remoteSlot: number): boolean {
    const peer = this.peers.get(remoteSlot);
    return Boolean(
      peer &&
        peer.inputsDc?.readyState === "open" &&
        peer.controlDc?.readyState === "open"
    );
  }

  areAllOpen(expectedSlots: number[]): boolean {
    return expectedSlots
      .filter((s) => s !== this.localSlot)
      .every((s) => this.isPeerOpen(s));
  }

  ensurePeer(remoteSlot: number): ManagedPeer {
    const existing = this.peers.get(remoteSlot);
    if (existing) return existing;

    const polite = isPolitePeer(this.localSlot, remoteSlot);
    const pc = new RTCPeerConnection({
      iceServers: this.iceServers,
      iceTransportPolicy: this.forceRelay ? "relay" : "all",
    });

    const peer: ManagedPeer = {
      slot: remoteSlot,
      polite,
      pc,
      inputsDc: null,
      controlDc: null,
      makingOffer: false,
      ignoreOffer: false,
      connectionType: "connecting",
      rttMs: 0,
      packetLossPct: 0,
      jitterMs: 0,
      statsTimer: null,
      iceRestartTimer: null,
      pendingIce: [],
    };
    this.peers.set(remoteSlot, peer);

    pc.onicecandidate = (ev) => {
      if (ev.candidate) {
        this.callbacks.onSignal(remoteSlot, {
          type: "ice",
          candidate: ev.candidate.toJSON(),
        });
      }
    };

    pc.onnegotiationneeded = async () => {
      if (polite) return; // impolite peer initiates cleanly to avoid unnecessary churn
      try {
        peer.makingOffer = true;
        await pc.setLocalDescription();
        if (pc.localDescription) {
          this.callbacks.onSignal(remoteSlot, {
            type: "sdp",
            description: pc.localDescription.toJSON(),
          });
        }
      } catch (err) {
        recordNonFatal(err, { area: "netplay", action: "negotiation" });
      } finally {
        peer.makingOffer = false;
      }
    };

    pc.oniceconnectionstatechange = () => {
      const state = pc.iceConnectionState;
      if (state === "connected" || state === "completed") {
        if (peer.iceRestartTimer) {
          clearTimeout(peer.iceRestartTimer);
          peer.iceRestartTimer = null;
        }
        this.emitPeerState(peer);
      } else if (state === "disconnected") {
        if (!peer.iceRestartTimer) {
          peer.iceRestartTimer = setTimeout(() => {
            peer.iceRestartTimer = null;
            if (!polite && pc.iceConnectionState === "disconnected") {
              addBreadcrumb("netplay", `ice_restart:${remoteSlot}`);
              pc.restartIce();
            }
          }, 3000);
        }
      } else if (state === "failed" || state === "closed") {
        peer.connectionType = "disconnected";
        this.emitPeerState(peer);
      }
    };

    if (!polite) {
      // Lower slot creates both DataChannels deterministically
      const inputsDc = pc.createDataChannel("inputs", {
        ordered: false,
        maxRetransmits: 0,
      });
      inputsDc.binaryType = "arraybuffer";
      const controlDc = pc.createDataChannel("control", {
        ordered: true,
      });
      this.bindInputsChannel(peer, inputsDc);
      this.bindControlChannel(peer, controlDc);
    } else {
      pc.ondatachannel = (ev) => {
        if (ev.channel.label === "inputs") {
          ev.channel.binaryType = "arraybuffer";
          this.bindInputsChannel(peer, ev.channel);
        } else if (ev.channel.label === "control") {
          this.bindControlChannel(peer, ev.channel);
        }
      };
    }

    peer.statsTimer = setInterval(() => {
      void this.pollStats(peer);
    }, 2000);

    return peer;
  }

  private bindInputsChannel(peer: ManagedPeer, dc: RTCDataChannel): void {
    peer.inputsDc = dc;
    dc.onopen = () => this.emitPeerState(peer);
    dc.onclose = () => this.emitPeerState(peer);
    dc.onmessage = (ev) => {
      if (!(ev.data instanceof ArrayBuffer)) return;
      const packet = decodeNetplayPacket(ev.data);
      if (!packet) return;
      if (packet.type === "ping") {
        this.sendRawInputPacket(
          peer.slot,
          encodePong({
            type: "pong",
            playerSlot: this.localSlot,
            seq: packet.seq,
            sentAtMs: packet.sentAtMs,
          })
        );
        return;
      }
      if (packet.type === "pong") {
        const rtt = Math.max(0, performance.now() - packet.sentAtMs);
        peer.rttMs = peer.rttMs > 0 ? peer.rttMs * 0.7 + rtt * 0.3 : rtt;
        this.emitPeerState(peer);
        return;
      }
      this.callbacks.onPacket(peer.slot, packet);
    };
  }

  private bindControlChannel(peer: ManagedPeer, dc: RTCDataChannel): void {
    peer.controlDc = dc;
    dc.onopen = () => this.emitPeerState(peer);
    dc.onclose = () => this.emitPeerState(peer);
    dc.onmessage = (ev) => {
      if (typeof ev.data !== "string") return;
      try {
        const parsed = JSON.parse(ev.data) as ControlMessage;
        this.callbacks.onControl(peer.slot, parsed);
      } catch {
        // ignore malformed control frame
      }
    };
  }

  async handleSignal(
    remoteSlot: number,
    payload:
      | { type: "sdp"; description: RTCSessionDescriptionInit }
      | { type: "ice"; candidate: RTCIceCandidateInit }
  ): Promise<void> {
    const peer = this.ensurePeer(remoteSlot);
    const pc = peer.pc;

    try {
      if (payload.type === "sdp") {
        const desc = payload.description;
        const offerCollision =
          desc.type === "offer" &&
          (peer.makingOffer || pc.signalingState !== "stable");

        peer.ignoreOffer = !peer.polite && offerCollision;
        if (peer.ignoreOffer) return;

        await pc.setRemoteDescription(desc);
        // Drain queued ICE candidates once remote description is set
        while (peer.pendingIce.length > 0) {
          const cand = peer.pendingIce.shift();
          if (cand) {
            await pc.addIceCandidate(cand).catch(() => {});
          }
        }

        if (desc.type === "offer") {
          await pc.setLocalDescription();
          if (pc.localDescription) {
            this.callbacks.onSignal(remoteSlot, {
              type: "sdp",
              description: pc.localDescription.toJSON(),
            });
          }
        }
      } else if (payload.type === "ice") {
        if (pc.remoteDescription && pc.remoteDescription.type) {
          await pc.addIceCandidate(payload.candidate);
        } else {
          peer.pendingIce.push(payload.candidate);
        }
      }
    } catch (err) {
      if (!peer.ignoreOffer) {
        recordNonFatal(err, { area: "netplay", action: "handle_signal" });
      }
    }
  }

  sendInputBundle(
    targetSlots: number[],
    packet: {
      latestFrame: number;
      ackFrame: number;
      frameAdvantage: number;
      inputs: number[];
    }
  ): void {
    const buf = encodeInputBundle({
      type: "input_bundle",
      playerSlot: this.localSlot,
      latestFrame: packet.latestFrame,
      ackFrame: packet.ackFrame,
      frameAdvantage: packet.frameAdvantage,
      inputs: packet.inputs,
    });
    for (const slot of targetSlots) {
      if (slot === this.localSlot) continue;
      this.sendRawInputPacket(slot, buf);
    }
  }

  sendPingAll(): void {
    this.pingSeq += 1;
    const buf = encodePing({
      type: "ping",
      playerSlot: this.localSlot,
      seq: this.pingSeq,
      sentAtMs: performance.now(),
    });
    for (const slot of this.peers.keys()) {
      this.sendRawInputPacket(slot, buf);
    }
  }

  private sendRawInputPacket(slot: number, buf: ArrayBuffer): void {
    const dc = this.peers.get(slot)?.inputsDc;
    if (dc && dc.readyState === "open") {
      try {
        dc.send(buf);
      } catch {
        // drop packet on transient buffer pressure
      }
    }
  }

  sendControl(targetSlot: number | null, msg: ControlMessage): void {
    const text = JSON.stringify(msg);
    if (targetSlot !== null) {
      const dc = this.peers.get(targetSlot)?.controlDc;
      if (dc && dc.readyState === "open") {
        dc.send(text);
      }
      return;
    }
    for (const peer of this.peers.values()) {
      if (peer.controlDc && peer.controlDc.readyState === "open") {
        peer.controlDc.send(text);
      }
    }
  }

  private async pollStats(peer: ManagedPeer): Promise<void> {
    if (peer.pc.connectionState === "closed") return;
    try {
      const stats = await peer.pc.getStats();
      let selectedPairId: string | null = null;
      let localCandidateId: string | null = null;
      let remoteCandidateId: string | null = null;
      const candidates = new Map<string, { candidateType?: string }>();

      stats.forEach((report) => {
        if (report.type === "transport" && report.selectedCandidatePairId) {
          selectedPairId = String(report.selectedCandidatePairId);
        }
        if (report.type === "local-candidate" || report.type === "remote-candidate") {
          candidates.set(report.id, {
            candidateType: report.candidateType as string | undefined,
          });
        }
        if (report.type === "candidate-pair" && report.state === "succeeded") {
          if (!selectedPairId && report.nominated) {
            selectedPairId = report.id;
          }
          if (report.id === selectedPairId) {
            localCandidateId = report.localCandidateId as string | null;
            remoteCandidateId = report.remoteCandidateId as string | null;
            if (typeof report.currentRoundTripTime === "number") {
              peer.rttMs = report.currentRoundTripTime * 1000;
            }
          }
        }
      });

      if (localCandidateId || remoteCandidateId) {
        const localType = localCandidateId
          ? candidates.get(localCandidateId)?.candidateType
          : undefined;
        const remoteType = remoteCandidateId
          ? candidates.get(remoteCandidateId)?.candidateType
          : undefined;
        if (localType === "relay" || remoteType === "relay") {
          peer.connectionType = "relay";
        } else if (localType || remoteType) {
          peer.connectionType = "p2p";
        }
      }
      this.emitPeerState(peer);
    } catch {
      // ignore transient getStats errors
    }
  }

  private emitPeerState(peer: ManagedPeer): void {
    this.callbacks.onStateChange(peer.slot, {
      connectionType: peer.connectionType,
      rttMs: Math.round(peer.rttMs),
      packetLossPct: peer.packetLossPct,
      jitterMs: Math.round(peer.jitterMs),
      dataOpen: Boolean(
        peer.inputsDc?.readyState === "open" &&
          peer.controlDc?.readyState === "open"
      ),
    });
  }

  closePeer(remoteSlot: number): void {
    const peer = this.peers.get(remoteSlot);
    if (!peer) return;
    if (peer.statsTimer) clearInterval(peer.statsTimer);
    if (peer.iceRestartTimer) clearTimeout(peer.iceRestartTimer);
    try {
      peer.inputsDc?.close();
      peer.controlDc?.close();
      peer.pc.close();
    } catch {
      // ignore
    }
    this.peers.delete(remoteSlot);
  }

  closeAll(): void {
    for (const slot of [...this.peers.keys()]) {
      this.closePeer(slot);
    }
  }
}
