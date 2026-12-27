"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Cpu,
  HardDriveDownload,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Settings2,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { PublicGame } from "@/types/game";
import { useAuth } from "@/components/auth/auth-context";
import { joinArcadePresence } from "@/lib/presence";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { dispatchCommunityEvent } from "@/lib/community-events";
import { getArcadeRank } from "@/lib/arcade-profile";
import { detectClanTierUpgrade } from "@/lib/clans";
import { fetchRecentlySettledBounties } from "@/lib/bounties-utils";
import { trackMissionEvent } from "@/lib/mission-events";
import { downloadShareCardPng } from "@/lib/share-card-png";
import { copyShareUrlWithTracking } from "@/lib/share-tracking";
import { localizePath } from "@/i18n/routing";
import {
  extractTopReplayIdFromLeaderboard,
  type PostMatchSummaryData,
} from "@/lib/post-match-utils";

const PostMatchSummaryModal = dynamic(
  () =>
    import("@/components/emulator/post-match-summary-modal").then(
      (m) => m.PostMatchSummaryModal
    ),
  { ssr: false }
);
import { InGameQuickMenu } from "@/components/emulator/in-game-quick-menu";

const ControlRemapModal = dynamic(
  () =>
    import("@/components/emulator/control-remap-modal").then(
      (m) => m.ControlRemapModal
    ),
  { ssr: false }
);
import { useTranslation } from "@/components/i18n/locale-context";
import {
  RotateDeviceOverlay,
  TouchOverlay,
  useIsTouchDevice,
} from "@/components/emulator/touch-overlay";
import {
  trackEmulatorError,
  trackGameLaunch,
  trackModal,
} from "@/lib/analytics";
import { parseCrc32Hex } from "@/lib/bsv-encoder";
import { getLiveGameScoreConfig } from "@/lib/games";
import {
  buildJoypadMaskFromGamepad,
  buildJoypadMaskFromKeyboard,
  formatKeyCodeLabel,
  loadControlBindings,
  RETRO_BIT,
  type ControlBindings,
} from "@/lib/controls";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import {
  createEmulatorAudio,
  type EmulatorAudioHandle,
} from "@/lib/emulator-audio";
import {
  downloadStandaloneGameRom,
  type IpfsDownloadProgress,
} from "@/lib/ipfs-loader";
import { measureAsync } from "@/lib/performance";
import {
  canStartCoinPulse,
  computeNextPeak1ccScore,
  hasPending1ccSubmission,
  resolveEffectiveCreditsUsed,
  shouldCaptureOnFrame,
  shouldInterceptExtraCoin,
  shouldRollbackSubmittedScore,
} from "@/lib/score-capture";
import {
  ensureFreshAccessToken,
  flushPlaySessionTelemetry,
  submit1ccScoreIfBest,
} from "@/lib/session-recorder";
import {
  loadTouchLayoutConfig,
  resetTouchLayoutConfig,
  saveTouchLayoutConfig,
  type TouchLayoutConfig,
} from "@/lib/touch-layout-prefs";
import { getGameRotationDeg, WebGL2VideoRenderer } from "@/lib/webgl-renderer";

type PlayerStage = "downloading" | "booting" | "ready" | "error";

export function LiveGamePlayerModal({
  game,
  onClose,
}: {
  game: PublicGame;
  onClose: () => void;
}) {
  const { locale, t } = useTranslation();
  const { user, profile } = useAuth();
  const userRef = React.useRef(user);
  React.useEffect(() => {
    userRef.current = user;
  }, [user]);
  const hasLboard = Boolean(game.score_config?.lboard?.trim());
  const { isTouchDevice, isLandscape } = useIsTouchDevice();

  const [stage, setStage] = React.useState<PlayerStage>("downloading");
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [ipfsProgress, setIpfsProgress] =
    React.useState<IpfsDownloadProgress | null>(null);
  const [retryKey, setRetryKey] = React.useState(0);
  const [isFullscreen, setIsFullscreen] = React.useState(false);

  const [isPaused, setIsPaused] = React.useState(false);
  const [isMuted, setIsMuted] = React.useState(false);
  const [showRemap, setShowRemap] = React.useState(false);
  const [showQuickMenu, setShowQuickMenu] = React.useState(false);
  const [editLayoutMode, setEditLayoutMode] = React.useState(false);
  const [touchConfig, setTouchConfig] = React.useState<TouchLayoutConfig>(() =>
    loadTouchLayoutConfig()
  );
  const [fps, setFps] = React.useState(60);
  const [hasGamepad, setHasGamepad] = React.useState(false);
  const [show2ndCreditConfirm, setShow2ndCreditConfirm] = React.useState(false);
  const [tabConflictWarning, setTabConflictWarning] = React.useState(false);
  const [bindings, setBindings] = React.useState<ControlBindings>(() =>
    loadControlBindings()
  );

  const [liveScore, setLiveScore] = React.useState(0);
  const [postMatchData, setPostMatchData] = React.useState<PostMatchSummaryData | null>(null);
  const [lboardActive, setLboardActive] = React.useState(false);
  const [creditsUsed, setCreditsUsed] = React.useState(0);
  const [is1ccDisqualified, setIs1ccDisqualified] = React.useState(!hasLboard);
  const [submitStatus, setSubmitStatus] = React.useState<string | null>(null);
  const [isExiting, setIsExiting] = React.useState(false);

  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const workerRef = React.useRef<Worker | null>(null);
  const rendererRef = React.useRef<WebGL2VideoRenderer | null>(null);
  const audioRef = React.useRef<EmulatorAudioHandle | null>(null);

  const pressedKeysRef = React.useRef<Set<string>>(new Set());
  const touchMaskRef = React.useRef<number>(0);
  const bindingsRef = React.useRef<ControlBindings>(bindings);
  const isPausedRef = React.useRef(isPaused);
  const isMutedRef = React.useRef(isMuted);
  const creditsUsedRef = React.useRef(creditsUsed);
  const is1ccDisqualifiedRef = React.useRef(is1ccDisqualified);
  const liveScoreRef = React.useRef(liveScore);
  const peak1ccScoreRef = React.useRef(0);
  const lastSubmittedScoreRef = React.useRef(0);
  const prevSubmittedScoreRef = React.useRef(0);
  const prevLboardTriggeredRef = React.useRef(false);
  const prevLboardActiveRef = React.useRef(false);
  const resolvedLboardExprRef = React.useRef<string | null>(
    game.score_config?.lboard ?? null
  );
  const pendingExportRef = React.useRef<{
    promise: Promise<void>;
    resolve: () => void;
    targetScore: number;
  } | null>(null);
  const pendingCoinFramesRef = React.useRef(0);
  const pendingStartFramesRef = React.useRef(0);
  const prevCoinHeldRef = React.useRef(false);
  const awaitingCoinProbeRef = React.useRef(false);
  const frameCountRef = React.useRef(0);
  const hasGamepadRef = React.useRef(false);
  const inFlightStepRef = React.useRef(false);
  const telemetryFlushedRef = React.useRef(false);
  const activeSecondsRef = React.useRef(0);
  const lastScoreUiUpdateRef = React.useRef(0);
  const sessionUuidRef = React.useRef(crypto.randomUUID());

  React.useEffect(() => {
    bindingsRef.current = bindings;
  }, [bindings]);

  React.useEffect(() => {
    isPausedRef.current =
      isPaused ||
      isExiting ||
      showRemap ||
      show2ndCreditConfirm ||
      showQuickMenu;
  }, [isPaused, isExiting, showRemap, show2ndCreditConfirm, showQuickMenu]);

  React.useEffect(() => {
    isMutedRef.current = isMuted;
    audioRef.current?.setMuted(isMuted);
  }, [isMuted]);

  React.useEffect(() => {
    creditsUsedRef.current = creditsUsed;
  }, [creditsUsed]);

  React.useEffect(() => {
    is1ccDisqualifiedRef.current = is1ccDisqualified;
  }, [is1ccDisqualified]);

  React.useEffect(() => {
    liveScoreRef.current = liveScore;
  }, [liveScore]);

  // Multi-tab BroadcastChannel lock
  React.useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("balddog-emulator-lock");
    const myId = sessionUuidRef.current;
    channel.postMessage({ type: "claim", id: myId });
    channel.onmessage = (ev: MessageEvent) => {
      if (ev.data?.type === "claim" && ev.data?.id !== myId) {
        setIsPaused(true);
        setTabConflictWarning(true);
      }
    };
    return () => channel.close();
  }, []);

  // Periodic JWT refresh every 25 minutes during long runs
  React.useEffect(() => {
    const interval = setInterval(() => {
      void ensureFreshAccessToken(true);
    }, 25 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Screen Wake Lock while active
  React.useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    if (stage === "ready" && "wakeLock" in navigator) {
      void navigator.wakeLock
        .request("screen")
        .then((wl) => {
          wakeLock = wl;
        })
        .catch(() => {
          // ignore unsupported/denied
        });
    }
    return () => {
      void wakeLock?.release();
    };
  }, [stage]);

  const triggerReplayExportAndSubmit = React.useCallback(async (): Promise<void> => {
    if (pendingExportRef.current) {
      await pendingExportRef.current.promise;
    }
    if (!workerRef.current || !userRef.current) return;
    if (
      !hasPending1ccSubmission({
        hasLboard,
        is1ccDisqualified: is1ccDisqualifiedRef.current,
        creditsUsed: creditsUsedRef.current,
        peak1ccScore: peak1ccScoreRef.current,
        lastSubmittedScore: lastSubmittedScoreRef.current,
        maxValidScore: game.max_valid_score,
      })
    ) {
      return;
    }

    const targetScore = peak1ccScoreRef.current;
    prevSubmittedScoreRef.current = lastSubmittedScoreRef.current;
    lastSubmittedScoreRef.current = targetScore;

    let resolveExport = () => {};
    const promise = new Promise<void>((resolve) => {
      resolveExport = resolve;
    });
    pendingExportRef.current = {
      promise,
      resolve: resolveExport,
      targetScore,
    };

    setSubmitStatus(t.emulator.submitting1cc);
    workerRef.current.postMessage({
      type: "exportReplay",
      romCrc32: parseCrc32Hex(game.crc32),
    });

    await promise;
  }, [game.crc32, game.max_valid_score, hasLboard, t.emulator.submitting1cc]);

  const triggerReplayExportAndSubmitRef = React.useRef(
    triggerReplayExportAndSubmit
  );
  React.useEffect(() => {
    triggerReplayExportAndSubmitRef.current = triggerReplayExportAndSubmit;
  }, [triggerReplayExportAndSubmit]);

  // Auto-pause on tab hidden / window blur + checkpoint 1CC + keepalive telemetry on pagehide
  React.useEffect(() => {
    const flushKeepalive = () => {
      if (telemetryFlushedRef.current || !user) return;
      if (activeSecondsRef.current >= 5) {
        telemetryFlushedRef.current = true;
        void flushPlaySessionTelemetry({
          gameId: game.id,
          gameSlug: game.slug,
          uid: user.id,
          durationSeconds: activeSecondsRef.current,
          score: Math.max(liveScoreRef.current, peak1ccScoreRef.current),
          is1cc: !is1ccDisqualifiedRef.current && creditsUsedRef.current === 1,
          sessionUuid: sessionUuidRef.current,
          keepalive: true,
        });
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        setIsPaused(true);
        void triggerReplayExportAndSubmit();
      }
    };
    const onBlur = () => {
      setIsPaused(true);
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        user &&
        (pendingExportRef.current ||
          hasPending1ccSubmission({
            hasLboard,
            is1ccDisqualified: is1ccDisqualifiedRef.current,
            creditsUsed: creditsUsedRef.current,
            peak1ccScore: peak1ccScoreRef.current,
            lastSubmittedScore: lastSubmittedScoreRef.current,
            maxValidScore: game.max_valid_score,
          }))
      ) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const onPageHide = () => {
      flushKeepalive();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [game.id, game.max_valid_score, game.slug, hasLboard, triggerReplayExportAndSubmit, user]);

  // Keyboard listeners
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Escape") {
        setIsPaused((p) => !p);
        return;
      }
      if (
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (e.repeat) return;
      pressedKeysRef.current.add(e.code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.code);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const handleCoinRequest = React.useCallback(() => {
    if (
      shouldInterceptExtraCoin({
        hasLboard,
        is1ccDisqualified: is1ccDisqualifiedRef.current,
        creditsUsed: creditsUsedRef.current,
      })
    ) {
      addBreadcrumb("live_player", "intercept_2nd_coin_button");
      void triggerReplayExportAndSubmit();
      setShow2ndCreditConfirm(true);
      return;
    }
    if (
      !canStartCoinPulse({
        pendingCoinFrames: pendingCoinFramesRef.current,
        awaitingCoinProbe: awaitingCoinProbeRef.current,
        frameCount: frameCountRef.current,
        gameSlug: game.slug,
        hasLboard,
        is1ccDisqualified: is1ccDisqualifiedRef.current,
        creditsUsed: creditsUsedRef.current,
      })
    ) {
      return;
    }
    pendingCoinFramesRef.current = 3;
  }, [game.slug, hasLboard, triggerReplayExportAndSubmit]);

  const handleStartRequest = React.useCallback(() => {
    if (pendingStartFramesRef.current > 0) return;
    pendingStartFramesRef.current = 3;
  }, []);

  // Main boot & 60fps Worker loop
  React.useEffect(() => {
    const abortController = new AbortController();
    let rafId = 0;
    let cancelled = false;

    async function boot() {
      try {
        setErrorMsg(null);
        setStage("downloading");
        inFlightStepRef.current = false;

        const [asset, liveScoreConfig] = await Promise.all([
          downloadStandaloneGameRom(
            game,
            (p) => {
              if (!cancelled) setIpfsProgress(p);
            },
            abortController.signal
          ),
          getLiveGameScoreConfig(game.slug),
        ]);
        if (cancelled) return;
        if (liveScoreConfig?.lboard?.trim()) {
          resolvedLboardExprRef.current = liveScoreConfig.lboard;
        }

        setStage("booting");
        const audioHandle = await createEmulatorAudio();
        if (cancelled) {
          void audioHandle.close();
          return;
        }
        audioHandle.resumeSync();
        audioRef.current = audioHandle;

        const worker = new Worker(
          new URL("../../workers/fbneo.worker.ts", import.meta.url)
        );
        workerRef.current = worker;

        await measureAsync(
          "wasm_core_init",
          () =>
            new Promise<void>((resolve, reject) => {
              worker.onmessage = (ev: MessageEvent) => {
                const msg = ev.data;
                if (!msg) return;
                if (msg.type === "ready") resolve();
                else if (msg.type === "error") {
                  reject(new Error(msg.message ?? "Error iniciando emulador"));
                }
              };
              worker.onerror = (err) => {
                reject(new Error(err.message || "Error fatal en Web Worker"));
              };

              const romCopy = new Uint8Array(asset.data.byteLength);
              romCopy.set(asset.data);
              worker.postMessage(
                {
                  type: "init",
                  mode: "live",
                  romFilename: asset.filename,
                  assets: [{ filename: asset.filename, data: romCopy.buffer }],
                  lboardExpr: resolvedLboardExprRef.current,
                  romCrc32: parseCrc32Hex(game.crc32),
                },
                [romCopy.buffer]
              );
            }),
          { game_slug: game.slug }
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
                getGameRotationDeg(game.slug)
              );
            }
            if (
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

            if (typeof msg.frameCount === "number") {
              frameCountRef.current = msg.frameCount;
            }
            if (msg.coinAccepted !== null && msg.coinAccepted !== undefined) {
              awaitingCoinProbeRef.current = false;
              if (msg.coinAccepted === false) {
                pendingCoinFramesRef.current = 0;
              }
            }
            if (msg.coinAccepted === true) {
              const nextCredits = creditsUsedRef.current + 1;
              creditsUsedRef.current = nextCredits;
              setCreditsUsed(nextCredits);
              addBreadcrumb("live_player", `coin_accepted_${nextCredits}`);
              if (nextCredits > 1) {
                is1ccDisqualifiedRef.current = true;
                setIs1ccDisqualified(true);
              }
            }

            const lboardTriggered = Boolean(msg.lboardTriggered);
            const nextLboardActive = Boolean(msg.lboardActive);
            setLboardActive(nextLboardActive);

            const syncedCredits = resolveEffectiveCreditsUsed(
              creditsUsedRef.current,
              nextLboardActive,
              is1ccDisqualifiedRef.current
            );
            if (syncedCredits !== creditsUsedRef.current) {
              creditsUsedRef.current = syncedCredits;
              setCreditsUsed(syncedCredits);
            }

            if (typeof msg.lboardScore === "number") {
              const nextPeak = computeNextPeak1ccScore({
                currentPeak: peak1ccScoreRef.current,
                frameScore: msg.lboardScore,
                creditsUsed: creditsUsedRef.current,
                is1ccDisqualified: is1ccDisqualifiedRef.current,
              });
              peak1ccScoreRef.current = nextPeak;
              const displayScore =
                creditsUsedRef.current === 1 && !is1ccDisqualifiedRef.current
                  ? Math.max(msg.lboardScore, nextPeak)
                  : msg.lboardScore;
              if (displayScore !== liveScoreRef.current) {
                liveScoreRef.current = displayScore;
                const perfNow = performance.now();
                if (
                  displayScore === 0 ||
                  perfNow - lastScoreUiUpdateRef.current >= 120
                ) {
                  lastScoreUiUpdateRef.current = perfNow;
                  setLiveScore(displayScore);
                }
              }
            }

            if (
              shouldCaptureOnFrame({
                hasLboard,
                is1ccDisqualified: is1ccDisqualifiedRef.current,
                creditsUsed: creditsUsedRef.current,
                peak1ccScore: peak1ccScoreRef.current,
                lastSubmittedScore: lastSubmittedScoreRef.current,
                maxValidScore: game.max_valid_score,
                lboardTriggered,
                prevLboardTriggered: prevLboardTriggeredRef.current,
                lboardActive: nextLboardActive,
                prevLboardActive: prevLboardActiveRef.current,
              })
            ) {
              void triggerReplayExportAndSubmitRef.current();
            }
            prevLboardTriggeredRef.current = lboardTriggered;
            prevLboardActiveRef.current = nextLboardActive;
          } else if (msg.type === "replayExported") {
            const currentPending = pendingExportRef.current;
            const scoreToSubmit =
              currentPending?.targetScore ??
              Math.max(liveScoreRef.current, peak1ccScoreRef.current);

            const activeUser = userRef.current;
            if (!activeUser) {
              currentPending?.resolve();
              pendingExportRef.current = null;
              return;
            }

            const bytes = new Uint8Array(msg.data as ArrayBuffer);
            void submit1ccScoreIfBest({
              gameId: game.id,
              gameSlug: game.slug,
              romSha256: game.sha256 ?? "",
              uid: activeUser.id,
              score: scoreToSubmit,
              replayBytes: bytes,
              format: msg.format === "zstd" ? "zstd" : "gzip",
            })
              .then((res) => {
                if (shouldRollbackSubmittedScore(res)) {
                  lastSubmittedScoreRef.current = Math.min(
                    lastSubmittedScoreRef.current,
                    prevSubmittedScoreRef.current
                  );
                }
                setSubmitStatus(
                  res.submitted
                    ? t.emulator.submitted1cc
                    : res.reason ?? null
                );
              })
              .catch((err) => {
                lastSubmittedScoreRef.current = Math.min(
                  lastSubmittedScoreRef.current,
                  prevSubmittedScoreRef.current
                );
                recordNonFatal(err, {
                  area: "1cc",
                  action: "replay_exported_submit",
                });
              })
              .finally(() => {
                currentPending?.resolve();
                if (pendingExportRef.current === currentPending) {
                  pendingExportRef.current = null;
                }
              });
          } else if (msg.type === "error") {
            inFlightStepRef.current = false;
            pendingExportRef.current?.resolve();
            pendingExportRef.current = null;
            recordNonFatal(new Error(msg.message), {
              area: "live_player",
              action: "worker_runtime",
            });
            trackEmulatorError(game.slug, "worker_runtime", msg.message);
          }
        };

        trackGameLaunch(game.slug, "web_single");
        addBreadcrumb("live_player", `ready_${game.slug}`);
        setStage("ready");

        let lastTime = performance.now();
        let accumulator = 0;
        let fpsFrames = 0;
        let fpsWindowStart = lastTime;
        const frameDurationMs = 1000 / 60;

        const loop = (now: number) => {
          if (cancelled) return;
          rafId = requestAnimationFrame(loop);

          const dt = Math.min(100, now - lastTime);
          lastTime = now;

          if (isPausedRef.current || !workerRef.current) {
            return;
          }

          activeSecondsRef.current += dt / 1000;
          if (inFlightStepRef.current) {
            accumulator = Math.min(accumulator + dt, frameDurationMs * 2);
            return;
          }

          accumulator += dt;
          const batch: Array<[number, number, number, number]> = [];
          let probeCoinThisBatch = false;

          while (accumulator >= frameDurationMs && batch.length < 2) {
            accumulator -= frameDurationMs;

            let p0 = buildJoypadMaskFromKeyboard(
              pressedKeysRef.current,
              bindingsRef.current
            );
            p0 |= touchMaskRef.current;

            const pads = navigator.getGamepads?.() ?? [];
            let padConnected = false;
            for (const pad of pads) {
              if (pad) {
                padConnected = true;
                p0 |= buildJoypadMaskFromGamepad(
                  pad.buttons,
                  pad.axes,
                  bindingsRef.current
                );
              }
            }
            if (padConnected !== hasGamepadRef.current) {
              hasGamepadRef.current = padConnected;
              setHasGamepad(padConnected);
            }

            const rawCoinBit = (p0 & (1 << RETRO_BIT.SELECT)) !== 0;
            if (pendingStartFramesRef.current > 0) {
              p0 |= 1 << RETRO_BIT.START;
              pendingStartFramesRef.current--;
            }
            const fromPendingPulse = pendingCoinFramesRef.current > 0;
            if (fromPendingPulse) {
              p0 |= 1 << RETRO_BIT.SELECT;
              pendingCoinFramesRef.current--;
            } else if (rawCoinBit) {
              // Suppress raw held coin input so physical/gamepad presses emit a clean 3-frame pulse
              p0 &= ~(1 << RETRO_BIT.SELECT);
              if (!prevCoinHeldRef.current) {
                if (
                  shouldInterceptExtraCoin({
                    hasLboard,
                    is1ccDisqualified: is1ccDisqualifiedRef.current,
                    creditsUsed: creditsUsedRef.current,
                  })
                ) {
                  addBreadcrumb("live_player", "intercept_2nd_coin_input");
                  void triggerReplayExportAndSubmitRef.current();
                  setShow2ndCreditConfirm(true);
                } else if (
                  canStartCoinPulse({
                    pendingCoinFrames: pendingCoinFramesRef.current,
                    awaitingCoinProbe: awaitingCoinProbeRef.current,
                    frameCount: frameCountRef.current,
                    gameSlug: game.slug,
                    hasLboard,
                    is1ccDisqualified: is1ccDisqualifiedRef.current,
                    creditsUsed: creditsUsedRef.current,
                  })
                ) {
                  p0 |= 1 << RETRO_BIT.SELECT;
                  pendingCoinFramesRef.current = 2;
                }
              }
            }

            const coinBit = (p0 & (1 << RETRO_BIT.SELECT)) !== 0;
            if (
              coinBit &&
              !prevCoinHeldRef.current &&
              !awaitingCoinProbeRef.current
            ) {
              probeCoinThisBatch = true;
              awaitingCoinProbeRef.current = true;
            }
            prevCoinHeldRef.current = rawCoinBit || fromPendingPulse;

            batch.push([p0, 0, 0, 0]);
          }

          if (batch.length > 0) {
            fpsFrames += batch.length;
            const elapsed = now - fpsWindowStart;
            if (elapsed >= 500) {
              setFps(Math.round(Math.min(60, (fpsFrames * 1000) / elapsed)));
              fpsFrames = 0;
              fpsWindowStart = now;
            }
            inFlightStepRef.current = true;
            workerRef.current.postMessage({
              type: "step",
              frames: batch,
              probeCoin: probeCoinThisBatch,
              captureAudio: !isMutedRef.current,
            });
          }
        };

        rafId = requestAnimationFrame(loop);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        recordNonFatal(err, { area: "live_player", action: "boot" });
        trackEmulatorError(
          game.slug,
          "boot",
          err instanceof Error ? err.message : "unexpected_boot_error"
        );
        setErrorMsg(
          err instanceof Error ? err.message : "Error inesperado cargando el juego."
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
  }, [game, hasLboard, retryKey, t.emulator.submitted1cc]);

  React.useEffect(() => {
    if (!user || !profile?.username) return;
    const supabase = getSupabaseBrowserClient();
    const showLive =
      (profile as { show_live_presence?: boolean } | null)?.show_live_presence !== false;
    return joinArcadePresence(
      supabase,
      {
        user_id: user.id,
        username: profile.username,
        avatar_seed: profile.avatar_seed ?? null,
        game_slug: game.slug,
        game_title: game.title,
        mode: hasLboard ? "1cc" : "freeplay",
        started_at: new Date().toISOString(),
      },
      { isPrivate: Boolean(profile.is_private), showLivePresence: showLive }
    );
  }, [user, profile, game.slug, game.title, hasLboard]);

  const handleExit = async () => {
    if (isExiting) return;
    setIsExiting(true);
    isPausedRef.current = true;
    const finalScore = Math.max(liveScoreRef.current, peak1ccScoreRef.current);
    const is1cc = !is1ccDisqualifiedRef.current && creditsUsedRef.current === 1;
    let previousBest: number | null = null;
    let previousRank: number | null = null;
    let newRank: number | null = null;
    let closestRival: { username: string; score: number; rank: number } | null = null;
    let apBefore: number | null = null;
    let globalPointsBefore: number | null = null;
    let topReplayId: string | null = null;
    let clanPowerBefore: number | null = null;
    let apEarned = is1cc ? 25 : 0;

    if (user && finalScore > 0) {
      try {
        const supabase = getSupabaseBrowserClient();
        const [balRes, lbRes, clanRes, gpBeforeRes] = await Promise.all([
          supabase.from("user_point_balances").select("available_balance").eq("user_id", user.id).maybeSingle(),
          supabase.rpc("get_game_leaderboard_v2", { p_game_id: game.id }),
          supabase.rpc("get_my_clan_power"),
          supabase.rpc("get_my_global_points"),
        ]);
        if (typeof balRes.data?.available_balance === "number") {
          apBefore = balRes.data.available_balance;
        }
        if (typeof gpBeforeRes.data === "number" || typeof gpBeforeRes.data === "string") {
          const parsed = Number(gpBeforeRes.data);
          if (Number.isFinite(parsed)) globalPointsBefore = parsed;
        }
        const clanBeforeObj = clanRes.data as { accumulated_power?: number } | null;
        if (typeof clanBeforeObj?.accumulated_power === "number") {
          clanPowerBefore = clanBeforeObj.accumulated_power;
        }
        if (Array.isArray(lbRes.data)) {
          const rows = lbRes.data as Array<{ user_id?: string; username?: string; score?: number }>;
          const idx = rows.findIndex((r) => r.user_id === user.id);
          if (idx >= 0) {
            previousBest = Number(rows[idx]?.score ?? 0);
            previousRank = idx + 1;
          }
        }
      } catch {
        // Non-fatal
      }
    }

    try {
      await Promise.race([
        triggerReplayExportAndSubmit(),
        new Promise<void>((resolve) => setTimeout(resolve, 15000)),
      ]);
      if (user && !telemetryFlushedRef.current && activeSecondsRef.current >= 5) {
        telemetryFlushedRef.current = true;
        await flushPlaySessionTelemetry({
          gameId: game.id,
          gameSlug: game.slug,
          uid: user.id,
          durationSeconds: activeSecondsRef.current,
          score: finalScore,
          is1cc,
          sessionUuid: sessionUuidRef.current,
        });
      }
      if (user && activeSecondsRef.current >= 120) {
        const supabase = getSupabaseBrowserClient();
        void supabase.rpc("record_my_weekly_activity").then(({ data }) => {
          const weeks = Number((data as { current_weeks?: number } | null)?.current_weeks ?? 0);
          if ([4, 8, 12, 26, 52].includes(weeks)) {
            dispatchCommunityEvent({
              type: "milestone_streak",
              title: `Streak Milestone: ${weeks} Weeks!`,
              description: `@${profile?.username || "Player"} reached a **${weeks}-week** active streak on bald.dog ARCADE!`,
              url: profile?.username
                ? `https://bald.dog/en/u/${encodeURIComponent(profile.username)}/`
                : "https://bald.dog/en/",
            });
          }
        });
      }
      if (user && finalScore > 0) {
        try {
          const supabase = getSupabaseBrowserClient();
          const [balAfterRes, lbAfterRes, clanAfterRes, gpAfterRes, settledBounties] = await Promise.all([
            supabase.from("user_point_balances").select("available_balance").eq("user_id", user.id).maybeSingle(),
            supabase.rpc("get_game_leaderboard_v2", { p_game_id: game.id }),
            supabase.rpc("get_my_clan_power"),
            supabase.rpc("get_my_global_points"),
            fetchRecentlySettledBounties(supabase, game.id, user.id, 90),
          ]);
          if (apBefore !== null && typeof balAfterRes.data?.available_balance === "number") {
            const delta = balAfterRes.data.available_balance - apBefore;
            if (delta >= 0) apEarned = delta;
          }
          if (settledBounties.length > 0) {
            const totalSettledPot = settledBounties.reduce((sum, b) => sum + b.total_pot, 0);
            dispatchCommunityEvent({
              type: "bounty_settled",
              title: `Bounty Claimed on ${game.title}! (${totalSettledPot.toLocaleString("en-US")} AP)`,
              description: `@${profile?.username || "Player"} claimed ${settledBounties.length} bounty(s) with **${finalScore.toLocaleString("en-US")}** pts (95% payout / 5% burned).`,
              url: `https://bald.dog/en/bounties/`,
            });
          }
          const clanAfterObj = clanAfterRes.data as {
            name?: string;
            tag?: string;
            slug?: string;
            mecha_name?: string;
            accumulated_power?: number;
          } | null;
          if (clanPowerBefore !== null && typeof clanAfterObj?.accumulated_power === "number") {
            const upgradedTier = detectClanTierUpgrade(clanPowerBefore, clanAfterObj.accumulated_power);
            if (upgradedTier) {
              dispatchCommunityEvent({
                type: "clan_tier_up",
                title: `Mecha Evolution: [${clanAfterObj.tag || "CLAN"}] ${clanAfterObj.name || "Clan"} → ${upgradedTier.code}!`,
                description: `**${clanAfterObj.mecha_name || "Voxel-Bot"}** upgraded to **${upgradedTier.code} ${upgradedTier.name}** (${clanAfterObj.accumulated_power.toLocaleString("en-US")} PWR)!`,
                url: clanAfterObj.slug
                  ? `https://bald.dog/en/clan/${encodeURIComponent(clanAfterObj.slug)}/`
                  : "https://bald.dog/en/clans/",
              });
            }
          }
          const globalPointsAfter =
            typeof gpAfterRes.data === "number" || typeof gpAfterRes.data === "string"
              ? Number(gpAfterRes.data)
              : null;
          if (
            globalPointsBefore !== null &&
            globalPointsAfter !== null &&
            Number.isFinite(globalPointsAfter) &&
            globalPointsAfter > globalPointsBefore &&
            getArcadeRank(globalPointsBefore).title !== getArcadeRank(globalPointsAfter).title
          ) {
            dispatchCommunityEvent({
              type: "milestone_rank",
              title: `Rank Up: ${getArcadeRank(globalPointsAfter).title}!`,
              description: `@${profile?.username || "Player"} ascended to **${getArcadeRank(globalPointsAfter).title}** on bald.dog ARCADE!`,
              url: profile?.username
                ? `https://bald.dog/en/u/${encodeURIComponent(profile.username)}/`
                : "https://bald.dog/en/",
            });
          }
          if (Array.isArray(lbAfterRes.data)) {
            const rows = lbAfterRes.data as Array<{
              id?: string | null;
              user_id?: string;
              username?: string;
              score?: number;
              replay_path?: string | null;
            }>;
            topReplayId = extractTopReplayIdFromLeaderboard(rows, game.id);
            const idx = rows.findIndex((r) => r.user_id === user.id);
            if (idx >= 0) {
              newRank = idx + 1;
              if (idx > 0 && rows[idx - 1]?.username) {
                closestRival = {
                  username: String(rows[idx - 1].username),
                  score: Number(rows[idx - 1].score ?? 0),
                  rank: idx,
                };
              }
            }
          }
        } catch {
          // Non-fatal
        }
      }
    } finally {
      if (finalScore > 0) {
        setIsExiting(false);
        setPostMatchData({
          gameSlug: game.slug,
          gameTitle: game.title,
          finalScore,
          previousBest,
          previousRank,
          newRank,
          apEarned,
          is1ccQualified: is1cc,
          closestRival,
          topReplayId,
        });
      } else {
        onClose();
      }
    }
  };

  React.useEffect(() => {
    const syncFullscreenState = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", syncFullscreenState);
    document.addEventListener("webkitfullscreenchange", syncFullscreenState);
    return () => {
      document.removeEventListener("fullscreenchange", syncFullscreenState);
      document.removeEventListener("webkitfullscreenchange", syncFullscreenState);
    };
  }, []);

  const handleFullscreen = async () => {
    const el = containerRef.current as
      | (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    if (!el) return;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) {
          await doc.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        setIsFullscreen(false);
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else if (el.webkitRequestFullscreen) {
        await el.webkitRequestFullscreen();
        setIsFullscreen(true);
      } else {
        setIsFullscreen((prev) => !prev);
      }
    } catch {
      // Fallback visual toggle if browser/iframe blocks native Fullscreen API
      setIsFullscreen((prev) => !prev);
    }
  };

  const mustRotate = isTouchDevice && !isLandscape;
  const showDesktopTopHud = !isTouchDevice;
  const shouldShowTouch =
    isTouchDevice && (!hasGamepad || touchConfig.forceShowTouch || editLayoutMode);

  const handleTouchConfigChange = React.useCallback((next: TouchLayoutConfig) => {
    setTouchConfig(next);
    saveTouchLayoutConfig(next);
  }, []);

  const handleTouchMaskChange = React.useCallback((m: number) => {
    touchMaskRef.current = m;
  }, []);

  const handleOpenQuickMenu = React.useCallback(() => {
    setLiveScore(liveScoreRef.current);
    setShowQuickMenu(true);
    setIsPaused(true);
    trackModal("in_game_quick_menu", "open");
  }, []);

  const touchConfigRef = React.useRef(touchConfig);
  React.useEffect(() => {
    touchConfigRef.current = touchConfig;
  }, [touchConfig]);

  const handleFinishEditLayout = React.useCallback(() => {
    setEditLayoutMode(false);
    saveTouchLayoutConfig(touchConfigRef.current);
  }, []);

  const statusCard = (
    <div className="w-full max-w-md px-5 py-6 sm:px-6 sm:py-8 space-y-5 bg-carbon border border-charcoal">
      {isTouchDevice && (
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-charcoal">
          <span className="font-display text-sm font-bold uppercase tracking-wider truncate text-pure-white">
            {game.title}
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 text-[10px] font-mono font-bold uppercase border shrink-0 ${
              !hasLboard
                ? "bg-obsidian border-charcoal text-muted-gray"
                : is1ccDisqualified
                  ? "bg-red-950/50 border-red-500/50 text-red-300"
                  : "bg-obsidian border-arcade-magenta text-arcade-magenta"
            }`}
          >
            {!hasLboard
              ? "1CC N/A"
              : is1ccDisqualified
                ? "1CC Off"
                : "1CC Activo"}
          </span>
        </div>
      )}

      <div className="space-y-3 text-xs font-mono">
        <div className="flex items-center gap-3">
          {stage === "downloading" ? (
            <Loader2 className="h-4 w-4 text-arcade-amber animate-spin shrink-0" />
          ) : (
            <HardDriveDownload className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          <span>1. Descargando y verificando ROM desde IPFS</span>
        </div>
        <div className="flex items-center gap-3">
          {stage === "booting" ? (
            <Loader2 className="h-4 w-4 text-arcade-amber animate-spin shrink-0" />
          ) : (
            <Cpu className="h-4 w-4 text-muted-gray shrink-0" />
          )}
          <span>2. Iniciando FBNeo WASM (Cold Boot 1CC)</span>
        </div>
      </div>

      {stage === "downloading" && ipfsProgress && (
        <div className="space-y-2">
          <div className="flex justify-between gap-2 text-xs font-mono">
            <span className="truncate">{ipfsProgress.currentFile}</span>
            <span className="text-arcade-amber font-bold shrink-0">
              {ipfsProgress.percent}%
            </span>
          </div>
          <div className="h-2 w-full bg-obsidian overflow-hidden">
            <div
              className="h-full bg-arcade-magenta transition-all duration-150"
              style={{ width: `${ipfsProgress.percent}%` }}
            />
          </div>
          <p className="text-[11px] font-mono text-muted-gray truncate">
            Gateway: {ipfsProgress.gateway}
          </p>
        </div>
      )}

      {stage === "error" && errorMsg && (
        <div className="space-y-3 border border-red-500/40 bg-red-950/30 p-3 text-xs font-mono text-red-200">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="border border-charcoal px-3 py-1.5 text-silver-gray cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => setRetryKey((k) => k + 1)}
              className="bg-arcade-magenta px-3 py-1.5 text-pure-white font-bold cursor-pointer"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[90] flex flex-col bg-pure-black text-pure-white h-[100dvh] w-screen"
    >
      {/* Mobile portrait: show rotate overlay immediately with loading progress inside */}
      {mustRotate && (
        <RotateDeviceOverlay
          onExit={() => void handleExit()}
          isExiting={isExiting}
        >
          {stage !== "ready" ? statusCard : null}
        </RotateDeviceOverlay>
      )}

      {/* Mobile landscape minimal exit button while loading */}
      {isTouchDevice && isLandscape && stage !== "ready" && (
        <button
          type="button"
          disabled={isExiting}
          onClick={() => void handleExit()}
          className="fixed top-4 right-4 z-[92] inline-flex min-h-[40px] items-center gap-1.5 border border-arcade-magenta bg-arcade-magenta/90 px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
        >
          {isExiting ? (
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          ) : (
            <X className="h-4 w-4 shrink-0" />
          )}
          <span>{isExiting ? t.emulator.saving : t.emulator.exit}</span>
        </button>
      )}

      {/* Top HUD (solo Desktop) */}
      {showDesktopTopHud && (
        <>
        <div className="z-10 flex min-h-[68px] sm:min-h-[76px] flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b-2 border-charcoal bg-carbon shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
            <span className="inline-flex h-10 sm:h-11 items-center bg-obsidian border border-charcoal px-3.5 font-display text-base sm:text-lg font-bold uppercase tracking-wider truncate text-pure-white">
              {game.title}
            </span>
            <span
              className={`inline-flex h-10 sm:h-11 items-center px-3.5 text-xs font-mono font-bold uppercase border shrink-0 ${
                !hasLboard
                  ? "bg-obsidian border-charcoal text-muted-gray"
                  : is1ccDisqualified
                    ? "bg-red-950/50 border-red-500/50 text-red-300"
                    : "bg-obsidian border-arcade-magenta text-arcade-magenta"
              }`}
            >
              {!hasLboard
                ? "1CC no disponible"
                : is1ccDisqualified
                  ? "1CC Descalificado"
                  : "1CC Activo"}
            </span>
            {hasLboard && (
              <span className="hidden sm:inline-flex h-10 sm:h-11 items-center gap-2 bg-obsidian border border-charcoal px-3.5 text-sm font-mono text-arcade-amber font-bold shrink-0">
                <Trophy className="h-4 w-4 shrink-0" />
                {liveScore.toLocaleString(locale === "en" ? "en-US" : "es-ES")}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5">
            {stage === "ready" && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setLiveScore(liveScoreRef.current);
                    setIsPaused((p) => !p);
                  }}
                  className={`inline-flex h-10 sm:h-11 items-center gap-2 border px-3.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    isPaused
                      ? "border-arcade-amber bg-arcade-amber/20 text-arcade-amber hover:bg-arcade-amber/30"
                      : "border-steel bg-graphite hover:bg-charcoal hover:border-pure-white text-pure-white"
                  }`}
                >
                  {isPaused ? (
                    <Play className="h-4 w-4 shrink-0" />
                  ) : (
                    <Pause className="h-4 w-4 shrink-0" />
                  )}
                  <span>{isPaused ? t.emulator.resume : t.emulator.pause}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setIsMuted((m) => !m);
                  }}
                  className={`inline-flex h-10 sm:h-11 items-center gap-2 border px-3.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    isMuted
                      ? "border-red-500/60 bg-red-950/40 hover:bg-red-950/60 text-red-200"
                      : "border-steel bg-graphite hover:bg-charcoal hover:border-pure-white text-pure-white"
                  }`}
                  aria-label={isMuted ? t.emulator.unmuteAria : t.emulator.muteAria}
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4 text-red-400 shrink-0" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  )}
                  <span>{isMuted ? t.emulator.muted : t.emulator.unmuted}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleFullscreen()}
                  className={`hidden sm:inline-flex h-10 sm:h-11 items-center gap-2 border px-3.5 text-xs font-mono font-semibold transition-colors cursor-pointer ${
                    isFullscreen
                      ? "border-arcade-magenta bg-arcade-magenta/20 text-pure-white hover:bg-arcade-magenta/30"
                      : "border-steel bg-graphite hover:bg-charcoal hover:border-pure-white text-pure-white"
                  }`}
                  aria-label={t.emulator.fullscreenAria}
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-4 w-4 text-arcade-magenta shrink-0" />
                  ) : (
                    <Maximize2 className="h-4 w-4 text-silver-gray shrink-0" />
                  )}
                  <span>{t.emulator.fullscreen}</span>
                </button>
                <div className="hidden sm:block h-7 w-px bg-charcoal mx-0.5" />
              </>
            )}
            <button
              type="button"
              disabled={isExiting}
              onClick={() => void handleExit()}
              className="inline-flex h-10 sm:h-11 items-center gap-2 bg-arcade-magenta border border-arcade-magenta px-4 text-xs font-display font-bold uppercase tracking-wider text-pure-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
            >
              {isExiting ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              ) : (
                <X className="h-4 w-4 shrink-0" />
              )}
              <span>{isExiting ? t.emulator.saving : t.emulator.exit}</span>
            </button>
          </div>
        </div>

        {/* Segunda barra de navegación: Referencia visual instantánea de controles */}
        {!isFullscreen && (
        <div className="z-10 flex min-h-[68px] sm:min-h-[76px] flex-wrap items-center justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 py-3 border-b-2 border-charcoal bg-obsidian">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {/* Flechas / Dirección */}
            <button
              type="button"
              onClick={() => setShowRemap(true)}
              className="inline-flex h-10 sm:h-11 items-center gap-2 border border-steel bg-graphite hover:bg-charcoal hover:border-pure-white px-3 transition-colors cursor-pointer"
              title={t.emulator.remapTitle}
            >
              <span className="text-xs font-mono uppercase tracking-wider text-silver-gray">
                {locale === "en" ? "Move" : "Mover"}
              </span>
              <span className="inline-flex items-center gap-1">
                {(["LEFT", "UP", "DOWN", "RIGHT"] as const).map((dir) => (
                  <kbd
                    key={dir}
                    className="inline-flex min-w-[28px] h-7 items-center justify-center border border-charcoal bg-obsidian px-1.5 text-sm sm:text-base font-mono font-bold text-pure-white"
                  >
                    {formatKeyCodeLabel(bindings.keyboard[dir])}
                  </kbd>
                ))}
              </span>
            </button>

            {/* Botones de acción (B, A, Y, X, L, R) */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {(
                [
                  { action: "B", label: "B1" },
                  { action: "A", label: "B2" },
                  { action: "Y", label: "B3" },
                  { action: "X", label: "B4" },
                  { action: "L", label: "B5" },
                  { action: "R", label: "B6" },
                ] as const
              ).map(({ action, label }) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => setShowRemap(true)}
                  className="inline-flex h-10 sm:h-11 items-center gap-2 border border-steel bg-graphite hover:bg-charcoal hover:border-pure-white px-3 transition-colors cursor-pointer"
                  title={t.emulator.remapTitle}
                >
                  <span className="text-xs font-mono font-semibold uppercase text-silver-gray">
                    {label}
                  </span>
                  <kbd className="inline-flex min-w-[28px] h-7 items-center justify-center border border-charcoal bg-obsidian px-2 text-sm sm:text-base font-mono font-bold text-pure-white">
                    {formatKeyCodeLabel(bindings.keyboard[action])}
                  </kbd>
                </button>
              ))}
            </div>

            {/* Start y Ficha */}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (stage === "ready") {
                  handleStartRequest();
                } else {
                  setShowRemap(true);
                }
              }}
              className="inline-flex h-10 sm:h-11 items-center gap-2 border border-arcade-magenta/60 bg-arcade-magenta/10 hover:bg-arcade-magenta/20 hover:border-arcade-magenta px-3 transition-colors cursor-pointer"
              title={stage === "ready" ? t.emulator.startTitle : t.emulator.remapTitle}
            >
              <span className="text-xs font-mono font-bold uppercase text-arcade-magenta">
                Start
              </span>
              <kbd className="inline-flex h-7 items-center justify-center border border-arcade-magenta/40 bg-obsidian px-2.5 text-sm sm:text-base font-mono font-bold text-pure-white">
                {formatKeyCodeLabel(bindings.keyboard.START)}
              </kbd>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                if (stage === "ready") {
                  handleCoinRequest();
                } else {
                  setShowRemap(true);
                }
              }}
              className="inline-flex h-10 sm:h-11 items-center gap-2 border border-arcade-amber/60 bg-arcade-amber/10 hover:bg-arcade-amber/20 hover:border-arcade-amber px-3 transition-colors cursor-pointer"
              title={stage === "ready" ? t.emulator.insertCoinTitle : t.emulator.remapTitle}
            >
              <Coins className="h-4 w-4 text-arcade-amber shrink-0" />
              <span className="text-xs font-mono font-bold uppercase text-arcade-amber">
                {t.emulator.coinLabel} ({creditsUsed})
              </span>
              <kbd className="inline-flex h-7 items-center justify-center border border-arcade-amber/40 bg-obsidian px-2.5 text-sm sm:text-base font-mono font-bold text-pure-white">
                {formatKeyCodeLabel(bindings.keyboard.SELECT)}
              </kbd>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowRemap(true)}
            className="inline-flex h-10 sm:h-11 items-center gap-2 border border-steel bg-graphite hover:bg-charcoal hover:border-pure-white px-3.5 text-xs font-mono font-semibold text-pure-white transition-colors cursor-pointer"
            title={t.emulator.remapTitle}
          >
            <Settings2 className="h-4 w-4 text-arcade-amber shrink-0" />
            <span>{t.emulator.remapTitle}</span>
          </button>
        </div>
        )}
        </>
      )}

      {/* Status banner (Desktop) */}
      {showDesktopTopHud && (submitStatus || tabConflictWarning) && (
        <div className="bg-obsidian border-b border-charcoal px-4 py-1.5 text-xs font-mono flex items-center justify-between">
          {submitStatus && (
            <span className="text-emerald-400 inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {submitStatus}
            </span>
          )}
          {tabConflictWarning && (
            <span className="text-arcade-amber">
              {t.emulator.tabConflictWarning}
            </span>
          )}
        </div>
      )}

      {/* Main viewport */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-pure-black overflow-hidden">
        {stage !== "ready" ? (
          mustRotate ? null : statusCard
        ) : (
          <>
            <canvas
              ref={canvasRef}
              className="h-full w-full object-contain"
              style={{ imageRendering: "pixelated" }}
            />
            {isPaused && !isTouchDevice && !show2ndCreditConfirm && !showRemap && (
              <div className="absolute inset-0 flex items-center justify-center bg-pure-black/80 backdrop-blur-[2px]">
                <div className="bg-carbon/95 border-2 border-steel px-8 py-6 text-center space-y-4 shadow-2xl">
                  <p className="font-display text-xl font-bold uppercase tracking-wider text-pure-white">
                    {t.emulator.pause}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      audioRef.current?.resumeSync();
                      setIsPaused(false);
                      setTabConflictWarning(false);
                    }}
                    className="inline-flex items-center gap-2 bg-pure-white text-pure-black px-6 py-2.5 text-xs font-display font-bold uppercase tracking-wider hover:opacity-90 cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>{t.emulator.resumeMatch}</span>
                  </button>
                </div>
              </div>
            )}
            <TouchOverlay
              visible={shouldShowTouch && !showQuickMenu && isLandscape}
              isLandscape={isLandscape}
              config={touchConfig}
              editMode={editLayoutMode}
              fps={fps}
              creditsUsed={creditsUsed}
              is1ccEligible={hasLboard && !is1ccDisqualified}
              onConfigChange={handleTouchConfigChange}
              onMaskChange={handleTouchMaskChange}
              onCoinPress={handleCoinRequest}
              onOpenMenu={handleOpenQuickMenu}
              onFinishEditLayout={handleFinishEditLayout}
            />
            {isTouchDevice && !showQuickMenu && submitStatus && (
              <div className="pointer-events-none fixed top-4 left-1/2 -translate-x-1/2 z-40 rounded-lg border border-steel bg-carbon/90 px-3 py-1.5 text-[11px] font-mono text-emerald-400">
                {submitStatus}
              </div>
            )}
            {showQuickMenu && (
              <InGameQuickMenu
                gameTitle={game.title}
                fps={fps}
                hasGamepad={hasGamepad}
                isMuted={isMuted}
                isExiting={isExiting}
                hasLboard={hasLboard}
                lboardActive={lboardActive}
                is1ccDisqualified={is1ccDisqualified}
                creditsUsed={creditsUsed}
                liveScore={liveScore}
                submitStatus={submitStatus}
                touchConfig={touchConfig}
                editLayoutMode={editLayoutMode}
                onTouchConfigChange={handleTouchConfigChange}
                onToggleEditLayout={() => {
                  const nextEdit = !editLayoutMode;
                  setEditLayoutMode(nextEdit);
                  if (nextEdit) {
                    setShowQuickMenu(false);
                    setIsPaused(false);
                  } else {
                    saveTouchLayoutConfig(touchConfig);
                  }
                }}
                onResetLayout={() => {
                  setTouchConfig(resetTouchLayoutConfig());
                }}
                onToggleMute={() => setIsMuted((m) => !m)}
                onOpenRemap={() => {
                  setShowQuickMenu(false);
                  setShowRemap(true);
                }}
                onFullscreen={handleFullscreen}
                onResume={() => {
                  audioRef.current?.resumeSync();
                  setShowQuickMenu(false);
                  setIsPaused(false);
                  setTabConflictWarning(false);
                }}
                onExit={() => void handleExit()}
              />
            )}
          </>
        )}
      </div>

      {/* 2nd Credit Confirmation Dialog */}
      {show2ndCreditConfirm && (
        <div className="fixed inset-0 z-[105] flex items-center justify-center bg-pure-black/85 p-4">
          <div className="w-full max-w-md bg-carbon border border-arcade-magenta p-6 space-y-4">
            <h3 className="font-display text-base font-bold uppercase text-pure-white">
              {t.emulator.secondCreditTitle}
            </h3>
            <p className="text-xs font-mono text-silver-gray leading-relaxed">
              {t.emulator.secondCreditBodyPrefix}{" "}
              <span className="text-arcade-magenta font-bold">1CC</span>
              {t.emulator.secondCreditBodySuffix}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShow2ndCreditConfirm(false)}
                className="border border-charcoal bg-obsidian px-4 py-2 text-xs font-mono text-pure-white"
              >
                Cancelar (Seguir 1CC)
              </button>
              <button
                type="button"
                onClick={() => {
                  setIs1ccDisqualified(true);
                  pendingCoinFramesRef.current = 3;
                  setShow2ndCreditConfirm(false);
                }}
                className="bg-arcade-magenta px-4 py-2 text-xs font-display font-bold uppercase text-pure-white"
              >
                {t.emulator.secondCreditConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRemap && (
        <ControlRemapModal
          bindings={bindings}
          onChange={setBindings}
          onClose={() => setShowRemap(false)}
        />
      )}

      {postMatchData && (
        <PostMatchSummaryModal
          data={postMatchData}
          locale={locale}
          onShare={() => {
            trackMissionEvent("share_link", { source: "post_match", game_slug: postMatchData.gameSlug });
            downloadShareCardPng({
              filename: `balddog-${postMatchData.gameSlug}-${postMatchData.finalScore}.png`,
              kicker: postMatchData.is1ccQualified ? "VERIFIED 1CC RUN" : "ARCADE RUN",
              title: postMatchData.gameTitle,
              subtitle: postMatchData.newRank
                ? `Rank #${postMatchData.newRank} · bald.dog ARCADE`
                : "bald.dog ARCADE",
              metric: postMatchData.finalScore.toLocaleString(locale === "en" ? "en-US" : "es-ES"),
              accentColor: "#FF8A00",
            });
          }}
          onCopyLink={() => {
            if (typeof window === "undefined") return;
            const gameUrl = `${window.location.origin}${localizePath(`/games/${encodeURIComponent(postMatchData.gameSlug)}`, locale)}`;
            void copyShareUrlWithTracking(gameUrl, profile?.username, "post_match_link");
          }}
          onPlayAgain={() => {
            setPostMatchData(null);
            isPausedRef.current = false;
            setRetryKey((k) => k + 1);
          }}
          onClose={() => {
            setPostMatchData(null);
            onClose();
          }}
        />
      )}
    </div>
  );
}
