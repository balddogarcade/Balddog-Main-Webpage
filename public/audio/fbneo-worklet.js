class FbneoAudioProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.capacity = 32768; // stereo frames in ring buffer
    this.left = new Float32Array(this.capacity);
    this.right = new Float32Array(this.capacity);
    this.readPos = 0;
    this.writePos = 0;
    this.available = 0;
    this.srcSampleRate = 44100;
    this.muted = false;
    this.fracPos = 0;

    this.port.onmessage = (event) => {
      const msg = event.data;
      if (!msg) return;
      if (msg.type === "config") {
        if (typeof msg.sampleRate === "number" && msg.sampleRate > 0) {
          this.srcSampleRate = msg.sampleRate;
        }
        if (typeof msg.muted === "boolean") {
          this.muted = msg.muted;
        }
      } else if (msg.type === "clear") {
        this.readPos = 0;
        this.writePos = 0;
        this.available = 0;
        this.fracPos = 0;
      } else if (msg.type === "pcm" && msg.samples instanceof Int16Array) {
        if (typeof msg.sampleRate === "number" && msg.sampleRate > 0) {
          this.srcSampleRate = msg.sampleRate;
        }
        const frames = (msg.samples.length / 2) | 0;
        for (let i = 0; i < frames; i++) {
          if (this.available >= this.capacity) {
            this.readPos = (this.readPos + 1) % this.capacity;
            this.available--;
          }
          this.left[this.writePos] = msg.samples[i * 2] / 32768;
          this.right[this.writePos] = msg.samples[i * 2 + 1] / 32768;
          this.writePos = (this.writePos + 1) % this.capacity;
          this.available++;
        }
      }
    };
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    if (!out || out.length === 0) return true;
    const outL = out[0];
    const outR = out[1] || out[0];
    const len = outL.length;

    if (this.muted || this.available < 2) {
      outL.fill(0);
      if (outR !== outL) outR.fill(0);
      return true;
    }

    const step = this.srcSampleRate / sampleRate;

    for (let i = 0; i < len; i++) {
      if (this.available < 2) {
        outL[i] = 0;
        if (outR !== outL) outR[i] = 0;
        continue;
      }

      const idx0 = this.readPos;
      const idx1 = (this.readPos + 1) % this.capacity;
      const t = this.fracPos;

      outL[i] = this.left[idx0] + (this.left[idx1] - this.left[idx0]) * t;
      if (outR !== outL) {
        outR[i] = this.right[idx0] + (this.right[idx1] - this.right[idx0]) * t;
      }

      this.fracPos += step;
      while (this.fracPos >= 1 && this.available > 1) {
        this.fracPos -= 1;
        this.readPos = (this.readPos + 1) % this.capacity;
        this.available--;
      }
    }

    return true;
  }
}

registerProcessor("fbneo-audio-processor", FbneoAudioProcessor);
