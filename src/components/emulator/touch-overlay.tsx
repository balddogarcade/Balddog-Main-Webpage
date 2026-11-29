"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { RETRO_BIT, type ArcadeAction } from "@/lib/controls";

function TouchPadButton({
  action,
  label,
  className,
  onPressStart,
  onPressEnd,
}: {
  action: ArcadeAction;
  label: string;
  className: string;
  onPressStart: (action: ArcadeAction) => void;
  onPressEnd: (action: ArcadeAction) => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onPressStart(action);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        onPressEnd(action);
      }}
      onPointerCancel={() => onPressEnd(action)}
      onPointerLeave={() => onPressEnd(action)}
      className={className}
    >
      {label}
    </button>
  );
}

export function TouchOverlay({
  onMaskChange,
  onCoinPress,
  is1ccEligible,
}: {
  onMaskChange: (mask: number) => void;
  onCoinPress: () => void;
  is1ccEligible: boolean;
}) {
  const [isTouchDevice, setIsTouchDevice] = React.useState(false);
  const [isLandscape, setIsLandscape] = React.useState(true);
  const activeActionsRef = React.useRef<Set<ArcadeAction>>(new Set());

  React.useEffect(() => {
    const check = () => {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse || (hasTouch && window.innerWidth < 1024));
      setIsLandscape(window.innerWidth >= window.innerHeight);
    };
    check();
    window.addEventListener("resize", check);
    window.addEventListener("orientationchange", check);
    return () => {
      window.removeEventListener("resize", check);
      window.removeEventListener("orientationchange", check);
    };
  }, []);

  const syncMask = React.useCallback(() => {
    let mask = 0;
    for (const act of activeActionsRef.current) {
      mask |= 1 << RETRO_BIT[act];
    }
    onMaskChange(mask);
  }, [onMaskChange]);

  const handlePressStart = React.useCallback(
    (action: ArcadeAction) => {
      if (action === "SELECT") {
        onCoinPress();
        return;
      }
      activeActionsRef.current.add(action);
      syncMask();
    },
    [onCoinPress, syncMask]
  );

  const handlePressEnd = React.useCallback(
    (action: ArcadeAction) => {
      if (action === "SELECT") return;
      activeActionsRef.current.delete(action);
      syncMask();
    },
    [syncMask]
  );

  if (!isTouchDevice) return null;

  if (!isLandscape) {
    return (
      <div className="fixed inset-0 z-[95] flex flex-col items-center justify-center bg-pure-black/95 p-6 text-center space-y-4">
        <RotateCw className="h-10 w-10 text-arcade-magenta animate-spin" />
        <h3 className="font-display text-lg font-bold uppercase text-pure-white">
          Gira tu teléfono a horizontal
        </h3>
        <p className="text-xs font-mono text-silver-gray max-w-xs">
          Los controles táctiles arcade solo están disponibles en modo horizontal (Landscape) para darte la mejor visibilidad.
        </p>
      </div>
    );
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex items-end justify-between px-4 select-none"
      style={{ touchAction: "none" }}
    >
      {/* D-Pad */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5 opacity-80">
        <div />
        <TouchPadButton
          action="UP"
          label="↑"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-sm active:bg-pure-white active:text-pure-black"
        />
        <div />
        <TouchPadButton
          action="LEFT"
          label="←"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-sm active:bg-pure-white active:text-pure-black"
        />
        <div className="h-11 w-11 bg-obsidian/50 border border-charcoal" />
        <TouchPadButton
          action="RIGHT"
          label="→"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-sm active:bg-pure-white active:text-pure-black"
        />
        <div />
        <TouchPadButton
          action="DOWN"
          label="↓"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-sm active:bg-pure-white active:text-pure-black"
        />
        <div />
      </div>

      {/* Center Start + Coin */}
      <div className="pointer-events-auto flex items-center gap-2 opacity-80 pb-1">
        <TouchPadButton
          action="SELECT"
          label={is1ccEligible ? "FICHA · 1CC" : "FICHA"}
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className={`px-3 py-1.5 border text-[10px] font-mono font-bold uppercase ${
            is1ccEligible
              ? "bg-carbon/85 border-arcade-magenta text-arcade-magenta"
              : "bg-carbon/85 border-steel text-silver-gray"
          }`}
        />
        <TouchPadButton
          action="START"
          label="START"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="px-3 py-1.5 bg-carbon/85 border border-steel text-[10px] font-mono font-bold uppercase text-pure-white active:bg-pure-white active:text-pure-black"
        />
      </div>

      {/* Action Buttons */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5 opacity-80">
        <TouchPadButton
          action="Y"
          label="Y"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-xs active:bg-pure-white active:text-pure-black"
        />
        <TouchPadButton
          action="X"
          label="X"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-xs active:bg-pure-white active:text-pure-black"
        />
        <TouchPadButton
          action="L"
          label="L"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-xs active:bg-pure-white active:text-pure-black"
        />
        <TouchPadButton
          action="B"
          label="B"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-pure-white text-pure-white font-mono text-xs font-bold active:bg-pure-white active:text-pure-black"
        />
        <TouchPadButton
          action="A"
          label="A"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-pure-white text-pure-white font-mono text-xs font-bold active:bg-pure-white active:text-pure-black"
        />
        <TouchPadButton
          action="R"
          label="R"
          onPressStart={handlePressStart}
          onPressEnd={handlePressEnd}
          className="h-11 w-11 bg-carbon/80 border border-steel text-pure-white font-mono text-xs active:bg-pure-white active:text-pure-black"
        />
      </div>
    </div>
  );
}
