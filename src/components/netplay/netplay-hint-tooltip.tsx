"use client";

import * as React from "react";
import { Info } from "lucide-react";

interface NetplayHintTooltipProps {
  text: string;
  align?: "left" | "right";
}

/**
 * Compact, keyboard-accessible tooltip matching the monochrome editorial arcade UI.
 */
export function NetplayHintTooltip({
  text,
  align = "left",
}: NetplayHintTooltipProps) {
  return (
    <span className="relative inline-flex items-center group">
      <button
        type="button"
        tabIndex={0}
        aria-label={text}
        className="inline-flex items-center justify-center text-muted-gray hover:text-pure-white focus:text-pure-white focus:outline-none cursor-help transition-colors"
      >
        <Info className="h-3.5 w-3.5" />
      </button>
      <span
        role="tooltip"
        className={`pointer-events-none absolute bottom-full z-50 mb-2 w-60 border border-steel bg-pure-black px-3 py-2 font-sans text-[11px] font-normal normal-case leading-relaxed text-silver-gray opacity-0 shadow-xl transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 ${
          align === "right" ? "right-0" : "left-0"
        }`}
      >
        {text}
      </span>
    </span>
  );
}
