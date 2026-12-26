"use client";

import * as React from "react";
import { Skull, Star } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getDifficultyMeta } from "@/lib/difficulty-utils";
import { cn } from "@/lib/utils";

export function Difficulty1ccBadge({
  score,
  locale = "es",
  showTooltip = true,
  className,
}: {
  score: number;
  locale?: "es" | "en";
  showTooltip?: boolean;
  className?: string;
}) {
  const isEn = locale === "en";
  const meta = getDifficultyMeta(score);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-0.5 border font-mono text-[11px] rounded-none",
        meta.toneClass,
        className
      )}
    >
      {meta.stars === 5 ? (
        <Skull className="h-3 w-3 shrink-0" aria-hidden="true" />
      ) : (
        <Star className="h-3 w-3 shrink-0" aria-hidden="true" />
      )}
      <span className="font-bold tabular-nums">{meta.score.toFixed(1)}</span>
      <span className="uppercase">{isEn ? meta.labelEn : meta.labelEs}</span>
      {showTooltip && (
        <InfoTooltip
          title={isEn ? "Estimated 1CC Difficulty" : "Dificultad 1CC Estimada"}
          content={
            isEn
              ? "Auto-calculated using 60% real clear-rate telemetry and 40% verified player reviews."
              : "Calculada automáticamente combinando 60% telemetría real (ratio 1CC) y 40% reseñas de jugadores."
          }
          ariaLabel={isEn ? "About 1CC difficulty" : "Sobre dificultad 1CC"}
        />
      )}
    </span>
  );
}
