import {
  MAX_NETPLAY_PLAYERS,
  MAX_REDUNDANT_INPUTS,
  type BinaryNetplayPacket,
  type InputBundlePacket,
  type PingPacket,
  type PongPacket,
} from "./types.ts";

const PACKET_TYPE_INPUT_BUNDLE = 0x01;
const PACKET_TYPE_PING = 0x02;
const PACKET_TYPE_PONG = 0x03;

const INPUT_HEADER_BYTES = 11;
const PING_PONG_BYTES = 14;

function clampInt8(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-127, Math.min(127, Math.trunc(value)));
}

function assertValidSlot(slot: number): number {
  if (!Number.isInteger(slot) || slot < 0 || slot >= MAX_NETPLAY_PLAYERS) {
    throw new Error(`Invalid player slot: ${slot}`);
  }
  return slot;
}

export function encodeInputBundle(packet: InputBundlePacket): ArrayBuffer {
  const slot = assertValidSlot(packet.playerSlot);
  const count = Math.max(0, Math.min(MAX_REDUNDANT_INPUTS, packet.inputs.length));
  const buffer = new ArrayBuffer(INPUT_HEADER_BYTES + count * 2);
  const view = new DataView(buffer);

  view.setUint8(0, PACKET_TYPE_INPUT_BUNDLE);
  view.setUint8(1, (slot & 0x0f) | ((count & 0x0f) << 4));
  view.setUint32(2, packet.latestFrame >>> 0, true);
  view.setUint32(6, packet.ackFrame >>> 0, true);
  view.setInt8(10, clampInt8(packet.frameAdvantage));

  for (let i = 0; i < count; i++) {
    view.setUint16(INPUT_HEADER_BYTES + i * 2, packet.inputs[i] & 0xffff, true);
  }
  return buffer;
}

export function encodePing(packet: PingPacket): ArrayBuffer {
  const slot = assertValidSlot(packet.playerSlot);
  const buffer = new ArrayBuffer(PING_PONG_BYTES);
  const view = new DataView(buffer);

  view.setUint8(0, PACKET_TYPE_PING);
  view.setUint8(1, slot & 0x0f);
  view.setUint32(2, packet.seq >>> 0, true);
  view.setFloat64(6, packet.sentAtMs, true);
  return buffer;
}

export function encodePong(packet: PongPacket): ArrayBuffer {
  const slot = assertValidSlot(packet.playerSlot);
  const buffer = new ArrayBuffer(PING_PONG_BYTES);
  const view = new DataView(buffer);

  view.setUint8(0, PACKET_TYPE_PONG);
  view.setUint8(1, slot & 0x0f);
  view.setUint32(2, packet.seq >>> 0, true);
  view.setFloat64(6, packet.sentAtMs, true);
  return buffer;
}

export function decodeNetplayPacket(
  data: ArrayBuffer | Uint8Array
): BinaryNetplayPacket | null {
  const bytes =
    data instanceof Uint8Array
      ? data
      : new Uint8Array(data);
  if (bytes.byteLength < 2) return null;

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = view.getUint8(0);

  if (type === PACKET_TYPE_INPUT_BUNDLE) {
    if (bytes.byteLength < INPUT_HEADER_BYTES) return null;
    const meta = view.getUint8(1);
    const playerSlot = meta & 0x0f;
    const count = (meta >> 4) & 0x0f;
    if (playerSlot >= MAX_NETPLAY_PLAYERS) return null;
    if (count > MAX_REDUNDANT_INPUTS) return null;
    const expectedLength = INPUT_HEADER_BYTES + count * 2;
    if (bytes.byteLength < expectedLength) return null;

    const latestFrame = view.getUint32(2, true);
    const ackFrame = view.getUint32(6, true);
    const frameAdvantage = view.getInt8(10);
    const inputs: number[] = new Array(count);
    for (let i = 0; i < count; i++) {
      inputs[i] = view.getUint16(INPUT_HEADER_BYTES + i * 2, true);
    }

    return {
      type: "input_bundle",
      playerSlot,
      latestFrame,
      ackFrame,
      frameAdvantage,
      inputs,
    };
  }

  if (type === PACKET_TYPE_PING || type === PACKET_TYPE_PONG) {
    if (bytes.byteLength < PING_PONG_BYTES) return null;
    const playerSlot = view.getUint8(1) & 0x0f;
    if (playerSlot >= MAX_NETPLAY_PLAYERS) return null;
    const seq = view.getUint32(2, true);
    const sentAtMs = view.getFloat64(6, true);
    if (!Number.isFinite(sentAtMs)) return null;
    return {
      type: type === PACKET_TYPE_PING ? "ping" : "pong",
      playerSlot,
      seq,
      sentAtMs,
    };
  }

  return null;
}

export function encodeBytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function decodeBase64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}
