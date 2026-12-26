"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, Award, Coins, Gamepad2, Radio, Shield, Users } from "lucide-react";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import type { LivePresencePayload } from "@/lib/presence";
import { cn } from "@/lib/utils";

export interface ArcadePulseBentoProps {
  locale?: Locale;
  showHeaderLink?: boolean;
  liveCount?: number;
  livePlayers?: LivePresencePayload[];
  recent1cc?: Array<{ id: string; title: string; username: string; score: string; href: string }>;
  hotBounties?: Array<{ id: string; title: string; potAp: number; href: string }>;
  recentMedals?: Array<{ id: string; label: string; username: string }>;
  newGames?: Array<{ slug: string; title: string; system: string }>;
  newPlayers?: Array<{ username: string; tag?: string }>;
  scope?: "global" | "following" | "clan";
  onScopeChange?: (scope: "global" | "following" | "clan") => void;
}

export function ArcadePulseBento({
  locale = "es",
  showHeaderLink = true,
  liveCount = 0,
  livePlayers = [],
  recent1cc = [],
  hotBounties = [],
  recentMedals = [],
  newGames = [],
  newPlayers = [],
  scope: controlledScope,
  onScopeChange,
}: ArcadePulseBentoProps) {
  const t = getExpansionDictionary(locale).pulse;
  const [internalScope, setInternalScope] = React.useState<"global" | "following" | "clan">("global");
  const scope = controlledScope ?? internalScope;
  const setScope = (next: "global" | "following" | "clan") => {
    setInternalScope(next);
    onScopeChange?.(next);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-arcade-magenta">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.title}</span>
          </div>
          <p className="text-xs text-muted-gray">{t.subtitle}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex border border-charcoal bg-obsidian p-0.5 gap-0.5">
            {(["global", "following", "clan"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setScope(s)}
                className={cn(
                  "px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider rounded-none cursor-pointer",
                  scope === s
                    ? "bg-arcade-magenta text-pure-white font-bold"
                    : "text-muted-gray hover:text-pure-white"
                )}
              >
                {s === "global" ? t.scopeGlobal : s === "following" ? t.scopeFollowing : t.scopeClan}
              </button>
            ))}
          </div>
          {showHeaderLink && (
            <Link
              href={localizePath("/pulse", locale)}
              className="font-mono text-[11px] text-arcade-cyan hover:text-pure-white"
            >
              {t.viewFullPulse} →
            </Link>
          )}
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-3">
        {/* Live 1P / 1CC */}
        <div className="md:col-span-2 lg:col-span-4 bg-carbon border border-charcoal p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono uppercase">
            <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
              <Radio className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
              {t.liveNow}
            </span>
            <span className="text-pure-white tabular-nums">
              {livePlayers.length > 0 ? livePlayers.length : liveCount}
            </span>
          </div>
          {livePlayers.length === 0 ? (
            <p className="text-[11px] text-muted-gray">
              {locale === "en"
                ? "Active 1P & 1CC players respecting privacy settings."
                : "Jugadores 1P y 1CC activos respetando su privacidad."}
            </p>
          ) : (
            <div className="space-y-1.5">
              {livePlayers.slice(0, 4).map((p) => (
                <Link
                  key={p.user_id}
                  href={localizePath(`/games/${encodeURIComponent(p.game_slug)}`, locale)}
                  className="flex items-center justify-between gap-2 text-xs px-2 py-1 bg-obsidian border border-charcoal hover:border-emerald-500/50 transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0 animate-pulse" aria-hidden="true" />
                    <span className="text-pure-white font-mono truncate">@{p.username}</span>
                  </span>
                  <span className="font-mono text-[10px] text-muted-gray truncate max-w-[120px]">
                    {p.game_title} · {p.mode === "1cc" ? "1CC" : "FREE"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Latest Verified 1CC */}
        <div className="md:col-span-4 lg:col-span-8 bg-carbon border border-charcoal p-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-amber font-bold">
            <Award className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.latest1cc}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recent1cc.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              recent1cc.slice(0, 4).map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center justify-between gap-2 px-3 py-2 bg-obsidian border border-charcoal hover:border-steel text-xs rounded-none"
                >
                  <span className="truncate text-pure-white font-semibold">{item.title}</span>
                  <span className="font-mono text-[11px] text-arcade-amber shrink-0 tabular-nums">
                    {item.score}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Hot Bounties */}
        <div className="md:col-span-3 lg:col-span-4 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-magenta font-bold">
            <Coins className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.hotBounties}</span>
          </div>
          <div className="space-y-1.5">
            {hotBounties.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              hotBounties.slice(0, 3).map((b) => (
                <Link
                  key={b.id}
                  href={b.href}
                  className="flex items-center justify-between gap-2 text-xs text-silver-gray hover:text-pure-white"
                >
                  <span className="truncate">{b.title}</span>
                  <span className="font-mono text-[11px] text-arcade-amber shrink-0">
                    {b.potAp} AP
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Medals */}
        <div className="md:col-span-3 lg:col-span-4 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-cyan font-bold">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.recentMedals}</span>
          </div>
          <div className="space-y-1.5">
            {recentMedals.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              recentMedals.slice(0, 3).map((m) => (
                <div key={m.id} className="flex items-center justify-between text-xs">
                  <span className="text-pure-white truncate">{m.label}</span>
                  <span className="font-mono text-[11px] text-muted-gray">@{m.username}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* New Games */}
        <div className="md:col-span-3 lg:col-span-4 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-pure-white font-bold">
            <Gamepad2 className="h-3.5 w-3.5 text-arcade-cyan" aria-hidden="true" />
            <span>{t.newGames}</span>
          </div>
          <div className="space-y-1.5">
            {newGames.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              newGames.slice(0, 3).map((g) => (
                <Link
                  key={g.slug}
                  href={localizePath(`/games/${g.slug}`, locale)}
                  className="flex items-center justify-between gap-2 text-xs text-silver-gray hover:text-pure-white"
                >
                  <span className="truncate">{g.title}</span>
                  <span className="font-mono text-[10px] text-muted-gray">{g.system}</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* New Players & Clans */}
        {newPlayers.length > 0 && (
          <div className="md:col-span-6 lg:col-span-12 bg-carbon border border-charcoal p-3.5 flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-muted-gray">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              {t.newPlayers}:
            </span>
            <div className="flex flex-wrap gap-2">
              {newPlayers.slice(0, 6).map((p) => (
                <Link
                  key={p.username}
                  href={localizePath(`/u/${encodeURIComponent(p.username)}`, locale)}
                  className="px-2 py-0.5 bg-obsidian border border-charcoal hover:border-steel font-mono text-[11px] text-silver-gray hover:text-pure-white"
                >
                  {p.tag ? `[${p.tag}] ` : ""}@{p.username}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
