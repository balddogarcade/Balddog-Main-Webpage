"use client";

import * as React from "react";
import { Gamepad2, Keyboard, RotateCcw, X } from "lucide-react";
import {
  formatKeyCodeLabel,
  getArcadeActionLabel,
  resetControlBindings,
  saveControlBindings,
  type ArcadeAction,
  type ControlBindings,
} from "@/lib/controls";
import { trackControlRemap } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";

const ACTIONS_ORDER: ArcadeAction[] = [
  "UP",
  "DOWN",
  "LEFT",
  "RIGHT",
  "B",
  "A",
  "Y",
  "X",
  "L",
  "R",
  "L2",
  "R2",
  "START",
  "SELECT",
];

export function ControlRemapModal({
  bindings,
  onChange,
  onClose,
}: {
  bindings: ControlBindings;
  onChange: (next: ControlBindings) => void;
  onClose: () => void;
}) {
  const { locale, t } = useTranslation();
  const [tab, setTab] = React.useState<"keyboard" | "gamepad">("keyboard");
  const [listeningAction, setListeningAction] = React.useState<ArcadeAction | null>(
    null
  );

  React.useEffect(() => {
    if (!listeningAction) return;

    if (tab === "keyboard") {
      const onKeyDown = (e: KeyboardEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.code === "Escape") {
          setListeningAction(null);
          return;
        }
        const updated: ControlBindings = {
          ...bindings,
          keyboard: { ...bindings.keyboard, [listeningAction]: e.code },
        };
        saveControlBindings(updated);
        onChange(updated);
        trackControlRemap("keyboard");
        setListeningAction(null);
      };
      window.addEventListener("keydown", onKeyDown, true);
      return () => window.removeEventListener("keydown", onKeyDown, true);
    }

    let raf = 0;
    const pollGamepad = () => {
      const pads = navigator.getGamepads?.() ?? [];
      for (const pad of pads) {
        if (!pad) continue;
        const pressedIdx = pad.buttons.findIndex((b) => b.pressed);
        if (pressedIdx >= 0) {
          const updated: ControlBindings = {
            ...bindings,
            gamepad: { ...bindings.gamepad, [listeningAction]: pressedIdx },
          };
          saveControlBindings(updated);
          onChange(updated);
          trackControlRemap("gamepad");
          setListeningAction(null);
          return;
        }
      }
      raf = requestAnimationFrame(pollGamepad);
    };
    raf = requestAnimationFrame(pollGamepad);
    return () => cancelAnimationFrame(raf);
  }, [bindings, listeningAction, onChange, tab]);

  const handleReset = () => {
    const fresh = resetControlBindings();
    onChange(fresh);
    setListeningAction(null);
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-pure-black/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.emulator.remapTitle}
    >
      <div className="w-full max-w-lg bg-carbon border border-charcoal p-5 space-y-4 rounded-none max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-charcoal pb-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
            {t.emulator.remapTitle}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-muted-gray hover:text-pure-white p-1"
            aria-label={t.common.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("keyboard");
              setListeningAction(null);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-mono uppercase border ${
              tab === "keyboard"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-obsidian text-silver-gray border-charcoal"
            }`}
          >
            <Keyboard className="h-3.5 w-3.5" />
            {t.emulator.keyboardTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("gamepad");
              setListeningAction(null);
            }}
            className={`flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-mono uppercase border ${
              tab === "gamepad"
                ? "bg-pure-white text-pure-black border-pure-white font-bold"
                : "bg-obsidian text-silver-gray border-charcoal"
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            {t.emulator.gamepadTab}
          </button>
        </div>

        <div className="space-y-1.5">
          {ACTIONS_ORDER.map((action) => {
            const isListening = listeningAction === action;
            const currentLabel =
              tab === "keyboard"
                ? formatKeyCodeLabel(bindings.keyboard[action])
                : `${t.emulator.buttonPrefix} ${bindings.gamepad[action]}`;
            return (
              <div
                key={action}
                className="flex items-center justify-between bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono"
              >
                <span className="text-silver-gray">{getArcadeActionLabel(action, locale)}</span>
                <button
                  type="button"
                  onClick={() => setListeningAction(isListening ? null : action)}
                  className={`px-3 py-1 border text-xs uppercase ${
                    isListening
                      ? "bg-arcade-magenta text-pure-white border-arcade-magenta animate-pulse"
                      : "bg-carbon text-pure-white border-steel hover:border-pure-white"
                  }`}
                >
                  {isListening ? t.emulator.pressKeyOrButton : currentLabel}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-charcoal">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 text-xs font-mono text-muted-gray hover:text-pure-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.emulator.restoreDefaults}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="bg-pure-white text-pure-black px-4 py-2 text-xs font-display font-bold uppercase tracking-wider hover:bg-silver-gray"
          >
            {t.emulator.done}
          </button>
        </div>
      </div>
    </div>
  );
}
