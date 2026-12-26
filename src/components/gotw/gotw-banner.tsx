"use client";

import * as React from "react";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { Clock, Trophy, Vote } from "lucide-react";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { formatGotwCountdown } from "@/lib/gotw";
import { localizePath } from "@/i18n/routing";
import type { Locale } from "@/i18n/config";

export interface GotwBannerProps {
  isoWeek: string;
  gameSlug: string;
  gameTitle: string;
  leaderUsername?: string | null;
  endsAtIso: string;
  locale?: Locale;
}

export function GotwBanner({
  isoWeek,
  gameSlug,
  gameTitle,
  leaderUsername,
  endsAtIso,
  locale = "es",
}: GotwBannerProps) {
  ensureGameIconsRegistered();
  const isEn = locale === "en";
  const countdown = formatGotwCountdown(endsAtIso);

  return (
    <section className="bg-carbon border border-arcade-amber/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-none">
      <div className="flex items-start gap-3.5 min-w-0">
        <div className="h-11 w-11 shrink-0 bg-arcade-amber/10 border border-arcade-amber/50 flex items-center justify-center text-arcade-amber">
          <Icon icon="game-icons:laurel-crown" width={24} height={24} aria-hidden="true" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-arcade-amber">
            <span>{isEn ? "Game of the Week" : "Juego de la Semana"} · {isoWeek}</span>
            <InfoTooltip
              title={isEn ? "Self-managing GOTW" : "GOTW Autogestionado"}
              content={
                isEn
                  ? "Every Monday 00:00 UTC the Top 3 win medals and AP (300/175/100) + 25 AP participation bonus."
                  : "Cada lunes 00:00 UTC el Top 3 gana medallas y AP (300/175/100) + 25 AP por participar."
              }
            />
          </div>
          <h3 className="font-display text-lg font-bold text-pure-white truncate">
            {gameTitle}
          </h3>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-gray">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {countdown}
            </span>
            {leaderUsername && (
              <span className="inline-flex items-center gap-1 text-silver-gray">
                <Trophy className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
                @{leaderUsername}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Link
          href={localizePath(`/games/${gameSlug}`, locale)}
          className="px-3.5 py-2 bg-arcade-amber text-pure-black font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 rounded-none"
        >
          {isEn ? "Play 1CC" : "Jugar 1CC"}
        </Link>
        <Link
          href={localizePath("/rankings?tab=gotw", locale)}
          className="inline-flex items-center gap-1.5 px-3 py-2 bg-obsidian border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white font-mono text-xs rounded-none"
        >
          <Vote className="h-3.5 w-3.5" aria-hidden="true" />
          {isEn ? "Vote" : "Votar"}
        </Link>
      </div>
    </section>
  );
}
