export interface DesyncCheckResult {
  checked: boolean;
  desynced: boolean;
  frame: number;
  expectedHash?: number;
  actualHash?: number;
}

/**
 * Compares periodic FNV-1a RAM hashes per confirmed frame across peers to detect
 * simulation divergence early and trigger a host Zstd snapshot resync.
 */
export class DesyncDetector {
  private readonly hashesByFrame = new Map<number, Map<number, number>>();
  private readonly maxTrackedFrames: number;
  private _desyncCount = 0;

  constructor(maxTrackedFrames = 30) {
    this.maxTrackedFrames = maxTrackedFrames;
  }

  get desyncCount(): number {
    return this._desyncCount;
  }

  reset(): void {
    this.hashesByFrame.clear();
  }

  recordHash(frame: number, slot: number, hash: number): DesyncCheckResult {
    const normalizedHash = hash >>> 0;
    let frameMap = this.hashesByFrame.get(frame);
    if (!frameMap) {
      frameMap = new Map<number, number>();
      this.hashesByFrame.set(frame, frameMap);
      this.prune();
    }
    frameMap.set(slot, normalizedHash);

    if (frameMap.size < 2) {
      return { checked: false, desynced: false, frame };
    }

    // Slot 0 (host) is authoritative when present; otherwise compare against first reported slot
    const referenceHash = frameMap.has(0)
      ? (frameMap.get(0) as number)
      : (frameMap.values().next().value as number);

    if (normalizedHash !== referenceHash) {
      this._desyncCount += 1;
      return {
        checked: true,
        desynced: true,
        frame,
        expectedHash: referenceHash,
        actualHash: normalizedHash,
      };
    }

    return {
      checked: true,
      desynced: false,
      frame,
      expectedHash: referenceHash,
      actualHash: normalizedHash,
    };
  }

  private prune(): void {
    if (this.hashesByFrame.size <= this.maxTrackedFrames) return;
    const keys = [...this.hashesByFrame.keys()].sort((a, b) => a - b);
    while (keys.length > this.maxTrackedFrames) {
      const oldest = keys.shift();
      if (oldest !== undefined) {
        this.hashesByFrame.delete(oldest);
      }
    }
  }
}
