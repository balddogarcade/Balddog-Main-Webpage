"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { trackNavigation } from "@/lib/analytics";
import { getArcadeRank } from "@/lib/arcade-profile";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface UsernameWithBadgeProps {
  username: string;
  isSupporter?: boolean | null;
  globalPoints?: number | null;
  interactiveCrown?: boolean;
  className?: string;
}

export function UsernameWithBadge({
  username,
  isSupporter,
  globalPoints,
  interactiveCrown = true,
  className = "",
}: UsernameWithBadgeProps) {
  const { locale, t } = useTranslation();
  const router = useRouter();
  const supporterWikiHref = localizePath("/wiki?article=supporter", locale);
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
