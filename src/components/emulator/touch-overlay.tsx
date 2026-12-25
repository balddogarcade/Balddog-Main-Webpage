"use client";

import * as React from "react";
import { Coins, Play, RotateCw, X } from "lucide-react";
import { RETRO_BIT } from "@/lib/controls";
import {
  computeEightWayDpadMask,
  type TouchLayoutConfig,
} from "@/lib/touch-layout-prefs";
import { useTranslation } from "@/components/i18n/locale-context";

function getTouchDeviceState(): {
  isTouchDevice: boolean;
  isLandscape: boolean;
} {
  if (typeof window === "undefined") {
    return { isTouchDevice: false, isLandscape: true };
  }
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  return {
    isTouchDevice: coarse || (hasTouch && window.innerWidth < 1024),
    isLandscape: window.innerWidth >= window.innerHeight,
  };
}

export function useIsTouchDevice(): {
  isTouchDevice: boolean;
  isLandscape: boolean;
} {
  const [state, setState] = React.useState(getTouchDeviceState);

  React.useEffect(() => {
    const check = () => setState(getTouchDeviceState());
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", check);
    const orientation = window.screen?.orientation;
    orientation?.addEventListener?.("change", check);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
      orientation?.removeEventListener?.("change", check);
    };
  }, []);

  return state;
}

export interface RotateDeviceOverlayProps {
  onExit?: () => void;
  exitLabel?: string;
  isExiting?: boolean;
  children?: React.ReactNode;
}

export function RotateDeviceOverlay({
  onExit,
  exitLabel,
  isExiting = false,
  children,
}: RotateDeviceOverlayProps) {
  const { t } = useTranslation();

  return (
    <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-pure-black p-6 text-center overflow-y-auto">
      {onExit && (
        <button
          type="button"
          disabled={isExiting}
          onClick={onExit}
          aria-label={exitLabel ?? t.emulator.exit}
          className="fixed top-4 right-4 z-[96] inline-flex min-h-[40px] items-center gap-1.5 border border-arcade-magenta bg-arcade-magenta/90 px-3.5 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-white hover:opacity-90 disabled:opacity-60 transition-opacity cursor-pointer"
        >
          <X className="h-4 w-4 shrink-0" />
          <span>{isExiting ? t.emulator.saving : (exitLabel ?? t.emulator.exit)}</span>
        </button>
      )}
      <div className="flex flex-col items-center space-y-4 w-full max-w-sm">
        <RotateCw className="h-10 w-10 text-arcade-magenta animate-spin" />
        <h3 className="font-display text-lg font-bold uppercase text-pure-white">
          {t.emulator.rotateTitle}
        </h3>
        <p className="text-xs font-mono text-silver-gray max-w-xs leading-relaxed">
          {t.emulator.rotateDesc}
        </p>
        {children ? <div className="w-full pt-2 text-left">{children}</div> : null}
      </div>
    </div>
  );
}

function vibrateSoft() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(8);
    }
  } catch {
    // ignore
  }
}

interface PillButtonProps {
  label: string;
  icon: React.ReactNode;
  accentClass: string;
  editMode: boolean;
  onPressChange?: (pressed: boolean) => void;
  onClickAction?: () => void;
}

function ArcadePillButton({
  label,
  icon,
  accentClass,
  editMode,
  onPressChange,
  onClickAction,
}: PillButtonProps) {
  const [pressed, setPressed] = React.useState(false);
  const pointerIdRef = React.useRef<number | null>(null);

  const release = () => {
    if (pointerIdRef.current !== null) {
      pointerIdRef.current = null;
    }
    if (pressed) {
      setPressed(false);
      onPressChange?.(false);
    }
  };

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (editMode) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        setPressed(true);
        vibrateSoft();
        if (onClickAction) {
          onClickAction();
        } else {
          onPressChange?.(true);
        }
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        release();
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        release();
      }}
      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-2xl border-[1.5px] text-[11px] font-mono font-bold uppercase tracking-wide transition-colors select-none ${
        pressed
          ? "bg-pure-white text-pure-black border-pure-white"
          : `bg-obsidian/85 text-pure-white ${accentClass}`
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

interface EightWayDpadProps {
  sizePx: number;
  editMode: boolean;
  offsetX: number;
  offsetY: number;
  onDragOffset: (dx: number, dy: number) => void;
  onMaskChange: (mask: number) => void;
}

function ArcadeEightWayDpad({
  sizePx,
  editMode,
  offsetX,
  offsetY,
  onDragOffset,
  onMaskChange,
}: EightWayDpadProps) {
  const [knob, setKnob] = React.useState({ x: 0, y: 0 });
  const [active, setActive] = React.useState(false);
  const pointerIdRef = React.useRef<number | null>(null);
  const dragLastRef = React.useRef<{ x: number; y: number } | null>(null);
  const lastMaskRef = React.useRef(0);

  const emitMask = (nextMask: number) => {
    if (lastMaskRef.current !== nextMask) {
      lastMaskRef.current = nextMask;
      onMaskChange(nextMask);
    }
  };

  const updateFromPointer = (clientX: number, clientY: number, rect: DOMRect) => {
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const res = computeEightWayDpadMask(clientX - cx, clientY - cy, rect.width / 2);
    setKnob({ x: res.knobX, y: res.knobY });
    emitMask(res.mask);
  };

  return (
    <div
      style={{
        width: sizePx,
        height: sizePx,
        transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
        touchAction: "none",
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        if (editMode) {
          dragLastRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        setActive(true);
        updateFromPointer(
          e.clientX,
          e.clientY,
          e.currentTarget.getBoundingClientRect()
        );
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        if (editMode && dragLastRef.current) {
          const dx = e.clientX - dragLastRef.current.x;
          const dy = e.clientY - dragLastRef.current.y;
          dragLastRef.current = { x: e.clientX, y: e.clientY };
          onDragOffset(dx, dy);
          return;
        }
        updateFromPointer(
          e.clientX,
          e.clientY,
          e.currentTarget.getBoundingClientRect()
        );
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        pointerIdRef.current = null;
        dragLastRef.current = null;
        setActive(false);
        setKnob({ x: 0, y: 0 });
        emitMask(0);
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        dragLastRef.current = null;
        setActive(false);
        setKnob({ x: 0, y: 0 });
        emitMask(0);
      }}
      className={`relative rounded-full bg-carbon/80 border-2 flex items-center justify-center select-none ${
        editMode ? "border-pure-white cursor-move" : "border-steel"
      }`}
    >
      {/* Subtle 8-way crosshair */}
      <div className="pointer-events-none absolute inset-3 rounded-full border border-charcoal/60" />
      {/* Inner Stick / Knob */}
      <div
        style={{
          width: sizePx * 0.36,
          height: sizePx * 0.36,
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
        }}
        className={`pointer-events-none rounded-full transition-colors ${
          active ? "bg-pure-white shadow-[0_0_12px_rgba(255,255,255,0.45)]" : "bg-silver-gray/75"
        }`}
      />
    </div>
  );
}

const CLUSTER_ROWS: Array<
  Array<{ bit: number; label: string; borderClass: string }>
> = [
  [
    { bit: RETRO_BIT.L, label: "L", borderClass: "border-muted-gray" },
    { bit: RETRO_BIT.R, label: "R", borderClass: "border-muted-gray" },
  ],
  [
    { bit: RETRO_BIT.Y, label: "Y", borderClass: "border-silver-gray" },
    { bit: RETRO_BIT.X, label: "X", borderClass: "border-silver-gray" },
  ],
  [
    { bit: RETRO_BIT.B, label: "B", borderClass: "border-pure-white" },
    { bit: RETRO_BIT.A, label: "A", borderClass: "border-pure-white" },
  ],
];

interface ButtonClusterProps {
  scale: number;
  editMode: boolean;
  offsetX: number;
  offsetY: number;
  onDragOffset: (dx: number, dy: number) => void;
  onMaskChange: (mask: number) => void;
}

function ArcadeButtonCluster({
  scale,
  editMode,
  offsetX,
  offsetY,
  onDragOffset,
  onMaskChange,
}: ButtonClusterProps) {
  const btnSize = Math.round(54 * scale);
  const rowGap = Math.round(10 * scale);
  const colGap = Math.round(12 * scale);

  const [activeMask, setActiveMask] = React.useState(0);
  const activeMaskRef = React.useRef(0);
  const pointersRef = React.useRef<Map<number, { x: number; y: number }>>(new Map());
  const btnRefs = React.useRef<Map<number, HTMLDivElement>>(new Map());
  const editPointerIdRef = React.useRef<number | null>(null);
  const dragLastRef = React.useRef<{ x: number; y: number } | null>(null);

  const recomputeMask = React.useCallback(() => {
    let nextMask = 0;
    for (const pos of pointersRef.current.values()) {
      for (const [bit, el] of btnRefs.current.entries()) {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const hitR = Math.max(rect.width, rect.height) * 0.62;
        if (Math.hypot(pos.x - cx, pos.y - cy) <= hitR) {
          nextMask |= 1 << bit;
        }
      }
    }
    if (activeMaskRef.current !== nextMask) {
      activeMaskRef.current = nextMask;
      setActiveMask(nextMask);
      onMaskChange(nextMask);
    }
  }, [onMaskChange]);

  return (
    <div
      style={{
        transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
        gap: rowGap,
        touchAction: "none",
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        if (editMode) {
          editPointerIdRef.current = e.pointerId;
          dragLastRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        recomputeMask();
      }}
      onPointerMove={(e) => {
        if (editMode) {
          if (editPointerIdRef.current !== e.pointerId || !dragLastRef.current) return;
          e.preventDefault();
          const dx = e.clientX - dragLastRef.current.x;
          const dy = e.clientY - dragLastRef.current.y;
          dragLastRef.current = { x: e.clientX, y: e.clientY };
          onDragOffset(dx, dy);
          return;
        }
        if (!pointersRef.current.has(e.pointerId)) return;
        e.preventDefault();
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
        recomputeMask();
      }}
      onPointerUp={(e) => {
        if (editMode) {
          if (editPointerIdRef.current === e.pointerId) {
            editPointerIdRef.current = null;
            dragLastRef.current = null;
          }
          return;
        }
        pointersRef.current.delete(e.pointerId);
        recomputeMask();
      }}
      onPointerCancel={(e) => {
        if (editMode) {
          if (editPointerIdRef.current === e.pointerId) {
            editPointerIdRef.current = null;
            dragLastRef.current = null;
          }
          return;
        }
        pointersRef.current.delete(e.pointerId);
        recomputeMask();
      }}
      className={`flex flex-col items-end select-none ${
        editMode ? "cursor-move" : ""
      }`}
    >
      {CLUSTER_ROWS.map((row, rowIdx) => (
        <div key={rowIdx} className="flex items-center" style={{ gap: colGap }}>
          {row.map((btn) => {
            const isPressed = (activeMask & (1 << btn.bit)) !== 0;
            return (
              <div
                key={btn.label}
                ref={(el) => {
                  if (el) btnRefs.current.set(btn.bit, el);
                  else btnRefs.current.delete(btn.bit);
                }}
                style={{ width: btnSize, height: btnSize }}
                className={`rounded-full border-[1.5px] flex items-center justify-center font-display font-extrabold text-[15px] transition-colors pointer-events-none ${
                  isPressed
                    ? "bg-pure-white text-pure-black border-pure-white scale-95"
                    : `bg-carbon/85 text-pure-white ${
                        editMode ? "border-pure-white" : btn.borderClass
                      }`
                }`}
              >
                {btn.label}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export interface TouchOverlayProps {
  visible: boolean;
  isLandscape: boolean;
  config: TouchLayoutConfig;
  editMode: boolean;
  fps: number;
  creditsUsed: number;
  is1ccEligible: boolean;
  onConfigChange: (next: TouchLayoutConfig) => void;
  onMaskChange: (mask: number) => void;
  onCoinPress: () => void;
  onOpenMenu: () => void;
  onFinishEditLayout: () => void;
}

export function TouchOverlay({
  visible,
  isLandscape,
  config,
  editMode,
  fps,
  creditsUsed,
  is1ccEligible,
  onConfigChange,
  onMaskChange,
  onCoinPress,
  onOpenMenu,
  onFinishEditLayout,
}: TouchOverlayProps) {
  const { t } = useTranslation();
  const dpadMaskRef = React.useRef(0);
  const clusterMaskRef = React.useRef(0);
  const pillMaskRef = React.useRef(0);

  const emitCombined = React.useCallback(() => {
    onMaskChange(dpadMaskRef.current | clusterMaskRef.current | pillMaskRef.current);
  }, [onMaskChange]);

  const handleDpadMask = React.useCallback(
    (m: number) => {
      if (dpadMaskRef.current !== m) {
        dpadMaskRef.current = m;
        emitCombined();
      }
    },
    [emitCombined]
  );

  const handleClusterMask = React.useCallback(
    (m: number) => {
      if (clusterMaskRef.current !== m) {
        clusterMaskRef.current = m;
        emitCombined();
      }
    },
    [emitCombined]
  );

  const handleStartPress = React.useCallback(
    (pressed: boolean) => {
      const bit = 1 << RETRO_BIT.START;
      const next = pressed
        ? pillMaskRef.current | bit
        : pillMaskRef.current & ~bit;
      if (pillMaskRef.current !== next) {
        pillMaskRef.current = next;
        emitCombined();
      }
    },
    [emitCombined]
  );

  if (!visible) return null;

  if (!isLandscape) {
    return <RotateDeviceOverlay />;
  }

  const coinLabel =
    is1ccEligible && creditsUsed >= 1
      ? `${t.emulator.coinLabel.toUpperCase()} · 1CC`
      : t.emulator.coinLabel.toUpperCase();

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between px-5 py-4 select-none"
      style={{
        touchAction: "none",
        opacity: editMode ? 0.95 : config.opacity,
      }}
    >
      {/* Top Row: FICHA + START (Top-Left) & MENU · FPS (Top-Right) */}
      <div className="flex items-start justify-between w-full">
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          <ArcadePillButton
            label={coinLabel}
            icon={<Coins className="h-3.5 w-3.5 text-arcade-amber" />}
            accentClass={
              is1ccEligible ? "border-arcade-magenta" : "border-pure-white"
            }
            editMode={editMode}
            onClickAction={onCoinPress}
          />
          <ArcadePillButton
            label="START"
            icon={<Play className="h-3.5 w-3.5 text-silver-gray" />}
            accentClass="border-steel"
            editMode={editMode}
            onPressChange={handleStartPress}
          />
        </div>

        <button
          type="button"
          onClick={editMode ? onFinishEditLayout : onOpenMenu}
          className={`pointer-events-auto rounded-xl border px-3.5 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider bg-carbon/80 transition-colors ${
            editMode
              ? "border-pure-white text-pure-white"
              : "border-steel text-silver-gray hover:text-pure-white"
          }`}
        >
          {editMode ? "GUARDAR LAYOUT" : `MENU · ${Math.round(fps)} FPS`}
        </button>
      </div>

      {/* Bottom Row: 8-Way Circular D-Pad (Bottom-Left) & Multi-Touch Cluster (Bottom-Right) */}
      <div className="flex items-end justify-between w-full">
        <div className="pointer-events-auto">
          <ArcadeEightWayDpad
            sizePx={Math.round(116 * config.scale)}
            editMode={editMode}
            offsetX={config.dpadOffsetX}
            offsetY={config.dpadOffsetY}
            onDragOffset={(dx, dy) =>
              onConfigChange({
                ...config,
                dpadOffsetX: config.dpadOffsetX + dx,
                dpadOffsetY: config.dpadOffsetY + dy,
              })
            }
            onMaskChange={handleDpadMask}
          />
        </div>

        <div className="pointer-events-auto">
          <ArcadeButtonCluster
            scale={config.scale}
            editMode={editMode}
            offsetX={config.buttonsOffsetX}
            offsetY={config.buttonsOffsetY}
            onDragOffset={(dx, dy) =>
              onConfigChange({
                ...config,
                buttonsOffsetX: config.buttonsOffsetX + dx,
                buttonsOffsetY: config.buttonsOffsetY + dy,
              })
            }
            onMaskChange={handleClusterMask}
          />
        </div>
      </div>
    </div>
  );
}
