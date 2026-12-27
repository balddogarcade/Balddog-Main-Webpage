import { decompress } from "fzstd";
import { encodeBsv1 } from "@/lib/bsv-encoder";
import { RETRO_BIT } from "@/lib/controls";
import { getWasmBinaryUrl, getWasmJsUrl } from "@/lib/wasm-version";

const COIN_BIT_MASK = 1 << RETRO_BIT.SELECT;

interface FbneoWasmModule {
  FS: {
    mkdirTree: (path: string) => void;
    writeFile: (path: string, data: Uint8Array) => void;
    readdir: (path: string) => string[];
    unlink: (path: string) => void;
  };
  HEAPU8: Uint8Array;
  HEAP16: Int16Array;
  _malloc?: (size: number) => number;
  _free?: (ptr: number) => void;
  ccall: (
    ident: string,
    returnType: string | null,
    argTypes: string[],
    args: unknown[]
  ) => unknown;
  cwrap: (
    ident: string,
    returnType: string | null,
    argTypes: string[]
  ) => (...args: unknown[]) => unknown;
}

type WorkerCommand =
  | {
      type: "init";
      mode: "live" | "replay";
      romFilename: string;
      assets: Array<{ filename: string; data: ArrayBuffer }>;
      lboardExpr?: string | null;
      romCrc32?: number;
    }
  | {
      type: "step";
      frames: Array<[number, number, number, number]>;
      probeCoin?: boolean;
      captureAudio?: boolean;
    }
  | {
      type: "reset";
      lboardExpr?: string | null;
    }
  | {
      type: "exportReplay";
      romCrc32: number;
    }
  | {
      type: "getNetplayInfo";
    }
  | {
      type: "saveStateSnapshot";
      frame: number;
      compress?: boolean;
    }
  | {
      type: "loadStateSnapshot";
      frame: number;
      data: ArrayBuffer;
      format: "zstd" | "raw";
    }
  | {
      type: "netplayStep";
      rollbackFromFrame?: number;
      rollbackFrames?: Array<[number, number, number, number]>;
      currentFrame: number;
      currentInputs: [number, number, number, number];
      hashFrame?: number | null;
      captureAudio?: boolean;
      useStateBuffer?: boolean;
    }
  | {
      type: "unload";
    };

let mod: FbneoWasmModule | null = null;
let api: {
  setInputFrame: (p0: number, p1: number, p2: number, p3: number) => void;
  runFrame: () => void;
  runFrameHeadless?: () => void;
  resetCore: () => void;
  unloadGame: () => void;
  getVideoPtr: () => number;
  getVideoWidth: () => number;
  getVideoHeight: () => number;
  getAudioPtr: () => number;
  getAudioFrames: () => number;
  getSampleRate: () => number;
  stateSize?: () => number;
  saveState?: (dstPtr: number, maxLen: number) => number;
  loadState?: (srcPtr: number, len: number) => number;
  ramHash?: () => number;
  lboardInit?: (expr: string) => number;
  lboardEval?: () => void;
  lboardReset?: () => void;
  lboardIsActive?: () => number;
  lboardGetScore?: () => number;
  lboardIsTriggered?: () => number;
  probeCoin?: () => number;
  compressZstd?: (srcPtr: number, srcLen: number, outLenPtr: number) => number;
  freeBuf?: (ptr: number) => void;
} | null = null;

let recordedFrames: Array<[number, number, number, number]> = [];
let activeMode: "live" | "replay" = "live";
const netplayStateCache = new Map<number, Uint8Array>();
const MAX_CACHED_STATES = 32;
let netplayScratchPtr = 0;
let netplayScratchSize = 0;

function ensureNetplayScratch(size: number): number {
  if (!mod || !mod._malloc || !mod._free || size <= 0) return 0;
  if (netplayScratchSize >= size && netplayScratchPtr !== 0) {
    return netplayScratchPtr;
  }
  if (netplayScratchPtr !== 0) {
    mod._free(netplayScratchPtr);
    netplayScratchPtr = 0;
    netplayScratchSize = 0;
  }
  netplayScratchPtr = mod._malloc(size);
  netplayScratchSize = netplayScratchPtr ? size : 0;
  return netplayScratchPtr;
}

function captureStateIntoCache(frame: number): boolean {
  if (!mod || !api?.stateSize || !api?.saveState) return false;
  const size = api.stateSize();
  if (size <= 0) return false;
  const ptr = ensureNetplayScratch(size);
  if (!ptr) return false;
  const written = api.saveState(ptr, size);
  if (written <= 0) return false;
  let buf = netplayStateCache.get(frame);
  if (!buf || buf.byteLength !== written) {
    if (!buf && netplayStateCache.size >= MAX_CACHED_STATES) {
      const oldestKey = netplayStateCache.keys().next().value;
      if (oldestKey !== undefined && oldestKey !== frame) {
        const evicted = netplayStateCache.get(oldestKey);
        netplayStateCache.delete(oldestKey);
        if (evicted && evicted.byteLength === written) {
          buf = evicted;
        }
      }
    }
    if (!buf || buf.byteLength !== written) {
      buf = new Uint8Array(written);
    }
  }
  buf.set(mod.HEAPU8.subarray(ptr, ptr + written));
  netplayStateCache.set(frame, buf);
  if (netplayStateCache.size > MAX_CACHED_STATES) {
    const oldestKey = netplayStateCache.keys().next().value;
    if (oldestKey !== undefined && oldestKey !== frame) {
      netplayStateCache.delete(oldestKey);
    }
  }
  return true;
}

function restoreStateFromBytes(bytes: Uint8Array): boolean {
  if (!mod || !api?.loadState || bytes.byteLength === 0) return false;
  const ptr = ensureNetplayScratch(bytes.byteLength);
  if (!ptr) return false;
  mod.HEAPU8.set(bytes, ptr);
  return api.loadState(ptr, bytes.byteLength) === 1;
}

function postToMain(msg: unknown, transfer?: Transferable[]) {
  const workerGlobal = self as unknown as {
    postMessage: (message: unknown, transfer?: Transferable[]) => void;
  };
  if (transfer && transfer.length > 0) {
    workerGlobal.postMessage(msg, transfer);
  } else {
    workerGlobal.postMessage(msg);
  }
}

function tryCwrap<T>(
  moduleObj: FbneoWasmModule,
  name: string,
  ret: string | null,
  args: string[]
): T | undefined {
  try {
    return moduleObj.cwrap(name, ret, args) as unknown as T;
  } catch {
    return undefined;
  }
}

async function loadEmscriptenFactory(): Promise<
  (opts?: Record<string, unknown>) => Promise<FbneoWasmModule>
> {
  const g = globalThis as unknown as {
    createFbneoModule?: (opts?: Record<string, unknown>) => Promise<FbneoWasmModule>;
  };
  if (g.createFbneoModule) return g.createFbneoModule;

  const resp = await fetch(getWasmJsUrl());
  if (!resp.ok) {
    throw new Error(`No se pudo cargar fbneo.js (HTTP ${resp.status})`);
  }
  const code = await resp.text();
  // Evaluate factory in worker global scope
  (0, eval)(code);
  if (!g.createFbneoModule) {
    throw new Error("createFbneoModule no quedó disponible tras cargar fbneo.js");
  }
  return g.createFbneoModule;
}

async function handleInit(cmd: Extract<WorkerCommand, { type: "init" }>) {
  activeMode = cmd.mode;
  recordedFrames = [];

  const createModule = await loadEmscriptenFactory();
  const wasmResp = await fetch(getWasmBinaryUrl());
  if (!wasmResp.ok) {
    throw new Error(`No se pudo descargar fbneo.wasm.gz (HTTP ${wasmResp.status})`);
  }

  const rawBytes = new Uint8Array(await wasmResp.arrayBuffer());
  let wasmBinary: Uint8Array;
  if (rawBytes[0] === 0x1f && rawBytes[1] === 0x8b) {
    const ds = new DecompressionStream("gzip");
    const decompressed = await new Response(
      new Blob([rawBytes]).stream().pipeThrough(ds)
    ).arrayBuffer();
    wasmBinary = new Uint8Array(decompressed);
  } else {
    wasmBinary = rawBytes;
  }

  let rejectWasm: ((err: unknown) => void) | null = null;
  const errPromise = new Promise<never>((_, reject) => {
    rejectWasm = reject;
  });

  mod = await Promise.race([
    createModule({
      locateFile: (path: string) => `/wasm/${path}`,
      instantiateWasm: (
        imports: WebAssembly.Imports,
        successCallback: (instance: WebAssembly.Instance) => void
      ) => {
        WebAssembly.instantiate(wasmBinary as BufferSource, imports)
          .then((res) => successCallback(res.instance))
          .catch((err) => rejectWasm?.(err));
        return {};
      },
    }),
    errPromise,
  ]);

  mod.FS.mkdirTree("/roms");
  mod.FS.mkdirTree("/system");
  mod.FS.mkdirTree("/saves");

  for (const asset of cmd.assets) {
    mod.FS.writeFile(`/roms/${asset.filename}`, new Uint8Array(asset.data));
  }

  const initCore = mod.cwrap("bd_init", null, []) as () => void;
  const loadGame = mod.cwrap("bd_load_game", "number", ["string"]) as (
    p: string
  ) => number;

  api = {
    setInputFrame: mod.cwrap("bd_set_input_frame", null, [
      "number",
      "number",
      "number",
      "number",
    ]) as (p0: number, p1: number, p2: number, p3: number) => void,
    runFrame: mod.cwrap("bd_run_frame", null, []) as () => void,
    runFrameHeadless: tryCwrap(mod, "bd_run_frame_headless", null, []),
    resetCore: mod.cwrap("bd_reset", null, []) as () => void,
    unloadGame: mod.cwrap("bd_unload_game", null, []) as () => void,
    getVideoPtr: mod.cwrap("bd_get_video_ptr", "number", []) as () => number,
    getVideoWidth: mod.cwrap("bd_get_video_width", "number", []) as () => number,
    getVideoHeight: mod.cwrap("bd_get_video_height", "number", []) as () => number,
    getAudioPtr: mod.cwrap("bd_get_audio_ptr", "number", []) as () => number,
    getAudioFrames: mod.cwrap("bd_get_audio_frames", "number", []) as () => number,
    getSampleRate: mod.cwrap("bd_get_sample_rate", "number", []) as () => number,
    stateSize: tryCwrap(mod, "bd_state_size", "number", []),
    saveState: tryCwrap(mod, "bd_save_state", "number", ["number", "number"]),
    loadState: tryCwrap(mod, "bd_load_state", "number", ["number", "number"]),
    ramHash: tryCwrap(mod, "bd_ram_hash", "number", []),
    lboardInit: tryCwrap(mod, "bd_lboard_init", "number", ["string"]),
    lboardEval: tryCwrap(mod, "bd_lboard_eval", null, []),
    lboardReset: tryCwrap(mod, "bd_lboard_reset", null, []),
    lboardIsActive: tryCwrap(mod, "bd_lboard_is_active", "number", []),
    lboardGetScore: tryCwrap(mod, "bd_lboard_get_score", "number", []),
    lboardIsTriggered: tryCwrap(mod, "bd_lboard_is_triggered", "number", []),
    probeCoin: tryCwrap(mod, "bd_probe_coin", "number", []),
    compressZstd: tryCwrap(mod, "bd_compress_zstd", "number", [
      "number",
      "number",
      "number",
    ]),
    freeBuf: tryCwrap(mod, "bd_free_buf", null, ["number"]),
  };

  initCore();
  const ok = loadGame(`/roms/${cmd.romFilename}`);
  if (!ok) {
    throw new Error(`FBNeo no pudo cargar ${cmd.romFilename}.`);
  }

  let lboardReady = false;
  if (cmd.lboardExpr && api.lboardInit) {
    lboardReady = api.lboardInit(cmd.lboardExpr) === 1;
  }

  const stateSizeBytes = api.stateSize ? api.stateSize() : 0;
  const hasNetplayState = Boolean(
    api.saveState &&
      api.loadState &&
      api.ramHash &&
      stateSizeBytes > 0 &&
      mod._malloc &&
      mod._free
  );

  self.postMessage({
    type: "ready",
    sampleRate: api.getSampleRate() || 44100,
    lboardReady,
    hasCoinProbe: Boolean(api.probeCoin),
    hasZstd: Boolean(api.compressZstd),
    hasNetplayState,
    stateSizeBytes,
  });
}

function handleStep(cmd: Extract<WorkerCommand, { type: "step" }>) {
  if (!mod || !api) return;

  let coinAccepted: boolean | null = cmd.probeCoin && !api.probeCoin ? true : null;
  let coinProbedThisStep = false;

  const audioChunks: Int16Array[] = [];
  let totalAudioSamples = 0;

  for (let i = 0; i < cmd.frames.length; i++) {
    const f = cmd.frames[i];
    // Probe BEFORE setInputFrame/runFrame so saved_p0 still holds the pre-coin state
    // and bd_probe_coin() evaluates the real rising edge instead of a post-credit hold.
    if (
      cmd.probeCoin &&
      api.probeCoin &&
      !coinProbedThisStep &&
      ((f[0] & COIN_BIT_MASK) !== 0 || i === cmd.frames.length - 1)
    ) {
      coinAccepted = api.probeCoin() === 1;
      coinProbedThisStep = true;
    }
    // Never pass or record coin bits if the probe explicitly rejected the pulse
    const p0 = coinAccepted === false ? f[0] & ~COIN_BIT_MASK : f[0];
    if (activeMode === "live") {
      recordedFrames.push([p0, f[1], f[2], f[3]]);
    }
    api.setInputFrame(p0, f[1], f[2], f[3]);
    api.runFrame();
    if (api.lboardEval) {
      api.lboardEval();
    }

    if (cmd.captureAudio !== false) {
      const aFrames = api.getAudioFrames();
      if (aFrames > 0) {
        const ptr16 = api.getAudioPtr() >> 1;
        const sampleCount = aFrames * 2;
        const copy = new Int16Array(sampleCount);
        copy.set(mod.HEAP16.subarray(ptr16, ptr16 + sampleCount));
        audioChunks.push(copy);
        totalAudioSamples += sampleCount;
      }
    }
  }

  const w = api.getVideoWidth();
  const h = api.getVideoHeight();
  const vPtr = api.getVideoPtr();
  const videoCopy = new Uint8Array(w * h * 4);
  if (w > 0 && h > 0 && vPtr > 0) {
    videoCopy.set(mod.HEAPU8.subarray(vPtr, vPtr + w * h * 4));
  }

  let audioMerged: Int16Array;
  if (audioChunks.length === 1) {
    audioMerged = audioChunks[0];
  } else {
    audioMerged = new Int16Array(totalAudioSamples);
    let offset = 0;
    for (const chunk of audioChunks) {
      audioMerged.set(chunk, offset);
      offset += chunk.length;
    }
  }

  const lboardActive = api.lboardIsActive ? api.lboardIsActive() === 1 : false;
  const lboardScore = api.lboardGetScore ? Math.max(0, Math.floor(api.lboardGetScore())) : 0;
  const lboardTriggered = api.lboardIsTriggered ? api.lboardIsTriggered() === 1 : false;

  const transferables: Transferable[] = [videoCopy.buffer];
  if (audioMerged.byteLength > 0) {
    transferables.push(audioMerged.buffer);
  }

  postToMain(
    {
      type: "frame",
      width: w,
      height: h,
      video: videoCopy.buffer,
      audio: audioMerged.buffer,
      sampleRate: api.getSampleRate() || 44100,
      lboardActive,
      lboardScore,
      lboardTriggered,
      coinAccepted,
      frameCount: recordedFrames.length,
    },
    transferables
  );
}

function handleReset(cmd: Extract<WorkerCommand, { type: "reset" }>) {
  if (!mod || !api) return;
  recordedFrames = [];
  // Wipe /saves for clean cold boot
  try {
    const entries = mod.FS.readdir("/saves");
    for (const name of entries) {
      if (name !== "." && name !== "..") {
        mod.FS.unlink(`/saves/${name}`);
      }
    }
  } catch {
    // ignore
  }
  api.resetCore();
  if (cmd.lboardExpr && api.lboardInit) {
    api.lboardInit(cmd.lboardExpr);
  } else if (api.lboardReset) {
    api.lboardReset();
  }
  self.postMessage({ type: "resetDone" });
}

async function handleExportReplay(cmd: Extract<WorkerCommand, { type: "exportReplay" }>) {
  const bsvBytes = encodeBsv1(cmd.romCrc32, recordedFrames);

  if (mod && api?.compressZstd && api?.freeBuf && mod._malloc && mod._free) {
    const srcPtr = mod._malloc(bsvBytes.byteLength);
    const outLenPtr = mod._malloc(4);
    try {
      mod.HEAPU8.set(bsvBytes, srcPtr);
      const dstPtr = api.compressZstd(srcPtr, bsvBytes.byteLength, outLenPtr);
      if (dstPtr) {
        const view = new DataView(mod.HEAPU8.buffer);
        const outLen = view.getInt32(outLenPtr, true);
        const compressed = new Uint8Array(outLen);
        compressed.set(mod.HEAPU8.subarray(dstPtr, dstPtr + outLen));
        api.freeBuf(dstPtr);
        postToMain(
          {
            type: "replayExported",
            data: compressed.buffer,
            format: "zstd",
            frameCount: recordedFrames.length,
          },
          [compressed.buffer]
        );
        return;
      }
    } finally {
      mod._free(srcPtr);
      mod._free(outLenPtr);
    }
  }

  // Fallback to gzip via CompressionStream if WASM zstd is not yet built
  const cs = new CompressionStream("gzip");
  const gzBuf = await new Response(
    new Blob([bsvBytes as unknown as BlobPart]).stream().pipeThrough(cs)
  ).arrayBuffer();
  postToMain(
    {
      type: "replayExported",
      data: gzBuf,
      format: "gzip",
      frameCount: recordedFrames.length,
    },
    [gzBuf]
  );
}

function handleGetNetplayInfo() {
  if (!mod || !api) {
    postToMain({
      type: "netplayInfo",
      hasNetplayState: false,
      stateSizeBytes: 0,
      ramHash: 0,
    });
    return;
  }
  const stateSizeBytes = api.stateSize ? api.stateSize() : 0;
  const ramHash = api.ramHash ? api.ramHash() >>> 0 : 0;
  postToMain({
    type: "netplayInfo",
    hasNetplayState: Boolean(
      api.saveState && api.loadState && stateSizeBytes > 0 && mod._malloc && mod._free
    ),
    stateSizeBytes,
    ramHash,
  });
}

function handleSaveStateSnapshot(
  cmd: Extract<WorkerCommand, { type: "saveStateSnapshot" }>
) {
  if (!mod || !api?.stateSize || !api?.saveState) {
    postToMain({ type: "error", message: "Savestate no disponible en este build WASM" });
    return;
  }
  const size = api.stateSize();
  const ptr = ensureNetplayScratch(size);
  if (size <= 0 || !ptr) {
    postToMain({ type: "error", message: "No se pudo reservar buffer de savestate" });
    return;
  }
  const written = api.saveState(ptr, size);
  if (written <= 0) {
    postToMain({ type: "error", message: "Falló la serialización de estado FBNeo" });
    return;
  }
  const rawCopy = new Uint8Array(written);
  rawCopy.set(mod.HEAPU8.subarray(ptr, ptr + written));

  if (cmd.compress !== false && api.compressZstd && api.freeBuf && mod._malloc && mod._free) {
    const outLenPtr = mod._malloc(4);
    try {
      const dstPtr = api.compressZstd(ptr, written, outLenPtr);
      if (dstPtr) {
        const view = new DataView(mod.HEAPU8.buffer);
        const outLen = view.getInt32(outLenPtr, true);
        const compressed = new Uint8Array(outLen);
        compressed.set(mod.HEAPU8.subarray(dstPtr, dstPtr + outLen));
        api.freeBuf(dstPtr);
        postToMain(
          {
            type: "stateSnapshot",
            frame: cmd.frame,
            format: "zstd",
            data: compressed.buffer,
            rawSizeBytes: written,
          },
          [compressed.buffer]
        );
        return;
      }
    } finally {
      mod._free(outLenPtr);
    }
  }

  postToMain(
    {
      type: "stateSnapshot",
      frame: cmd.frame,
      format: "raw",
      data: rawCopy.buffer,
      rawSizeBytes: written,
    },
    [rawCopy.buffer]
  );
}

function handleLoadStateSnapshot(
  cmd: Extract<WorkerCommand, { type: "loadStateSnapshot" }>
) {
  const inputBytes = new Uint8Array(cmd.data);
  const rawBytes = cmd.format === "zstd" ? decompress(inputBytes) : inputBytes;
  const ok = restoreStateFromBytes(rawBytes);
  if (ok) {
    netplayStateCache.clear();
    captureStateIntoCache(cmd.frame);
  }
  postToMain({
    type: "stateSnapshotLoaded",
    frame: cmd.frame,
    ok,
    ramHash: api?.ramHash ? api.ramHash() >>> 0 : 0,
  });
}

function handleNetplayStep(cmd: Extract<WorkerCommand, { type: "netplayStep" }>) {
  if (!mod || !api) return;

  let rolledBack = false;
  let rollbackDepth = 0;

  if (
    cmd.useStateBuffer !== false &&
    cmd.rollbackFromFrame !== undefined &&
    cmd.rollbackFrames &&
    cmd.rollbackFrames.length > 0
  ) {
    const baseState = netplayStateCache.get(cmd.rollbackFromFrame);
    if (baseState && restoreStateFromBytes(baseState)) {
      rolledBack = true;
      rollbackDepth = cmd.rollbackFrames.length;
      const runHeadless = api.runFrameHeadless ?? api.runFrame;
      for (let i = 0; i < cmd.rollbackFrames.length; i++) {
        const fNum = cmd.rollbackFromFrame + i;
        if (i > 0) {
          captureStateIntoCache(fNum);
        }
        const inp = cmd.rollbackFrames[i];
        api.setInputFrame(inp[0], inp[1], inp[2], inp[3]);
        runHeadless();
      }
    }
  }

  if (cmd.useStateBuffer !== false) {
    captureStateIntoCache(cmd.currentFrame);
  }

  const cur = cmd.currentInputs;
  api.setInputFrame(cur[0], cur[1], cur[2], cur[3]);
  api.runFrame();

  const w = api.getVideoWidth();
  const h = api.getVideoHeight();
  const vPtr = api.getVideoPtr();
  const videoCopy = new Uint8Array(w * h * 4);
  if (w > 0 && h > 0 && vPtr > 0) {
    videoCopy.set(mod.HEAPU8.subarray(vPtr, vPtr + w * h * 4));
  }

  let audioMerged = new Int16Array(0);
  if (cmd.captureAudio !== false) {
    const aFrames = api.getAudioFrames();
    if (aFrames > 0) {
      const ptr16 = api.getAudioPtr() >> 1;
      const sampleCount = aFrames * 2;
      audioMerged = new Int16Array(sampleCount);
      audioMerged.set(mod.HEAP16.subarray(ptr16, ptr16 + sampleCount));
    }
  }

  const computedRamHash =
    cmd.hashFrame !== undefined && cmd.hashFrame !== null && api.ramHash
      ? api.ramHash() >>> 0
      : null;

  const transferables: Transferable[] = [videoCopy.buffer];
  if (audioMerged.byteLength > 0) {
    transferables.push(audioMerged.buffer);
  }

  postToMain(
    {
      type: "netplayFrame",
      frame: cmd.currentFrame,
      width: w,
      height: h,
      video: videoCopy.buffer,
      audio: audioMerged.buffer,
      sampleRate: api.getSampleRate() || 44100,
      rolledBack,
      rollbackDepth,
      ramHash: computedRamHash,
    },
    transferables
  );
}

self.onmessage = async (event: MessageEvent<WorkerCommand>) => {
  const cmd = event.data;
  try {
    if (cmd.type === "init") {
      await handleInit(cmd);
    } else if (cmd.type === "step") {
      handleStep(cmd);
    } else if (cmd.type === "reset") {
      netplayStateCache.clear();
      handleReset(cmd);
    } else if (cmd.type === "exportReplay") {
      await handleExportReplay(cmd);
    } else if (cmd.type === "getNetplayInfo") {
      handleGetNetplayInfo();
    } else if (cmd.type === "saveStateSnapshot") {
      handleSaveStateSnapshot(cmd);
    } else if (cmd.type === "loadStateSnapshot") {
      handleLoadStateSnapshot(cmd);
    } else if (cmd.type === "netplayStep") {
      handleNetplayStep(cmd);
    } else if (cmd.type === "unload") {
      netplayStateCache.clear();
      if (netplayScratchPtr && mod?._free) {
        mod._free(netplayScratchPtr);
        netplayScratchPtr = 0;
        netplayScratchSize = 0;
      }
      try {
        api?.unloadGame();
      } catch {
        // ignore
      }
      api = null;
      mod = null;
      recordedFrames = [];
    }
  } catch (err) {
    self.postMessage({
      type: "error",
      message: err instanceof Error ? err.message : "Error en el motor WASM",
    });
  }
};
