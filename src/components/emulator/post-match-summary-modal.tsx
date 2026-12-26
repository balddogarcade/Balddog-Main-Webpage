"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Coins, Copy, Film, RotateCcw, Share2, TrendingUp, Trophy, X } from "lucide-react";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import {
  computePostMatchDelta,
  computeRankClimb,
  type PostMatchSummaryData,
} from "@/lib/post-match-utils";
import { Button } from "@/components/ui/button";

export interface PostMatchSummaryModalProps {
  data: PostMatchSummaryData;
  locale?: Locale;
  onPlayAgain: () => void;
  onShare?: () => void;
  onCopyLink?: () => void;
  onClose: () => void;
}

export function PostMatchSummaryModal({
  data,
  locale = "es",
  onPlayAgain,
  onShare,
  onCopyLink,
  onClose,
}: PostMatchSummaryModalProps) {
  const t = getExpansionDictionary(locale).postMatch;
  const isEn = locale === "en";
  const [copiedLink, setCopiedLink] = React.useState(false);
  const { isNewPb, delta } = computePostMatchDelta(data.finalScore, data.previousBest);
  const rankClimb = computeRankClimb(data.previousRank, data.newRank);
  const numLocale = locale === "en" ? "en-US" : "es-ES";

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-obsidian/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <div className="w-full max-w-md bg-carbon border border-steel shadow-2xl rounded-none overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-charcoal bg-pure-black">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-arcade-magenta">
              {t.title}
            </p>
            <h2 className="font-display text-base font-bold text-pure-white truncate">
              {data.gameTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 text-muted-gray hover:text-pure-white border border-charcoal bg-carbon rounded-none cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-obsidian border border-charcoal p-4 text-center space-y-1">
            {isNewPb && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-wider text-arcade-amber">
                <Trophy className="h-3 w-3" />
                {t.newPersonalBest}
              </span>
            )}
            <div className="font-display text-4xl font-bold text-pure-white tabular-nums">
              {data.finalScore.toLocaleString(numLocale)}
            </div>
            <div className="font-mono text-xs text-muted-gray tabular-nums">
              {delta >= 0 ? "+" : ""}
              {delta.toLocaleString(numLocale)} pts
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="bg-obsidian border border-charcoal p-3 space-y-1">
              <div className="font-mono text-[10px] uppercase text-muted-gray flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-arcade-cyan" />
                {t.rankChangeLabel}
              </div>
              <div className="font-display text-lg font-bold text-pure-white tabular-nums">
                {data.newRank ? `#${data.newRank}` : "—"}
                {rankClimb > 0 && (
                  <span className="text-xs text-emerald-400 ml-1.5">▲{rankClimb}</span>
                )}
              </div>
            </div>

            <div className="bg-obsidian border border-charcoal p-3 space-y-1">
              <div className="font-mono text-[10px] uppercase text-muted-gray flex items-center gap-1">
                <Coins className="h-3 w-3 text-arcade-amber" />
                {t.pointsEarned}
              </div>
              <div className="font-display text-lg font-bold text-arcade-amber tabular-nums">
                +{data.apEarned} AP
              </div>
            </div>
          </div>

          {data.closestRival && (
            <div className="bg-obsidian border border-charcoal px-3.5 py-2.5 flex items-center justify-between text-xs font-mono">
              <span className="text-muted-gray">{t.closestRival}:</span>
              <span className="text-pure-white font-semibold">
                @{data.closestRival.username} (+
                {(data.closestRival.score - data.finalScore).toLocaleString(numLocale)})
              </span>
            </div>
          )}

          <div className="space-y-2 pt-1">
            <Button
              type="button"
              onClick={onPlayAgain}
              className="w-full justify-center gap-2 bg-arcade-magenta hover:bg-arcade-magenta/90 text-pure-white font-display font-bold uppercase tracking-wider rounded-none"
            >
              <RotateCcw className="h-4 w-4" />
              {t.playAgain}
            </Button>

            <div className="grid grid-cols-2 gap-2">
              {onShare && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={onShare}
                  className="justify-center gap-1.5 text-xs font-mono rounded-none"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  {t.shareCard}
                </Button>
              )}
              {onCopyLink && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onCopyLink();
                    setCopiedLink(true);
                    window.setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="justify-center gap-1.5 text-xs font-mono rounded-none"
                >
                  {copiedLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedLink
                    ? isEn ? "Copied!" : "¡Copiado!"
                    : isEn ? "Copy link" : "Copiar enlace"}
                </Button>
              )}
              {data.topReplayId && (
                <Link
                  href={localizePath(`/replays/${encodeURIComponent(data.topReplayId)}`, locale)}
                  onClick={onClose}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 border border-charcoal bg-obsidian hover:border-steel px-3 py-2 text-xs font-mono text-silver-gray hover:text-pure-white rounded-none transition-colors"
                >
                  <Film className="h-3.5 w-3.5" />
                  {t.watchTopReplay}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
