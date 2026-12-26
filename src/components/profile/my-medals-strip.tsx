"use client";

import * as React from "react";
import Link from "next/link";
import { Award, ExternalLink } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";

export interface MyMedalSummaryItem {
  id: string;
  label: string;
  tone?: "amber" | "cyan" | "magenta" | "emerald";
}

export function MyMedalsStrip({
  username,
  medals,
  locale = "es",
}: {
  username?: string | null;
  medals: MyMedalSummaryItem[];
  locale?: Locale;
}) {
  const isEn = locale === "en";
  if (medals.length === 0 && !username) return null;

  const toneClass = (tone?: MyMedalSummaryItem["tone"]) => {
    switch (tone) {
      case "amber":
        return "border-arcade-amber/50 bg-arcade-amber/10 text-arcade-amber";
      case "cyan":
        return "border-arcade-cyan/50 bg-arcade-cyan/10 text-arcade-cyan";
      case "magenta":
        return "border-arcade-magenta/50 bg-arcade-magenta/10 text-arcade-magenta";
      case "emerald":
        return "border-emerald-500/50 bg-emerald-500/10 text-emerald-400";
      default:
        return "border-charcoal bg-obsidian text-silver-gray";
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
        <Award className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
        {isEn ? "Medals" : "Medallas"} ({medals.length})
      </span>
      {medals.slice(0, 4).map((m) => (
        <span
          key={m.id}
          className={`px-2 py-0.5 border font-mono text-[10px] font-bold uppercase ${toneClass(m.tone)}`}
        >
          {m.label}
        </span>
      ))}
      {username && (
        <Link
          href={localizePath(`/u/${encodeURIComponent(username)}`, locale)}
          className="inline-flex items-center gap-1 font-mono text-[10px] text-arcade-cyan hover:text-pure-white"
        >
          {isEn ? "Public profile" : "Perfil público"}
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
