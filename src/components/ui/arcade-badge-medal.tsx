"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import { ensureGameIconsRegistered, type RegisteredGameIconName } from "@/lib/game-icons-registry";
import type { ArcadeBadge } from "@/lib/arcade-profile";
import { cn } from "@/lib/utils";

export interface ArcadeBadgeMedalProps {
  badge: ArcadeBadge;
  size?: "sm" | "md" | "lg";
  orientation?: "horizontal" | "vertical";
  showLabel?: boolean;
  className?: string;
}

function getBadgeIconName(badgeId: string): RegisteredGameIconName {
  switch (badgeId) {
    case "king":
      return "crown";
    case "podium":
      return "podium-winner";
    case "1cc_master":
      return "trophy-cup";
    case "verified_replay":
      return "checked-shield";
    case "veteran":
      return "hourglass";
    case "netplay":
      return "radio-tower";
    case "streak":
      return "flame";
    case "gotw_gold":
      return "laurel-crown";
    case "gotw_silver":
      return "podium-second";
    case "gotw_bronze":
      return "podium-third";
    case "gotw_participant":
      return "laurels";
    case "bounty_hunter":
      return "bullseye";
    default:
      return "star-medal";
  }
}

function getBadgeTone(badge: ArcadeBadge): {
  icon: string;
  frame: string;
  tierText: string;
} {
  const tier = badge.tier?.toUpperCase();
  if (tier === "ORO") {
    return {
      icon: "text-arcade-amber",
      frame: "border-arcade-amber/60 bg-arcade-amber/10",
      tierText: "text-arcade-amber",
    };
  }
  if (tier === "PLATA") {
    return {
      icon: "text-silver-gray",
      frame: "border-silver-gray/50 bg-silver-gray/10",
      tierText: "text-silver-gray",
    };
  }
  if (tier === "BRONCE") {
    return {
      icon: "text-[#CD7F32]",
      frame: "border-[#CD7F32]/60 bg-[#CD7F32]/10",
      tierText: "text-[#CD7F32]",
    };
  }
  if (badge.id === "verified_replay") {
    return {
      icon: "text-arcade-magenta",
      frame: "border-arcade-magenta/50 bg-arcade-magenta/10",
      tierText: "text-arcade-magenta",
    };
  }
  if (badge.id === "king") {
    return {
      icon: "text-arcade-amber",
      frame: "border-arcade-amber/50 bg-arcade-amber/10",
      tierText: "text-arcade-amber",
    };
  }
  return {
    icon: "text-pure-white",
    frame: "border-steel bg-graphite",
    tierText: "text-muted-gray",
  };
}

const SIZE_MAP = {
  sm: { box: "h-7 w-7", icon: 16 },
  md: { box: "h-9 w-9", icon: 20 },
  lg: { box: "h-12 w-12", icon: 28 },
};

export function ArcadeBadgeMedal({
  badge,
  size = "md",
  orientation = "horizontal",
  showLabel = true,
  className,
}: ArcadeBadgeMedalProps) {
  ensureGameIconsRegistered();
  const iconName = getBadgeIconName(badge.id);
  const tone = getBadgeTone(badge);
  const dim = SIZE_MAP[size];
  const isVertical = orientation === "vertical";
  const tooltip = badge.tier
    ? `${badge.title} · ${badge.tier} (${badge.subtitle})`
    : `${badge.title} (${badge.subtitle})`;

  return (
    <div
      title={tooltip}
      className={cn(
        "rounded-none",
        isVertical
          ? "flex flex-col items-center text-center gap-2 min-w-0"
          : "flex items-center gap-2.5 min-w-0",
        !showLabel && "inline-flex",
        className
      )}
    >
      <div
        className={cn(
          "shrink-0 border flex items-center justify-center rounded-none",
          dim.box,
          tone.frame
        )}
      >
        <Icon
          icon={`game-icons:${iconName}`}
          width={dim.icon}
          height={dim.icon}
          className={tone.icon}
          aria-hidden="true"
        />
      </div>

      {showLabel && (
        <div className={cn("min-w-0", isVertical ? "w-full space-y-0.5" : "flex-1")}>
          <div
            className={cn(
              "flex items-center gap-1.5 min-w-0",
              isVertical ? "justify-center" : "justify-between"
            )}
          >
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-pure-white truncate">
              {badge.title}
            </span>
          </div>
          <div
            className={cn(
              "flex items-center gap-1.5 font-mono text-[10px] text-muted-gray tabular-nums",
              isVertical && "justify-center"
            )}
          >
            <span>{badge.subtitle}</span>
            {badge.tier && (
              <>
                <span className="text-charcoal">·</span>
                <span className={cn("font-bold uppercase text-[9px]", tone.tierText)}>
                  {badge.tier}
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
