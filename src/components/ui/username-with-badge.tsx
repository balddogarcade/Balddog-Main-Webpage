import React from "react";
import { getArcadeRank } from "@/lib/arcade-profile";

interface UsernameWithBadgeProps {
  username: string;
  isSupporter?: boolean | null;
  globalPoints?: number | null;
  className?: string;
}

export function UsernameWithBadge({
  username,
  isSupporter,
  globalPoints,
  className = "",
}: UsernameWithBadgeProps) {
  const rank =
    globalPoints !== undefined && globalPoints !== null
      ? getArcadeRank(globalPoints)
      : null;

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{username}</span>
      {isSupporter ? (
        <span
          title="Supporter de bald.dog"
          aria-label="Supporter"
          className="inline-block leading-none"
        >
          👑
        </span>
      ) : null}
      {rank ? (
        <span
          title={`Nivel ${rank.title}`}
          aria-label={`Nivel ${rank.title}`}
          className="inline-block leading-none"
        >
          {rank.emoji}
        </span>
      ) : null}
    </span>
  );
}
