"use client";

import * as React from "react";
import {
  Loader2,
  Maximize2,
  RotateCcw,
  Settings2,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { TouchLayoutConfig } from "@/lib/touch-layout-prefs";

export interface InGameQuickMenuProps {
  gameTitle: string;
  fps: number;
  hasGamepad: boolean;
  isMuted: boolean;
  isExiting: boolean;
  hasLboard: boolean;
  lboardActive: boolean;
  is1ccDisqualified: boolean;
  creditsUsed: number;
  liveScore: number;
  submitStatus: string | null;
  touchConfig: TouchLayoutConfig;
  editLayoutMode: boolean;
  onTouchConfigChange: (next: TouchLayoutConfig) => void;
  onToggleEditLayout: () => void;
  onResetLayout: () => void;
  onToggleMute: () => void;
  onRestart1cc: () => void;
  onOpenRemap: () => void;
  onFullscreen: () => void;
  onResume: () => void;
  onExit: () => void;
}

export function InGameQuickMenu({
  gameTitle,
  fps,
  hasGamepad,
  isMuted,
  isExiting,
  hasLboard,
  lboardActive,
  is1ccDisqualified,
  creditsUsed,
  liveScore,
  submitStatus,
  touchConfig,
  editLayoutMode,
  onTouchConfigChange,
  onToggleEditLayout,
  onResetLayout,
  onToggleMute,
  onRestart1cc,
  onOpenRemap,
  onFullscreen,
  onResume,
  onExit,
}: InGameQuickMenuProps) {
  const scoreStatusLabel = !hasLboard
    ? "Ranking: Sin configuración para este juego"
    : is1ccDisqualified
      ? `Ranking 1CC descalificado (${creditsUsed} créditos)`
      : creditsUsed === 1
        ? "1CC Activo · 1 Crédito"
        : "1CC Listo · Inserta 1 Ficha";

  return (
    <div
      className="fixed inset-0 z-[98] flex justify-end bg-obsidian/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isExiting) {
          onResume();
        }
      }}
    >
      <aside className="h-full w-80 max-w-[85vw] bg-carbon/95 border-l border-charcoal p-4 sm:p-5 overflow-y-auto flex flex-col gap-3.5 text-pure-white shadow-2xl">
        <div>
          <h2 className="font-display text-base font-bold uppercase tracking-wider truncate">
            {gameTitle}
          </h2>
          <p className="text-xs font-mono text-muted-gray mt-0.5">
            FPS: {fps.toFixed(1)} · {hasGamepad ? "Mando BT conectado" : "Modo Táctil"}
          </p>
        </div>

        {/* 1CC Status & Live Score */}
        <div className="border border-charcoal bg-obsidian/80 p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs font-mono">
            <span
              className={
                !hasLboard
                  ? "text-muted-gray"
                  : is1ccDisqualified
                    ? "text-red-300 font-semibold"
                    : "text-arcade-magenta font-bold"
              }
            >
              {scoreStatusLabel}
            </span>
          </div>
          {hasLboard && (
            <div className="flex items-center justify-between text-xs font-mono pt-1 border-t border-charcoal/70">
              <span className="text-silver-gray">
                Puntaje actual{" "}
                <span className="text-[10px] text-muted-gray">
                  ({lboardActive ? "Detectando" : "En espera"})
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-arcade-amber font-bold">
                <Trophy className="h-3.5 w-3.5" />
                {liveScore.toLocaleString("es-ES")}
              </span>
            </div>
          )}
          {submitStatus && (
            <p className="text-[11px] font-mono text-emerald-400 pt-1">
              {submitStatus}
            </p>
          )}
        </div>

        {/* Primary Actions: REANUDAR / SALIR */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isExiting}
            onClick={onResume}
            className="bg-pure-white text-pure-black py-2.5 px-3 text-xs font-display font-bold uppercase tracking-wider hover:opacity-90 disabled:opacity-50"
          >
            Reanudar
          </button>
          <button
            type="button"
            disabled={isExiting}
            onClick={onExit}
            className="border border-arcade-magenta bg-arcade-magenta/90 text-pure-white py-2.5 px-3 text-xs font-display font-bold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 hover:opacity-90 disabled:opacity-60"
          >
            {isExiting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>{isExiting ? "Guardando..." : "Salir"}</span>
          </button>
        </div>

        {/* Quick Game Controls */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onRestart1cc}
            className="inline-flex items-center justify-center gap-1.5 border border-steel bg-obsidian py-2 px-2.5 text-[11px] font-mono text-pure-white hover:border-pure-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reiniciar 1CC</span>
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center justify-center gap-1.5 border border-steel bg-obsidian py-2 px-2.5 text-[11px] font-mono text-pure-white hover:border-pure-white"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-red-300" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>{isMuted ? "Sin Audio" : "Con Audio"}</span>
          </button>
          <button
            type="button"
            onClick={onFullscreen}
            className="inline-flex items-center justify-center gap-1.5 border border-steel bg-obsidian py-2 px-2.5 text-[11px] font-mono text-silver-gray hover:text-pure-white"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            <span>Pantalla Comp.</span>
          </button>
          <button
            type="button"
            onClick={onOpenRemap}
            className="inline-flex items-center justify-center gap-1.5 border border-steel bg-obsidian py-2 px-2.5 text-[11px] font-mono text-silver-gray hover:text-pure-white"
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>Controles</span>
          </button>
        </div>

        {/* Touch Customization Sliders (mirrors InGameQuickMenu.kt) */}
        <div className="border-t border-charcoal pt-3 space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span>Opacidad Táctil</span>
              <span className="text-silver-gray">
                {Math.round(touchConfig.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={1.0}
              step={0.05}
              value={touchConfig.opacity}
              onChange={(e) =>
                onTouchConfigChange({
                  ...touchConfig,
                  opacity: Number(e.target.value),
                })
              }
              className="w-full accent-pure-white"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs font-mono">
              <span>Escala Botones</span>
              <span className="text-silver-gray">
                {touchConfig.scale.toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.4}
              step={0.05}
              value={touchConfig.scale}
              onChange={(e) =>
                onTouchConfigChange({
                  ...touchConfig,
                  scale: Number(e.target.value),
                })
              }
              className="w-full accent-pure-white"
            />
          </div>

          <label className="flex items-center justify-between gap-2 text-xs font-mono cursor-pointer">
            <span>Mostrar táctil con mando</span>
            <input
              type="checkbox"
              checked={touchConfig.forceShowTouch}
              onChange={(e) =>
                onTouchConfigChange({
                  ...touchConfig,
                  forceShowTouch: e.target.checked,
                })
              }
              className="h-4 w-4 accent-pure-white"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={onToggleEditLayout}
              className={`border py-2 text-[11px] font-mono font-bold uppercase ${
                editLayoutMode
                  ? "border-pure-white bg-pure-white text-pure-black"
                  : "border-steel bg-obsidian text-pure-white"
              }`}
            >
              {editLayoutMode ? "Listo" : "Reubicar"}
            </button>
            <button
              type="button"
              onClick={onResetLayout}
              className="border border-charcoal bg-obsidian py-2 text-[11px] font-mono uppercase text-muted-gray hover:text-pure-white"
            >
              Reset
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
