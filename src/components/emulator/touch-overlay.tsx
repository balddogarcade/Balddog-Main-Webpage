"use client";

import * as React from "react";
import { Coins, Play, RotateCw, X } from "lucide-react";
import { RETRO_BIT } from "@/lib/controls";
import {
  computeButtonClusterMask,
  computeEightWayDpadMask,
  type ButtonHitbox,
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

const PILL_PRESSED_CLASSES = ["bg-pure-white", "text-pure-black", "border-pure-white"];
const PILL_IDLE_BASE_CLASSES = ["bg-obsidian/85", "text-pure-white"];

const ArcadePillButton = React.memo(function ArcadePillButton({
  label,
  icon,
  accentClass,
  editMode,
  onPressChange,
  onClickAction,
}: PillButtonProps) {
  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const pressedRef = React.useRef(false);
  const pointerIdRef = React.useRef<number | null>(null);

  const setPressedVisual = React.useCallback(
    (pressed: boolean) => {
      const el = buttonRef.current;
      if (!el) return;
      if (pressed) {
        el.classList.remove(...PILL_IDLE_BASE_CLASSES, accentClass);
        el.classList.add(...PILL_PRESSED_CLASSES);
      } else {
        el.classList.remove(...PILL_PRESSED_CLASSES);
        el.classList.add(...PILL_IDLE_BASE_CLASSES, accentClass);
      }
    },
    [accentClass]
  );

  const release = React.useCallback(() => {
    if (pointerIdRef.current !== null) {
      pointerIdRef.current = null;
    }
    if (pressedRef.current) {
      pressedRef.current = false;
      setPressedVisual(false);
      onPressChange?.(false);
    }
  }, [onPressChange, setPressedVisual]);

  return (
    <button
      ref={buttonRef}
      type="button"
      onPointerDown={(e) => {
        if (editMode) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        pressedRef.current = true;
        setPressedVisual(true);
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
      className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-2xl border-[1.5px] text-[11px] font-mono font-bold uppercase tracking-wide select-none bg-obsidian/85 text-pure-white ${accentClass}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
});

interface EightWayDpadProps {
  sizePx: number;
  editMode: boolean;
  offsetX: number;
  offsetY: number;
  onDragOffset: (dx: number, dy: number) => void;
  onMaskChange: (mask: number) => void;
}

const DPAD_KNOB_ACTIVE_CLASSES = [
  "bg-pure-white",
  "shadow-[0_0_12px_rgba(255,255,255,0.45)]",
];
const DPAD_KNOB_IDLE_CLASSES = ["bg-silver-gray/75"];

const ArcadeEightWayDpad = React.memo(function ArcadeEightWayDpad({
  sizePx,
  editMode,
  offsetX,
  offsetY,
  onDragOffset,
  onMaskChange,
}: EightWayDpadProps) {
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const knobRef = React.useRef<HTMLDivElement | null>(null);
  const pointerIdRef = React.useRef<number | null>(null);
  const dragLastRef = React.useRef<{ x: number; y: number } | null>(null);
  const lastMaskRef = React.useRef(0);
  const rectCacheRef = React.useRef<{
    cx: number;
    cy: number;
    maxRadius: number;
  } | null>(null);

  const measureRect = React.useCallback(() => {
    const el = containerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const next = {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      maxRadius: rect.width / 2,
    };
    rectCacheRef.current = next;
    return next;
  }, []);

  React.useEffect(() => {
    rectCacheRef.current = null;
    const raf = requestAnimationFrame(() => {
      measureRect();
    });
    const invalidate = () => {
      rectCacheRef.current = null;
    };
    window.addEventListener("resize", invalidate);
    window.addEventListener("orientationchange", invalidate);
    const orientation = window.screen?.orientation;
    orientation?.addEventListener?.("change", invalidate);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("orientationchange", invalidate);
      orientation?.removeEventListener?.("change", invalidate);
    };
  }, [measureRect, sizePx, offsetX, offsetY, editMode]);

  const setKnobTransform = (x: number, y: number) => {
    const knobEl = knobRef.current;
    if (knobEl) {
      knobEl.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    }
  };

  const setKnobActiveVisual = (active: boolean) => {
    const knobEl = knobRef.current;
    if (!knobEl) return;
    if (active) {
      knobEl.classList.remove(...DPAD_KNOB_IDLE_CLASSES);
      knobEl.classList.add(...DPAD_KNOB_ACTIVE_CLASSES);
    } else {
      knobEl.classList.remove(...DPAD_KNOB_ACTIVE_CLASSES);
      knobEl.classList.add(...DPAD_KNOB_IDLE_CLASSES);
    }
  };

  const emitMask = (nextMask: number) => {
    if (lastMaskRef.current !== nextMask) {
      lastMaskRef.current = nextMask;
      onMaskChange(nextMask);
    }
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    const cached = rectCacheRef.current ?? measureRect();
    if (!cached) return;
    const res = computeEightWayDpadMask(
      clientX - cached.cx,
      clientY - cached.cy,
      cached.maxRadius
    );
    setKnobTransform(res.knobX, res.knobY);
    emitMask(res.mask);
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: sizePx,
        height: sizePx,
        transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
        touchAction: "none",
        contain: "layout style paint",
      }}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        if (editMode) {
          dragLastRef.current = { x: e.clientX, y: e.clientY };
          return;
        }
        setKnobActiveVisual(true);
        updateFromPointer(e.clientX, e.clientY);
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
        updateFromPointer(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.preventDefault();
        pointerIdRef.current = null;
        dragLastRef.current = null;
        setKnobActiveVisual(false);
        setKnobTransform(0, 0);
        emitMask(0);
      }}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        pointerIdRef.current = null;
        dragLastRef.current = null;
        setKnobActiveVisual(false);
        setKnobTransform(0, 0);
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
        ref={knobRef}
        style={{
          width: sizePx * 0.36,
          height: sizePx * 0.36,
          transform: "translate3d(0px, 0px, 0)",
          willChange: "transform",
        }}
        className="pointer-events-none rounded-full bg-silver-gray/75"
      />
    </div>
  );
});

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

const CLUSTER_BORDER_BY_BIT: Record<number, string> = {
  [RETRO_BIT.L]: "border-muted-gray",
  [RETRO_BIT.R]: "border-muted-gray",
  [RETRO_BIT.Y]: "border-silver-gray",
  [RETRO_BIT.X]: "border-silver-gray",
  [RETRO_BIT.B]: "border-pure-white",
  [RETRO_BIT.A]: "border-pure-white",
};

const CLUSTER_PRESSED_CLASSES = [
  "bg-pure-white",
  "text-pure-black",
  "border-pure-white",
  "scale-95",
];
const CLUSTER_IDLE_BASE_CLASSES = ["bg-carbon/85", "text-pure-white"];

interface ButtonClusterProps {
  scale: number;
  editMode: boolean;
  offsetX: number;
  offsetY: number;
  onDragOffset: (dx: number, dy: number) => void;
  onMaskChange: (mask: number) => void;
}

const ArcadeButtonCluster = React.memo(function ArcadeButtonCluster({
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

  const activeMaskRef = React.useRef(0);
  const pointersRef = React.useRef<Map<number, { x: number; y: number }>>(new Map());
  const btnRefs = React.useRef<Map<number, HTMLDivElement>>(new Map());
  const hitboxesRef = React.useRef<ButtonHitbox[]>([]);
  const editPointerIdRef = React.useRef<number | null>(null);
  const dragLastRef = React.useRef<{ x: number; y: number } | null>(null);

  const measureHitboxes = React.useCallback((): ButtonHitbox[] => {
    const next: ButtonHitbox[] = [];
    for (const [bit, el] of btnRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      next.push({
        bit,
        cx: rect.left + rect.width / 2,
        cy: rect.top + rect.height / 2,
        hitR: Math.max(rect.width, rect.height) * 0.62,
      });
    }
    hitboxesRef.current = next;
    return next;
  }, []);

  React.useEffect(() => {
    hitboxesRef.current = [];
    const raf = requestAnimationFrame(() => {
      measureHitboxes();
    });
    const invalidate = () => {
      hitboxesRef.current = [];
    };
    window.addEventListener("resize", invalidate);
    window.addEventListener("orientationchange", invalidate);
    const orientation = window.screen?.orientation;
    orientation?.addEventListener?.("change", invalidate);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", invalidate);
      window.removeEventListener("orientationchange", invalidate);
      orientation?.removeEventListener?.("change", invalidate);
    };
  }, [measureHitboxes, scale, offsetX, offsetY, editMode]);

  const applyButtonVisualDelta = React.useCallback(
    (prevMask: number, nextMask: number) => {
      const changed = prevMask ^ nextMask;
      if (changed === 0) return;
      for (const [bit, el] of btnRefs.current.entries()) {
        const bitFlag = 1 << bit;
        if ((changed & bitFlag) === 0) continue;
        const idleBorder = editMode
          ? "border-pure-white"
          : (CLUSTER_BORDER_BY_BIT[bit] ?? "border-pure-white");
        if ((nextMask & bitFlag) !== 0) {
          el.classList.remove(...CLUSTER_IDLE_BASE_CLASSES, idleBorder);
          el.classList.add(...CLUSTER_PRESSED_CLASSES);
        } else {
          el.classList.remove(...CLUSTER_PRESSED_CLASSES);
          el.classList.add(...CLUSTER_IDLE_BASE_CLASSES, idleBorder);
        }
      }
    },
    [editMode]
  );

  const recomputeMask = React.useCallback(() => {
    const hitboxes =
      hitboxesRef.current.length > 0 ? hitboxesRef.current : measureHitboxes();
    const nextMask = computeButtonClusterMask(pointersRef.current.values(), hitboxes);
    const prevMask = activeMaskRef.current;
    if (prevMask !== nextMask) {
      activeMaskRef.current = nextMask;
      applyButtonVisualDelta(prevMask, nextMask);
      onMaskChange(nextMask);
    }
  }, [applyButtonVisualDelta, measureHitboxes, onMaskChange]);

  return (
    <div
      style={{
        transform: `translate3d(${offsetX}px, ${offsetY}px, 0)`,
        gap: rowGap,
        touchAction: "none",
        contain: "layout style paint",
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
          {row.map((btn) => (
            <div
              key={btn.label}
              ref={(el) => {
                if (el) btnRefs.current.set(btn.bit, el);
                else btnRefs.current.delete(btn.bit);
              }}
              style={{ width: btnSize, height: btnSize }}
              className={`rounded-full border-[1.5px] flex items-center justify-center font-display font-extrabold text-[15px] pointer-events-none bg-carbon/85 text-pure-white ${
                editMode ? "border-pure-white" : btn.borderClass
              }`}
            >
              {btn.label}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
});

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

export const TouchOverlay = React.memo(function TouchOverlay({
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
  const configRef = React.useRef(config);
  React.useEffect(() => {
    configRef.current = config;
  }, [config]);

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

  const handleDpadDragOffset = React.useCallback(
    (dx: number, dy: number) => {
      const cur = configRef.current;
      onConfigChange({
        ...cur,
        dpadOffsetX: cur.dpadOffsetX + dx,
        dpadOffsetY: cur.dpadOffsetY + dy,
      });
    },
    [onConfigChange]
  );

  const handleButtonsDragOffset = React.useCallback(
    (dx: number, dy: number) => {
      const cur = configRef.current;
      onConfigChange({
        ...cur,
        buttonsOffsetX: cur.buttonsOffsetX + dx,
        buttonsOffsetY: cur.buttonsOffsetY + dy,
      });
    },
    [onConfigChange]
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
            onDragOffset={handleDpadDragOffset}
            onMaskChange={handleDpadMask}
          />
        </div>

        <div className="pointer-events-auto">
          <ArcadeButtonCluster
            scale={config.scale}
            editMode={editMode}
            offsetX={config.buttonsOffsetX}
            offsetY={config.buttonsOffsetY}
            onDragOffset={handleButtonsDragOffset}
            onMaskChange={handleClusterMask}
          />
        </div>
      </div>
    </div>
  );
});
