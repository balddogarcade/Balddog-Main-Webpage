import { MAX_NETPLAY_PLAYERS } from "./types.ts";

export interface FrameInputResolution {
  inputs: [number, number, number, number];
  predictedSlots: number[];
}

/**
 * Tracks confirmed vs. predicted joypad masks per (frame, playerSlot) for up to
 * 4 players and reports the earliest mispredicted frame when remote packets arrive.
 */
export class InputBuffer {
  readonly capacity: number;
  readonly activeSlots: number[];
  private readonly slotSet: Set<number>;
  private readonly confirmed: Uint8Array[];
  private readonly predicted: Uint8Array[];
  private readonly values: Uint16Array[];
  private readonly frames: Int32Array[];
  private readonly lastConfirmedFrameBySlot: Int32Array;
  private readonly lastConfirmedValueBySlot: Uint16Array;

  constructor(activeSlots: number[], capacity = 128) {
    if (activeSlots.length === 0) {
      throw new Error("InputBuffer requires at least one active player slot");
    }
    for (const s of activeSlots) {
      if (!Number.isInteger(s) || s < 0 || s >= MAX_NETPLAY_PLAYERS) {
        throw new Error(`Invalid active slot: ${s}`);
      }
    }
    this.capacity = capacity;
    this.activeSlots = [...new Set(activeSlots)].sort((a, b) => a - b);
    this.slotSet = new Set(this.activeSlots);
    this.confirmed = Array.from(
      { length: MAX_NETPLAY_PLAYERS },
      () => new Uint8Array(capacity)
    );
    this.predicted = Array.from(
      { length: MAX_NETPLAY_PLAYERS },
      () => new Uint8Array(capacity)
    );
    this.values = Array.from(
      { length: MAX_NETPLAY_PLAYERS },
      () => new Uint16Array(capacity)
    );
    this.frames = Array.from(
      { length: MAX_NETPLAY_PLAYERS },
      () => new Int32Array(capacity).fill(-1)
    );
    this.lastConfirmedFrameBySlot = new Int32Array(MAX_NETPLAY_PLAYERS).fill(-1);
    this.lastConfirmedValueBySlot = new Uint16Array(MAX_NETPLAY_PLAYERS);
  }

  private idx(frame: number): number {
    return ((frame % this.capacity) + this.capacity) % this.capacity;
  }

  reset(): void {
    for (let s = 0; s < MAX_NETPLAY_PLAYERS; s++) {
      this.confirmed[s].fill(0);
      this.predicted[s].fill(0);
      this.values[s].fill(0);
      this.frames[s].fill(-1);
    }
    this.lastConfirmedFrameBySlot.fill(-1);
    this.lastConfirmedValueBySlot.fill(0);
  }

  /**
   * Stores a confirmed input for (slot, frame). Returns true if a previously
   * predicted value for that exact frame was incorrect (triggering rollback).
   */
  setConfirmed(slot: number, frame: number, mask: number): boolean {
    if (frame < 0 || slot < 0 || slot >= MAX_NETPLAY_PLAYERS) return false;
    const i = this.idx(frame);
    const normalized = mask & 0xffff;
    const wasSameFrame = this.frames[slot][i] === frame;
    const mispredicted =
      wasSameFrame &&
      this.predicted[slot][i] === 1 &&
      this.confirmed[slot][i] === 0 &&
      this.values[slot][i] !== normalized;

    this.frames[slot][i] = frame;
    this.values[slot][i] = normalized;
    this.confirmed[slot][i] = 1;
    this.predicted[slot][i] = 0;

    if (frame >= this.lastConfirmedFrameBySlot[slot]) {
      this.lastConfirmedFrameBySlot[slot] = frame;
      this.lastConfirmedValueBySlot[slot] = normalized;
    }
    return mispredicted;
  }

  /**
   * Resolves all 4 player inputs for a given frame. Active slots without a
   * confirmed input are predicted by repeating their last confirmed mask.
   */
  resolveFrame(frame: number): FrameInputResolution {
    const inputs: [number, number, number, number] = [0, 0, 0, 0];
    const predictedSlots: number[] = [];
    const i = this.idx(frame);

    for (let s = 0; s < MAX_NETPLAY_PLAYERS; s++) {
      if (!this.slotSet.has(s)) {
        inputs[s] = 0;
        continue;
      }
      if (this.frames[s][i] === frame && this.confirmed[s][i] === 1) {
        inputs[s] = this.values[s][i];
      } else {
        const pred = this.lastConfirmedValueBySlot[s];
        inputs[s] = pred;
        this.frames[s][i] = frame;
        this.values[s][i] = pred;
        this.confirmed[s][i] = 0;
        this.predicted[s][i] = 1;
        predictedSlots.push(s);
      }
    }

    return { inputs, predictedSlots };
  }

  hasAllConfirmed(frame: number): boolean {
    const i = this.idx(frame);
    for (const s of this.activeSlots) {
      if (this.frames[s][i] !== frame || this.confirmed[s][i] !== 1) {
        return false;
      }
    }
    return true;
  }

  getLastConfirmedFrame(slot: number): number {
    return this.lastConfirmedFrameBySlot[slot] ?? -1;
  }

  getGlobalConfirmedFrame(): number {
    let minFrame = Number.POSITIVE_INFINITY;
    for (const s of this.activeSlots) {
      const f = this.lastConfirmedFrameBySlot[s];
      if (f < minFrame) minFrame = f;
    }
    return Number.isFinite(minFrame) ? minFrame : -1;
  }

  /**
   * Builds a newest-first redundant input history slice for packet encoding.
   */
  buildLocalBundle(slot: number, latestFrame: number, count: number): number[] {
    const out: number[] = [];
    for (let offset = 0; offset < count; offset++) {
      const f = latestFrame - offset;
      if (f < 0) break;
      const i = this.idx(f);
      if (this.frames[slot][i] === f && this.confirmed[slot][i] === 1) {
        out.push(this.values[slot][i]);
      } else {
        out.push(this.lastConfirmedValueBySlot[slot]);
      }
    }
    return out;
  }
}
