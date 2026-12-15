"use client";

import * as React from "react";
import type { DailyMatchPoint } from "@/lib/ranking-stats-utils";
import { useTranslation } from "@/components/i18n/locale-context";

interface ArcadeLineChartProps {
  title: string;
  subtitle?: string;
  data: DailyMatchPoint[];
  emptyMessage?: string;
}

const DEFAULT_WIDTH = 920;
const DEFAULT_HEIGHT = 256;
const PAD_LEFT = 48;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 34;

export function ArcadeLineChart({
  title,
  subtitle,
  data,
  emptyMessage,
}: ArcadeLineChartProps) {
  const { t } = useTranslation();
  const resolvedEmptyMessage = emptyMessage ?? t.rankings.statsDailyEmpty;
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null);
  const gradientId = React.useId();
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const [size, setSize] = React.useState({
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
  });

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = (width: number, height: number) => {
      const nextW = Math.round(width);
      const nextH = Math.round(height);
      if (nextW > 0 && nextH > 0) {
        setSize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      }
    };

    const rect = el.getBoundingClientRect();
    updateSize(rect.width, rect.height);

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        updateSize(entry.contentRect.width, entry.contentRect.height);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [data.length]);

  const totalMatches = React.useMemo(
    () => data.reduce((sum, d) => sum + d.count, 0),
    [data]
  );
  const peakDay = React.useMemo(() => {
    if (data.length === 0) return null;
    return data.reduce((best, cur) => (cur.count > best.count ? cur : best), data[0]);
  }, [data]);
  const avgDaily = data.length > 0 ? totalMatches / data.length : 0;

  const maxCount = React.useMemo(() => {
    const rawMax = data.reduce((max, d) => Math.max(max, d.count), 0);
    return Math.max(4, Math.ceil(rawMax * 1.15));
  }, [data]);

  const plotWidth = Math.max(1, size.width - PAD_LEFT - PAD_RIGHT);
  const plotHeight = Math.max(1, size.height - PAD_TOP - PAD_BOTTOM);

  const points = React.useMemo(() => {
    if (data.length === 0) return [];
    const denom = Math.max(1, data.length - 1);
    return data.map((d, idx) => {
      const x =
        data.length === 1
          ? PAD_LEFT + plotWidth / 2
          : PAD_LEFT + (idx / denom) * plotWidth;
      const y = PAD_TOP + plotHeight - (d.count / maxCount) * plotHeight;
      return { ...d, x, y, idx };
    });
  }, [data, maxCount, plotWidth, plotHeight]);

  const linePath = React.useMemo(() => {
    if (points.length === 0) return "";
    return points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(" ");
  }, [points]);

  const areaPath = React.useMemo(() => {
    if (points.length === 0) return "";
    const baseY = (PAD_TOP + plotHeight).toFixed(2);
    const first = points[0];
    const last = points[points.length - 1];
    return `${linePath} L ${last.x.toFixed(2)} ${baseY} L ${first.x.toFixed(2)} ${baseY} Z`;
  }, [linePath, points, plotHeight]);

  const yTicks = React.useMemo(() => {
    const steps = 4;
    return Array.from({ length: steps + 1 }, (_, i) => {
      const value = Math.round((maxCount / steps) * i);
      const y = PAD_TOP + plotHeight - (value / maxCount) * plotHeight;
      return { value, y };
    });
  }, [maxCount, plotHeight]);

  const xTickIndices = React.useMemo(() => {
    const maxIntervals = size.width < 480 ? 4 : 6;
    if (points.length <= maxIntervals + 1) return points.map((p) => p.idx);
    const step = Math.ceil((points.length - 1) / maxIntervals);
    const indices: number[] = [];
    for (let i = 0; i < points.length; i += step) {
      indices.push(i);
    }
    if (indices[indices.length - 1] !== points.length - 1) {
      indices.push(points.length - 1);
    }
    return indices;
  }, [points, size.width]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] ?? null : null;

  return (
    <section className="w-full bg-carbon border border-charcoal p-4 sm:p-5 space-y-4 rounded-none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal pb-3">
        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] font-mono text-muted-gray mt-0.5">
              {subtitle}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span className="px-2.5 py-1 bg-obsidian border border-charcoal text-silver-gray">
            Total:{" "}
            <strong className="text-pure-white">
              {totalMatches.toLocaleString("es-ES")}
            </strong>
          </span>
          <span className="px-2.5 py-1 bg-obsidian border border-charcoal text-silver-gray">
            Promedio:{" "}
            <strong className="text-arcade-amber">
              {avgDaily.toFixed(1)}{t.rankings.chartAvgPerDay}
            </strong>
          </span>
          {peakDay && (
            <span className="px-2.5 py-1 bg-obsidian border border-charcoal text-silver-gray">
              Pico:{" "}
              <strong className="text-arcade-magenta">
                {peakDay.count.toLocaleString("es-ES")} ({peakDay.label})
              </strong>
            </span>
          )}
        </div>
      </div>

      {data.length === 0 ? (
        <div className="py-12 text-center text-xs font-mono text-muted-gray">
          {resolvedEmptyMessage}
        </div>
      ) : (
        <div className="space-y-2">
          <div
            ref={containerRef}
            className="w-full h-56 sm:h-64 overflow-hidden"
          >
            <svg
              viewBox={`0 0 ${size.width} ${size.height}`}
              className="w-full h-full block"
              role="img"
              aria-label={title}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF2A85" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#FF2A85" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {yTicks.map((tick) => (
                <g key={tick.value}>
                  <line
                    x1={PAD_LEFT}
                    y1={tick.y}
                    x2={size.width - PAD_RIGHT}
                    y2={tick.y}
                    stroke="#2A2A30"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                  <text
                    x={PAD_LEFT - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill="#8E8E98"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {tick.value}
                  </text>
                </g>
              ))}

              <path d={areaPath} fill={`url(#${gradientId})`} />
              <path
                d={linePath}
                fill="none"
                stroke="#FF2A85"
                strokeWidth={2.5}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {xTickIndices.map((idx) => {
                const p = points[idx];
                if (!p) return null;
                return (
                  <text
                    key={p.date}
                    x={p.x}
                    y={size.height - 10}
                    textAnchor="middle"
                    fill="#8E8E98"
                    fontSize="11"
                    fontFamily="monospace"
                  >
                    {p.label}
                  </text>
                );
              })}

              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={PAD_TOP}
                  x2={activePoint.x}
                  y2={PAD_TOP + plotHeight}
                  stroke="#44444E"
                  strokeDasharray="3 3"
                  strokeWidth={1}
                />
              )}

              {points.map((p) => {
                const isActive = hoveredIdx === p.idx;
                const sliceW = plotWidth / Math.max(1, points.length);
                return (
                  <g key={p.date}>
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isActive ? 5 : 2.5}
                      fill={isActive ? "#FF8A00" : "#FF2A85"}
                      stroke="#050506"
                      strokeWidth={1.5}
                    />
                    <rect
                      x={p.x - sliceW / 2}
                      y={PAD_TOP}
                      width={Math.max(8, sliceW)}
                      height={plotHeight}
                      fill="transparent"
                      className="cursor-crosshair"
                      onMouseEnter={() => setHoveredIdx(p.idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="min-h-[32px] px-3 py-1.5 bg-obsidian border border-charcoal flex items-center justify-between gap-2 text-xs font-mono">
            {activePoint ? (
              <>
                <span className="text-silver-gray">
                  Fecha:{" "}
                  <strong className="text-pure-white">{activePoint.date}</strong>
                </span>
                <span className="text-arcade-amber font-bold">
                  {activePoint.count.toLocaleString("es-ES")}{" "}
                  {activePoint.count === 1 ? "partida" : "partidas"}
                </span>
              </>
            ) : (
              <span className="text-muted-gray text-[11px]">
                {t.rankings.chartHoverHint}
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
