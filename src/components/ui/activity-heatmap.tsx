"use client";

import * as React from "react";
import { CalendarDays, Flame, Trophy } from "lucide-react";
import type {
  ActivityHeatmapData,
  HeatmapIntensity,
} from "@/lib/activity-heatmap";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";

export interface ActivityHeatmapProps {
  data: ActivityHeatmapData;
  className?: string;
}

const LEVEL_CLASS_MAP: Record<HeatmapIntensity, string> = {
  0: "bg-obsidian border-charcoal/80",
  1: "bg-charcoal border-steel/60",
  2: "bg-arcade-magenta/45 border-arcade-magenta/60",
  3: "bg-arcade-magenta/85 border-arcade-magenta",
  4: "bg-arcade-amber border-arcade-amber",
};

const LEGEND_LEVELS: HeatmapIntensity[] = [0, 1, 2, 3, 4];

/**
 * Mapa de calor hairline estilo GitHub con tonos charcoal -> arcade-magenta -> arcade-amber,
 * más resumen compacto de rachas (actual, mejor y días activos).
 */
export function ActivityHeatmap({ data, className }: ActivityHeatmapProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const columns = React.useMemo(() => {
    const grouped: Array<ActivityHeatmapData["cells"]> = [];
    for (let i = 0; i < data.cells.length; i += 7) {
      grouped.push(data.cells.slice(i, i + 7));
    }
    return grouped;
  }, [data.cells]);

  return (
    <div
      className={cn(
        "bg-carbon divide-y divide-charcoal font-mono tabular-nums rounded-none",
        className
      )}
    >
      {/* Resumen de rachas en 3 celdas flush */}
      <div className="grid grid-cols-3 divide-x divide-charcoal bg-obsidian/70">
        <div className="px-2.5 py-2.5 text-center">
          <div className="inline-flex items-center justify-center gap-1 text-sm font-bold text-arcade-amber">
            <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{data.currentStreak}d</span>
          </div>
          <div className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-gray truncate">
            {isEn ? "Streak" : "Racha"}
          </div>
        </div>

        <div className="px-2.5 py-2.5 text-center">
          <div className="inline-flex items-center justify-center gap-1 text-sm font-bold text-pure-white">
            <Trophy className="h-3.5 w-3.5 shrink-0 text-arcade-magenta" aria-hidden="true" />
            <span>{data.longestStreak}d</span>
          </div>
          <div className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-gray truncate">
            {isEn ? "Best" : "Mejor"}
          </div>
        </div>

        <div className="px-2.5 py-2.5 text-center">
          <div className="inline-flex items-center justify-center gap-1 text-sm font-bold text-silver-gray">
            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted-gray" aria-hidden="true" />
            <span>{data.activeDays}</span>
          </div>
          <div className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-gray truncate">
            {isEn ? "Days" : "Días"}
          </div>
        </div>
      </div>

      {/* Cuadrícula heatmap (semanas x 7 días) */}
      <div className="p-3 bg-carbon space-y-2.5">
        <div
          className="grid gap-1 overflow-x-auto pb-0.5"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, columns.length)}, minmax(0, 1fr))`,
          }}
        >
          {columns.map((week, weekIdx) => (
            <div key={weekIdx} className="grid grid-rows-7 gap-1">
              {week.map((cell) => {
                const label = isEn
                  ? `${cell.date}: ${cell.count} event${cell.count === 1 ? "" : "s"}`
                  : `${cell.date}: ${cell.count} actividad${cell.count === 1 ? "" : "es"}`;
                return (
                  <span
                    key={cell.date}
                    title={label}
                    aria-label={label}
                    className={cn(
                      "aspect-square w-full min-w-[8px] border rounded-none transition-transform hover:scale-125 hover:z-10",
                      LEVEL_CLASS_MAP[cell.level]
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>

        {/* Pie: ventana + leyenda */}
        <div className="flex items-center justify-between gap-2 text-[9px] uppercase tracking-wider text-muted-gray">
          <span>
            {isEn ? `Last ${data.weeks} weeks` : `Últimas ${data.weeks} sem.`}
          </span>
          <div className="inline-flex items-center gap-1">
            <span>{isEn ? "Less" : "Menos"}</span>
            {LEGEND_LEVELS.map((lvl) => (
              <span
                key={lvl}
                aria-hidden="true"
                className={cn("h-2.5 w-2.5 border rounded-none", LEVEL_CLASS_MAP[lvl])}
              />
            ))}
            <span>{isEn ? "More" : "Más"}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
