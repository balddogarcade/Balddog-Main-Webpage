"use client";

import * as React from "react";

const READOUT_MAX_FONT_PX = 22;
const READOUT_MIN_FONT_PX = 10;

function estimateInitialFontSize(length: number): number {
  if (length <= 4) return READOUT_MAX_FONT_PX;
  if (length <= 6) return 19;
  if (length <= 8) return 16;
  if (length <= 10) return 14;
  return 12;
}

interface CalculatorReadoutProps {
  value: number | string;
  icon: React.ReactNode;
  valueClassName?: string;
  ariaLabel: string;
}

/**
 * Calculator-style readout that dynamically scales its font size
 * between 10px and 22px to fit the available container width without overflowing.
 */
export function CalculatorReadout({
  value,
  icon,
  valueClassName = "text-arcade-amber",
  ariaLabel,
}: CalculatorReadoutProps) {
  const formattedValue = React.useMemo(
    () =>
      typeof value === "string"
        ? value
        : Math.max(0, Math.floor(value)).toLocaleString("es-ES", { useGrouping: "always" }),
    [value],
  );
  const containerRef = React.useRef<HTMLDivElement>(null);
  const textRef = React.useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = React.useState<number>(() =>
    estimateInitialFontSize(formattedValue.length),
  );

  React.useLayoutEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;

    const fitText = () => {
      const availableWidth = container.clientWidth;
      if (availableWidth <= 0) return;

      text.style.fontSize = `${READOUT_MAX_FONT_PX}px`;
      const neededWidth = text.scrollWidth;

      let nextSize = READOUT_MAX_FONT_PX;
      if (neededWidth > availableWidth) {
        nextSize = Math.max(
          READOUT_MIN_FONT_PX,
          Math.floor(((READOUT_MAX_FONT_PX * availableWidth) / neededWidth) * 2) / 2,
        );
        text.style.fontSize = `${nextSize}px`;
        while (text.scrollWidth > availableWidth && nextSize > READOUT_MIN_FONT_PX) {
          nextSize = Math.max(READOUT_MIN_FONT_PX, nextSize - 0.5);
          text.style.fontSize = `${nextSize}px`;
        }
      }

      setFontSize(nextSize);
    };

    fitText();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(fitText);
    observer.observe(container);
    return () => observer.disconnect();
  }, [formattedValue]);

  return (
    <div
      className="flex-1 min-w-0 h-8 flex items-center justify-between gap-1.5 bg-obsidian/90 border border-charcoal/80 px-2 rounded-none"
      aria-label={ariaLabel}
    >
      {icon}
      <div
        ref={containerRef}
        className="flex-1 min-w-0 overflow-hidden flex items-center justify-end"
      >
        <span
          ref={textRef}
          style={{ fontSize: `${fontSize}px` }}
          className={`font-mono font-bold tabular-nums leading-none whitespace-nowrap text-right ${valueClassName}`}
        >
          {formattedValue}
        </span>
      </div>
    </div>
  );
}
