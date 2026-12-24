"use client";

import Image from "next/image";
import Link from "next/link";
import { Play, ShieldCheck, Clock, Share2, Check, Coins } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { CalculatorReadout } from "@/components/ui/calculator-readout";
import { trackNavigation } from "@/lib/analytics";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface ReplayCardProps {
  item: LatestReplayItem;
  copied: boolean;
  onShare: (item: LatestReplayItem) => void;
  onWatch: (item: LatestReplayItem) => void;
  trackingSource?: string;
}

export function ReplayCard({
  item,
  copied,
  onShare,
  onWatch,
  trackingSource = "home_latest_replays",
}: ReplayCardProps) {
  const { locale, t } = useTranslation();
  const isVerified = item.verification_status === "verified";
  const gameHref = localizePath(`/games/${encodeURIComponent(item.game_slug)}`, locale);
  const userHref = localizePath(`/u/${encodeURIComponent(item.username)}`, locale);

  return (
    <div className="group flex flex-col rounded-none border border-charcoal bg-carbon/90 overflow-hidden hover:border-steel hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden">
        <Image
          src={
            item.cover_url?.trim() ||
            `https://ypsienauihfrzesknwvt.supabase.co/storage/v1/object/public/covers/${item.game_slug}.webp`
          }
          alt={item.game_title}
          fill
          unoptimized
          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 18vw"
        />

        <div className="absolute top-2.5 left-2.5">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 rounded-none bg-emerald-500/20 border border-emerald-500/40 px-2 py-1 text-[10px] font-mono font-bold text-emerald-300 backdrop-blur-md">
              <ShieldCheck className="h-3 w-3" />
              {t.replays.verifiedBadge}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-none bg-arcade-amber/20 border border-arcade-amber/40 px-2 py-1 text-[10px] font-mono font-bold text-arcade-amber backdrop-blur-md">
              <Clock className="h-3 w-3" />
              1CC
            </span>
          )}
        </div>

        <div className="absolute top-2.5 right-2.5">
          <Badge
            variant="mono"
            className="bg-obsidian/85 backdrop-blur-md text-[10px]"
          >
            {item.system}
          </Badge>
        </div>
      </div>

      <div className="p-3.5 flex flex-col justify-between flex-1 space-y-2.5">
        <div className="space-y-1">
          <Link
            href={gameHref}
            onClick={() =>
              trackNavigation(gameHref, trackingSource, item.game_title)
            }
            className="font-display text-sm font-bold text-pure-white hover:text-arcade-magenta transition-colors line-clamp-1 block"
          >
            {item.game_title}
          </Link>
          <div className="flex items-center text-[11px] font-mono text-muted-gray">
            <Link
              href={userHref}
              onClick={() =>
                trackNavigation(
                  userHref,
                  `${trackingSource}_player`,
                  item.username
                )
              }
              className="inline-flex items-center gap-1.5 group/user hover:text-pure-white transition-colors min-w-0"
            >
              <DiceBearAvatar
                seed={item.avatar_seed}
                fallbackSeed={item.username}
                size={16}
                alt={`Avatar de ${item.username}`}
              />
              <span className="truncate text-pure-white font-semibold group-hover/user:underline">
                <UsernameWithBadge
                  username={item.username}
                  isSupporter={item.is_supporter}
                  globalPoints={item.global_points}
                />
              </span>
            </Link>
          </div>
        </div>

        <div className="pt-2 border-t border-charcoal/70 flex items-center justify-between gap-2 text-xs font-mono">
          <CalculatorReadout
            value={item.score}
            icon={<Coins className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />}
            ariaLabel={`Puntaje: ${Math.max(0, Math.floor(item.score)).toLocaleString("es-ES", { useGrouping: "always" })}`}
          />

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onShare(item)}
              title={t.replays.shareAria}
              aria-label={t.replays.shareAria}
              className="inline-flex h-8 w-8 items-center justify-center rounded-none border border-steel bg-obsidian text-[11px] font-mono text-silver-gray hover:text-pure-white hover:border-pure-white transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-arcade-emerald" />
              ) : (
                <Share2 className="h-3.5 w-3.5" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onWatch(item)}
              className="inline-flex h-8 items-center gap-1 rounded-none bg-arcade-magenta px-2.5 text-[11px] font-mono font-bold text-pure-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" />
              Ver
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
