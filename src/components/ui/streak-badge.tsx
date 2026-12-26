"use client";

import * as React from "react";
import { Flame, Shield } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { cn } from "@/lib/utils";

export interface StreakBadgeProps {
  currentWeeks: number;
  freezeTokens?: number;
  isSafeThisWeek?: boolean;
  locale?: "es" | "en";
  showTooltip?: boolean;
  className?: string;
}

export function StreakBadge({
  currentWeeks,
  freezeTokens = 0,
  isSafeThisWeek = false,
  locale = "es",
  showTooltip = true,
  className,
}: StreakBadgeProps) {
  const isEn = locale === "en";
  const label = isEn
    ? `${currentWeeks}w streak`
    : `Racha ${currentWeeks}s`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-xs tabular-nums rounded-none",
        isSafeThisWeek
          ? "bg-arcade-amber/10 border-arcade-amber/50 text-arcade-amber"
          : "bg-carbon border-charcoal text-silver-gray",
        className
      )}
    >
      <Flame
        className={cn(
          "h-3.5 w-3.5",
          isSafeThisWeek ? "text-arcade-amber" : "text-muted-gray"
        )}
        aria-hidden="true"
      />
      <span className="font-bold">{label}</span>
      {freezeTokens > 0 && (
        <span className="inline-flex items-center gap-0.5 text-arcade-cyan ml-1">
          <Shield className="h-3 w-3" aria-hidden="true" />
          {freezeTokens}
        </span>
      )}
      {showTooltip && (
        <InfoTooltip
          title={isEn ? "Weekly Streak" : "Racha Semanal"}
          content={
            isEn
              ? "Play 1 valid session (>= 2 min), set a 1CC score, or complete a mission within the ISO week. Earn 1 free shield every 4 weeks (max 2)."
              : "Juega 1 partida válida (>= 2 min), logra un 1CC o completa una misión en la semana ISO. Ganas 1 escudo gratis cada 4 semanas (máx. 2)."
          }
          ariaLabel={isEn ? "About weekly streak" : "Sobre la racha semanal"}
        />
      )}
    </span>
  );
}
