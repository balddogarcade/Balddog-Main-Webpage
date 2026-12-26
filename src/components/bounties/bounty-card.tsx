"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import { Clock, Coins, Download, Flame, Plus } from "lucide-react";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { computeBountySettlement } from "@/lib/economy-config";
import { downloadShareCardPng } from "@/lib/share-card-png";
import { trackMissionEvent } from "@/lib/mission-events";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

export interface BountyCardProps {
  gameTitle: string;
  bountyType: "dethrone_rank1" | "target_score";
  targetScore?: number | null;
  totalPotAp: number;
  contributorsCount: number;
  expiresLabel: string;
  status?: "active" | "settled" | "expired";
  winnerUsername?: string | null;
  locale?: Locale;
  onFund?: () => void;
}

export function BountyCard({
  gameTitle,
  bountyType,
  targetScore,
  totalPotAp,
  contributorsCount,
  expiresLabel,
  status = "active",
  winnerUsername,
  locale = "es",
  onFund,
}: BountyCardProps) {
  ensureGameIconsRegistered();
  const isEn = locale === "en";
  const { winnerAp, burnFeeAp } = computeBountySettlement(totalPotAp);
  const numLocale = isEn ? "en-US" : "es-ES";

  return (
    <article
      className={cn(
        "bg-carbon border p-4 space-y-3 rounded-none",
        status === "active"
          ? "border-arcade-magenta/50"
          : status === "settled"
            ? "border-emerald-500/40"
            : "border-charcoal opacity-75"
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 bg-arcade-magenta/10 border border-arcade-magenta/40 flex items-center justify-center text-arcade-magenta">
            <Icon icon="game-icons:bullseye" width={18} height={18} aria-hidden="true" />
          </span>
          <div>
            <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-arcade-magenta">
              {isEn ? "WANTED · BOUNTY" : "SE BUSCA · BOUNTY"}
            </span>
            <h4 className="font-display text-sm font-bold text-pure-white leading-tight">
              {gameTitle}
            </h4>
          </div>
        </div>
        <InfoTooltip
          title={isEn ? "Escrow & 5% burn" : "Escrow y quema del 5%"}
          content={
            isEn
              ? "Winner receives 95% of the pot and 5% is burned deflacionarily. Expired bounties refund 100%."
              : "El ganador recibe el 95% del pozo y el 5% se quema. Si expira sin ganador, se reembolsa el 100%."
          }
        />
      </div>

      <p className="text-xs text-silver-gray">
        {bountyType === "dethrone_rank1"
          ? isEn
            ? "Objective: Dethrone the current #1 verified 1CC record."
            : "Objetivo: Destronar al actual #1 verificado en 1CC."
          : isEn
            ? `Objective: Reach ${Number(targetScore ?? 0).toLocaleString(numLocale)} pts (1CC).`
            : `Objetivo: Alcanzar ${Number(targetScore ?? 0).toLocaleString(numLocale)} pts (1CC).`}
      </p>

      <div className="bg-obsidian border border-charcoal p-3 flex items-center justify-between gap-2">
        <div>
          <span className="block font-mono text-[10px] uppercase text-muted-gray">
            {isEn ? "Total pot" : "Pozo total"}
          </span>
          <span className="font-display text-xl font-bold text-arcade-amber tabular-nums inline-flex items-center gap-1">
            <Coins className="h-4 w-4" aria-hidden="true" />
            {totalPotAp.toLocaleString(numLocale)} AP
          </span>
        </div>
        <div className="text-right font-mono text-[10px] text-muted-gray space-y-0.5 tabular-nums">
          <div className="text-emerald-400">95%: {winnerAp.toLocaleString(numLocale)} AP</div>
          <div className="inline-flex items-center gap-0.5 text-arcade-magenta">
            <Flame className="h-2.5 w-2.5" aria-hidden="true" />
            5%: {burnFeeAp.toLocaleString(numLocale)} AP
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-gray">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {expiresLabel} · {contributorsCount} {isEn ? "backers" : "aportantes"}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              downloadShareCardPng({
                filename: `balddog-bounty-${gameTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`,
                kicker: "WANTED - COMMUNITY BOUNTY",
                title: gameTitle,
                subtitle:
                  bountyType === "dethrone_rank1"
                    ? "Dethrone #1 verified 1CC record"
                    : `Target: ${Number(targetScore ?? 0).toLocaleString("en-US")} pts (1CC)`,
                metric: `${totalPotAp.toLocaleString("en-US")} AP`,
                accentColor: "#FF2A85",
              });
              trackMissionEvent("share_link", { source: "bounty_png_card" });
            }}
            title={isEn ? "Download WANTED PNG card" : "Descargar cartel WANTED PNG"}
            aria-label={isEn ? "Download WANTED PNG card" : "Descargar cartel WANTED PNG"}
            className="inline-flex items-center justify-center p-1.5 bg-obsidian border border-charcoal hover:border-arcade-magenta text-muted-gray hover:text-pure-white rounded-none cursor-pointer"
          >
            <Download className="h-3 w-3" aria-hidden="true" />
          </button>
          {status === "active" && onFund ? (
            <button
              type="button"
              onClick={onFund}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-arcade-magenta text-pure-white font-bold uppercase hover:opacity-90 rounded-none cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {isEn ? "Add AP" : "Aportar"}
            </button>
          ) : winnerUsername ? (
            <span className="text-emerald-400 font-bold">@{winnerUsername}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
