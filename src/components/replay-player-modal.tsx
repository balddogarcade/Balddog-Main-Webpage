"use client";

import * as React from "react";
import Link from "next/link";
import {
  trackEvent,
  trackReplayWatchComplete,
  trackReplayWatchStart,
} from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { measureAsync } from "@/lib/performance";
import {
  X,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  HardDriveDownload,
  Cpu,
  FileCode2,
  MessageSquare,
} from "lucide-react";
import { ReplayReactionsBar } from "@/components/replays/replay-reactions-bar";
import { localizePath } from "@/i18n/routing";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { fetchAndParseBsvGz, type ParsedBsvReplay } from "@/lib/bsv-parser";
import {
  createEmulatorAudio,
  type EmulatorAudioHandle,
} from "@/lib/emulator-audio";
import {
  downloadGameAssetsFromIpfs,
  type IpfsDownloadProgress,
} from "@/lib/ipfs-loader";
import { getGameRotationDeg, WebGL2VideoRenderer } from "@/lib/webgl-renderer";
import { useTranslation } from "@/components/i18n/locale-context";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatFramesTime(frames: number): string {
  const totalSec = Math.max(0, Math.floor(frames / 60));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

type LoadStage = "bsv" | "ipfs" | "wasm" | "ready" | "error";

export function ReplayPlayer({
  replay,
  seekRequest,
  onClose,
}: {
  replay: LatestReplayItem;
  seekRequest?: { frame: number; nonce: number } | null;
  onClose?: () => void;
}) {
  const { locale, t } = useTranslation();
  const [stage, setStage] = React.useState<LoadStage>("bsv");
  const [errorStage, setErrorStage] = React.useState<"bsv" | "ipfs" | "wasm">(
    "bsv"
  );
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [ipfsProgress, setIpfsProgress] =
    React.useState<IpfsDownloadProgress | null>(null);
  const [retryKey, setRetryKey] = React.useState(0);

  const [isPlaying, setIsPlaying] = React.useState(true);
  const [speed, setSpeed] = React.useState<1 | 2 | 4>(1);
  const [isMuted, setIsMuted] = React.useState(false);
  const [currentFrame, setCurrentFrame] = React.useState(0);
  const [totalFrames, setTotalFrames] = React.useState(0);
  const [isFinished, setIsFinished] = React.useState(false);

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const rendererRef = React.useRef<WebGL2VideoRenderer | null>(null);
  const workerRef = React.useRef<Worker | null>(null);
  const audioRef = React.useRef<EmulatorAudioHandle | null>(null);

  const isPlayingRef = React.useRef(isPlaying);
  const speedRef = React.useRef(speed);
  const isMutedRef = React.useRef(isMuted);
  const inFlightStepRef = React.useRef(false);
  const seekTargetRef = React.useRef<number | null>(null);
  const [seekingLabel, setSeekingLabel] = React.useState<string | null>(null);

  React.useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  React.useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  React.useEffect(() => {
    isMutedRef.current = isMuted;
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  const frameCursorRef = React.useRef(0);
  const parsedReplayRef = React.useRef<ParsedBsvReplay | null>(null);

  React.useEffect(() => {
    const abortController = new AbortController();
    let rafId = 0;
    let cancelled = false;

    async function boot() {
      let activeStage: "bsv" | "ipfs" | "wasm" = "bsv";
      try {
        setErrorMsg(null);
        setStage("bsv");
        setErrorStage("bsv");
        setIsFinished(false);
        setCurrentFrame(0);
        frameCursorRef.current = 0;
        inFlightStepRef.current = false;

        if (!replay.replay_url) {
          throw new Error("URL de replay no disponible.");
        }

        const parsed = await fetchAndParseBsvGz(
          replay.replay_url,
          abortController.signal
        );
        if (cancelled) return;
        parsedReplayRef.current = parsed;
        setTotalFrames(parsed.totalFrames);

        activeStage = "ipfs";
        setStage("ipfs");
        const assets = await downloadGameAssetsFromIpfs(
          replay,
          (p) => {
            if (!cancelled) setIpfsProgress(p);
          },
          abortController.signal
        );
        if (cancelled) return;

        activeStage = "wasm";
        setStage("wasm");

        const audioHandle = await createEmulatorAudio();
        if (cancelled) {
          void audioHandle.close();
          return;
        }
        audioRef.current = audioHandle;

        const worker = new Worker(
          new URL("../workers/fbneo.worker.ts", import.meta.url)
        );
        workerRef.current = worker;

        await measureAsync(
          "wasm_replay_init",
          () =>
            new Promise<void>((resolve, reject) => {
              worker.onmessage = (ev: MessageEvent) => {
                const msg = ev.data;
                if (!msg) return;
                if (msg.type === "ready") {
                  resolve();
                } else if (msg.type === "error") {
                  reject(new Error(msg.message ?? "Error en Web Worker FBNeo"));
                }
              };
              worker.onerror = (err) => {
                reject(new Error(err.message || "Error fatal en Web Worker"));
              };

              const transferableAssets = assets.map((a) => {
                const copy = new Uint8Array(a.data.byteLength);
                copy.set(a.data);
                return { filename: a.filename, data: copy.buffer };
              });
              worker.postMessage(
                {
                  type: "init",
                  mode: "replay",
                  romFilename: replay.rom_filename,
                  assets: transferableAssets,
                },
                transferableAssets.map((a) => a.data)
              );
            }),
          { game_slug: replay.game_slug }
        );
        if (cancelled) return;

        worker.onmessage = (ev: MessageEvent) => {
          const msg = ev.data;
          if (!msg) return;
          if (msg.type === "frame") {
            inFlightStepRef.current = false;
            const canvas = canvasRef.current;
            if (canvas) {
              if (!rendererRef.current) {
                rendererRef.current = new WebGL2VideoRenderer(canvas);
              }
              rendererRef.current.renderFrame(
                new Uint8Array(msg.video),
                msg.width,
                msg.height,
                getGameRotationDeg(replay.game_slug)
              );
            }
            if (
              speedRef.current === 1 &&
              !isMutedRef.current &&
              msg.audio instanceof ArrayBuffer &&
              msg.audio.byteLength > 0
            ) {
              audioRef.current?.resumeSync();
              audioRef.current?.pushPcm(
                new Int16Array(msg.audio),
                msg.sampleRate || 44100
              );
            }
            setCurrentFrame(frameCursorRef.current);
          } else if (msg.type === "error") {
            inFlightStepRef.current = false;
            recordNonFatal(new Error(msg.message), {
              area: "replay_player",
              action: "worker_runtime",
            });
          }
        };

        addBreadcrumb("replay_player", `ready_${replay.game_slug}`);
        trackReplayWatchStart(replay.id, replay.game_slug);
        setStage("ready");
        setIsPlaying(true);

        let lastTime = performance.now();
        let accumulator = 0;
        const frameDurationMs = 1000 / 60;

        const loop = (now: number) => {
          if (cancelled) return;
          rafId = requestAnimationFrame(loop);

          const dt = Math.min(100, now - lastTime);
          lastTime = now;

          const rep = parsedReplayRef.current;
          if (!rep || inFlightStepRef.current) return;

          // Deterministic silent turbo seek when user clicks a @MM:SS comment timestamp
          if (seekTargetRef.current !== null) {
            const target = Math.max(0, Math.min(seekTargetRef.current, rep.totalFrames));
            if (frameCursorRef.current < target) {
              const seekBatch: Array<[number, number, number, number]> = [];
              const maxSeekSteps = Math.min(120, target - frameCursorRef.current);
              for (let i = 0; i < maxSeekSteps; i++) {
                const idx = frameCursorRef.current++;
                const base = idx * 4;
                seekBatch.push([
                  rep.frames[base],
                  rep.frames[base + 1],
                  rep.frames[base + 2],
                  rep.frames[base + 3],
                ]);
              }
              inFlightStepRef.current = true;
              workerRef.current?.postMessage({
                type: "step",
                frames: seekBatch,
                captureAudio: false,
              });
              setCurrentFrame(frameCursorRef.current);
              return;
            }
            seekTargetRef.current = null;
            setSeekingLabel(null);
            setIsFinished(false);
            setIsPlaying(true);
            isPlayingRef.current = true;
            audioRef.current?.clear();
          }

          if (!isPlayingRef.current) return;

          accumulator += dt * speedRef.current;
          const maxSteps = speedRef.current * 2;
          const batch: Array<[number, number, number, number]> = [];

          while (accumulator >= frameDurationMs && batch.length < maxSteps) {
            accumulator -= frameDurationMs;
            const idx = frameCursorRef.current;
            if (idx >= rep.totalFrames) {
              setIsPlaying(false);
              setIsFinished(true);
              trackReplayWatchComplete(
                replay.id,
                rep.totalFrames / 60,
                replay.game_slug
              );
              break;
            }
            const base = idx * 4;
            batch.push([
              rep.frames[base],
              rep.frames[base + 1],
              rep.frames[base + 2],
              rep.frames[base + 3],
            ]);
            frameCursorRef.current = idx + 1;
          }

          if (batch.length > 0 && workerRef.current) {
            inFlightStepRef.current = true;
            workerRef.current.postMessage({
              type: "step",
              frames: batch,
              captureAudio: speedRef.current === 1 && !isMutedRef.current,
            });
          }
        };

        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        recordNonFatal(err, { area: "replay_player", action: activeStage });
        setErrorStage(activeStage);
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Error inesperado cargando el replay."
        );
        setStage("error");
      }
    }

    void boot();

    return () => {
      cancelled = true;
      abortController.abort();
      if (rafId) cancelAnimationFrame(rafId);
      if (workerRef.current) {
        try {
          workerRef.current.postMessage({ type: "unload" });
          workerRef.current.terminate();
        } catch {
          // ignore
        }
        workerRef.current = null;
      }
      if (rendererRef.current) {
        rendererRef.current.destroy();
        rendererRef.current = null;
      }
      if (audioRef.current) {
        void audioRef.current.close();
        audioRef.current = null;
      }
    };
  }, [replay, retryKey]);

  React.useEffect(() => {
    if (!seekRequest || stage !== "ready") return;
    const rep = parsedReplayRef.current;
    if (!rep || !workerRef.current) return;
    const target = Math.max(0, Math.min(Math.floor(seekRequest.frame), rep.totalFrames));
    audioRef.current?.clear();
    if (target < frameCursorRef.current) {
      workerRef.current.postMessage({ type: "reset" });
      frameCursorRef.current = 0;
      setCurrentFrame(0);
    }
    seekTargetRef.current = target;
    void Promise.resolve().then(() => {
      setSeekingLabel(formatFramesTime(target));
      setIsFinished(false);
    });
  }, [seekRequest, stage]);

  const handleRestart = () => {
    if (!workerRef.current) return;
    audioRef.current?.clear();
    seekTargetRef.current = null;
    setSeekingLabel(null);
    workerRef.current.postMessage({ type: "reset" });
    frameCursorRef.current = 0;
    setCurrentFrame(0);
    setIsFinished(false);
    setIsPlaying(true);
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current.requestFullscreen();
    }
  };

  const progressPct =
    totalFrames > 0 ? Math.min(100, (currentFrame / totalFrames) * 100) : 0;

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-none border border-charcoal bg-obsidian shadow-2xl overflow-hidden flex flex-col"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-charcoal bg-carbon/80">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-2.5 w-2.5 rounded-none bg-arcade-magenta animate-pulse" />
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-pure-white truncate">
              {replay.game_title}
            </h3>
            <p className="font-mono text-xs text-muted-gray truncate">
              {t.replays.playerLabel}: <span className="text-pure-white">{replay.username}</span> •{" "}
              {t.replays.scoreLabel}:{" "}
              <span className="text-arcade-amber font-bold">
                {replay.score.toLocaleString(locale === "en" ? "en-US" : "es-ES")}
              </span>{" "}
              • {replay.system}
            </p>
          </div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded-none p-1.5 text-muted-gray hover:text-pure-white hover:bg-charcoal transition-colors"
            aria-label="Cerrar reproductor"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Viewport */}
      <div className="relative aspect-[4/3] w-full bg-pure-black flex items-center justify-center">
        {stage !== "ready" ? (
          <div className="w-full max-w-md px-6 py-8 space-y-5">
            <div className="space-y-3">
              <LoadingStepRow
                icon={<FileCode2 className="h-4 w-4" />}
                label="1. Descargando inputs deterministas (.bsv.zst / .bsv.gz)"
                status={
                  stage === "bsv"
                    ? "active"
                    : stage === "error" && errorStage === "bsv"
                      ? "error"
                      : "done"
                }
              />
              <LoadingStepRow
                icon={<HardDriveDownload className="h-4 w-4" />}
                label="2. Descargando ROM desde IPFS"
                status={
                  stage === "ipfs"
                    ? "active"
                    : stage === "wasm" ||
                        (stage === "error" && errorStage === "wasm")
                      ? "done"
                      : stage === "error" && errorStage === "ipfs"
                        ? "error"
                        : "pending"
                }
              />
              <LoadingStepRow
                icon={<Cpu className="h-4 w-4" />}
                label="3. Inicializando motor FBNeo WebAssembly (Worker)"
                status={
                  stage === "wasm"
                    ? "active"
                    : stage === "error" && errorStage === "wasm"
                      ? "error"
                      : "pending"
                }
              />
            </div>

            {stage === "ipfs" && ipfsProgress && (
              <div className="rounded-none border border-charcoal bg-carbon/90 p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-pure-white truncate">
                    {ipfsProgress.currentFile} ({ipfsProgress.fileIndex}/
                    {ipfsProgress.totalFiles})
                  </span>
                  <span className="text-arcade-amber font-bold">
                    {ipfsProgress.percent}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-none bg-graphite overflow-hidden">
                  <div
                    className="h-full rounded-none bg-gradient-to-r from-arcade-amber to-arcade-magenta transition-all duration-150"
                    style={{ width: `${ipfsProgress.percent}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono text-muted-gray">
                  <span>
                    {formatBytes(ipfsProgress.loadedBytes)} /{" "}
                    {formatBytes(ipfsProgress.totalBytes)}
                  </span>
                  <span>{ipfsProgress.gateway}</span>
                </div>
              </div>
            )}

            {stage === "error" && errorMsg && (
              <div className="rounded-none border border-red-500/40 bg-red-950/30 p-4 space-y-3">
                <div className="flex items-start gap-2.5 text-xs text-red-200">
                  <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-none border border-charcoal px-3 py-1.5 text-xs font-mono text-muted-gray hover:text-pure-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => setRetryKey((k) => k + 1)}
                    className="rounded-none bg-arcade-magenta px-3 py-1.5 text-xs font-mono font-bold text-pure-white hover:opacity-90"
                  >
                    Reintentar
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="h-full w-full object-contain"
            style={{ imageRendering: "pixelated" }}
          />
        )}
      </div>

      {/* Controls */}
      {stage === "ready" && (
        <div className="px-5 py-3.5 border-t border-charcoal bg-carbon/90 space-y-2.5">
          <div className="space-y-1">
            <div className="h-1.5 w-full rounded-none bg-graphite overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-arcade-amber to-arcade-magenta transition-all duration-75"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-muted-gray">
              <span>
                {formatFramesTime(currentFrame)} / {formatFramesTime(totalFrames)}
                {seekingLabel ? (
                  <span className="ml-2 text-arcade-cyan uppercase animate-pulse">
                    {locale === "en" ? `Seeking ${seekingLabel}...` : `Saltando a ${seekingLabel}...`}
                  </span>
                ) : null}
              </span>
              <span>
                Frame {currentFrame.toLocaleString("es-ES")} /{" "}
                {totalFrames.toLocaleString("es-ES")}
                {isFinished ? " • FINALIZADO" : ""}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !isPlaying;
                  if (next) audioRef.current?.resumeSync();
                  setIsPlaying(next);
                  trackEvent("replay_control", { action: next ? "play" : "pause" });
                }}
                className="inline-flex items-center gap-1.5 rounded-none bg-arcade-magenta px-3 py-1.5 text-xs font-mono font-bold text-pure-white hover:opacity-90"
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> {t.replays.pause}
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> {t.replays.play}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleRestart();
                  trackEvent("replay_control", { action: "restart" });
                }}
                className="inline-flex items-center gap-1.5 rounded-none border border-charcoal bg-obsidian px-2.5 py-1.5 text-xs font-mono text-pure-white hover:border-steel"
              >
                <RotateCcw className="h-3.5 w-3.5" /> {t.replays.restart}
              </button>

              <div className="flex items-center rounded-none border border-charcoal bg-obsidian p-0.5">
                {([1, 2, 4] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setSpeed(s);
                      trackEvent("replay_control", { action: "speed", speed: s });
                    }}
                    className={`rounded-none px-2 py-1 text-xs font-mono font-bold transition-colors ${
                      speed === s
                        ? "bg-arcade-amber text-pure-black"
                        : "text-muted-gray hover:text-pure-white"
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !isMuted;
                  setIsMuted(next);
                  trackEvent("replay_control", { action: next ? "mute" : "unmute" });
                }}
                className="rounded-none border border-charcoal bg-obsidian p-1.5 text-muted-gray hover:text-pure-white"
                aria-label={isMuted ? t.replays.unmuteAria : t.replays.muteAria}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleFullscreen();
                  trackEvent("replay_control", { action: "fullscreen" });
                }}
                className="rounded-none border border-charcoal bg-obsidian p-1.5 text-muted-gray hover:text-pure-white"
                aria-label={t.replays.fullscreenAria}
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReplayPlayerModal({
  replay,
  onClose,
}: {
  replay: LatestReplayItem;
  onClose: () => void;
}) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-pure-black/85 backdrop-blur-md p-4">
      <div className="w-full max-w-4xl bg-carbon border border-charcoal">
        <ReplayPlayer replay={replay} onClose={onClose} />
        <div className="px-4 py-2.5 border-t border-charcoal bg-obsidian/90 flex items-center justify-between gap-3 flex-wrap">
          <ReplayReactionsBar replayId={replay.id} compact />
          <Link
            href={localizePath(`/replays/${encodeURIComponent(replay.id)}`, locale)}
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-carbon border border-arcade-cyan/50 hover:border-arcade-cyan text-[11px] font-mono font-bold uppercase text-arcade-cyan hover:text-pure-white transition-colors rounded-none"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            {isEn ? "Comment / View Replay Page" : "Comentar / Ver página del replay"}
          </Link>
        </div>
      </div>
    </div>
  );
}

function LoadingStepRow({
  icon,
  label,
  status,
}: {
  icon: React.ReactNode;
  label: string;
  status: "pending" | "active" | "done" | "error";
}) {
  return (
    <div className="flex items-center gap-3 text-xs font-mono">
      <div
        className={`flex h-7 w-7 items-center justify-center rounded-none border ${
          status === "done"
            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
            : status === "active"
              ? "border-arcade-amber/50 bg-arcade-amber/15 text-arcade-amber"
              : status === "error"
                ? "border-red-500/50 bg-red-500/15 text-red-400"
                : "border-charcoal bg-carbon text-muted-gray"
        }`}
      >
        {status === "active" ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : status === "done" ? (
          <CheckCircle2 className="h-3.5 w-3.5" />
        ) : (
          icon
        )}
      </div>
      <span
        className={
          status === "pending"
            ? "text-muted-gray"
            : status === "error"
              ? "text-red-300"
              : "text-pure-white"
        }
      >
        {label}
      </span>
    </div>
  );
}
