"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { trackNavigation } from "@/lib/analytics";
import { getArcadeRank } from "@/lib/arcade-profile";

interface UsernameWithBadgeProps {
  username: string;
  isSupporter?: boolean | null;
  globalPoints?: number | null;
  interactiveCrown?: boolean;
  className?: string;
}

const SUPPORTER_WIKI_HREF = "/wiki?article=supporter";

export function UsernameWithBadge({
  username,
  isSupporter,
  globalPoints,
  interactiveCrown = true,
  className = "",
}: UsernameWithBadgeProps) {
  const router = useRouter();
  const rank =
    globalPoints !== undefined && globalPoints !== null
      ? getArcadeRank(globalPoints)
      : null;

  const navigateToSupporterWiki = (
    e: React.MouseEvent | React.KeyboardEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    trackNavigation(SUPPORTER_WIKI_HREF, "supporter_crown", username);
    router.push(SUPPORTER_WIKI_HREF);
  };

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span>{username}</span>
      {isSupporter ? (
        interactiveCrown ? (
          <span
            role="link"
            tabIndex={0}
            title="Supporter de bald.dog — Ver más en la Wiki"
            aria-label="Supporter de bald.dog, ir a la Wiki"
            onClick={navigateToSupporterWiki}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                navigateToSupporterWiki(e);
              }
            }}
            className="inline-block leading-none cursor-pointer hover:scale-110 transition-transform"
          >
            👑
          </span>
        ) : (
          <span
            title="Supporter de bald.dog"
            aria-label="Supporter"
            className="inline-block leading-none"
          >
            👑
          </span>
        )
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
