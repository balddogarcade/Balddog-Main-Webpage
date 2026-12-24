/**
 * Fixed-capacity ring buffer of pre-allocated savestate byte buffers indexed by
 * `frame % capacity` to avoid GC churn during 60Hz rollback simulation.
 */
export class StateRingBuffer {
  readonly capacity: number;
  readonly stateSize: number;
  private readonly buffers: Uint8Array[];
  private readonly frames: Int32Array;

  constructor(capacity: number, stateSize: number) {
    if (!Number.isInteger(capacity) || capacity <= 0) {
      throw new Error(`Invalid StateRingBuffer capacity: ${capacity}`);
    }
    if (!Number.isInteger(stateSize) || stateSize <= 0) {
      throw new Error(`Invalid StateRingBuffer stateSize: ${stateSize}`);
    }
    this.capacity = capacity;
    this.stateSize = stateSize;
    this.buffers = Array.from({ length: capacity }, () => new Uint8Array(stateSize));
    this.frames = new Int32Array(capacity).fill(-1);
  }

  save(frame: number, data: Uint8Array): void {
    const idx = ((frame % this.capacity) + this.capacity) % this.capacity;
    if (data.byteLength !== this.stateSize) {
      throw new Error(
        `State size mismatch: expected ${this.stateSize}, got ${data.byteLength}`
      );
    }
    this.buffers[idx].set(data);
    this.frames[idx] = frame;
  }

  load(frame: number): Uint8Array | null {
    const idx = ((frame % this.capacity) + this.capacity) % this.capacity;
    if (this.frames[idx] !== frame) return null;
    return this.buffers[idx];
  }

  has(frame: number): boolean {
    const idx = ((frame % this.capacity) + this.capacity) % this.capacity;
    return this.frames[idx] === frame;
  }

  clear(): void {
    this.frames.fill(-1);
  }
}
