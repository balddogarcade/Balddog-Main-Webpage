"use client";

import * as React from "react";
import { CountUp } from "countup.js";
import { formatCompactNumber, formatPlayDuration } from "@/lib/arcade-stats";

export type AnimatedCounterFormat = "compact" | "duration";

interface AnimatedCounterProps {
  value: number;
  format?: AnimatedCounterFormat;
  duration?: number;
  className?: string;
}

function formatMetricValue(value: number, format: AnimatedCounterFormat): string {
  return format === "duration"
    ? formatPlayDuration(value)
    : formatCompactNumber(value);
}

/**
 * Animates a numeric metric rapidly from 0 up to the target total using countup.js,
 * formatting integers or play durations cleanly with tabular-nums alignment.
 */
export function AnimatedCounter({
  value,
  format = "compact",
  duration = 1.2,
  className,
}: AnimatedCounterProps) {
  const safeValue = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const spanRef = React.useRef<HTMLSpanElement | null>(null);
  const countUpRef = React.useRef<CountUp | null>(null);
  const initializedFormatRef = React.useRef<AnimatedCounterFormat>(format);

  React.useEffect(() => {
    const el = spanRef.current;
    if (!el) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const formatter = (n: number) => formatMetricValue(n, format);

    if (prefersReducedMotion) {
      el.textContent = formatter(safeValue);
      countUpRef.current = null;
      return;
    }

    if (countUpRef.current && initializedFormatRef.current === format) {
      countUpRef.current.update(safeValue);
      return;
    }

    if (safeValue === 0) {
      el.textContent = formatter(0);
      return;
    }

    initializedFormatRef.current = format;
    const instance = new CountUp(el, safeValue, {
      startVal: 0,
      duration,
      useEasing: true,
      formattingFn: formatter,
    });

    if (!instance.error) {
      countUpRef.current = instance;
      instance.start();
    } else {
      el.textContent = formatter(safeValue);
    }
  }, [safeValue, format, duration]);

  React.useEffect(() => {
    return () => {
      if (countUpRef.current && !countUpRef.current.paused) {
        countUpRef.current.pauseResume();
      }
      countUpRef.current = null;
    };
  }, []);

  const initialLabel = formatMetricValue(0, format);
  const finalLabel = formatMetricValue(safeValue, format);

  return (
    <span
      ref={spanRef}
      aria-label={finalLabel}
      className={className ? `tabular-nums ${className}` : "tabular-nums"}
    >
      {initialLabel}
    </span>
  );
}
