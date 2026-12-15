"use client";

import * as React from "react";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  buildPieSlices,
  type PieChartItem,
  type PieSlice,
} from "@/lib/ranking-stats-utils";

interface ArcadePieChartProps {
  title: string;
  subtitle?: string;
  items: PieChartItem[];
  renderIcon?: (item: PieChartItem) => React.ReactNode;
  emptyMessage?: string;
  valueSuffix?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describePieSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    "M",
    cx,
    cy,
    "L",
    start.x.toFixed(3),
    start.y.toFixed(3),
    "A",
    r,
    r,
    0,
    largeArc,
    0,
    end.x.toFixed(3),
    end.y.toFixed(3),
    "Z",
  ].join(" ");
}

export function ArcadePieChart({
  title,
  subtitle,
  items,
  renderIcon,
  emptyMessage,
  valueSuffix = "",
}: ArcadePieChartProps) {
  const { t } = useTranslation();
  const resolvedEmptyMessage = emptyMessage ?? t.rankings.chartPieEmpty;
  const slices = React.useMemo(() => buildPieSlices(items), [items]);
  const total = React.useMemo(
    () => slices.reduce((sum, s) => sum + s.value, 0),
    [slices]
  );
  const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);

  const activeSlice: PieSlice | null = React.useMemo(
    () => slices.find((s) => s.key === hoveredKey) ?? null,
    [slices, hoveredKey]
  );

  return (
    <section className="bg-carbon border border-charcoal p-4 sm:p-5 flex flex-col justify-between gap-4 rounded-none">
      <div className="flex items-start justify-between gap-2 border-b border-charcoal pb-3">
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
        <span className="px-2 py-0.5 bg-obsidian border border-charcoal text-[11px] font-mono text-arcade-amber shrink-0">
          {total.toLocaleString("es-ES")}
          {valueSuffix ? ` ${valueSuffix}` : ""}
        </span>
      </div>

      {slices.length === 0 ? (
        <div className="py-12 text-center text-xs font-mono text-muted-gray">
          {resolvedEmptyMessage}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative flex items-center justify-center py-1">
            <svg
              viewBox="0 0 200 200"
              className="w-44 h-44 sm:w-48 sm:h-48 overflow-visible"
              role="img"
              aria-label={title}
            >
              {slices.map((slice) => {
                const isHovered = hoveredKey === slice.key;
                const isDimmed = hoveredKey !== null && !isHovered;
                const radius = isHovered ? 92 : 88;

                if (slices.length === 1 || slice.endAngle - slice.startAngle >= 359.99) {
                  return (
                    <circle
                      key={slice.key}
                      cx={100}
                      cy={100}
                      r={radius}
                      fill={slice.color}
                      stroke="#101012"
                      strokeWidth={2}
                      className="transition-all duration-150 cursor-pointer"
                      style={{ opacity: isDimmed ? 0.45 : 1 }}
                      onMouseEnter={() => setHoveredKey(slice.key)}
                      onMouseLeave={() => setHoveredKey(null)}
                    />
                  );
                }

                return (
                  <path
                    key={slice.key}
                    d={describePieSlice(
                      100,
                      100,
                      radius,
                      slice.startAngle,
                      slice.endAngle
                    )}
                    fill={slice.color}
                    stroke="#101012"
                    strokeWidth={2}
                    className="transition-all duration-150 cursor-pointer"
                    style={{ opacity: isDimmed ? 0.45 : 1 }}
                    onMouseEnter={() => setHoveredKey(slice.key)}
                    onMouseLeave={() => setHoveredKey(null)}
                  />
                );
              })}
            </svg>
          </div>

          <div className="min-h-[34px] px-3 py-1.5 bg-obsidian border border-charcoal flex items-center justify-between gap-2 text-xs font-mono">
            {activeSlice ? (
              <>
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 shrink-0"
                    style={{ backgroundColor: activeSlice.color }}
                  />
                  {renderIcon?.(activeSlice)}
                  <span className="text-pure-white font-bold truncate">
                    {activeSlice.label}
                  </span>
                </div>
                <span className="text-arcade-amber font-bold shrink-0">
                  {activeSlice.value.toLocaleString("es-ES")} (
                  {activeSlice.percentage.toFixed(1)}%)
                </span>
              </>
            ) : (
              <span className="text-muted-gray text-[11px]">
                Pasa el cursor sobre un segmento para ver el detalle
              </span>
            )}
          </div>

          <ul className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {slices.map((slice) => {
              const isHovered = hoveredKey === slice.key;
              return (
                <li
                  key={slice.key}
                  onMouseEnter={() => setHoveredKey(slice.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className={`flex items-center justify-between gap-2 px-2 py-1 text-xs font-mono border transition-colors cursor-pointer ${
                    isHovered
                      ? "bg-graphite border-steel text-pure-white"
                      : "bg-obsidian/60 border-transparent text-silver-gray hover:border-charcoal"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 shrink-0"
                      style={{ backgroundColor: slice.color }}
                    />
                    {renderIcon?.(slice)}
                    <span className="truncate">{slice.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 text-[11px]">
                    <span className="text-pure-white font-bold">
                      {slice.value.toLocaleString("es-ES")}
                    </span>
                    <span className="text-muted-gray w-11 text-right">
                      {slice.percentage.toFixed(1)}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
