"use client";

import * as React from "react";
import { Award, Check, Coins, Lock } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import type { Locale } from "@/i18n/config";
import { extractThemeAccentColor } from "@/lib/cosmetics-styles";
import { cn } from "@/lib/utils";

export interface CosmeticItem {
  id: string;
  slot: "avatar_frame" | "profile_title" | "profile_banner" | "profile_theme";
  labelEs: string;
  labelEn: string;
  unlockType: "milestone" | "burn_ap";
  apCost: number;
  cssToken?: string | null;
  unlocked?: boolean;
  equipped?: boolean;
}

export function CosmeticCard({
  item,
  locale = "es",
  onAction,
  onUnequip,
}: {
  item: CosmeticItem;
  locale?: Locale;
  onAction?: () => void;
  onUnequip?: () => void;
}) {
  const isEn = locale === "en";
  const themeSwatch =
    item.slot === "profile_theme" ? extractThemeAccentColor(item.cssToken) : undefined;
  return (
    <div
      className={cn(
        "bg-carbon border p-4 flex flex-col justify-between gap-3 rounded-none",
        item.equipped
          ? "border-arcade-amber"
          : item.unlocked
            ? "border-steel"
            : "border-charcoal"
      )}
      style={themeSwatch ? { borderTopColor: themeSwatch, borderTopWidth: 3 } : undefined}
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
            {themeSwatch && (
              <span
                className="inline-block h-2.5 w-2.5 border border-pure-white/30 shrink-0"
                style={{ backgroundColor: themeSwatch }}
                aria-hidden="true"
              />
            )}
            {item.slot.replace("_", " ")}
          </span>
          <InfoTooltip
            title={isEn ? "Non-Pay-to-Win" : "Sin Pay-to-Win"}
            content={
              item.unlockType === "milestone"
                ? isEn
                  ? "Unlocked free by achieving the linked milestone."
                  : "Se desbloquea gratis al alcanzar el hito correspondiente."
                : isEn
                  ? "Unlocked by burning Arcade Points earned through gameplay."
                  : "Se desbloquea quemando Arcade Points ganados jugando."
            }
          />
        </div>
        <h4 className="font-display text-sm font-bold text-pure-white">
          {isEn ? item.labelEn : item.labelEs}
        </h4>
      </div>

      <div className="flex items-center justify-between gap-2">
        {item.unlockType === "milestone" ? (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-arcade-cyan">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            {isEn ? "Milestone" : "Hito"}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-arcade-amber">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            {item.apCost} AP
          </span>
        )}

        {item.equipped ? (
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-emerald-400 font-mono text-[11px] font-bold uppercase">
              <Check className="h-3.5 w-3.5" />
              {isEn ? "Equipped" : "Equipado"}
            </span>
            {onUnequip && (
              <button
                type="button"
                onClick={onUnequip}
                className="px-2 py-0.5 bg-obsidian border border-charcoal hover:border-arcade-magenta text-muted-gray hover:text-arcade-magenta font-mono text-[10px] uppercase rounded-none cursor-pointer"
              >
                {isEn ? "Remove" : "Quitar"}
              </button>
            )}
          </div>
        ) : item.unlocked ? (
          <button
            type="button"
            onClick={onAction}
            className="px-2.5 py-1 bg-pure-white text-pure-black font-mono text-[11px] font-bold uppercase hover:opacity-90 rounded-none cursor-pointer"
          >
            {isEn ? "Equip" : "Equipar"}
          </button>
        ) : (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-1 px-2.5 py-1 bg-obsidian border border-charcoal hover:border-steel text-silver-gray hover:text-pure-white font-mono text-[11px] uppercase rounded-none cursor-pointer"
          >
            <Lock className="h-3 w-3" />
            {isEn ? "Unlock" : "Desbloquear"}
          </button>
        )}
      </div>
    </div>
  );
}
