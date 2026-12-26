"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  BookOpen,
  Crown,
  Infinity as InfinityIcon,
  Server,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";
import { TrackedLink } from "@/components/tracked-link";
import { DONATION_NETWORKS } from "@/lib/donations/networks";

const CryptoNetworkIcon = dynamic(
  () =>
    import("@/components/donations/crypto-icon").then(
      (m) => m.CryptoNetworkIcon
    ),
  { ssr: false }
);
import { getArcadeRank } from "@/lib/arcade-profile";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

const RANK_TIERS = [0, 150, 450, 900, 1500, 2000].map((pts) =>
  getArcadeRank(pts)
);

export function Philosophy() {
  const { locale, t } = useTranslation();

  const supporterHighlights = [
    {
      icon: Server,
      iconColor: "text-arcade-cyan",
      title: t.home.philosophy.highlightServerTitle,
      description: t.home.philosophy.highlightServerDesc,
    },
    {
      icon: Crown,
      iconColor: "text-arcade-amber",
      title: t.home.philosophy.highlightCrownTitle,
      description: t.home.philosophy.highlightCrownDesc,
    },
    {
      icon: ShieldCheck,
      iconColor: "text-emerald-400",
      title: t.home.philosophy.highlightFairTitle,
      description: t.home.philosophy.highlightFairDesc,
    },
    {
      icon: InfinityIcon,
      iconColor: "text-arcade-magenta",
      title: t.home.philosophy.highlightFlexTitle,
      description: t.home.philosophy.highlightFlexDesc,
    },
  ];
  return (
    <section
      id="philosophy"
      className="relative overflow-hidden border-b border-charcoal/60 bg-obsidian py-20 lg:py-28"
    >
      {/* Full-bleed Supporter artwork with minimal Hero-style shading */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0"
      >
        <Image
          src="/images/suscripcion_web_bg.webp"
          alt=""
          fill
          unoptimized
          sizes="100vw"
          className="object-cover object-right lg:object-center"
        />
        {/* Light mobile scrim for text legibility */}
        <div className="absolute inset-0 bg-obsidian/35 lg:bg-transparent" />
        {/* Left-only gradient behind copy (zero overlay on right 40%) */}
        <div className="absolute inset-y-0 left-0 w-full lg:w-3/5 bg-gradient-to-r from-obsidian/75 via-obsidian/35 to-transparent" />
        {/* Top and bottom edge fades */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-obsidian/70 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-obsidian/85 to-transparent" />
      </div>

      <div className="relative z-10 mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          {/* Left Column Only: Supporter Pitch, Benefits, Fair Play & CTAs */}
          <div className="lg:col-span-7 flex flex-col items-start space-y-6 text-left">
            <Badge
              variant="mono"
              className="border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber px-3 py-1 backdrop-blur-sm"
            >
              <Crown className="h-3 w-3 mr-1.5" />
              <span>{t.home.philosophy.badge}</span>
            </Badge>

            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-pure-white leading-tight">
              {t.home.philosophy.heading}
            </h2>

            <p className="font-sans text-base sm:text-lg text-silver-gray leading-relaxed max-w-2xl">
              <strong className="text-pure-white">{t.common.brandName}</strong>{" "}
              {t.home.philosophy.descriptionLead}{" "}
              <strong className="text-arcade-amber">
                {t.home.philosophy.descriptionMid}
              </strong>
              {t.home.philosophy.descriptionEnd}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full pt-1">
              {supporterHighlights.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="p-4 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <Icon className={`h-4 w-4 ${item.iconColor}`} />
                      <span className="font-display text-sm font-bold text-pure-white">
                        {item.title}
                      </span>
                    </div>
                    <p className="text-xs text-silver-gray leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {DONATION_NETWORKS.map((net) => (
                <span
                  key={net.id}
                  title={net.name}
                  className="inline-flex items-center justify-center h-8 w-8 bg-obsidian/80 border border-charcoal"
                >
                  <CryptoNetworkIcon iconKey={net.iconKey} size={18} />
                </span>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto pt-2">
              <TrackedLink
                href={localizePath("/profile?tab=supporter", locale)}
                source="supporter_section_cta"
                label={t.home.philosophy.ctaSupporter}
              >
                <Button
                  variant="default"
                  size="lg"
                  className="gap-3 w-full sm:w-auto h-14 px-8 text-base font-display font-bold uppercase tracking-wider bg-arcade-amber text-pure-black hover:bg-amber-400"
                >
                  <Crown className="h-5 w-5" />
                  <span>{t.home.philosophy.ctaSupporter}</span>
                </Button>
              </TrackedLink>

              <TrackedLink
                href={localizePath("/wiki/rol-supporter", locale)}
                source="supporter_section_cta"
                label={t.home.philosophy.ctaWiki}
              >
                <Button
                  variant="secondary"
                  size="lg"
                  className="gap-3 w-full sm:w-auto h-14 px-7 text-base"
                >
                  <BookOpen className="h-5 w-5" />
                  <span>{t.home.philosophy.ctaWiki}</span>
                </Button>
              </TrackedLink>
            </div>

            {/* Preserved: Global Ranking Tiers (inside left column) */}
            <div className="w-full pt-8 mt-4 border-t border-charcoal/70 space-y-3">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-arcade-amber" />
                <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                  {t.home.philosophy.rankingTiersTitle}
                </h3>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {RANK_TIERS.map((rank) => (
                  <div
                    key={rank.title}
                    className="p-3 rounded-none border border-charcoal bg-obsidian/75 backdrop-blur-sm flex items-center gap-2.5"
                  >
                    <ArcadeRankIcon rank={rank} size={22} />
                    <div className="min-w-0">
                      <span className="font-display text-xs font-bold text-pure-white block truncate">
                        {rank.title}
                      </span>
                      <span className="font-mono text-[11px] text-muted-gray">
                        {rank.minPoints.toLocaleString(locale === "en" ? "en-US" : "es-ES")}+ PTS
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
