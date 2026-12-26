"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { trackNavigation } from "@/lib/analytics";
import { getArcadeRank } from "@/lib/arcade-profile";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface UsernameWithBadgeProps {
  username: string;
  clanTag?: string | null;
  isSupporter?: boolean | null;
  globalPoints?: number | null;
  interactiveCrown?: boolean;
  className?: string;
}

export function UsernameWithBadge({
  username,
  clanTag,
  isSupporter,
  globalPoints,
  interactiveCrown = true,
  className = "",
}: UsernameWithBadgeProps) {
  const { locale, t } = useTranslation();
  const router = useRouter();
  const supporterWikiHref = localizePath("/wiki/rol-supporter", locale);
  const rank =
    globalPoints !== undefined && globalPoints !== null
      ? getArcadeRank(globalPoints)
      : null;

  const navigateToSupporterWiki = (
    e: React.MouseEvent | React.KeyboardEvent
  ) => {
    e.preventDefault();
    e.stopPropagation();
    trackNavigation(supporterWikiHref, "supporter_crown", username);
    router.push(supporterWikiHref);
  };

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {clanTag ? (
        <span className="font-mono text-[10px] font-bold text-arcade-cyan">
          [{clanTag.toUpperCase()}]
        </span>
      ) : null}
      <span>{username}</span>
      {isSupporter ? (
        interactiveCrown ? (
          <span
            role="link"
            tabIndex={0}
            title={t.social.supporterTooltip}
            aria-label={t.social.supporterTooltip}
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
            title={t.social.supporterTooltip}
            aria-label="Supporter"
            className="inline-block leading-none"
          >
            👑
          </span>
        )
      ) : null}
      {rank ? (
        <ArcadeRankIcon rank={rank} size={15} />
      ) : null}
    </span>
  );
}
