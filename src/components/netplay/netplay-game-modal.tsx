"use client";

import * as React from "react";
import {
  AlertTriangle,
  Loader2,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { PublicGame } from "@/types/game";
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  RotateDeviceOverlay,
  TouchOverlay,
  useIsTouchDevice,
} from "@/components/emulator/touch-overlay";
import { NetplayHud } from "@/components/netplay/netplay-hud";
import { trackEvent } from "@/lib/analytics";
import {
  buildJoypadMaskFromGamepad,
  buildJoypadMaskFromKeyboard,
  loadControlBindings,
  RETRO_BIT,
  type ControlBindings,
} from "@/lib/controls";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import {
  createEmulatorAudio,
  type EmulatorAudioHandle,
} from "@/lib/emulator-audio";
import { downloadStandaloneGameRom } from "@/lib/ipfs-loader";
import {
  getSortedRoomSlots,
  recordNetplayMatchHistory,
} from "@/lib/netplay/rooms-service";
import { NetplaySessionController } from "@/lib/netplay/session-controller";
import type {
  NetplayMetrics,
  NetplayMode,
  NetplayRoomRow,
} from "@/lib/netplay/types";
import {
  loadTouchLayoutConfig,
  saveTouchLayoutConfig,
  type TouchLayoutConfig,
} from "@/lib/touch-layout-prefs";
import { WASM_VERSION } from "@/lib/wasm-version";
import { getGameRotationDeg, WebGL2VideoRenderer } from "@/lib/webgl-renderer";

interface NetplayGameModalProps {
  game: PublicGame;
  room: NetplayRoomRow;
  localSlot: number;
  onExit: () => void;
}

const DEFAULT_METRICS: NetplayMetrics = {
  mode: "rollback",
  connectionType: "connecting",
  rttMs: 0,
  jitterMs: 0,
  packetLossPct: 0,
  inputDelay: 2,
  rollbacks: 0,
  maxRollbackDepth: 0,
  stallFrames: 0,
  desyncCount: 0,
  resyncCount: 0,
  stateSizeBytes: 0,
  frameAdvantage: 0,
  fps: 60,
};

export function NetplayGameModal({
  game,
  room,
  localSlot,
  onExit,
}: NetplayGameModalProps) {
  const { locale } = useTranslation();
  const { user } = useAuth();
  const isEn = locale === "en";
  const { isTouchDevice, isLandscape } = useIsTouchDevice();

  const [stage, setStage] = React.useState<"loading" | "connecting" | "playing" | "error">("loading");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [metrics, setMetrics] = React.useState<NetplayMetrics>({
    ...DEFAULT_METRICS,
    mode: (room.netplay_mode ?? "rollback") as NetplayMode,
    inputDelay: room.input_delay ?? 2,
  });
  const [resyncing, setResyncing] = React.useState(false);
  const [pausedReason, setPausedReason] = React.useState<string | null>(null);
  const [isMuted, setIsMuted] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [touchConfig, setTouchConfig] = React.useState<TouchLayoutConfig>(() =>
    loadTouchLayoutConfig()
  );

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const workerRef = React.useRef<Worker | null>(null);
  const rendererRef = React.useRef<WebGL2VideoRenderer | null>(null);
  const audioRef = React.useRef<EmulatorAudioHandle | null>(null);
  const controllerRef = React.useRef<NetplaySessionController | null>(null);
  const pressedKeysRef = React.useRef<Set<string>>(new Set());
  const touchMaskRef = React.useRef<number>(0);
  const pendingCoinFramesRef = React.useRef(0);
  const bindingsRef = React.useRef<ControlBindings>(loadControlBindings());
  const isMutedRef = React.useRef(isMuted);
  const inFlightRef = React.useRef(false);
  const startedAtRef = React.useRef<string>(new Date().toISOString());
  const sessionUuidRef = React.useRef<string>(crypto.randomUUID());

  React.useEffect(() => {
    isMutedRef.current = isMuted;
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  const activeSlots = React.useMemo(
    () => getSortedRoomSlots(room).map((s) => s.slot),
    [room]
  );

  const handleClose = React.useCallback(async () => {
    const startedMs = new Date(startedAtRef.current).getTime();
    const durationSecs = Math.max(0, Math.round((Date.now() - startedMs) / 1000));
    const players = getSortedRoomSlots(room).map((entry) => ({
      user_id: entry.player.user_id,
      username: entry.player.username,
      slot: entry.slot,
    }));
    trackEvent("netplay_match_ended", {
      game_slug: game.slug,
      duration_seconds: durationSecs,
      mode: metrics.mode,
      connection_type: metrics.connectionType,
      rollbacks: metrics.rollbacks,
    });
    if (localSlot === 0 && durationSecs >= 10) {
      await recordNetplayMatchHistory({
        clientSessionId: sessionUuidRef.current,
        gameId: game.id,
        roomId: room.id,
        isPrivate: room.is_private,
        players,
        startedAtIso: startedAtRef.current,
        endedAtIso: new Date().toISOString(),
        durationSeconds: durationSecs,
      });
    }
    controllerRef.current?.close();
    controllerRef.current = null;
    try {
      workerRef.current?.postMessage({ type: "unload" });
      workerRef.current?.terminate();
    } catch {
      // ignore
    }
    workerRef.current = null;
    audioRef.current?.close();
    audioRef.current = null;
    onExit();
  }, [game.id, game.slug, localSlot, metrics.connectionType, metrics.mode, metrics.rollbacks, onExit, room]);

  React.useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    let connectCheckTimer: ReturnType<typeof setInterval> | null = null;
    let wakeLock: { release?: () => Promise<void> } | null = null;

    const onKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (e.repeat) return;
      pressedKeysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.code);
    };
    const onVisibilityChange = () => {
      if (document.hidden) {
        controllerRef.current?.sendPause(true, isEn ? "Peer minimized" : "Jugador en segundo plano");
      } else {
        controllerRef.current?.sendPause(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    document.addEventListener("visibilitychange", onVisibilityChange);

    async function boot() {
      try {
        // Request WakeLock on supported mobile browsers
        try {
          const nav = navigator as unknown as {
            wakeLock?: { request: (type: string) => Promise<{ release?: () => Promise<void> }> };
          };
          wakeLock = (await nav.wakeLock?.request("screen")) ?? null;
        } catch {
          // Optional API
        }

        const asset = await downloadStandaloneGameRom(game, () => {});
        if (cancelled) return;

        const worker = new Worker(
          new URL("../../workers/fbneo.worker.ts", import.meta.url),
          { type: "module" }
        );
        workerRef.current = worker;

        const readyInfo = await new Promise<{
          sampleRate: number;
          hasNetplayState: boolean;
          stateSizeBytes: number;
        }>((resolve, reject) => {
          worker.onmessage = (ev: MessageEvent) => {
            const msg = ev.data;
            if (msg?.type === "ready") {
              resolve({
                sampleRate: Number(msg.sampleRate || 44100),
                hasNetplayState: Boolean(msg.hasNetplayState),
                stateSizeBytes: Number(msg.stateSizeBytes || 0),
              });
            } else if (msg?.type === "error") {
              reject(new Error(String(msg.message || "Error WASM")));
            }
          };
          const romArrayBuf = asset.data.buffer.slice(
            asset.data.byteOffset,
            asset.data.byteOffset + asset.data.byteLength
          ) as ArrayBuffer;
          worker.postMessage(
            {
              type: "init",
              mode: "live",
              romFilename: asset.filename,
              assets: [{ filename: asset.filename, data: romArrayBuf }],
              lboardExpr: null,
            },
            [romArrayBuf]
          );
        });
        if (cancelled) return;

        if (canvasRef.current) {
          rendererRef.current = new WebGL2VideoRenderer(canvasRef.current);
        }
        audioRef.current = await createEmulatorAudio();
        audioRef.current.setMuted(isMutedRef.current);

        const controller = new NetplaySessionController({
          roomId: room.id,
          localUserId: user?.id ?? "",
          localSlot,
          activeSlots: activeSlots.length >= 2 ? activeSlots : [0, 1],
          wasmVersion: WASM_VERSION,
          romCrc32: (game.crc32 ?? "").toLowerCase(),
          modePreference: (room.netplay_mode ?? "rollback") as NetplayMode,
          initialInputDelay: room.input_delay ?? 2,
          hasNetplayState: readyInfo.hasNetplayState,
          stateSizeBytes: readyInfo.stateSizeBytes,
          onMetricsUpdated: (next) => {
            if (!cancelled) setMetrics(next);
          },
          onResyncRequired: (frame) => {
            setResyncing(true);
            worker.postMessage({
              type: "saveStateSnapshot",
              frame,
              compress: true,
            });
          },
          onSnapshotReceived: (frame, data, format) => {
            setResyncing(true);
            worker.postMessage(
              { type: "loadStateSnapshot", frame, data, format },
              [data]
            );
          },
          onPauseChanged: (paused, reason) => {
            if (!cancelled) setPausedReason(paused ? reason ?? "PAUSED" : null);
          },
          onError: (message) => {
            if (!cancelled) {
              setErrorMsg(message);
              setStage("error");
            }
          },
        });
        controllerRef.current = controller;

        worker.onmessage = (ev: MessageEvent) => {
          const msg = ev.data;
          if (msg?.type === "netplayFrame") {
            inFlightRef.current = false;
            if (msg.video && rendererRef.current) {
              rendererRef.current.renderFrame(
                new Uint8Array(msg.video),
                msg.width,
                msg.height,
                getGameRotationDeg(game.slug)
              );
            }
            if (msg.audio && msg.audio.byteLength > 0 && audioRef.current) {
              audioRef.current.pushPcm(
                new Int16Array(msg.audio),
                Number(msg.sampleRate || 44100)
              );
            }
            if (typeof msg.ramHash === "number") {
              controller.reportRamHash(msg.frame, msg.ramHash);
            }
          } else if (msg?.type === "stateSnapshot") {
            controller.sendSnapshotChunks(
              msg.frame,
              new Uint8Array(msg.data),
              msg.format
            );
            setResyncing(false);
          } else if (msg?.type === "stateSnapshotLoaded") {
            setResyncing(false);
          }
        };

        setStage("connecting");
        await controller.connect();
        if (cancelled) return;

        addBreadcrumb("netplay", `connecting:${controller.mode}`);

        await new Promise<void>((resolve) => {
          let waited = 0;
          connectCheckTimer = setInterval(() => {
            waited += 250;
            if (cancelled || controller.areAllPeersConnected() || waited >= 15000) {
              if (connectCheckTimer) clearInterval(connectCheckTimer);
              connectCheckTimer = null;
              resolve();
            }
          }, 250);
        });
        if (cancelled) return;

        startedAtRef.current = new Date().toISOString();
        setStage("playing");
        trackEvent("netplay_match_started", {
          game_slug: game.slug,
          mode: controller.mode,
          players: activeSlots.length,
        });

        const loop = () => {
          if (cancelled) return;
          rafId = requestAnimationFrame(loop);
          if (inFlightRef.current) return;

          const kbMask = buildJoypadMaskFromKeyboard(
            pressedKeysRef.current,
            bindingsRef.current
          );
          let gpMask = 0;
          const pads = navigator.getGamepads?.() ?? [];
          for (const pad of pads) {
            if (pad) {
              gpMask |= buildJoypadMaskFromGamepad(
                pad.buttons,
                pad.axes,
                bindingsRef.current
              );
            }
          }
          let localMask = kbMask | gpMask | touchMaskRef.current;
          if (pendingCoinFramesRef.current > 0) {
            localMask |= 1 << RETRO_BIT.SELECT;
            pendingCoinFramesRef.current -= 1;
          }

          const plan = controller.submitAndStep(localMask);
          if (plan.action === "stall") return;

          inFlightRef.current = true;
          worker.postMessage({
            type: "netplayStep",
            rollbackFromFrame: plan.rollbackFromFrame,
            rollbackFrames: plan.rollbackFrames,
            currentFrame: plan.currentFrame,
            currentInputs: plan.currentInputs,
            hashFrame: plan.currentFrame % 60 === 0 ? plan.currentFrame : null,
            captureAudio: !isMutedRef.current,
            useStateBuffer: controller.mode === "rollback",
          });
        };
        rafId = requestAnimationFrame(loop);
      } catch (err) {
        recordNonFatal(err, { area: "netplay", action: "game_boot" });
        if (!cancelled) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : isEn
                ? "Could not start Netplay session."
                : "No se pudo iniciar la sesión Netplay."
          );
          setStage("error");
        }
      }
    }

    void boot();

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      if (connectCheckTimer) clearInterval(connectCheckTimer);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      try {
        void wakeLock?.release?.();
      } catch {
        // ignore
      }
      controllerRef.current?.close();
      controllerRef.current = null;
      workerRef.current?.terminate();
      workerRef.current = null;
      audioRef.current?.close();
      audioRef.current = null;
    };
  }, [activeSlots, game, isEn, localSlot, room.id, room.input_delay, room.netplay_mode, user?.id]);

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      await el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const handleTouchConfigChange = React.useCallback((next: TouchLayoutConfig) => {
    setTouchConfig(next);
    saveTouchLayoutConfig(next);
  }, []);

  const handleTouchMaskChange = React.useCallback((mask: number) => {
    touchMaskRef.current = mask;
  }, []);

  const handleCoinPress = React.useCallback(() => {
    pendingCoinFramesRef.current = 4;
  }, []);

  const handleOpenMenu = React.useCallback(() => {
    void handleClose();
  }, [handleClose]);

  const handleFinishEditLayout = React.useCallback(() => {}, []);

  const mustRotate = isTouchDevice && !isLandscape;
  const showTopBar = !mustRotate && !isTouchDevice;

  const statusContent = (
    <div className="w-full max-w-md border border-charcoal bg-carbon px-5 py-6 flex flex-col items-center justify-center gap-3 text-center">
      {stage === "error" ? (
        <>
          <AlertTriangle className="h-8 w-8 text-red-400" />
          <p className="text-sm text-red-200 max-w-md">{errorMsg}</p>
          <button
            type="button"
            onClick={() => void handleClose()}
            className="border border-steel bg-obsidian px-4 py-2 text-xs font-mono uppercase hover:bg-graphite cursor-pointer"
          >
            {isEn ? "Back to Lobby" : "Volver al Lobby"}
          </button>
        </>
      ) : (
        <>
          <Loader2 className="h-8 w-8 animate-spin text-arcade-magenta" />
          <p className="font-mono text-xs uppercase text-silver-gray">
            {stage === "loading"
              ? isEn
                ? "Loading ROM & FBNeo WASM..."
                : "Cargando ROM y FBNeo WASM..."
              : isEn
                ? "Connecting WebRTC peers (P2P / TURN)..."
                : "Conectando jugadores WebRTC (P2P / TURN)..."}
          </p>
        </>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 flex flex-col bg-pure-black text-pure-white"
    >
      {/* Mobile portrait: show rotate overlay immediately with loading/error status inside */}
      {mustRotate && (
        <RotateDeviceOverlay
          onExit={() => void handleClose()}
          exitLabel={isEn ? "Exit" : "Salir"}
        >
          {stage !== "playing" ? statusContent : null}
        </RotateDeviceOverlay>
      )}

      {/* Mobile landscape minimal exit button while loading */}
      {isTouchDevice && isLandscape && stage !== "playing" && (
        <button
          type="button"
          onClick={() => void handleClose()}
          aria-label={isEn ? "Leave match" : "Salir de la partida"}
          className="fixed top-4 right-4 z-[92] inline-flex min-h-[40px] items-center gap-1.5 border border-red-500/50 bg-red-950/80 px-3 py-2 text-xs font-mono uppercase text-red-200 hover:bg-red-900/70 cursor-pointer"
        >
          <X className="h-4 w-4 shrink-0" />
          <span>{isEn ? "Exit" : "Salir"}</span>
        </button>
      )}

      {/* Top Bar (solo Desktop) */}
      {showTopBar && (
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal bg-obsidian px-3 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display text-sm font-bold uppercase truncate">
            {game.title}
          </span>
          <NetplayHud
            metrics={metrics}
            localSlot={localSlot}
            resyncing={resyncing}
            pausedReason={pausedReason}
          />
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? "Unmute" : "Mute"}
            className="border border-charcoal bg-carbon p-1.5 hover:border-steel"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            aria-label="Fullscreen"
            className="border border-charcoal bg-carbon p-1.5 hover:border-steel"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => void handleClose()}
            aria-label={isEn ? "Leave match" : "Salir de la partida"}
            className="inline-flex items-center gap-1 border border-red-500/50 bg-red-950/40 px-2.5 py-1.5 text-xs font-mono text-red-200 hover:bg-red-900/50"
          >
            <X className="h-3.5 w-3.5" />
            {isEn ? "Exit" : "Salir"}
          </button>
        </div>
      </div>
      )}

      {/* Viewport */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden bg-pure-black">
        <canvas
          ref={canvasRef}
          className="max-h-full max-w-full object-contain [image-rendering:pixelated]"
        />

        {stage !== "playing" && !mustRotate ? (
          <div className="absolute inset-0 flex items-center justify-center bg-pure-black/90 p-6">
            {statusContent}
          </div>
        ) : null}

        {isTouchDevice && isLandscape && stage === "playing" ? (
          <TouchOverlay
            visible
            isLandscape={isLandscape}
            config={touchConfig}
            editMode={false}
            fps={metrics.fps}
            creditsUsed={0}
            is1ccEligible={false}
            onConfigChange={handleTouchConfigChange}
            onMaskChange={handleTouchMaskChange}
            onCoinPress={handleCoinPress}
            onOpenMenu={handleOpenMenu}
            onFinishEditLayout={handleFinishEditLayout}
          />
        ) : null}
      </div>
    </div>
  );
}
