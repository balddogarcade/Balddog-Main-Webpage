"use client";

import * as React from "react";
import { Icon } from "@iconify/react";
import { ensureGameIconsRegistered } from "@/lib/game-icons-registry";
import { getArcadeRank, type ArcadeRank } from "@/lib/arcade-profile";
import { cn } from "@/lib/utils";

export interface ArcadeRankIconProps {
  rank?: ArcadeRank;
  globalPoints?: number;
  size?: number;
  className?: string;
  title?: string;
}

export function ArcadeRankIcon({
  rank,
  globalPoints,
  size = 16,
  className,
  title,
}: ArcadeRankIconProps) {
  ensureGameIconsRegistered();
  const resolved = rank ?? getArcadeRank(globalPoints ?? 0);
  const label = title ?? `Nivel ${resolved.title}`;

  return (
    <span
      title={label}
      aria-label={label}
      className={cn("inline-flex items-center justify-center shrink-0", resolved.accentClass, className)}
    >
      <Icon
        icon={`game-icons:${resolved.iconName}`}
        width={size}
        height={size}
        aria-hidden="true"
      />
    </span>
  );
}
