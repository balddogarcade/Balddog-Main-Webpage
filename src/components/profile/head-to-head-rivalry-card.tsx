"use client";

import * as React from "react";
import Link from "next/link";
import { Swords } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import type { HeadToHeadSummary } from "@/lib/rivalry-utils";

export interface HeadToHeadRivalryCardProps {
  rivalUsername: string;
  summary: HeadToHeadSummary;
  locale?: Locale;
}

export function HeadToHeadRivalryCard({
  rivalUsername,
  summary,
  locale = "es",
}: HeadToHeadRivalryCardProps) {
  const isEn = locale === "en";
  const numLocale = isEn ? "en-US" : "es-ES";

  if (summary.commonGamesCount === 0) return null;

  const myPct = Math.round((summary.myWins / summary.commonGamesCount) * 100);
  const theirPct = Math.round((summary.theirWins / summary.commonGamesCount) * 100);

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <div className="px-4 py-2.5 border-b border-charcoal bg-obsidian/70 flex items-center justify-between gap-2">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-pure-white flex items-center gap-1.5">
          <Swords className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
          {isEn ? "Head-to-Head 1CC" : "Cara a Cara 1CC"}
        </h3>
        <span className="font-mono text-[10px] text-muted-gray tabular-nums">
          {summary.commonGamesCount} {isEn ? "common" : "en común"}
        </span>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between font-mono text-xs tabular-nums">
          <span className="text-emerald-400 font-bold">
            {isEn ? "YOU" : "TÚ"} {summary.myWins}
          </span>
          {summary.ties > 0 && (
            <span className="text-[10px] text-muted-gray">
              {summary.ties} {isEn ? "tie" : "emp."}
            </span>
          )}
          <span className="text-arcade-magenta font-bold">
            {summary.theirWins} @{rivalUsername}
          </span>
        </div>

        <div className="flex h-2 w-full bg-pure-black overflow-hidden border border-charcoal">
          {myPct > 0 && (
            <div className="bg-emerald-400 h-full" style={{ width: `${myPct}%` }} />
          )}
          {theirPct > 0 && (
            <div className="bg-arcade-magenta h-full ml-auto" style={{ width: `${theirPct}%` }} />
          )}
        </div>

        <div className="space-y-1.5">
          {summary.matchups.slice(0, 5).map((m) => (
            <div
              key={m.game_slug}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-obsidian border border-charcoal text-[11px] font-mono"
            >
              <Link
                href={localizePath(`/games/${encodeURIComponent(m.game_slug)}`, locale)}
                className="text-pure-white hover:text-arcade-amber truncate min-w-0 flex-1"
              >
                {m.game_title}
              </Link>
              <span className="tabular-nums shrink-0 flex items-center gap-1.5">
                <span className={m.winner === "me" ? "text-emerald-400 font-bold" : "text-muted-gray"}>
                  {m.my_score.toLocaleString(numLocale)}
                </span>
                <span className="text-steel">vs</span>
                <span className={m.winner === "them" ? "text-arcade-magenta font-bold" : "text-muted-gray"}>
                  {m.their_score.toLocaleString(numLocale)}
                </span>
              </span>
            </div>
          ))}
        </div>

        <div className="pt-1 flex justify-end">
          <Link
            href={localizePath(
              summary.biggestGap
                ? `/games/bounties?game=${encodeURIComponent(summary.biggestGap.game_slug)}`
                : "/games/bounties",
              locale
            )}
            className="px-2.5 py-1 bg-obsidian border border-arcade-amber/50 hover:border-arcade-amber font-mono text-[10px] font-bold uppercase text-arcade-amber rounded-none"
          >
            {isEn ? "Challenge with Bounty" : "Retar con Bounty"} →
          </Link>
        </div>
      </div>
    </section>
  );
}
