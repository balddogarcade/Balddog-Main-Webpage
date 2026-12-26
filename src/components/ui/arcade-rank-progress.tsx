"use client";

import * as React from "react";
import { ArrowRight, Trophy } from "lucide-react";
import { getArcadePrestigeLevel, getArcadeRankProgress } from "@/lib/arcade-profile";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";

export interface ArcadeRankProgressProps {
  globalPoints: number;
  className?: string;
}

/**
 * Medidor horizontal flush de progreso hacia el siguiente rango arcade.
 */
export function ArcadeRankProgress({
  globalPoints,
  className,
}: ArcadeRankProgressProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const progress = getArcadeRankProgress(globalPoints);
  const prestige = getArcadePrestigeLevel(globalPoints);

  return (
    <div
      className={cn(
        "bg-carbon divide-y divide-charcoal font-mono tabular-nums rounded-none",
        className
      )}
    >
      {/* Fila superior: rango actual | porcentaje */}
      <div className="px-3 py-2.5 bg-obsidian/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <ArcadeRankIcon rank={progress.current} size={20} />
          <div className="min-w-0">
            <div className="font-display text-xs font-bold uppercase tracking-wider text-pure-white truncate">
              {progress.current.title}
              {prestige > 0 ? (
                <span className="ml-1.5 px-1.5 py-0.5 bg-arcade-amber/20 border border-arcade-amber/50 text-arcade-amber font-mono text-[9px]">
                  ★ +{prestige}
                </span>
              ) : null}
            </div>
            <div className="text-[10px] text-muted-gray">
              {Math.max(0, Math.floor(globalPoints)).toLocaleString(numberLocale)} PTS
            </div>
          </div>
        </div>

        <span
          className="text-sm font-bold shrink-0"
          style={{ color: "var(--profile-accent, #FFFFFF)" }}
        >
          {progress.progressPct}%
        </span>
      </div>

      {/* Barra de progreso flush h-3 */}
      <div
        role="progressbar"
        aria-valuenow={progress.progressPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={
          progress.next
            ? `${progress.pointsRemaining} PTS -> ${progress.next.title}`
            : progress.current.title
        }
        className="relative h-3 w-full bg-pure-black overflow-hidden"
      >
        <div
          className="h-full transition-[width] duration-500"
          style={{
            width: `${progress.isMaxRank ? 100 : Math.max(4, progress.progressPct)}%`,
            background: "linear-gradient(90deg, var(--profile-accent, #FF8A00), #FF2A85)",
          }}
        />
      </div>

      {/* Fila inferior: puntos faltantes o rango máximo */}
      <div className="px-3 py-2 bg-carbon flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider">
        {progress.isMaxRank || !progress.next ? (
          <span className="inline-flex items-center gap-1.5 font-bold text-arcade-amber">
            <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isEn ? "Max arcade rank reached" : "Rango máximo alcanzado"}</span>
          </span>
        ) : (
          <>
            <span className="text-silver-gray truncate">
              <strong className="text-pure-white">
                {progress.pointsRemaining.toLocaleString(numberLocale)} PTS
              </strong>{" "}
              {isEn ? "to" : "para"}{" "}
              <strong className={progress.next.accentClass}>{progress.next.title}</strong>
            </span>
            <span className="inline-flex items-center gap-1 shrink-0 text-muted-gray">
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
              <ArcadeRankIcon rank={progress.next} size={14} />
            </span>
          </>
        )}
      </div>
    </div>
  );
}
