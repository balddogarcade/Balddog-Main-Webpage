import * as React from "react";
import { getMechaAvatarUrl, getMechaTier } from "@/lib/clans";
import { cn } from "@/lib/utils";

export interface MechaAvatarProps {
  seed: string;
  accumulatedPower?: number;
  size?: number;
  alt?: string;
  showTierBadge?: boolean;
  className?: string;
}

const TIER_BORDER: Record<string, string> = {
  "MK-I": "border-steel",
  "MK-II": "border-arcade-cyan/70",
  "MK-III": "border-arcade-amber/80",
  "MK-IV": "border-arcade-magenta/80",
  "MK-V": "border-arcade-amber shadow-[0_0_16px_rgba(255,138,0,0.35)]",
};

/**
 * Renders a Clan's Voxel-Bot Mecha mascot using DiceBear 11.x voxel-bot.
 */
export function MechaAvatar({
  seed,
  accumulatedPower = 0,
  size = 64,
  alt = "Clan Mecha mascot",
  showTierBadge = false,
  className,
}: MechaAvatarProps) {
  const tier = getMechaTier(accumulatedPower);
  const url = getMechaAvatarUrl(seed, size * 2);

  return (
    <div className={cn("inline-flex flex-col items-center gap-1.5", className)}>
      <div
        className={cn(
          "relative shrink-0 flex items-center justify-center bg-obsidian border p-1.5 rounded-none overflow-hidden select-none",
          TIER_BORDER[tier.code] ?? "border-steel"
        )}
        style={{ width: size + 12, height: size + 12 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={alt}
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
          draggable={false}
        />
      </div>
      {showTierBadge && (
        <span className="px-2 py-0.5 bg-carbon border border-charcoal font-mono text-[10px] font-bold uppercase tracking-wider text-arcade-cyan">
          {tier.code} · {tier.name}
        </span>
      )}
    </div>
  );
}
