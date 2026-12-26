"use client";

import * as React from "react";
import Link from "next/link";
import { Activity, Award, Clock, Coins, Download, Gamepad2, Radio, Shield, TrendingUp, Users } from "lucide-react";
import { GameImage } from "@/components/games/game-image";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { ArcadeRankIcon } from "@/components/ui/arcade-rank-icon";
import { getArcadeRank } from "@/lib/arcade-profile";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import type { LivePresencePayload } from "@/lib/presence";
import type {
  PulseDownloadItem,
  PulseHotBountyItem,
  PulseMedalItem,
  PulseNewGameItem,
  PulseNewPlayerItem,
  PulseRecent1ccItem,
  PulseRecentPlayItem,
  PulseRecentRankItem,
} from "@/lib/pulse-utils";
import { cn } from "@/lib/utils";

export interface ArcadePulseBentoProps {
  locale?: Locale;
  showHeaderLink?: boolean;
  liveCount?: number;
  livePlayers?: LivePresencePayload[];
  recent1cc?: PulseRecent1ccItem[];
  hotBounties?: PulseHotBountyItem[];
  recentMedals?: PulseMedalItem[];
  recentRanks?: PulseRecentRankItem[];
  recentPlays?: PulseRecentPlayItem[];
  recentDownloads?: PulseDownloadItem[];
  newGames?: PulseNewGameItem[];
  newPlayers?: PulseNewPlayerItem[];
  scope?: "global" | "following" | "clan";
  onScopeChange?: (scope: "global" | "following" | "clan") => void;
}

function PulseThumb({
  urlIcon,
  coverUrl,
  alt,
}: {
  urlIcon?: string | null;
  coverUrl?: string | null;
  alt: string;
}) {
  if (urlIcon) {
    return (
      <GameImage
        src={urlIcon}
        alt={alt}
        loading="lazy"
        containerClassName="relative h-6 w-6 shrink-0 bg-pure-black border border-charcoal flex items-center justify-center overflow-hidden"
        className="h-5 w-5 object-contain [image-rendering:pixelated]"
        fallbackText=""
      />
    );
  }
  if (coverUrl) {
    return (
      <GameImage
        src={coverUrl}
        alt={alt}
        preferThumb
        loading="lazy"
        containerClassName="relative h-6 w-6 shrink-0 bg-pure-black border border-charcoal overflow-hidden"
        className="h-full w-full object-cover"
        fallbackText=""
      />
    );
  }
  return (
    <span className="h-6 w-6 shrink-0 bg-pure-black border border-charcoal flex items-center justify-center text-muted-gray">
      <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
    </span>
  );
}

export function ArcadePulseBento({
  locale = "es",
  showHeaderLink = true,
  liveCount = 0,
  livePlayers = [],
  recent1cc = [],
  hotBounties = [],
  recentMedals = [],
  recentRanks = [],
  recentPlays = [],
  recentDownloads = [],
  newGames = [],
  newPlayers = [],
  scope: controlledScope,
  onScopeChange,
}: ArcadePulseBentoProps) {
  const isEn = locale === "en";
  const numLocale = isEn ? "en-US" : "es-ES";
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
              {isEn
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
                  className="flex items-center justify-between gap-2 px-2.5 py-2 bg-obsidian border border-charcoal hover:border-steel text-xs rounded-none"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <PulseThumb urlIcon={item.urlIcon} coverUrl={item.coverUrl} alt={item.title} />
                    <div className="min-w-0">
                      <div className="truncate text-pure-white font-semibold leading-tight">{item.title}</div>
                      <div className="font-mono text-[10px] text-muted-gray truncate">
                        {item.clanTag ? `[${item.clanTag}] ` : ""}@{item.username}
                      </div>
                    </div>
                  </div>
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
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PulseThumb urlIcon={b.urlIcon} coverUrl={b.coverUrl} alt={b.title} />
                    <span className="truncate">{b.title}</span>
                  </span>
                  <span className="font-mono text-[11px] text-arcade-amber shrink-0 tabular-nums">
                    {b.potAp} AP
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Medals & Milestones */}
        <div className="md:col-span-3 lg:col-span-4 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-cyan font-bold">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.recentMedals}</span>
          </div>
          <div className="space-y-1.5">
            {recentMedals.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              recentMedals.slice(0, 4).map((m) => (
                <Link
                  key={m.id}
                  href={localizePath(`/u/${encodeURIComponent(m.username)}`, locale)}
                  className="flex items-center justify-between gap-2 text-xs hover:text-arcade-cyan"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    {m.kind && (
                      <span
                        className={cn(
                          "px-1 py-0.5 font-mono text-[9px] uppercase border shrink-0",
                          m.kind === "gotw"
                            ? "border-arcade-amber/50 text-arcade-amber bg-arcade-amber/10"
                            : m.kind === "bounty"
                              ? "border-arcade-magenta/50 text-arcade-magenta bg-arcade-magenta/10"
                              : "border-arcade-cyan/50 text-arcade-cyan bg-arcade-cyan/10"
                        )}
                      >
                        {m.kind}
                      </span>
                    )}
                    <span className="text-pure-white truncate">{m.label}</span>
                  </span>
                  <span className="font-mono text-[11px] text-muted-gray shrink-0">@{m.username}</span>
                </Link>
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
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PulseThumb urlIcon={g.urlIcon} coverUrl={g.coverUrl} alt={g.title} />
                    <span className="truncate">{g.title}</span>
                  </span>
                  <span className="font-mono text-[10px] text-muted-gray shrink-0">{g.system}</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Matches Played */}
        <div className="md:col-span-3 lg:col-span-6 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-emerald-400 font-bold">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEn ? "Recent Plays" : "Últimas partidas"}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recentPlays.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              recentPlays.slice(0, 4).map((p) => (
                <Link
                  key={p.id}
                  href={localizePath(`/games/${p.slug}`, locale)}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 bg-obsidian border border-charcoal hover:border-steel text-xs"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PulseThumb urlIcon={p.urlIcon} coverUrl={p.coverUrl} alt={p.title} />
                    <span className="min-w-0">
                      <span className="block truncate text-pure-white leading-tight">{p.title}</span>
                      <span className="block font-mono text-[10px] text-muted-gray truncate">@{p.username}</span>
                    </span>
                  </span>
                  <span className="font-mono text-[10px] text-emerald-400 shrink-0 tabular-nums">
                    {p.durationLabel}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Most Downloaded / Recently Downloaded */}
        <div className="md:col-span-3 lg:col-span-6 bg-carbon border border-charcoal p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-amber font-bold">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isEn ? "Recent Downloads" : "Descargas recientes"}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recentDownloads.length === 0 ? (
              <span className="text-xs text-muted-gray">—</span>
            ) : (
              recentDownloads.slice(0, 4).map((d) => (
                <Link
                  key={d.slug}
                  href={localizePath(`/games/${d.slug}`, locale)}
                  className="flex items-center justify-between gap-2 px-2 py-1.5 bg-obsidian border border-charcoal hover:border-steel text-xs"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <PulseThumb urlIcon={d.urlIcon} coverUrl={d.coverUrl} alt={d.title} />
                    <span className="truncate text-pure-white">{d.title}</span>
                  </span>
                  <span className="font-mono text-[10px] text-arcade-amber shrink-0 tabular-nums">
                    {d.downloadCount.toLocaleString(numLocale)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Recent Ranks Achieved */}
        {recentRanks.length > 0 && (
          <div className="md:col-span-6 lg:col-span-12 bg-carbon border border-charcoal p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-mono uppercase text-arcade-cyan font-bold">
              <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Latest Ranks Reached" : "Últimos rangos obtenidos"}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {recentRanks.slice(0, 4).map((r) => {
                const rank = getArcadeRank(r.globalPoints);
                return (
                  <Link
                    key={r.userId}
                    href={localizePath(`/u/${encodeURIComponent(r.username)}`, locale)}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 bg-obsidian border border-charcoal hover:border-arcade-cyan/60 text-xs"
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <DiceBearAvatar
                        seed={r.avatarSeed || r.username}
                        size={20}
                        className="!w-5 !h-5 !p-0 !border-0 !bg-transparent shrink-0"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-pure-white font-mono">
                          {r.clanTag ? `[${r.clanTag}] ` : ""}@{r.username}
                        </span>
                        <span className="block font-mono text-[10px] text-muted-gray tabular-nums">
                          {r.globalPoints.toLocaleString(numLocale)} PTS
                        </span>
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-arcade-amber shrink-0">
                      <ArcadeRankIcon rank={rank} size={14} />
                      <span className="hidden sm:inline">{rank.title}</span>
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        )}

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
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-obsidian border border-charcoal hover:border-steel font-mono text-[11px] text-silver-gray hover:text-pure-white"
                >
                  <DiceBearAvatar
                    seed={p.avatarSeed || p.username}
                    size={16}
                    className="!w-4 !h-4 !p-0 !border-0 !bg-transparent"
                  />
                  <span>{p.tag ? `[${p.tag}] ` : ""}@{p.username}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
