export type NetplayMode = "rollback" | "delay";
export type NetplayModePreference = "auto" | NetplayMode;
export type NetplayConnectionType =
  | "p2p"
  | "relay"
  | "connecting"
  | "disconnected";

export type NetplaySessionStatus =
  | "idle"
  | "waiting"
  | "signaling"
  | "connecting"
  | "ready"
  | "playing"
  | "resyncing"
  | "paused"
  | "error"
  | "closed";

export const NETPLAY_PROTOCOL_VERSION = "web-v1";
export const MAX_NETPLAY_PLAYERS = 4;
export const MIN_NETPLAY_PLAYERS = 2;
export const MAX_REDUNDANT_INPUTS = 8;
export const SNAPSHOT_CHUNK_BYTES = 16 * 1024;
export const DESYNC_HASH_INTERVAL_FRAMES = 60;

export interface NetplayRoomPlayer {
  user_id: string;
  username: string;
  avatar_seed: string | null;
  ready: boolean;
  is_supporter?: boolean;
  endpoint?: string | null;
  rom_ready?: boolean;
}

export interface NetplayRoomRow {
  id: string;
  code: string;
  host_id: string;
  game_id: string;
  status: "waiting" | "playing" | "closed";
  max_players: number;
  is_private: boolean;
  slots_json: Record<string, NetplayRoomPlayer>;
  banned_user_ids?: string[];
  protocol_version?: string;
  wasm_version?: string | null;
  rom_crc32?: string | null;
  netplay_mode?: NetplayMode;
  input_delay?: number;
  created_at: string;
  updated_at: string;
}

export interface NetplayRoomMessage {
  id: string;
  room_id: string;
  user_id: string;
  username: string;
  body: string;
  created_at: string;
}

export interface NetplayPeerState {
  slot: number;
  userId: string;
  username: string;
  connectionType: NetplayConnectionType;
  rttMs: number;
  packetLossPct: number;
  jitterMs: number;
  frameAdvantage: number;
  confirmedFrame: number;
  wasmVersion?: string;
  romCrc32?: string;
  romReady?: boolean;
}

export interface NetplayMetrics {
  mode: NetplayMode;
  connectionType: NetplayConnectionType;
  rttMs: number;
  jitterMs: number;
  packetLossPct: number;
  inputDelay: number;
  rollbacks: number;
  maxRollbackDepth: number;
  stallFrames: number;
  desyncCount: number;
  resyncCount: number;
  stateSizeBytes: number;
  frameAdvantage: number;
  fps: number;
}

export interface NetplayHandshakeMessage {
  kind: "handshake";
  protocolVersion: string;
  wasmVersion: string;
  romCrc32: string;
  biosCrc32: string;
  slot: number;
  userId: string;
  mode: NetplayMode;
  inputDelay: number;
}

export interface NetplayHandshakeAckMessage {
  kind: "handshake_ack";
  slot: number;
  compatible: boolean;
  reason?: string;
}

export interface NetplayRamHashMessage {
  kind: "ram_hash";
  frame: number;
  hash: number;
  slot: number;
}

export interface NetplayResyncRequestMessage {
  kind: "resync_request";
  frame: number;
  reason: string;
  slot: number;
}

export interface NetplayResyncChunkMessage {
  kind: "resync_chunk";
  frame: number;
  transferId: string;
  index: number;
  total: number;
  format: "zstd" | "raw";
  payloadBase64: string;
}

export interface NetplayPauseMessage {
  kind: "pause" | "resume" | "leave";
  slot: number;
  reason?: string;
}

export interface NetplayHostRelayInputsMessage {
  kind: "host_frame_inputs";
  frame: number;
  inputs: [number, number, number, number];
  ackFrame: number;
}

export type ControlMessage =
  | NetplayHandshakeMessage
  | NetplayHandshakeAckMessage
  | NetplayRamHashMessage
  | NetplayResyncRequestMessage
  | NetplayResyncChunkMessage
  | NetplayPauseMessage
  | NetplayHostRelayInputsMessage;

export type SignalingPayload =
  | {
      type: "sdp";
      description: RTCSessionDescriptionInit;
    }
  | {
      type: "ice";
      candidate: RTCIceCandidateInit;
    }
  | {
      type: "peer_ready";
      wasmVersion: string;
      romCrc32: string;
      romReady: boolean;
    }
  | {
      type: "start_signal";
      startAtMs: number;
      mode: NetplayMode;
      inputDelay: number;
    };

export interface SignalingEnvelope {
  roomId: string;
  fromSlot: number;
  fromUserId: string;
  toSlot: number | null; // null = broadcast to all peers in room
  sentAt: number;
  payload: SignalingPayload;
}

export interface InputBundlePacket {
  type: "input_bundle";
  playerSlot: number;
  latestFrame: number;
  ackFrame: number;
  frameAdvantage: number;
  /** Ordered newest-first: index 0 is latestFrame, index i is latestFrame - i. */
  inputs: number[];
}

export interface PingPacket {
  type: "ping";
  playerSlot: number;
  seq: number;
  sentAtMs: number;
}

export interface PongPacket {
  type: "pong";
  playerSlot: number;
  seq: number;
  sentAtMs: number;
}

export type BinaryNetplayPacket = InputBundlePacket | PingPacket | PongPacket;
