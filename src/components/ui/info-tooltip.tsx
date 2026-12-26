"use client";

import * as React from "react";
import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InfoTooltipProps {
  /** Short title shown in the tooltip header */
  title?: string;
  /** Explanatory text shown inside the tooltip */
  content: React.ReactNode;
  /** Preferred side for the floating panel */
  side?: "top" | "bottom" | "left" | "right";
  /** Accessible label for the trigger button */
  ariaLabel?: string;
  /** Optional custom trigger element (defaults to compact Info icon) */
  children?: React.ReactNode;
  className?: string;
}

const SIDE_CLASSES: Record<NonNullable<InfoTooltipProps["side"]>, string> = {
  top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
  bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
  left: "right-full top-1/2 -translate-y-1/2 mr-2",
  right: "left-full top-1/2 -translate-y-1/2 ml-2",
};

/**
 * Accessible contextual tooltip compatible with desktop hover/focus and mobile tap.
 * Follows the bald.dog ARCADE design language (rounded-none, carbon/steel hairline borders).
 */
export function InfoTooltip({
  title,
  content,
  side = "top",
  ariaLabel = "Más información",
  children,
  className,
}: InfoTooltipProps) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLSpanElement | null>(null);
  const tooltipId = React.useId();

  React.useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={rootRef}
      className={cn("relative inline-flex items-center align-middle", className)}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={ariaLabel}
        aria-describedby={open ? tooltipId : undefined}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex items-center justify-center text-muted-gray hover:text-pure-white focus:outline-none focus:ring-1 focus:ring-arcade-magenta rounded-none transition-colors cursor-help"
      >
        {children ?? <Info className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>

      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            "absolute z-[90] w-64 max-w-[80vw] bg-carbon border border-steel p-3 text-left shadow-2xl rounded-none pointer-events-auto",
            SIDE_CLASSES[side]
          )}
        >
          {title && (
            <span className="block font-display text-[11px] font-bold uppercase tracking-wider text-pure-white mb-1">
              {title}
            </span>
          )}
          <span className="block font-sans text-xs leading-relaxed text-silver-gray">
            {content}
          </span>
        </span>
      )}
    </span>
  );
}
