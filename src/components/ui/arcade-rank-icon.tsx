"use client";

import * as React from "react";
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
  const resolved = rank ?? getArcadeRank(globalPoints ?? 0);
  const label = title ?? `Nivel ${resolved.title}`;

  return (
    <span
      title={label}
      aria-label={label}
      role="img"
      style={{ fontSize: `${size}px` }}
      className={cn(
        "inline-flex items-center justify-center shrink-0 leading-none select-none",
        className
      )}
    >
      {resolved.emoji}
    </span>
  );
}
