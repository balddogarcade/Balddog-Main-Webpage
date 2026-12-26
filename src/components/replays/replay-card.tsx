"use client";

import * as React from "react";
import Link from "next/link";
import {
  Play,
  ShieldCheck,
  Clock,
  Share2,
  Check,
  Trophy,
  Gamepad2,
} from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { GameImage } from "@/components/games/game-image";
import { trackNavigation } from "@/lib/analytics";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { cn } from "@/lib/utils";

interface ReplayCardProps {
  item: LatestReplayItem;
  copied: boolean;
  onShare: (item: LatestReplayItem) => void;
  onWatch: (item: LatestReplayItem) => void;
  trackingSource?: string;
}

function getSystemAccentText(system?: string | null): string {
  const s = (system || "").toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

function formatShortDate(isoDate: string | null | undefined, locale: string): string {
  if (!isoDate) return "";
  const ts = new Date(isoDate).getTime();
  if (Number.isNaN(ts)) return "";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
    day: "numeric",
    month: "short",
  })
    .format(new Date(ts))
    .replace(/\.$/, "");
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
  const numberLocale = locale === "en" ? "en-US" : "es-ES";
  const gameHref = localizePath(`/games/${encodeURIComponent(item.game_slug)}`, locale);
  const userHref = localizePath(`/u/${encodeURIComponent(item.username)}`, locale);

  const coverSrc =
    item.cover_url?.trim() || `/images/covers/${item.game_slug}.webp`;
  const ingameSrc = `/images/games/${item.game_slug}/ingame.webp`;
  const iconSrc = `/images/games/${item.game_slug}/icon.webp`;

  const [iconFailed, setIconFailed] = React.useState(false);
  const [ingameFailed, setIngameFailed] = React.useState(false);

  const formattedDate = formatShortDate(item.achieved_at, locale);
  const formattedScore = Math.max(0, Math.floor(item.score)).toLocaleString(
    numberLocale,
    { useGrouping: "always" }
  );
  const userAriaLabel = item.is_supporter
    ? `${item.username} (Supporter)`
    : item.username;

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden">
      {/* Cabecera flush: Icono pixel | Título + Sistema/Fecha | Avatar jugador */}
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-12 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {iconFailed ? (
            <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={iconSrc}
              alt=""
              onError={() => setIconFailed(true)}
              className="h-7 w-7 object-contain [image-rendering:pixelated]"
            />
          )}
        </div>

        <div className="flex-1 min-w-0 px-3 py-2 flex flex-col justify-center">
          <Link
            href={gameHref}
            onClick={() =>
              trackNavigation(gameHref, trackingSource, item.game_title)
            }
            className="font-display text-sm font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors block"
          >
            {item.game_title}
          </Link>
          <p className="font-mono text-[10px] text-muted-gray tabular-nums truncate mt-0.5 flex items-center gap-1.5">
            <span className={cn("font-bold uppercase", getSystemAccentText(item.system))}>
              {item.system}
            </span>
            <span className="text-charcoal">|</span>
            <Link
              href={userHref}
              onClick={() =>
                trackNavigation(userHref, `${trackingSource}_player`, item.username)
              }
              className="text-silver-gray hover:text-pure-white truncate inline-flex items-center"
            >
              <UsernameWithBadge
                username={item.username}
                clanTag={item.clan_tag}
                isSupporter={item.is_supporter}
                globalPoints={item.global_points}
                interactiveCrown={false}
              />
            </Link>
            {formattedDate && (
              <span className="hidden 2xl:inline text-muted-gray">
                <span className="mx-1 text-charcoal">|</span>
                {formattedDate}
              </span>
            )}
          </p>
        </div>

        <Link
          href={userHref}
          onClick={() =>
            trackNavigation(userHref, `${trackingSource}_player`, item.username)
          }
          title={userAriaLabel}
          aria-label={userAriaLabel}
          className="relative shrink-0 w-12 flex items-center justify-center border-l border-charcoal bg-obsidian hover:bg-graphite transition-colors p-1"
        >
          <DiceBearAvatar
            seed={item.avatar_seed}
            fallbackSeed={item.username}
            size={32}
            alt={`Avatar de ${item.username}`}
            className="!w-8 !h-8 !p-0 !border-0 !bg-transparent"
          />
          {item.is_supporter && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 right-0.5 text-[10px] leading-none"
            >
              👑
            </span>
          )}
        </Link>
      </header>

      {/* Captura in-game limpia (16:9) */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        {ingameFailed ? (
          <GameImage
            src={coverSrc}
            alt={`${item.game_title} — ${item.system}`}
            containerClassName="relative h-full w-full bg-obsidian"
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ingameSrc}
            alt={`${item.game_title} gameplay`}
            loading="lazy"
            onError={() => setIngameFailed(true)}
            className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
      </div>

      {/* Panel inferior flush: Portada sobresaliente | Estado + Score | Replay + Compartir */}
      <div className="flex flex-1 items-stretch bg-carbon">
        <Link
          href={gameHref}
          onClick={() =>
            trackNavigation(gameHref, trackingSource, item.game_title)
          }
          className="relative z-20 -mt-12 w-[74px] 2xl:w-[82px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden block"
          aria-label={item.game_title}
        >
          <GameImage
            src={coverSrc}
            alt={item.game_title}
            containerClassName="relative h-full w-full min-h-[104px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </Link>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Fila 1: Verificado / 1CC | Trophy + Score */}
          <div className="flex-1 grid grid-cols-2 divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono tabular-nums">
            <div className="px-1.5 2xl:px-2 py-2.5 flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider min-w-0">
              {isVerified ? (
                <span className="inline-flex items-center gap-1 text-arcade-magenta truncate">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.replays.verifiedBadge}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-muted-gray truncate">
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>1CC</span>
                </span>
              )}
            </div>

            <div className="px-1.5 2xl:px-2 py-2.5 flex items-center justify-center gap-1 min-w-0">
              <Trophy
                className="h-3.5 w-3.5 shrink-0 text-arcade-amber"
                aria-hidden="true"
              />
              <span className="text-xs sm:text-sm font-bold text-pure-white truncate">
                {formattedScore}
              </span>
            </div>
          </div>

          {/* Fila 2: Botón REPLAY + Compartir pegados sin margen */}
          <div className="grid grid-cols-[1fr_auto] divide-x divide-charcoal h-10 shrink-0">
            <button
              type="button"
              onClick={() => onWatch(item)}
              className="inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:brightness-110 active:scale-[0.99] font-display text-[11px] font-bold uppercase tracking-[0.16em] text-pure-white transition-all rounded-none cursor-pointer"
            >
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={() => onShare(item)}
              title={t.replays.shareAria}
              aria-label={t.replays.shareAria}
              className="w-10 inline-flex items-center justify-center bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white transition-colors rounded-none cursor-pointer"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
              ) : (
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
