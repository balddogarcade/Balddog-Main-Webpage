import { InputBuffer } from "./input-buffer.ts";
import type { NetplayMode } from "./types.ts";

export interface RollbackEngineConfig {
  mode: NetplayMode;
  localSlot: number;
  activeSlots: number[];
  inputDelay: number;
  maxRollbackFrames: number;
}

export interface RollbackStepPlan {
  action: "step" | "stall";
  currentFrame: number;
  currentInputs: [number, number, number, number];
  rollbackFromFrame?: number;
  rollbackFrames?: Array<[number, number, number, number]>;
  frameAdvantage: number;
  stallReason?: "max_rollback" | "waiting_remote" | "time_sync";
}

/**
 * Pure rollback and delay-lockstep frame scheduler. Keeps emulation deterministic
 * by queuing local inputs at `currentFrame + inputDelay`, predicting missing remote
 * inputs in rollback mode, and reporting the exact frame slice to re-simulate.
 */
export class RollbackEngine {
  readonly mode: NetplayMode;
  readonly localSlot: number;
  readonly inputDelay: number;
  readonly maxRollbackFrames: number;
  readonly inputBuffer: InputBuffer;

  private _currentFrame = 0;
  private earliestMispredictedFrame: number | null = null;
  private smoothedRemoteAdvantage = 0;
  private _rollbacks = 0;
  private _maxRollbackDepth = 0;
  private _stallFrames = 0;

  constructor(config: RollbackEngineConfig) {
    this.mode = config.mode;
    this.localSlot = config.localSlot;
    this.inputDelay = Math.max(0, Math.min(10, Math.trunc(config.inputDelay)));
    this.maxRollbackFrames = Math.max(1, Math.min(16, Math.trunc(config.maxRollbackFrames)));
    this.inputBuffer = new InputBuffer(config.activeSlots);
    // Pre-seed frames 0..inputDelay-1 with neutral inputs so the game starts immediately
    for (let f = 0; f < this.inputDelay; f++) {
      for (const s of config.activeSlots) {
        this.inputBuffer.setConfirmed(s, f, 0);
      }
    }
  }

  get currentFrame(): number {
    return this._currentFrame;
  }

  get rollbacks(): number {
    return this._rollbacks;
  }

  get maxRollbackDepth(): number {
    return this._maxRollbackDepth;
  }

  get stallFrames(): number {
    return this._stallFrames;
  }

  get confirmedFrame(): number {
    return this.inputBuffer.getGlobalConfirmedFrame();
  }

  reset(initialFrame = 0): void {
    this._currentFrame = Math.max(0, initialFrame);
    this.earliestMispredictedFrame = null;
    this.smoothedRemoteAdvantage = 0;
    this.inputBuffer.reset();
    for (let f = initialFrame; f < initialFrame + this.inputDelay; f++) {
      for (const s of this.inputBuffer.activeSlots) {
        this.inputBuffer.setConfirmed(s, f, 0);
      }
    }
  }

  recordRemoteAdvantage(advantage: number): void {
    this.smoothedRemoteAdvantage =
      this.smoothedRemoteAdvantage * 0.8 + advantage * 0.2;
  }

  submitLocalInput(mask: number): number {
    const targetFrame = this._currentFrame + this.inputDelay;
    this.inputBuffer.setConfirmed(this.localSlot, targetFrame, mask);
    return targetFrame;
  }

  receiveRemoteBundle(
    slot: number,
    latestFrame: number,
    inputsNewestFirst: number[]
  ): number | null {
    let earliest: number | null = null;
    for (let i = 0; i < inputsNewestFirst.length; i++) {
      const f = latestFrame - i;
      if (f < 0) break;
      const mispredicted = this.inputBuffer.setConfirmed(
        slot,
        f,
        inputsNewestFirst[i]
      );
      if (mispredicted && f < this._currentFrame) {
        if (earliest === null || f < earliest) {
          earliest = f;
        }
      }
    }
    if (earliest !== null) {
      if (
        this.earliestMispredictedFrame === null ||
        earliest < this.earliestMispredictedFrame
      ) {
        this.earliestMispredictedFrame = earliest;
      }
    }
    return earliest;
  }

  getLocalFrameAdvantage(): number {
    let remoteMax = this._currentFrame;
    for (const s of this.inputBuffer.activeSlots) {
      if (s === this.localSlot) continue;
      const cf = this.inputBuffer.getLastConfirmedFrame(s);
      if (cf < remoteMax) remoteMax = cf;
    }
    return this._currentFrame - Math.max(0, remoteMax);
  }

  /**
   * Computes the next frame execution plan for the Web Worker.
   */
  planNextStep(): RollbackStepPlan {
    const localAdv = this.getLocalFrameAdvantage();

    if (this.mode === "delay") {
      if (!this.inputBuffer.hasAllConfirmed(this._currentFrame)) {
        this._stallFrames += 1;
        return {
          action: "stall",
          currentFrame: this._currentFrame,
          currentInputs: [0, 0, 0, 0],
          frameAdvantage: localAdv,
          stallReason: "waiting_remote",
        };
      }
      const { inputs } = this.inputBuffer.resolveFrame(this._currentFrame);
      const frameToRun = this._currentFrame;
      this._currentFrame += 1;
      return {
        action: "step",
        currentFrame: frameToRun,
        currentInputs: inputs,
        frameAdvantage: localAdv,
      };
    }

    // Rollback mode safety guard against unbounded prediction drift
    const confirmed = Math.max(0, this.confirmedFrame);
    if (this._currentFrame - confirmed > this.maxRollbackFrames) {
      this._stallFrames += 1;
      return {
        action: "stall",
        currentFrame: this._currentFrame,
        currentInputs: [0, 0, 0, 0],
        frameAdvantage: localAdv,
        stallReason: "max_rollback",
      };
    }

    // Gentle clock sync if local peer is significantly ahead of remote peer
    const advDiff = localAdv - this.smoothedRemoteAdvantage;
    if (advDiff >= 3 && this._currentFrame > 60) {
      this._stallFrames += 1;
      return {
        action: "stall",
        currentFrame: this._currentFrame,
        currentInputs: [0, 0, 0, 0],
        frameAdvantage: localAdv,
        stallReason: "time_sync",
      };
    }

    let rollbackFromFrame: number | undefined;
    let rollbackFrames: Array<[number, number, number, number]> | undefined;

    if (
      this.earliestMispredictedFrame !== null &&
      this.earliestMispredictedFrame < this._currentFrame
    ) {
      const clampedStart = Math.max(
        this._currentFrame - this.maxRollbackFrames,
        this.earliestMispredictedFrame
      );
      rollbackFromFrame = clampedStart;
      rollbackFrames = [];
      for (let f = clampedStart; f < this._currentFrame; f++) {
        rollbackFrames.push(this.inputBuffer.resolveFrame(f).inputs);
      }
      this._rollbacks += 1;
      if (rollbackFrames.length > this._maxRollbackDepth) {
        this._maxRollbackDepth = rollbackFrames.length;
      }
      this.earliestMispredictedFrame = null;
    }

    const { inputs } = this.inputBuffer.resolveFrame(this._currentFrame);
    const frameToRun = this._currentFrame;
    this._currentFrame += 1;

    return {
      action: "step",
      currentFrame: frameToRun,
      currentInputs: inputs,
      rollbackFromFrame,
      rollbackFrames,
      frameAdvantage: localAdv,
    };
  }
}
