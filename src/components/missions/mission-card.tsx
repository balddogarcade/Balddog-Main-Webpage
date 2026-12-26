"use client";

import * as React from "react";
import { CheckCircle2, Coins, Share2, Gamepad2, MessageSquare } from "lucide-react";
import type { MissionTemplate } from "@/lib/missions";
import { cn } from "@/lib/utils";

export function MissionCard({
  mission,
  progress = 0,
  claimed = false,
  locale = "es",
  onClaim,
}: {
  mission: MissionTemplate;
  progress?: number;
  claimed?: boolean;
  locale?: "es" | "en";
  onClaim?: () => void;
}) {
  const isEn = locale === "en";
  const safeProgress = Math.min(mission.target, Math.max(0, progress));
  const isComplete = safeProgress >= mission.target;
  const pct = Math.round((safeProgress / Math.max(1, mission.target)) * 100);

  const Icon =
    mission.category === "viral"
      ? Share2
      : mission.category === "community"
        ? MessageSquare
        : Gamepad2;

  return (
    <div
      className={cn(
        "bg-carbon border p-4 space-y-3 rounded-none transition-colors",
        claimed
          ? "border-emerald-500/40 opacity-75"
          : isComplete
            ? "border-arcade-amber/60"
            : "border-charcoal hover:border-steel"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="h-8 w-8 shrink-0 bg-obsidian border border-charcoal flex items-center justify-center text-arcade-cyan">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h4 className="font-display text-sm font-bold text-pure-white leading-snug">
              {isEn ? mission.titleEn : mission.titleEs}
            </h4>
            <p className="text-xs text-silver-gray mt-0.5 leading-relaxed">
              {isEn ? mission.descriptionEn : mission.descriptionEs}
            </p>
          </div>
        </div>
        <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 bg-obsidian border border-arcade-amber/40 text-arcade-amber font-mono text-[11px] font-bold">
          <Coins className="h-3 w-3" aria-hidden="true" />+{mission.rewardAp} AP
        </span>
      </div>

      <div className="space-y-1.5">
        <div className="h-1.5 w-full bg-obsidian border border-charcoal overflow-hidden">
          <div
            className={cn(
              "h-full transition-all",
              claimed
                ? "bg-emerald-400"
                : isComplete
                  ? "bg-arcade-amber"
                  : "bg-arcade-magenta"
            )}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="text-muted-gray tabular-nums">
            {safeProgress}/{mission.target}
          </span>
          {claimed ? (
            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold uppercase">
              <CheckCircle2 className="h-3 w-3" />
              {isEn ? "Claimed" : "Reclamada"}
            </span>
          ) : isComplete && onClaim ? (
            <button
              type="button"
              onClick={onClaim}
              className="px-2.5 py-0.5 bg-arcade-amber text-pure-black font-bold uppercase hover:opacity-90 rounded-none cursor-pointer"
            >
              {isEn ? "Claim" : "Reclamar"}
            </button>
          ) : (
            <span className="text-muted-gray uppercase">{mission.cadence}</span>
          )}
        </div>
      </div>
    </div>
  );
}
