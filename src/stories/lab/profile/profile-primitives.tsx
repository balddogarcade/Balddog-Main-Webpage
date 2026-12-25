"use client";

import * as React from "react";
import {
  Check,
  Clock,
  ExternalLink,
  Gamepad2,
  Globe,
  ImageOff,
  Lock,
  Play,
  Share2,
  ShieldCheck,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wifi,
} from "lucide-react";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { CountryFlag } from "@/components/country-flag";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import {
  type ArcadeBadge,
  type PublicHighScoreItem,
  type PublicMatchItem,
  type ResolvedSocialLink,
  getArcadeRank,
} from "@/lib/arcade-profile";
import { formatPlayDuration } from "@/lib/arcade-stats";
import { formatRelativeDate } from "@/lib/profile-data";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";
import type { SocialConnectionMock } from "@/stories/fixtures/profile-mocks";

const FALLBACK_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

const SCANLINE_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(0deg, rgba(0,0,0,0.18) 0px, rgba(0,0,0,0.18) 1px, transparent 1px, transparent 3px)",
};

function getSystemAccentText(system?: string | null): string {
  const s = (system || "").toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

function getTierAccentClass(tier?: string): string {
  if (!tier) return "text-pure-white";
  const t = tier.toUpperCase();
  if (t === "ORO") return "text-arcade-amber";
  if (t === "PLATA") return "text-silver-gray";
  return "text-muted-gray";
}

function getRankCellAccent(rank: number): string {
  if (rank === 1) return "text-arcade-amber";
  if (rank === 2) return "text-pure-white";
  if (rank === 3) return "text-silver-gray";
  return "text-muted-gray";
}

/* -------------------------------------------------------------------------- */
/* 1. ProfileCoverBanner                                                      */
/* -------------------------------------------------------------------------- */

export interface ProfileCoverBannerProps {
  bannerUrl?: string | null;
  username: string;
  heightClassName?: string;
  scanlines?: boolean;
  className?: string;
}

/**
 * Imagen de portada por enlace URL únicamente.
 * Sin textos, chips ni badges flotando sobre el arte.
 * Si no hay enlace o falla la carga, muestra una retícula arquitectónica sobria.
 */
export function ProfileCoverBanner({
  bannerUrl,
  username,
  heightClassName = "h-36 sm:h-48 lg:h-56",
  scanlines = false,
  className,
}: ProfileCoverBannerProps) {
  const cleanUrl = bannerUrl?.trim() || "";
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null);
  const showImage = Boolean(cleanUrl) && failedUrl !== cleanUrl;

  return (
    <div
      className={cn(
        "relative w-full bg-pure-black border-b border-charcoal overflow-hidden select-none rounded-none",
        heightClassName,
        className
      )}
    >
      {showImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cleanUrl}
            alt={`Portada de ${username}`}
            onError={() => setFailedUrl(cleanUrl)}
            className="h-full w-full object-cover object-center brightness-[0.82]"
          />
          {scanlines && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={SCANLINE_STYLE}
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-obsidian/80 to-transparent"
          />
        </>
      ) : (
        <div
          className="h-full w-full bg-obsidian flex items-center justify-center"
          style={FALLBACK_GRID_STYLE}
        >
          {failedUrl === cleanUrl && cleanUrl ? (
            <div className="flex items-center gap-2 border border-charcoal bg-pure-black/80 px-3 py-1.5 font-mono text-[10px] uppercase tracking-widest text-muted-gray">
              <ImageOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Portada no disponible</span>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. ProfileIdentityHeader                                                   */
/* -------------------------------------------------------------------------- */

export interface ProfileIdentityHeaderProps {
  username: string;
  avatarSeed?: string | null;
  countryCode?: string | null;
  bio?: string | null;
  globalPoints: number;
  globalRank: number | null;
  isSupporter?: boolean;
  isPrivate?: boolean;
  isFollowing?: boolean;
  onToggleFollow?: () => void;
  onShare?: () => void;
  copied?: boolean;
  /** Cuando true, reduce el offset superior (útil en layouts sin portada pegada). */
  overlapCover?: boolean;
}

/**
 * Cabecera flush inspirada en el panel inferior de StructuredRomCard:
 * - Avatar sobresaliendo sobre el borde inferior de la portada a la izquierda.
 * - Identidad + rango + bandera en celdas alineadas.
 * - Botones de acción (Seguir / Compartir) pegados sin margen en el extremo derecho.
 */
export function ProfileIdentityHeader({
  username,
  avatarSeed,
  countryCode,
  bio,
  globalPoints,
  globalRank,
  isSupporter = false,
  isPrivate = false,
  isFollowing = false,
  onToggleFollow,
  onShare,
  copied = false,
  overlapCover = true,
}: ProfileIdentityHeaderProps) {
  const { locale, t } = useTranslation();
  const rank = getArcadeRank(globalPoints);
  const numberLocale = locale === "en" ? "en-US" : "es-ES";

  return (
    <div className="flex flex-col md:flex-row md:items-stretch bg-carbon border-b border-charcoal rounded-none">
      {/* Avatar sobresaliente flush a la izquierda */}
      <div className="flex items-end md:items-stretch shrink-0 border-b md:border-b-0 md:border-r border-charcoal">
        <div
          className={cn(
            "relative z-20 shrink-0 bg-pure-black border-carbon ring-1 ring-inset ring-pure-white/20 overflow-hidden",
            overlapCover
              ? "-mt-10 sm:-mt-14 ml-4 md:ml-0 border-t-2 border-r md:border-r-0 md:w-32 lg:w-36 shadow-[0_-8px_24px_rgba(0,0,0,0.75)]"
              : "w-24 sm:w-28 md:w-32"
          )}
        >
          <DiceBearAvatar
            seed={avatarSeed}
            fallbackSeed={username}
            size={120}
            alt={`Avatar de ${username}`}
            className="!w-full !h-full aspect-square !border-0 !p-2 !bg-pure-black"
          />
        </div>

        {/* En móvil, identidad al lado derecho del avatar para aprovechar el ancho */}
        <div className="md:hidden flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center">
          <div className="flex items-center gap-2 min-w-0">
            <CountryFlag code={countryCode} className="h-3.5 w-5 shrink-0 border border-charcoal" />
            <h1 className="font-display text-lg font-bold text-pure-white truncate">
              <UsernameWithBadge
                username={username}
                isSupporter={isSupporter}
                globalPoints={globalPoints}
                interactiveCrown={false}
              />
            </h1>
            {isPrivate && (
              <Lock className="h-3.5 w-3.5 text-muted-gray shrink-0" aria-label="Perfil privado" />
            )}
          </div>
          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-gray tabular-nums">
            <span className="text-pure-white font-bold">{rank.title}</span>
            <span>·</span>
            <span>{globalPoints.toLocaleString(numberLocale)} PTS</span>
            {globalRank !== null && (
              <>
                <span>·</span>
                <span className="text-arcade-amber font-bold">#{globalRank}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Bloque central de identidad + bio */}
      <div className="flex-1 min-w-0 flex flex-col justify-between">
        {/* Fila desktop */}
        <div className="hidden md:flex items-stretch border-b border-charcoal bg-pure-black">
          <div className="flex-1 min-w-0 px-4 py-3 flex items-center gap-2.5">
            <CountryFlag code={countryCode} className="h-4 w-6 shrink-0 border border-charcoal" />
            <h1 className="font-display text-xl lg:text-2xl font-bold text-pure-white truncate tracking-tight">
              <UsernameWithBadge
                username={username}
                isSupporter={isSupporter}
                globalPoints={globalPoints}
                interactiveCrown={false}
              />
            </h1>
            {isPrivate && (
              <Lock className="h-4 w-4 text-muted-gray shrink-0" aria-label="Perfil privado" />
            )}
          </div>

          <div className="shrink-0 flex items-stretch divide-x divide-charcoal border-l border-charcoal font-mono text-[11px] uppercase tracking-wider tabular-nums">
            <span className="px-3.5 flex items-center bg-obsidian text-pure-white font-bold whitespace-nowrap">
              {rank.title}
            </span>
            <span className="px-3.5 flex items-center bg-carbon text-silver-gray font-bold whitespace-nowrap">
              {globalPoints.toLocaleString(numberLocale)} PTS
            </span>
            {globalRank !== null && (
              <span className="px-3.5 flex items-center bg-obsidian text-arcade-amber font-bold whitespace-nowrap">
                #{globalRank}
              </span>
            )}
          </div>
        </div>

        {/* Bio */}
        <div className="px-4 py-3 flex-1 flex items-center bg-carbon">
          {bio ? (
            <p className="text-xs sm:text-sm text-silver-gray leading-relaxed max-w-3xl">
              {bio}
            </p>
          ) : (
            <p className="font-mono text-[11px] text-muted-gray">
              {locale === "en" ? "No bio yet." : "Sin biografía."}
            </p>
          )}
        </div>
      </div>

      {/* Acciones flush pegadas a la derecha sin margen */}
      <div className="shrink-0 grid grid-cols-[1fr_auto] md:grid-cols-1 md:w-44 divide-x md:divide-x-0 md:divide-y divide-charcoal border-t md:border-t-0 md:border-l border-charcoal">
        <button
          type="button"
          onClick={onToggleFollow}
          className={cn(
            "h-11 md:h-auto md:flex-1 px-4 inline-flex items-center justify-center gap-2 font-display text-xs font-bold uppercase tracking-[0.16em] transition-colors rounded-none cursor-pointer",
            isFollowing
              ? "bg-obsidian text-silver-gray hover:text-arcade-magenta"
              : "bg-arcade-magenta text-pure-white hover:brightness-110"
          )}
        >
          {isFollowing ? (
            <>
              <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.social.following}</span>
            </>
          ) : (
            <>
              <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.social.follow}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onShare}
          className="h-11 md:h-10 px-4 inline-flex items-center justify-center gap-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white font-mono text-[10px] font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
              <span className="hidden sm:inline">{locale === "en" ? "Copied" : "Copiado"}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{locale === "en" ? "Share" : "Compartir"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ProfileStatsGrid                                                        */
/* -------------------------------------------------------------------------- */

export interface ProfileStatsGridProps {
  followersCount: number;
  followingCount: number;
  totalPlaySeconds?: number | null;
  totalPlays?: number | null;
  total1cc: number;
  podiums: number;
  verifiedReplays: number;
  netplayMatches: number;
  isPrivate?: boolean;
  onSelectFollowers?: () => void;
  onSelectFollowing?: () => void;
  activeSocialView?: "followers" | "following" | null;
  compact?: boolean;
}

/**
 * Matriz flush de estadísticas existentes (sociales + competitivas).
 * Sin tarjetas flotantes: todo dividido por líneas hairline.
 */
export function ProfileStatsGrid({
  followersCount,
  followingCount,
  totalPlaySeconds,
  totalPlays,
  total1cc,
  podiums,
  verifiedReplays,
  netplayMatches,
  isPrivate = false,
  onSelectFollowers,
  onSelectFollowing,
  activeSocialView = null,
  compact = false,
}: ProfileStatsGridProps) {
  const { locale } = useTranslation();
  const numberLocale = locale === "en" ? "en-US" : "es-ES";
  const isEn = locale === "en";

  const socialCells = [
    {
      key: "followers",
      label: isEn ? "FOLLOWERS" : "SEGUIDORES",
      value: followersCount.toLocaleString(numberLocale),
      onClick: onSelectFollowers,
      active: activeSocialView === "followers",
      accent: "text-pure-white",
    },
    {
      key: "following",
      label: isEn ? "FOLLOWING" : "SIGUIENDO",
      value: followingCount.toLocaleString(numberLocale),
      onClick: onSelectFollowing,
      active: activeSocialView === "following",
      accent: "text-pure-white",
    },
  ];

  const competitiveCells = isPrivate
    ? []
    : [
        {
          key: "time",
          label: isEn ? "PLAYTIME" : "TIEMPO",
          value: formatPlayDuration(totalPlaySeconds ?? 0),
          accent: "text-pure-white",
        },
        {
          key: "plays",
          label: isEn ? "PLAYS" : "PARTIDAS",
          value: (totalPlays ?? 0).toLocaleString(numberLocale),
          accent: "text-pure-white",
        },
        {
          key: "1cc",
          label: "1CC",
          value: total1cc.toLocaleString(numberLocale),
          accent: "text-arcade-amber",
        },
        {
          key: "podiums",
          label: isEn ? "PODIUMS" : "PODIOS",
          value: podiums.toLocaleString(numberLocale),
          accent: "text-pure-white",
        },
        {
          key: "verified",
          label: isEn ? "VERIFIED" : "VERIFICADOS",
          value: verifiedReplays.toLocaleString(numberLocale),
          accent: "text-arcade-magenta",
        },
        {
          key: "netplay",
          label: "NETPLAY",
          value: netplayMatches.toLocaleString(numberLocale),
          accent: "text-silver-gray",
        },
      ];

  return (
    <div
      className={cn(
        "grid bg-obsidian divide-charcoal font-mono tabular-nums rounded-none",
        compact
          ? "grid-cols-2 divide-x divide-y border-t border-charcoal"
          : isPrivate
            ? "grid-cols-2 divide-x"
            : "grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 divide-x divide-y lg:divide-y-0"
      )}
    >
      {socialCells.map((cell) => {
        const Tag = cell.onClick ? "button" : "div";
        return (
          <Tag
            key={cell.key}
            type={cell.onClick ? "button" : undefined}
            onClick={cell.onClick}
            className={cn(
              "px-3 py-3 text-left sm:text-center transition-colors rounded-none",
              cell.onClick && "hover:bg-graphite cursor-pointer",
              cell.active && "bg-graphite shadow-[inset_0_-2px_0_#FF2A85]"
            )}
          >
            <div className={cn("text-sm sm:text-base font-bold", cell.accent)}>
              {cell.value}
            </div>
            <div className="mt-0.5 text-[9px] sm:text-[10px] tracking-[0.14em] text-muted-gray">
              {cell.label}
            </div>
          </Tag>
        );
      })}

      {competitiveCells.map((cell) => (
        <div
          key={cell.key}
          className="px-3 py-3 text-left sm:text-center bg-obsidian/80"
        >
          <div className={cn("text-sm sm:text-base font-bold", cell.accent)}>
            {cell.value}
          </div>
          <div className="mt-0.5 text-[9px] sm:text-[10px] tracking-[0.14em] text-muted-gray">
            {cell.label}
          </div>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ProfileSocialLinksRow                                                   */
/* -------------------------------------------------------------------------- */

export interface ProfileSocialLinksRowProps {
  links: ResolvedSocialLink[];
  orientation?: "row" | "grid";
}

/**
 * Enlaces sociales en celdas hairline (sin pills ni chips flotantes).
 */
export function ProfileSocialLinksRow({
  links,
  orientation = "row",
}: ProfileSocialLinksRowProps) {
  if (links.length === 0) return null;

  return (
    <div
      className={cn(
        "bg-carbon font-mono text-[10px] sm:text-[11px] rounded-none",
        orientation === "row"
          ? "flex flex-wrap divide-x divide-charcoal border-t border-charcoal"
          : "grid grid-cols-2 divide-x divide-y divide-charcoal"
      )}
    >
      {links.map((link) => {
        const inner = (
          <>
            <span className="font-bold uppercase tracking-wider text-muted-gray group-hover:text-pure-white transition-colors">
              {link.label}
            </span>
            <span className="truncate text-pure-white">{link.value}</span>
            {link.href && (
              <ExternalLink
                className="h-3 w-3 shrink-0 text-muted-gray group-hover:text-arcade-magenta transition-colors ml-auto"
                aria-hidden="true"
              />
            )}
          </>
        );

        if (link.href) {
          return (
            <a
              key={link.key}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 px-3 py-2.5 bg-obsidian/60 hover:bg-graphite transition-colors min-w-0"
            >
              {inner}
            </a>
          );
        }

        return (
          <div
            key={link.key}
            title={link.value}
            className="flex items-center gap-2 px-3 py-2.5 bg-obsidian/60 min-w-0"
          >
            {inner}
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. ProfileBadgesMatrix                                                     */
/* -------------------------------------------------------------------------- */

export interface ProfileBadgesMatrixProps {
  badges: ArcadeBadge[];
  columns?: 2 | 3 | 6;
}

/**
 * Matriz flush de insignias calculadas por computeArcadeBadges().
 */
export function ProfileBadgesMatrix({
  badges,
  columns = 2,
}: ProfileBadgesMatrixProps) {
  const { locale } = useTranslation();

  if (badges.length === 0) {
    return (
      <div className="px-4 py-4 bg-obsidian/50 font-mono text-[11px] text-muted-gray">
        {locale === "en" ? "No badges unlocked yet." : "Aún sin insignias desbloqueadas."}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "grid divide-x divide-y divide-charcoal bg-carbon rounded-none",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-2 sm:grid-cols-3",
        columns === 6 && "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
      )}
    >
      {badges.map((badge) => (
        <div key={badge.id} className="px-3 py-2.5 bg-obsidian/60 flex flex-col justify-between gap-1">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-pure-white truncate">
              {badge.title}
            </span>
            {badge.tier && (
              <span
                className={cn(
                  "font-mono text-[9px] font-bold uppercase tracking-widest shrink-0",
                  getTierAccentClass(badge.tier)
                )}
              >
                {badge.tier}
              </span>
            )}
          </div>
          <span className="font-mono text-[10px] text-muted-gray tabular-nums">
            {badge.subtitle}
          </span>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. ProfileSectionHeader                                                    */
/* -------------------------------------------------------------------------- */

export interface ProfileSectionHeaderProps {
  title: string;
  count?: number;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}

export function ProfileSectionHeader({
  title,
  count,
  icon,
  right,
  className,
}: ProfileSectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 bg-pure-black border-b border-charcoal min-h-[40px] rounded-none",
        className
      )}
    >
      <div className="flex items-center gap-2.5 px-3.5 py-2 min-w-0">
        {icon && <span className="text-muted-gray shrink-0">{icon}</span>}
        <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-pure-white truncate">
          {title}
        </h2>
        {typeof count === "number" && (
          <span className="font-mono text-[10px] text-muted-gray tabular-nums">
            ({count})
          </span>
        )}
      </div>
      {right && <div className="flex items-stretch shrink-0">{right}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. ProfileTabsBar                                                          */
/* -------------------------------------------------------------------------- */

export type ProfileTabKey = "overview" | "records" | "activity" | "social";

export interface ProfileTabItem {
  key: ProfileTabKey;
  label: string;
  count?: number;
}

export interface ProfileTabsBarProps {
  tabs: ProfileTabItem[];
  activeTab: ProfileTabKey;
  onChange: (tab: ProfileTabKey) => void;
  right?: React.ReactNode;
}

export function ProfileTabsBar({
  tabs,
  activeTab,
  onChange,
  right,
}: ProfileTabsBarProps) {
  return (
    <div className="flex items-stretch justify-between bg-pure-black border border-charcoal overflow-x-auto rounded-none">
      <div className="flex items-stretch divide-x divide-charcoal border-r border-charcoal">
        {tabs.map((tab) => {
          const isActive = tab.key === activeTab;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onChange(tab.key)}
              className={cn(
                "px-4 py-2.5 inline-flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-[0.14em] whitespace-nowrap transition-colors rounded-none cursor-pointer",
                isActive
                  ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                  : "bg-pure-black text-muted-gray hover:text-pure-white hover:bg-obsidian"
              )}
            >
              <span>{tab.label}</span>
              {typeof tab.count === "number" && (
                <span
                  className={cn(
                    "tabular-nums text-[10px]",
                    isActive ? "text-arcade-magenta" : "text-muted-gray/80"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {right && (
        <div className="flex items-stretch divide-x divide-charcoal shrink-0 border-l border-charcoal">
          {right}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. ProfileRecordCard (modos: card & row)                                   */
/* -------------------------------------------------------------------------- */

export interface ProfileRecordCardProps {
  record: PublicHighScoreItem;
  mode?: "card" | "row";
  headerRightVariant?: "rank" | "avatar";
  player?: {
    username: string;
    avatarSeed?: string | null;
  };
  onPlayReplay?: (record: PublicHighScoreItem) => void;
  onShare?: (record: PublicHighScoreItem) => void;
  copied?: boolean;
}

/**
 * Récord 1CC en dos modos:
 * - `card`: traducción directa de StructuredRomCard (cabecera icono+título,
 *   franja ingame.webp, portada vertical sobresaliendo a la izq, grid técnico
 *   flush + botones Replay/Compartir pegados). Soporta `headerRightVariant="avatar"`
 *   para mostrar el avatar del jugador en la esquina superior derecha en lugar del rank.
 * - `row`: fila tabular densa sin padding redundante.
 */
export function ProfileRecordCard({
  record,
  mode = "card",
  headerRightVariant = "rank",
  player,
  onPlayReplay,
  onShare,
  copied = false,
}: ProfileRecordCardProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const isVerified = record.verification_status === "verified";
  const hasReplay = Boolean(record.replay_path);
  const coverSrc = record.cover_url?.trim() || `/images/covers/${record.game_slug}.webp`;
  const ingameSrc = `/images/games/${record.game_slug}/ingame.webp`;
  const iconSrc = `/images/games/${record.game_slug}/icon.webp`;

  if (mode === "row") {
    return (
      <div className="grid grid-cols-[48px_1fr_auto] sm:grid-cols-[48px_minmax(0,1.4fr)_110px_120px_130px_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors rounded-none">
        {/* Mini portada flush */}
        <div className="bg-pure-black p-1 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt={record.game_title}
            className="h-11 w-9 object-cover object-top"
          />
        </div>

        {/* Título + sistema */}
        <div className="px-3 py-2 flex flex-col justify-center min-w-0">
          <div className="font-display text-sm font-bold text-pure-white truncate">
            {record.game_title}
          </div>
          <div className="flex items-center gap-2 font-mono text-[10px] text-muted-gray tabular-nums">
            <span className={cn("font-bold uppercase", getSystemAccentText(record.system))}>
              {record.system}
            </span>
            <span className="sm:hidden">· #{record.rank}</span>
            <span className="sm:hidden text-pure-white font-bold">
              {record.score.toLocaleString(numberLocale)}
            </span>
          </div>
        </div>

        {/* Rank */}
        <div className="hidden sm:flex px-3 items-center justify-center font-mono text-[11px] tabular-nums">
          <span className={cn("font-bold", getRankCellAccent(record.rank))}>
            #{record.rank}
          </span>
          <span className="text-muted-gray ml-1">/ {record.total_players}</span>
        </div>

        {/* Estado */}
        <div className="hidden sm:flex px-2.5 items-center justify-center font-mono text-[10px] font-bold uppercase tracking-wider">
          {isVerified ? (
            <span className="inline-flex items-center gap-1 text-arcade-magenta">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              {isEn ? "VERIFIED" : "VERIF."}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-muted-gray">
              <Clock className="h-3 w-3" aria-hidden="true" />
              1CC
            </span>
          )}
        </div>

        {/* Score */}
        <div className="hidden sm:flex px-3 items-center justify-end font-mono text-sm font-bold text-pure-white tabular-nums">
          {record.score.toLocaleString(numberLocale)}
        </div>

        {/* Acciones flush */}
        <div className="flex items-stretch divide-x divide-charcoal">
          {hasReplay ? (
            <>
              <button
                type="button"
                onClick={() => onShare?.(record)}
                aria-label={isEn ? "Share replay" : "Compartir replay"}
                className="px-2.5 flex items-center justify-center bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-arcade-amber" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onPlayReplay?.(record)}
                className="px-3 flex items-center gap-1.5 bg-pure-white hover:bg-arcade-magenta text-pure-black hover:text-pure-white font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                <span className="hidden sm:inline">Replay</span>
              </button>
            </>
          ) : (
            <div className="px-3 flex items-center justify-center font-mono text-[10px] text-muted-gray">
              —
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <article className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden">
      {/* Cabecera flush: icono pixel + título + rank */}
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-11 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={iconSrc}
            alt=""
            className="h-7 w-7 object-contain [image-rendering:pixelated]"
          />
        </div>
        <div className="flex-1 min-w-0 px-3 py-2 flex flex-col justify-center">
          <h3 className="font-display text-sm font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors">
            {record.game_title}
          </h3>
          <p className="font-mono text-[10px] text-muted-gray tabular-nums">
            <span className={cn("font-bold uppercase", getSystemAccentText(record.system))}>
              {record.system}
            </span>
            <span className="mx-1.5 text-charcoal">|</span>
            <span>{formatRelativeDate(record.achieved_at, locale)}</span>
          </p>
        </div>
        {headerRightVariant === "avatar" && player ? (
          <div
            title={player.username}
            className="shrink-0 w-12 border-l border-charcoal bg-obsidian p-1.5 flex items-center justify-center"
          >
            <DiceBearAvatar
              seed={player.avatarSeed}
              fallbackSeed={player.username}
              size={34}
              alt={`Avatar de ${player.username}`}
              className="!w-8 !h-8 !p-0 !border-0 !bg-transparent"
            />
          </div>
        ) : (
          <div className="shrink-0 px-3 border-l border-charcoal bg-obsidian flex flex-col items-center justify-center font-mono tabular-nums">
            <span className={cn("text-xs font-bold", getRankCellAccent(record.rank))}>
              #{record.rank}
            </span>
            <span className="text-[9px] text-muted-gray">/{record.total_players}</span>
          </div>
        )}
      </header>

      {/* Franja ingame.webp limpia */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={ingameSrc}
          alt={`${record.game_title} gameplay`}
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>

      {/* Panel inferior flush: portada sobresaliendo (izq) | grid técnico + CTA (der) */}
      <div className="flex flex-1 items-stretch bg-carbon">
        <div className="relative z-20 -mt-12 w-[82px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverSrc}
            alt={record.game_title}
            className="h-full w-full min-h-[108px] object-cover object-top"
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col">
          {/* Estado de verificación + Puntaje integrado (sin barra de peso KB) */}
          <div className="flex-1 grid grid-cols-2 divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono">
            <div className="px-2.5 py-3 flex items-center justify-center gap-1.5 min-w-0">
              {isVerified ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-arcade-magenta uppercase tracking-wider truncate">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{isEn ? "VERIFIED" : "VERIFICADO"}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-muted-gray uppercase tracking-wider">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>1CC</span>
                </span>
              )}
            </div>
            <div className="px-2.5 py-3 flex items-center justify-center gap-1.5 text-sm sm:text-base font-bold text-pure-white tabular-nums min-w-0">
              <Trophy className="h-4 w-4 shrink-0 text-arcade-amber" aria-hidden="true" />
              <span className="truncate">{record.score.toLocaleString(numberLocale)}</span>
            </div>
          </div>

          {/* Acciones pegadas sin margen */}
          <div className="mt-auto grid grid-cols-[1fr_auto] divide-x divide-charcoal h-9">
            {hasReplay ? (
              <>
                <button
                  type="button"
                  onClick={() => onPlayReplay?.(record)}
                  className="inline-flex items-center justify-center gap-1.5 bg-arcade-magenta hover:brightness-110 font-display text-[11px] font-bold uppercase tracking-[0.16em] text-pure-white transition-all cursor-pointer"
                >
                  <Play className="h-3 w-3 fill-current" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => onShare?.(record)}
                  aria-label={isEn ? "Share replay" : "Compartir replay"}
                  className="w-10 inline-flex items-center justify-center bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-arcade-amber" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </>
            ) : (
              <div className="col-span-2 flex items-center justify-center bg-obsidian/70 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
                {isEn ? "No replay attached" : "Sin replay adjunto"}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. ProfileActivityRow (derivado solo de datos reales)                      */
/* -------------------------------------------------------------------------- */

export interface DerivedActivityItem {
  id: string;
  kind: "record" | "match";
  game_slug: string | null;
  game_title: string;
  system: string | null;
  mode?: string;
  score: number | null;
  duration_seconds?: number;
  rank?: number;
  verified?: boolean;
  timestamp: string | null;
  recordRef?: PublicHighScoreItem;
}

export function buildActivityFromProfile(
  highScores: PublicHighScoreItem[],
  recentMatches: PublicMatchItem[]
): DerivedActivityItem[] {
  const fromRecords: DerivedActivityItem[] = highScores.map((rec) => ({
    id: `rec-${rec.game_id}`,
    kind: "record",
    game_slug: rec.game_slug,
    game_title: rec.game_title,
    system: rec.system,
    score: rec.score,
    rank: rec.rank,
    verified: rec.verification_status === "verified",
    timestamp: rec.achieved_at,
    recordRef: rec,
  }));

  const fromMatches: DerivedActivityItem[] = recentMatches.map((m) => ({
    id: `match-${m.id}`,
    kind: "match",
    game_slug: m.game_slug,
    game_title: m.game_title ?? "Partida arcade",
    system: m.system,
    mode: m.mode,
    score: m.score,
    duration_seconds: m.duration_seconds,
    timestamp: m.ended_at,
  }));

  return [...fromRecords, ...fromMatches].sort((a, b) => {
    const ta = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const tb = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return tb - ta;
  });
}

export interface ProfileActivityRowProps {
  item: DerivedActivityItem;
  onPlayReplay?: (record: PublicHighScoreItem) => void;
}

export function ProfileActivityRow({ item, onPlayReplay }: ProfileActivityRowProps) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const isNetplay = (item.mode || "").toLowerCase() !== "local" && item.kind === "match";

  return (
    <div className="grid grid-cols-[40px_1fr_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors rounded-none">
      {/* Tipo de evento */}
      <div className="flex items-center justify-center bg-obsidian">
        {item.kind === "record" ? (
          <Trophy
            className={cn(
              "h-4 w-4",
              item.verified ? "text-arcade-magenta" : "text-arcade-amber"
            )}
            aria-hidden="true"
          />
        ) : isNetplay ? (
          <Wifi className="h-4 w-4 text-silver-gray" aria-hidden="true" />
        ) : (
          <Gamepad2 className="h-4 w-4 text-muted-gray" aria-hidden="true" />
        )}
      </div>

      {/* Descripción compacta */}
      <div className="px-3 py-2.5 flex flex-col justify-center min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-xs sm:text-sm font-bold text-pure-white truncate">
            {item.game_title}
          </span>
          {item.kind === "record" && item.rank !== undefined && (
            <span className={cn("font-mono text-[10px] font-bold shrink-0", getRankCellAccent(item.rank))}>
              #{item.rank}
            </span>
          )}
          {item.verified && (
            <ShieldCheck className="h-3 w-3 text-arcade-magenta shrink-0" aria-label="Verificado" />
          )}
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] text-muted-gray tabular-nums">
          <span className="uppercase">
            {item.kind === "record"
              ? isEn
                ? "1CC RECORD"
                : "RÉCORD 1CC"
              : (item.mode || "LOCAL").toUpperCase()}
          </span>
          {item.system && (
            <>
              <span>·</span>
              <span className={getSystemAccentText(item.system)}>{item.system}</span>
            </>
          )}
          {typeof item.duration_seconds === "number" && item.duration_seconds > 0 && (
            <>
              <span>·</span>
              <span>{formatPlayDuration(item.duration_seconds)}</span>
            </>
          )}
          {item.timestamp && (
            <>
              <span>·</span>
              <span>{formatRelativeDate(item.timestamp, locale)}</span>
            </>
          )}
        </div>
      </div>

      {/* Derecha: Score + acción */}
      <div className="flex items-stretch divide-x divide-charcoal shrink-0">
        {item.score !== null && item.score > 0 && (
          <div className="px-3 flex items-center font-mono text-xs font-bold text-pure-white tabular-nums">
            {item.score.toLocaleString(numberLocale)}
          </div>
        )}
        {item.recordRef?.replay_path && onPlayReplay && (
          <button
            type="button"
            onClick={() => onPlayReplay(item.recordRef!)}
            aria-label="Replay"
            className="w-10 flex items-center justify-center bg-obsidian hover:bg-arcade-magenta text-silver-gray hover:text-pure-white transition-colors cursor-pointer"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. ProfileSocialUserRow                                                   */
/* -------------------------------------------------------------------------- */

export interface ProfileSocialUserRowProps {
  user: SocialConnectionMock;
  onToggleFollow?: (userId: string) => void;
}

export function ProfileSocialUserRow({
  user,
  onToggleFollow,
}: ProfileSocialUserRowProps) {
  const { locale, t } = useTranslation();
  const numberLocale = locale === "en" ? "en-US" : "es-ES";
  const rank = getArcadeRank(user.global_points);

  return (
    <div className="grid grid-cols-[48px_1fr_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors rounded-none">
      <div className="bg-pure-black p-1 flex items-center justify-center">
        <DiceBearAvatar
          seed={user.avatar_seed}
          fallbackSeed={user.username}
          size={36}
          alt={user.username}
          className="!w-9 !h-9 !p-0 !border-0"
        />
      </div>

      <div className="px-3 py-2 flex flex-col justify-center min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <CountryFlag code={user.country_code} className="h-3 w-4 shrink-0 border border-charcoal" />
          <span className="font-display text-sm font-bold text-pure-white truncate">
            <UsernameWithBadge
              username={user.username}
              isSupporter={user.is_supporter}
              globalPoints={user.global_points}
              interactiveCrown={false}
            />
          </span>
        </div>
        <div className="font-mono text-[10px] text-muted-gray uppercase tabular-nums">
          {rank.title} · {user.global_points.toLocaleString(numberLocale)} PTS
        </div>
      </div>

      <button
        type="button"
        onClick={() => onToggleFollow?.(user.user_id)}
        className={cn(
          "px-3 sm:px-4 inline-flex items-center justify-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
          user.is_following
            ? "bg-obsidian text-silver-gray hover:text-arcade-magenta"
            : "bg-pure-white text-pure-black hover:bg-arcade-magenta hover:text-pure-white"
        )}
      >
        {user.is_following ? (
          <>
            <UserCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.social.following}</span>
          </>
        ) : (
          <>
            <UserPlus className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{t.social.follow}</span>
          </>
        )}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. ProfilePrivateNotice                                                   */
/* -------------------------------------------------------------------------- */

export function ProfilePrivateNotice() {
  const { t } = useTranslation();

  return (
    <div className="grid grid-cols-[44px_1fr] items-stretch divide-x divide-charcoal border-t border-charcoal bg-obsidian rounded-none">
      <div className="flex items-center justify-center bg-pure-black">
        <Lock className="h-4 w-4 text-muted-gray" aria-hidden="true" />
      </div>
      <div className="px-4 py-3 font-mono text-xs text-muted-gray">
        {t.profile.publicView.privateNotice}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. Helper icons export for clean layout reuse                             */
/* -------------------------------------------------------------------------- */

export { Globe, Users };
