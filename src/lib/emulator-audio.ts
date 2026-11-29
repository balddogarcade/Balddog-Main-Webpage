export interface EmulatorAudioHandle {
  ctx: AudioContext;
  node: AudioWorkletNode | null;
  pushPcm: (samples: Int16Array, sampleRate: number) => void;
  setMuted: (muted: boolean) => void;
  clear: () => void;
  resumeSync: () => void;
  close: () => Promise<void>;
}

/**
 * Creates an AudioContext + AudioWorkletNode wired to /audio/fbneo-worklet.js
 * with linear resampling from FBNeo sample rate to AudioContext.sampleRate.
 */
export async function createEmulatorAudio(): Promise<EmulatorAudioHandle> {
  const ctx = new AudioContext();
  let node: AudioWorkletNode | null = null;

  try {
    if (ctx.audioWorklet) {
      await ctx.audioWorklet.addModule("/audio/fbneo-worklet.js");
      node = new AudioWorkletNode(ctx, "fbneo-audio-processor", {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });
      node.connect(ctx.destination);
    }
  } catch {
    node = null;
  }

  return {
    ctx,
    node,
    pushPcm: (samples: Int16Array, sampleRate: number) => {
      if (!node || samples.length === 0) return;
      node.port.postMessage(
        { type: "pcm", samples, sampleRate },
        [samples.buffer]
      );
    },
    setMuted: (muted: boolean) => {
      node?.port.postMessage({ type: "config", muted });
    },
    clear: () => {
      node?.port.postMessage({ type: "clear" });
    },
    resumeSync: () => {
      if (ctx.state === "suspended") {
        void ctx.resume();
      }
    },
    close: async () => {
      try {
        node?.disconnect();
      } catch {
        // ignore
      }
      await ctx.close();
    },
  };
}
