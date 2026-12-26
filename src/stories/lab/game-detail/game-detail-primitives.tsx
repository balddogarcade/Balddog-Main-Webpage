"use client";

import * as React from "react";
import {
  Archive,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileCode2,
  Flame,
  Gamepad2,
  HardDrive,
  Hash,
  Image as ImageIcon,
  Layers,
  Maximize2,
  Play,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  Trophy,
  Users,
  Video,
  Wifi,
  X,
} from "lucide-react";
import type { PublicGame } from "@/types/game";
import type { GameTopRecordMock } from "@/stories/fixtures/game-detail-mocks";
import { GameImage } from "@/components/games/game-image";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { CountryFlag } from "@/components/country-flag";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { useTranslation } from "@/components/i18n/locale-context";
import { formatPlayDuration } from "@/lib/arcade-stats";
import { formatRelativeDate } from "@/lib/profile-data";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Helpers compartidos                                                        */
/* -------------------------------------------------------------------------- */

const FALLBACK_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

const SCANLINE_OVERLAY_STYLE: React.CSSProperties = {
  backgroundImage:
    "repeating-linear-gradient(to bottom, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 2px, rgba(0,0,0,0.28) 3px)",
};

export function getSystemAccentText(system?: string | null): string {
  const s = (system || "").toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

function getRankCellAccent(rank: number): string {
  if (rank === 1) return "text-arcade-amber";
  if (rank === 2) return "text-pure-white";
  if (rank === 3) return "text-silver-gray";
  return "text-muted-gray";
}

export function formatBytes(bytes?: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

export function isRankedGame(game: PublicGame): boolean {
  return Boolean(game.score_config?.lboard && String(game.score_config.lboard).trim());
}

const BUTTON_COLOR_MAP: Record<string, { hex: string; label: string }> = {
  red: { hex: "#EF4444", label: "RED" },
  rojo: { hex: "#EF4444", label: "RED" },
  blue: { hex: "#3B82F6", label: "BLUE" },
  azul: { hex: "#3B82F6", label: "BLUE" },
  green: { hex: "#22C55E", label: "GREEN" },
  verde: { hex: "#22C55E", label: "GREEN" },
  yellow: { hex: "#FACC15", label: "YELLOW" },
  amarillo: { hex: "#FACC15", label: "YELLOW" },
  orange: { hex: "#FF8A00", label: "ORANGE" },
  naranja: { hex: "#FF8A00", label: "ORANGE" },
  pink: { hex: "#FF2A85", label: "PINK" },
  magenta: { hex: "#FF2A85", label: "MAGENTA" },
  purple: { hex: "#A855F7", label: "PURPLE" },
  violet: { hex: "#A855F7", label: "VIOLET" },
  white: { hex: "#FAFAFA", label: "WHITE" },
  blanco: { hex: "#FAFAFA", label: "WHITE" },
  black: { hex: "#1A1A1E", label: "BLACK" },
  negro: { hex: "#1A1A1E", label: "BLACK" },
  cyan: { hex: "#06B6D4", label: "CYAN" },
  gray: { hex: "#8E8E98", label: "GRAY" },
  grey: { hex: "#8E8E98", label: "GRAY" },
};

export function parseButtonColors(
  raw?: string | null
): Array<{ key: string; label: string; hex: string }> {
  if (!raw) return [];
  return raw
    .split(/[,;/|]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part, idx) => {
      const normalized = part.toLowerCase();
      const match = BUTTON_COLOR_MAP[normalized];
      return {
        key: `${normalized}-${idx}`,
        label: match ? match.label : part.toUpperCase(),
        hex: match ? match.hex : "#8E8E98",
      };
    });
}

export interface GameMediaAsset {
  key: "ingame" | "title" | "marquee" | "cover" | "cabinet" | "flyer" | "icon";
  label: string;
  url: string;
  aspect: "wide" | "tall" | "banner" | "square";
  pixelated?: boolean;
}

export function buildGameMediaAssets(
  game: PublicGame,
  locale: "es" | "en"
): GameMediaAsset[] {
  const isEn = locale === "en";
  const items: Array<Omit<GameMediaAsset, "url"> & { url: string | null }> = [
    { key: "ingame", label: isEn ? "In-Game" : "Gameplay", url: game.url_image_ingame, aspect: "wide" },
    { key: "title", label: isEn ? "Title Screen" : "Pantalla Título", url: game.url_image_title, aspect: "wide" },
    { key: "marquee", label: "Marquee", url: game.url_image_marquee, aspect: "banner" },
    { key: "cover", label: isEn ? "Cover" : "Portada", url: game.cover_url, aspect: "tall" },
    { key: "cabinet", label: isEn ? "Cabinet" : "Gabinete", url: game.url_image_cabinet, aspect: "tall" },
    { key: "flyer", label: "Flyer", url: game.url_image_flyer, aspect: "tall" },
    { key: "icon", label: isEn ? "Icon" : "Icono", url: game.url_icon, aspect: "square", pixelated: true },
  ];
  return items.filter((item): item is GameMediaAsset => Boolean(item.url?.trim()));
}

/* -------------------------------------------------------------------------- */
/* 1. GameSectionHeader (análogo exacto a ProfileSectionHeader)               */
/* -------------------------------------------------------------------------- */

export function GameSectionHeader({
  title,
  count,
  icon,
  right,
  className,
}: {
  title: string;
  count?: number;
  icon?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 bg-pure-black border-b border-charcoal min-h-[40px] rounded-none",
        className
      )}
    >
      <div className="flex items-center gap-2 px-3.5 py-2 min-w-0">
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
      {right && <div className="flex items-stretch shrink-0 self-stretch">{right}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. GameIconTile & GameIconShowcase                                         */
/* -------------------------------------------------------------------------- */

export function GameIconTile({
  src,
  alt,
  size = "md",
  surface = "obsidian",
  className,
}: {
  src?: string | null;
  alt: string;
  size?: "sm" | "md" | "lg" | "xl";
  surface?: "pure-black" | "obsidian" | "carbon";
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const effectiveSrc = src?.trim() || null;
  const showFallback = !effectiveSrc || failedSrc === effectiveSrc;

  const sizeClasses = {
    sm: "h-10 w-10 p-1.5",
    md: "h-14 w-14 p-2",
    lg: "h-20 w-20 p-2.5",
    xl: "h-28 w-28 p-3.5",
  }[size];

  const iconSizes = {
    sm: "h-5 w-5",
    md: "h-6 w-6",
    lg: "h-8 w-8",
    xl: "h-10 w-10",
  }[size];

  const surfaceClass = {
    "pure-black": "bg-pure-black",
    obsidian: "bg-obsidian",
    carbon: "bg-carbon",
  }[surface];

  return (
    <div
      className={cn(
        "shrink-0 flex items-center justify-center rounded-none overflow-hidden select-none",
        sizeClasses,
        surfaceClass,
        className
      )}
    >
      {showFallback ? (
        <Gamepad2 className={cn(iconSizes, "text-muted-gray")} aria-hidden="true" />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={effectiveSrc}
          alt={alt}
          onError={() => setFailedSrc(effectiveSrc)}
          className="h-full w-full object-contain [image-rendering:pixelated]"
        />
      )}
    </div>
  );
}

export function GameIconShowcase({ game }: { game: PublicGame }) {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "GAME ICON · PRESENTATIONS" : "ICONO DEL JUEGO · PRESENTACIONES"}
        icon={<Layers className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y md:divide-y-0 divide-charcoal font-mono text-[10px]">
        <div className="p-4 bg-obsidian/70 flex flex-col items-center justify-between gap-3">
          <GameIconTile
            src={game.url_icon}
            alt={`${game.title} icon 32px`}
            size="sm"
            surface="pure-black"
            className="border border-charcoal"
          />
          <span className="uppercase tracking-[0.14em] text-muted-gray text-center">
            {isEn ? "Header Cell · 40px" : "Celda Header · 40px"}
          </span>
        </div>

        <div className="p-4 bg-obsidian/70 flex flex-col items-center justify-between gap-3">
          <GameIconTile
            src={game.url_icon}
            alt={`${game.title} icon bezel`}
            size="md"
            surface="carbon"
            className="border border-steel ring-1 ring-inset ring-pure-white/10"
          />
          <span className="uppercase tracking-[0.14em] text-muted-gray text-center">
            {isEn ? "Arcade Bezel · 56px" : "Bezel Arcade · 56px"}
          </span>
        </div>

        <div className="p-4 bg-obsidian/70 flex flex-col items-center justify-between gap-3">
          <GameIconTile
            src={game.url_icon}
            alt={`${game.title} icon hero tile`}
            size="lg"
            surface="pure-black"
            className="border-t-2 border-arcade-magenta border-x border-b border-x-charcoal border-b-charcoal"
          />
          <span className="uppercase tracking-[0.14em] text-muted-gray text-center">
            {isEn ? "Accent Tile · 80px" : "Tile Acento · 80px"}
          </span>
        </div>

        <div className="p-4 bg-pure-black flex flex-col items-center justify-between gap-3">
          <GameIconTile
            src={game.url_icon}
            alt={`${game.title} icon hero large`}
            size="xl"
            surface="obsidian"
            className="border border-charcoal"
          />
          <span className="uppercase tracking-[0.14em] text-muted-gray text-center">
            {isEn ? "Archive Tile · 112px" : "Tile Archivo · 112px"}
          </span>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. GameShowcaseBanner (4 presentaciones)                                   */
/* -------------------------------------------------------------------------- */

export type BannerVariant =
  | "marquee"
  | "ingame-backdrop"
  | "split-marquee"
  | "blueprint-fallback";

export function GameShowcaseBanner({
  game,
  variant = "marquee",
  scanlines = false,
  copied = false,
  onShare,
}: {
  game: PublicGame;
  variant?: BannerVariant;
  scanlines?: boolean;
  copied?: boolean;
  onShare?: () => void;
}) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [marqueeFailed, setMarqueeFailed] = React.useState(false);
  const [ingameFailed, setIngameFailed] = React.useState(false);
  const [titleFailed, setTitleFailed] = React.useState(false);

  const hasMarquee = Boolean(game.url_image_marquee && !marqueeFailed);
  const hasIngame = Boolean(game.url_image_ingame && !ingameFailed);
  const hasTitle = Boolean(game.url_image_title && !titleFailed);

  const renderContent = () => {
    if (variant === "blueprint-fallback") {
      return (
        <div
          className="h-full w-full bg-obsidian flex items-center justify-center"
          style={FALLBACK_GRID_STYLE}
        >
          <div className="flex items-center gap-3 px-4 py-2 border border-charcoal bg-pure-black/90 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-gray">
            <GameIconTile src={game.url_icon} alt="" size="sm" surface="obsidian" className="border border-charcoal" />
            <span>{game.system} · {game.game_name || game.slug}</span>
          </div>
        </div>
      );
    }

    if (variant === "split-marquee" && (hasMarquee || hasTitle || hasIngame)) {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-12 h-full w-full divide-y sm:divide-y-0 sm:divide-x divide-charcoal">
          <div className="sm:col-span-7 h-full bg-pure-black flex items-center justify-center p-3 overflow-hidden">
            {hasMarquee ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.url_image_marquee!}
                alt={`${game.title} marquee`}
                onError={() => setMarqueeFailed(true)}
                className="h-full max-h-24 w-auto max-w-full object-contain"
              />
            ) : (
              <div className="font-display text-lg font-bold uppercase tracking-wider text-muted-gray">
                {game.title}
              </div>
            )}
          </div>
          <div className="hidden sm:flex sm:col-span-5 h-full bg-obsidian relative overflow-hidden">
            {hasTitle ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.url_image_title!}
                alt={`${game.title} title screen`}
                onError={() => setTitleFailed(true)}
                className="h-full w-full object-cover object-center opacity-85"
              />
            ) : hasIngame ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={game.url_image_ingame!}
                alt={`${game.title} gameplay`}
                onError={() => setIngameFailed(true)}
                className="h-full w-full object-cover object-center opacity-85"
              />
            ) : (
              <div className="h-full w-full" style={FALLBACK_GRID_STYLE} />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-pure-black/60 via-transparent to-transparent"
            />
          </div>
        </div>
      );
    }

    if (variant === "ingame-backdrop" && (hasIngame || hasTitle)) {
      const src = hasIngame ? game.url_image_ingame! : game.url_image_title!;
      return (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={`${game.title} backdrop`}
            onError={() => (hasIngame ? setIngameFailed(true) : setTitleFailed(true))}
            className="h-full w-full object-cover object-center opacity-75"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-obsidian via-obsidian/65 to-transparent"
          />
        </>
      );
    }

    if (hasMarquee) {
      return (
        <div className="relative h-full w-full bg-pure-black flex items-center justify-center px-4 py-2 overflow-hidden">
          {hasIngame && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={game.url_image_ingame!}
              alt=""
              aria-hidden="true"
              onError={() => setIngameFailed(true)}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-[2px]"
            />
          )}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-pure-black/50 via-pure-black/40 to-obsidian/80"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={game.url_image_marquee!}
            alt={`${game.title} marquee arcade ${game.system}`}
            onError={() => setMarqueeFailed(true)}
            className="relative z-10 max-h-24 sm:max-h-28 w-auto max-w-full object-contain"
          />
        </div>
      );
    }

    return (
      <div
        className="h-full w-full bg-obsidian flex items-center justify-center"
        style={FALLBACK_GRID_STYLE}
      >
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-gray">
          {game.system} · {game.slug}
        </span>
      </div>
    );
  };

  return (
    <div className="relative h-28 sm:h-32 lg:h-36 w-full bg-pure-black border-b border-charcoal overflow-hidden select-none rounded-none">
      {renderContent()}

      {scanlines && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 opacity-45"
          style={SCANLINE_OVERLAY_STYLE}
        />
      )}

      {onShare && (
        <button
          type="button"
          onClick={onShare}
          className="absolute top-0 right-0 z-20 inline-flex items-center gap-1.5 border-l border-b border-charcoal bg-pure-black/90 hover:bg-graphite px-3.5 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
              <span>{isEn ? "Copied" : "Copiado"}</span>
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? "Share" : "Compartir"}</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. GameIdentityHeader (ADN directo de ProfileIdentityHeader)               */
/* -------------------------------------------------------------------------- */

export function GameIdentityHeader({
  game,
  artworkMode = "cover-plus-icon",
  onPlay,
  onCreateRoom,
}: {
  game: PublicGame;
  artworkMode?: "cover-plus-icon" | "icon-only-compact" | "dual-artwork";
  onPlay?: () => void;
  onCreateRoom?: () => void;
}) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const ranked = isRankedGame(game);
  const canPlay = Boolean(game.rom_filename);
  const coverSrc = game.cover_url || game.url_image_title;

  return (
    <div className="flex flex-col md:flex-row md:items-stretch bg-carbon border-b border-charcoal rounded-none">
      {/* Arte flush izquierda */}
      <div className="flex items-end md:items-stretch shrink-0 border-b md:border-b-0 md:border-r border-charcoal">
        {artworkMode === "icon-only-compact" ? (
          <div className="relative z-20 md:-mt-12 ml-4 md:ml-0 border-t-2 border-x md:border-r-0 border-carbon bg-pure-black w-28 sm:w-32 flex items-center justify-center shrink-0">
            <GameIconTile
              src={game.url_icon}
              alt={`${game.title} icon`}
              size="xl"
              surface="pure-black"
              className="w-full h-full aspect-square"
            />
          </div>
        ) : (
          <div className="relative z-20 -mt-12 sm:-mt-16 md:-mt-20 ml-4 md:ml-0 w-28 sm:w-36 md:w-40 lg:w-44 aspect-[3/4] shrink-0 bg-pure-black border-t-2 border-r md:border-r-0 border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-8px_24px_rgba(0,0,0,0.75)] overflow-hidden">
            <GameImage
              src={coverSrc}
              alt={`${game.title} cover ${game.system}`}
              containerClassName="relative h-full w-full bg-pure-black"
              className="h-full w-full object-cover object-top"
              fallbackText={isEn ? "NO COVER" : "SIN PORTADA"}
            />
            {artworkMode === "cover-plus-icon" && (
              <div className="absolute bottom-0 right-0 z-10 border-t border-l border-charcoal bg-pure-black/95">
                <GameIconTile
                  src={game.url_icon}
                  alt={`${game.title} pixel icon`}
                  size="sm"
                  surface="pure-black"
                />
              </div>
            )}
          </div>
        )}

        {/* Identidad móvil */}
        <div className="md:hidden flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center gap-1">
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="font-display text-lg font-bold text-pure-white leading-tight truncate">
              {game.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray tabular-nums">
            <span className={cn("font-bold", getSystemAccentText(game.system))}>
              {game.system}
            </span>
            {game.year && (
              <>
                <span>·</span>
                <span>{game.year}</span>
              </>
            )}
            <span>·</span>
            <span className={ranked ? "text-arcade-amber font-bold" : "text-silver-gray"}>
              {ranked ? "1CC" : isEn ? "FREE PLAY" : "LIBRE"}
            </span>
          </div>
        </div>
      </div>

      {/* Centro/derecha */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Fila superior desktop */}
        <div className="hidden md:flex items-stretch border-b border-charcoal bg-pure-black">
          <div className="flex-1 min-w-0 px-4 py-3 flex items-center gap-3">
            {artworkMode !== "icon-only-compact" && (
              <GameIconTile
                src={game.url_icon}
                alt={`${game.title} icon`}
                size="sm"
                surface="obsidian"
                className="border border-charcoal"
              />
            )}
            <div className="min-w-0">
              <h1 className="font-display text-xl lg:text-2xl font-bold text-pure-white truncate tracking-tight">
                {game.title}
              </h1>
              {game.adb_title && game.adb_title !== game.title && (
                <p className="font-mono text-[10px] text-muted-gray truncate">
                  {game.adb_title}
                </p>
              )}
            </div>
          </div>

          <div className="shrink-0 flex items-stretch divide-x divide-charcoal border-l border-charcoal font-mono text-[11px] uppercase tracking-wider tabular-nums">
            <span className={cn("px-3.5 inline-flex items-center gap-1.5 bg-obsidian font-bold whitespace-nowrap", getSystemAccentText(game.system))}>
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
              {game.system}
            </span>
            {game.year && (
              <span className="px-3.5 inline-flex items-center bg-carbon text-silver-gray font-bold whitespace-nowrap">
                {game.year}
              </span>
            )}
            <span
              className={cn(
                "px-3.5 inline-flex items-center gap-1.5 bg-obsidian font-bold whitespace-nowrap",
                ranked ? "text-arcade-amber" : "text-muted-gray"
              )}
            >
              {ranked ? (
                <>
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  1CC RANKED
                </>
              ) : (
                <>{isEn ? "FREE PLAY" : "MODO LIBRE"}</>
              )}
            </span>
          </div>
        </div>

        {/* Fila de metadatos y descripción corta */}
        <div className="flex-1 flex flex-col justify-between bg-carbon">
          <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-silver-gray">
                {game.manufacturer && (
                  <span>
                    {t.games.developedBy}{" "}
                    <strong className="text-pure-white font-semibold">
                      {game.manufacturer}
                    </strong>
                  </span>
                )}
                {game.serie && (
                  <span className="text-arcade-magenta uppercase text-[11px]">
                    {"// "}
                    {game.serie}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-muted-gray">
                {game.genre && (
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-3 w-3 text-arcade-magenta" aria-hidden="true" />
                    {game.genre}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-arcade-magenta" aria-hidden="true" />
                  {game.nplayers || `${game.max_players}P`}
                  {game.is_coop ? (isEn ? " · Co-op" : " · Co-op") : ""}
                </span>
                {game.input_controls && (
                  <span className="inline-flex items-center gap-1.5">
                    <Cpu className="h-3 w-3 text-arcade-magenta" aria-hidden="true" />
                    {game.input_controls}
                  </span>
                )}
              </div>
            </div>

            {artworkMode === "dual-artwork" && game.url_image_marquee && (
              <div className="hidden lg:flex items-center justify-center bg-pure-black border border-charcoal px-3 py-1.5 h-12 max-w-[200px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={game.url_image_marquee}
                  alt=""
                  className="max-h-full w-auto object-contain"
                />
              </div>
            )}
          </div>

          {/* Barra de acciones flush inferior */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] divide-y sm:divide-y-0 sm:divide-x divide-charcoal border-t border-charcoal">
            <button
              type="button"
              disabled={!canPlay}
              onClick={onPlay}
              className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-pure-white hover:bg-silver-gray disabled:opacity-40 disabled:cursor-not-allowed text-pure-black font-display text-xs font-bold uppercase tracking-[0.16em] transition-colors rounded-none cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {canPlay
                ? t.common.playNow
                : isEn
                  ? "ROM UNAVAILABLE"
                  : "ROM NO DISPONIBLE"}
            </button>
            <button
              type="button"
              onClick={onCreateRoom}
              className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-obsidian hover:bg-arcade-magenta/20 text-pure-white font-mono text-[11px] font-bold uppercase tracking-wider transition-colors rounded-none cursor-pointer whitespace-nowrap"
            >
              <Wifi className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
              {isEn ? "Create Netplay Room" : "Crear Sala Netplay"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. GameStatsGrid (2x4 o 4x2 flush con iconos)                              */
/* -------------------------------------------------------------------------- */

export function GameStatsGrid({
  game,
  columns = 2,
  includeSpecs = false,
}: {
  game: PublicGame;
  columns?: 2 | 3 | 4;
  includeSpecs?: boolean;
}) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const ranked = isRankedGame(game);

  const cells: Array<{
    key: string;
    label: string;
    value: string;
    accent: string;
    icon?: React.ReactNode;
  }> = [
    {
      key: "downloads",
      label: isEn ? "DOWNLOADS" : "DESCARGAS",
      value: game.download_count.toLocaleString(numberLocale),
      accent: "text-pure-white",
      icon: <Download className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "playtime",
      label: isEn ? "PLAYTIME" : "TIEMPO JUGADO",
      value: formatPlayDuration(game.total_play_seconds),
      accent: "text-pure-white",
      icon: <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "players",
      label: isEn ? "PLAYERS" : "JUGADORES",
      value: game.nplayers || `${game.max_players}P`,
      accent: "text-silver-gray",
      icon: <Users className="h-4 w-4 sm:h-5 sm:w-5 text-silver-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "mode",
      label: isEn ? "MODE" : "MODO",
      value: ranked ? "1CC" : isEn ? "FREE" : "LIBRE",
      accent: ranked ? "text-arcade-amber" : "text-muted-gray",
      icon: ranked ? (
        <Flame className="h-4 w-4 sm:h-5 sm:w-5 text-arcade-amber shrink-0" aria-hidden="true" />
      ) : (
        <Gamepad2 className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />
      ),
    },
    {
      key: "coop",
      label: isEn ? "CO-OP" : "COOPERATIVO",
      value: game.is_coop ? (isEn ? "YES" : "SÍ") : "NO",
      accent: game.is_coop ? "text-arcade-magenta" : "text-muted-gray",
      icon: <Wifi className="h-4 w-4 sm:h-5 sm:w-5 text-arcade-magenta shrink-0" aria-hidden="true" />,
    },
    {
      key: "size",
      label: isEn ? "ROM SIZE" : "PESO ROM",
      value: formatBytes(game.size_bytes) || "—",
      accent: "text-pure-white",
      icon: <HardDrive className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "buttons",
      label: isEn ? "BUTTONS" : "BOTONES",
      value: game.input_buttons != null ? String(game.input_buttons) : "—",
      accent: "text-silver-gray",
      icon: <Cpu className="h-4 w-4 sm:h-5 sm:w-5 text-silver-gray shrink-0" aria-hidden="true" />,
    },
    {
      key: "year",
      label: isEn ? "YEAR" : "AÑO",
      value: game.year || "—",
      accent: "text-pure-white",
      icon: <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
    },
  ];

  if (includeSpecs) {
    const specCells: Array<{
      key: string;
      label: string;
      value: string | null | undefined;
      accent?: string;
      icon: React.ReactNode;
    }> = [
      {
        key: "system",
        label: isEn ? "SYSTEM" : "SISTEMA",
        value: game.system,
        accent: getSystemAccentText(game.system),
        icon: <Layers className={cn("h-4 w-4 shrink-0", getSystemAccentText(game.system))} aria-hidden="true" />,
      },
      {
        key: "genre",
        label: t.games.specGenre.toUpperCase(),
        value: game.genre,
        icon: <Sparkles className="h-4 w-4 text-arcade-magenta shrink-0" aria-hidden="true" />,
      },
      {
        key: "serie",
        label: isEn ? "SERIES" : "SERIE",
        value: game.serie,
        icon: <Hash className="h-4 w-4 text-silver-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "manufacturer",
        label: isEn ? "MANUFACTURER" : "FABRICANTE",
        value: game.manufacturer,
        icon: <Building2 className="h-4 w-4 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "controls",
        label: t.games.specControls.toUpperCase(),
        value: game.input_controls,
        icon: <Cpu className="h-4 w-4 text-silver-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "mame_ref",
        label: t.games.specMameRef.toUpperCase(),
        value: game.emulator_name,
        icon: <FileCode2 className="h-4 w-4 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "rom",
        label: t.games.specRom.toUpperCase(),
        value: game.game_name || game.slug,
        icon: <Archive className="h-4 w-4 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "alias",
        label: isEn ? "SHORT TITLE" : "ALIAS",
        value: game.short_title && game.short_title !== game.title ? game.short_title : null,
        icon: <Tag className="h-4 w-4 text-muted-gray shrink-0" aria-hidden="true" />,
      },
      {
        key: "max_score",
        label: isEn ? "MAX 1CC" : "TOPE 1CC",
        value: game.max_valid_score != null ? game.max_valid_score.toLocaleString(numberLocale) : null,
        accent: "text-arcade-amber",
        icon: <Trophy className="h-4 w-4 text-arcade-amber shrink-0" aria-hidden="true" />,
      },
      {
        key: "created_at",
        label: isEn ? "ARCHIVED" : "AGREGADO",
        value: game.created_at ? new Date(game.created_at).toLocaleDateString(numberLocale) : null,
        icon: <Calendar className="h-4 w-4 text-muted-gray shrink-0" aria-hidden="true" />,
      },
    ];

    for (const s of specCells) {
      if (!s.value) continue;
      cells.push({
        key: s.key,
        label: s.label,
        value: s.value,
        accent: s.accent ?? "text-pure-white",
        icon: s.icon,
      });
    }
  }

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "TELEMETRY & METRICS" : "TELEMETRÍA Y MÉTRICAS"}
        count={includeSpecs ? cells.length : undefined}
        icon={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div
        className={cn(
          "grid divide-x divide-y divide-charcoal bg-obsidian/70 font-mono tabular-nums",
          columns === 4
            ? "grid-cols-2 md:grid-cols-4"
            : columns === 3
              ? "grid-cols-2 sm:grid-cols-3"
              : "grid-cols-2"
        )}
      >
        {cells.map((cell) => (
          <div
            key={cell.key}
            className="px-3 py-3.5 flex flex-col items-center text-center gap-1 min-w-0"
          >
            <div
              className={cn(
                "inline-flex items-center justify-center gap-1.5 font-bold leading-tight max-w-full",
                cell.icon ? "text-lg sm:text-xl" : "text-xs sm:text-sm",
                cell.accent
              )}
            >
              {cell.icon}
              <span className="truncate">{cell.value}</span>
            </div>
            <div className="text-[10px] tracking-[0.14em] text-muted-gray truncate max-w-full">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. GameControlsPanel (controles + colores reales de botones arcade)        */
/* -------------------------------------------------------------------------- */

export function GameControlsPanel({ game }: { game: PublicGame }) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const buttonColors = React.useMemo(
    () => parseButtonColors(game.buttons_colors),
    [game.buttons_colors]
  );

  if (!game.input_controls && game.input_buttons == null && buttonColors.length === 0) {
    return null;
  }

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "CABINET CONTROLS" : "CONTROLES DEL GABINETE"}
        icon={<Cpu className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-2 divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono">
        <div className="px-3.5 py-3 space-y-0.5 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.12em] text-muted-gray">
            {isEn ? "Input" : "Palanca / Input"}
          </div>
          <div className="text-xs font-bold text-pure-white uppercase truncate">
            {game.input_controls || "—"}
          </div>
        </div>
        <div className="px-3.5 py-3 space-y-0.5 min-w-0">
          <div className="text-[10px] uppercase tracking-[0.12em] text-muted-gray">
            {isEn ? "Action Buttons" : "Botones de acción"}
          </div>
          <div className="text-xs font-bold text-pure-white tabular-nums">
            {game.input_buttons != null ? `${game.input_buttons}` : "—"}
          </div>
        </div>
      </div>

      {buttonColors.length > 0 && (
        <div className="grid grid-cols-[auto_1fr] divide-x divide-charcoal bg-carbon">
          <div className="px-3.5 py-2.5 flex items-center font-mono text-[10px] uppercase tracking-[0.12em] text-muted-gray bg-pure-black">
            {isEn ? "Palette" : "Botones"}
          </div>
          <div className="flex flex-wrap divide-x divide-charcoal">
            {buttonColors.map((btn) => (
              <div
                key={btn.key}
                className="px-3 py-2 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-silver-gray bg-obsidian/50"
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 border border-pure-white/30 shrink-0"
                  style={{ backgroundColor: btn.hex }}
                />
                <span>{btn.label}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. GameMediaShowcase (bento-grid / tabs-stage / archive-strip + lightbox)  */
/* -------------------------------------------------------------------------- */

export type MediaPresentation = "bento-grid" | "tabs-stage" | "archive-strip";

export function GameMediaShowcase({
  game,
  presentation = "bento-grid",
}: {
  game: PublicGame;
  presentation?: MediaPresentation;
}) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const assets = React.useMemo(
    () => buildGameMediaAssets(game, locale),
    [game, locale]
  );

  const [activeKey, setActiveKey] = React.useState<GameMediaAsset["key"]>(
    assets[0]?.key ?? "ingame"
  );
  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);

  const activeAsset =
    assets.find((item) => item.key === activeKey) ?? assets[0] ?? null;

  if (assets.length === 0) {
    return (
      <section className="border border-charcoal bg-carbon rounded-none">
        <GameSectionHeader
          title={isEn ? "MEDIA ARCHIVE" : "ARCHIVO MULTIMEDIA"}
          count={0}
          icon={<ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />}
        />
        <div
          className="p-8 bg-obsidian/70 flex flex-col items-center justify-center gap-2 font-mono text-xs text-muted-gray"
          style={FALLBACK_GRID_STYLE}
        >
          <ImageIcon className="h-6 w-6 text-muted-gray/70" aria-hidden="true" />
          <span>
            {isEn
              ? "No artwork available for this ROM."
              : "No hay artes ni capturas disponibles para esta ROM."}
          </span>
        </div>
      </section>
    );
  }

  const openLightboxByKey = (key: GameMediaAsset["key"]) => {
    const idx = assets.findIndex((a) => a.key === key);
    if (idx >= 0) setLightboxIdx(idx);
  };

  const renderBento = () => {
    const primaryWide = assets.find((a) => a.key === "ingame") ?? assets[0];
    const rest = assets.filter((a) => a.key !== primaryWide.key);

    return (
      <div className="flex flex-col divide-y divide-charcoal bg-obsidian/60">
        <button
          type="button"
          onClick={() => openLightboxByKey(primaryWide.key)}
          className="group relative aspect-[16/10] w-full bg-pure-black overflow-hidden text-left cursor-pointer"
        >
          <GameImage
            src={primaryWide.url}
            alt={`${game.title} — ${primaryWide.label}`}
            containerClassName="relative h-full w-full bg-pure-black"
            className="h-full w-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute bottom-0 inset-x-0 flex items-center justify-between px-3 py-2 bg-pure-black/90 border-t border-charcoal font-mono text-[10px] uppercase tracking-[0.14em] text-silver-gray">
            <span>{primaryWide.label}</span>
            <Maximize2 className="h-3 w-3 text-muted-gray group-hover:text-arcade-magenta transition-colors" aria-hidden="true" />
          </div>
        </button>

        {rest.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-charcoal">
            {rest.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => openLightboxByKey(item.key)}
                className="group flex flex-col bg-carbon hover:bg-graphite/60 transition-colors text-left cursor-pointer overflow-hidden"
              >
                <div
                  className={cn(
                    "aspect-[4/3] w-full bg-pure-black overflow-hidden flex items-center justify-center",
                    item.pixelated ? "p-3" : ""
                  )}
                >
                  <GameImage
                    src={item.url}
                    alt={`${game.title} — ${item.label}`}
                    containerClassName={cn(
                      "relative w-full h-full bg-pure-black flex items-center justify-center",
                      item.pixelated ? "max-h-16" : "h-full w-full"
                    )}
                    className={cn(
                      "h-full w-full transition-transform duration-300 group-hover:scale-105",
                      item.pixelated
                        ? "object-contain [image-rendering:pixelated]"
                        : item.aspect === "banner" || item.aspect === "tall"
                          ? "object-contain p-1.5"
                          : "object-cover"
                    )}
                  />
                </div>
                <div className="px-2.5 py-1.5 border-t border-charcoal flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-muted-gray group-hover:text-pure-white">
                  <span className="truncate">{item.label}</span>
                  <Maximize2 className="h-2.5 w-2.5 shrink-0 opacity-60 group-hover:text-arcade-magenta" aria-hidden="true" />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderStage = () => {
    if (!activeAsset) return null;
    return (
      <div className="bg-obsidian/70">
        <button
          type="button"
          onClick={() => openLightboxByKey(activeAsset.key)}
          className="group relative w-full h-[280px] sm:h-[360px] bg-pure-black flex items-center justify-center overflow-hidden border-b border-charcoal cursor-pointer"
        >
          {activeAsset.pixelated ? (
            <GameIconTile
              src={activeAsset.url}
              alt={`${game.title} — ${activeAsset.label}`}
              size="xl"
              surface="obsidian"
              className="border border-charcoal scale-125"
            />
          ) : (
            <GameImage
              src={activeAsset.url}
              alt={`${game.title} — ${activeAsset.label}`}
              containerClassName="relative h-full w-full bg-pure-black flex items-center justify-center"
              className={cn(
                "h-full w-full",
                activeAsset.aspect === "wide" ? "object-contain sm:object-cover" : "object-contain p-3"
              )}
            />
          )}
          <div className="absolute top-0 right-0 border-l border-b border-charcoal bg-pure-black/90 px-3 py-1.5 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-silver-gray group-hover:text-arcade-magenta">
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            <span>{isEn ? "Expand" : "Ampliar"}</span>
          </div>
          <div className="absolute bottom-0 left-0 border-t border-r border-charcoal bg-pure-black/90 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-pure-white">
            {activeAsset.label}
          </div>
        </button>

        {/* Selector horizontal tipo filmstrip */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 divide-x divide-y md:divide-y-0 divide-charcoal bg-pure-black">
          {assets.map((item) => {
            const selected = item.key === activeAsset.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveKey(item.key)}
                className={cn(
                  "px-2 py-2.5 flex flex-col items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer",
                  selected
                    ? "bg-carbon text-pure-white shadow-[inset_0_-2px_0_#FF2A85]"
                    : "bg-pure-black text-muted-gray hover:bg-obsidian hover:text-pure-white"
                )}
              >
                <div className="h-8 w-full flex items-center justify-center overflow-hidden bg-obsidian border border-charcoal/70">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt=""
                    className={cn(
                      "max-h-full max-w-full",
                      item.pixelated ? "h-6 w-6 object-contain [image-rendering:pixelated]" : "object-contain"
                    )}
                  />
                </div>
                <span className="truncate w-full text-center">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderArchiveStrip = () => (
    <div className="divide-y divide-charcoal bg-obsidian/50">
      {assets.map((item, idx) => (
        <button
          key={item.key}
          type="button"
          onClick={() => setLightboxIdx(idx)}
          className="group w-full grid grid-cols-[64px_1fr_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors text-left cursor-pointer"
        >
          <div className="h-12 bg-pure-black p-1.5 flex items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.url}
              alt={item.label}
              className={cn(
                "max-h-full max-w-full",
                item.pixelated ? "h-7 w-7 object-contain [image-rendering:pixelated]" : "object-contain"
              )}
            />
          </div>
          <div className="px-3.5 py-2 flex items-center justify-between gap-2 min-w-0">
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-pure-white truncate group-hover:text-arcade-magenta transition-colors">
              {item.label}
            </span>
            <span className="font-mono text-[10px] uppercase text-muted-gray hidden sm:inline">
              {item.key.toUpperCase()} · WEBP
            </span>
          </div>
          <div className="w-11 flex items-center justify-center bg-obsidian text-muted-gray group-hover:text-arcade-magenta">
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
        </button>
      ))}
    </div>
  );

  const lightboxItem = lightboxIdx !== null ? assets[lightboxIdx] : null;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "MEDIA & ARTWORK" : "GALERÍA Y PRESENTACIONES"}
        count={assets.length}
        icon={<ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />}
      />

      {presentation === "tabs-stage"
        ? renderStage()
        : presentation === "archive-strip"
          ? renderArchiveStrip()
          : renderBento()}

      {lightboxItem && lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/92 flex items-center justify-center p-4"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="max-w-4xl w-full bg-carbon border border-steel rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-charcoal bg-pure-black px-4 py-2.5">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-pure-white">
                {game.title} — {lightboxItem.label}
              </span>
              <div className="flex items-center divide-x divide-charcoal border border-charcoal">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + assets.length) % assets.length)
                  }
                  aria-label="Anterior"
                  className="p-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % assets.length)}
                  aria-label="Siguiente"
                  className="p-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Cerrar"
                  className="p-1.5 bg-obsidian hover:bg-arcade-magenta text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="bg-pure-black p-4 flex items-center justify-center min-h-[320px] max-h-[75vh]">
              {lightboxItem.pixelated ? (
                <GameIconTile
                  src={lightboxItem.url}
                  alt={lightboxItem.label}
                  size="xl"
                  surface="obsidian"
                  className="border border-charcoal scale-150"
                />
              ) : (
                <GameImage
                  src={lightboxItem.url}
                  alt={`${game.title} — ${lightboxItem.label}`}
                  containerClassName="relative w-full max-h-[68vh] flex items-center justify-center bg-pure-black"
                  className="max-w-full max-h-[68vh] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. GameSpecsGrid                                                           */
/* -------------------------------------------------------------------------- */

export function GameSpecsGrid({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";

  const rows = [
    { label: isEn ? "System" : "Sistema", value: game.system },
    { label: t.games.specGenre, value: game.genre },
    { label: isEn ? "Series" : "Serie", value: game.serie },
    { label: isEn ? "Manufacturer" : "Fabricante", value: game.manufacturer },
    { label: isEn ? "Year" : "Año", value: game.year },
    {
      label: t.games.specPlayers,
      value: game.nplayers || (game.players ? `${game.players}P` : null),
    },
    { label: t.games.specControls, value: game.input_controls },
    { label: t.games.specMameRef, value: game.emulator_name },
    { label: t.games.specRom, value: game.game_name || game.slug },
    {
      label: isEn ? "Short Title" : "Alias",
      value:
        game.short_title && game.short_title !== game.title
          ? game.short_title
          : null,
    },
    {
      label: isEn ? "Max Score" : "Tope 1CC",
      value:
        game.max_valid_score != null
          ? game.max_valid_score.toLocaleString(numberLocale)
          : null,
    },
    {
      label: isEn ? "Archived" : "Agregado",
      value: game.created_at
        ? new Date(game.created_at).toLocaleDateString(numberLocale)
        : null,
    },
  ].filter((row): row is { label: string; value: string } => Boolean(row.value));

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={t.games.specsTitle.toUpperCase()}
        count={rows.length}
        icon={<FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <dl className="divide-y divide-charcoal font-mono text-xs bg-obsidian/60">
        {rows.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[120px_1fr] divide-x divide-charcoal"
          >
            <dt className="px-3 py-2.5 text-[10px] uppercase tracking-[0.12em] text-muted-gray bg-pure-black/60 flex items-center">
              {row.label}
            </dt>
            <dd className="px-3 py-2.5 text-pure-white font-semibold tabular-nums truncate flex items-center justify-end text-right">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. GamePreservationPanel (ROM, tamaño, CRC32, SHA-256, IPFS CID + copy)    */
/* -------------------------------------------------------------------------- */

export function GamePreservationPanel({ game }: { game: PublicGame }) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const [copiedKey, setCopiedKey] = React.useState<string | null>(null);

  const items = [
    { key: "rom", label: "ROM", value: game.rom_filename },
    { key: "size", label: isEn ? "SIZE" : "PESO", value: formatBytes(game.size_bytes) },
    { key: "crc32", label: "CRC32", value: game.crc32 },
    { key: "sha256", label: "SHA-256", value: game.sha256 },
    { key: "cid", label: "IPFS CID", value: game.ipfs_cid },
  ].filter((item): item is { key: string; label: string; value: string } =>
    Boolean(item.value)
  );

  if (items.length === 0) return null;

  const handleCopy = (key: string, value: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
  };

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "PRESERVATION & HASHES" : "PRESERVACIÓN Y HASHES"}
        icon={<Archive className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="divide-y divide-charcoal font-mono text-[11px] bg-obsidian/70">
        {items.map((item) => (
          <div
            key={item.key}
            className="grid grid-cols-[76px_1fr_auto] items-stretch divide-x divide-charcoal"
          >
            <div className="px-2.5 py-2.5 bg-pure-black/70 text-[10px] uppercase tracking-[0.12em] text-muted-gray flex items-center">
              {item.label}
            </div>
            <div
              className="px-3 py-2.5 text-silver-gray truncate flex items-center select-all"
              title={item.value}
            >
              {item.value}
            </div>
            <button
              type="button"
              onClick={() => handleCopy(item.key, item.value)}
              aria-label={`Copiar ${item.label}`}
              className="w-9 flex items-center justify-center bg-obsidian hover:bg-graphite text-muted-gray hover:text-pure-white transition-colors cursor-pointer"
            >
              {copiedKey === item.key ? (
                <Check className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. GameHistoryPanel                                                       */
/* -------------------------------------------------------------------------- */

export function GameHistoryPanel({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const [expanded, setExpanded] = React.useState(false);

  if (!game.history) return null;

  const isLong = game.history.length > 360;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={t.games.historyTitle.toUpperCase()}
        icon={<BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
        right={
          isLong ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="px-3 border-l border-charcoal bg-obsidian hover:bg-graphite inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-silver-gray hover:text-pure-white cursor-pointer"
            >
              {expanded ? (
                <>
                  <span>{isEn ? "Less" : "Menos"}</span>
                  <ChevronUp className="h-3 w-3" />
                </>
              ) : (
                <>
                  <span>{isEn ? "More" : "Más"}</span>
                  <ChevronDown className="h-3 w-3" />
                </>
              )}
            </button>
          ) : null
        }
      />
      <div className="p-4 sm:p-5 bg-obsidian/50 space-y-3">
        <p
          className={cn(
            "text-sm text-silver-gray whitespace-pre-line leading-relaxed",
            !expanded && isLong && "line-clamp-5"
          )}
        >
          {game.history}
        </p>
        {game.history_copyright_long && (
          <p className="pt-3 border-t border-charcoal font-mono text-[10px] text-muted-gray">
            {game.history_copyright_long}
          </p>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. GameVideoPanel (poster click-to-play)                                  */
/* -------------------------------------------------------------------------- */

export function GameVideoPanel({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const [activated, setActivated] = React.useState(false);

  if (!game.youtube_video_id) return null;

  const poster = game.url_image_ingame || game.url_image_title || game.cover_url;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={t.games.gameplayTitle.toUpperCase()}
        icon={<Video className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="aspect-video w-full bg-pure-black relative overflow-hidden">
        {activated ? (
          <iframe
            src={`https://www.youtube.com/embed/${game.youtube_video_id}?autoplay=1`}
            title={`${game.title} gameplay`}
            className="w-full h-full"
            allowFullScreen
            allow="autoplay; encrypted-media"
          />
        ) : (
          <button
            type="button"
            onClick={() => setActivated(true)}
            className="group relative h-full w-full flex items-center justify-center bg-pure-black cursor-pointer"
          >
            {poster ? (
              <GameImage
                src={poster}
                alt={`${game.title} video preview`}
                containerClassName="relative h-full w-full bg-pure-black"
                className="h-full w-full object-cover opacity-55 group-hover:opacity-75 transition-opacity"
              />
            ) : (
              <div className="h-full w-full" style={FALLBACK_GRID_STYLE} />
            )}
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-obsidian/35">
              <div className="h-14 w-14 border border-pure-white/40 bg-pure-black/90 group-hover:bg-arcade-magenta group-hover:border-arcade-magenta flex items-center justify-center transition-colors">
                <Play className="h-6 w-6 text-pure-white fill-current ml-0.5" aria-hidden="true" />
              </div>
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-pure-white bg-pure-black/90 border border-charcoal px-2.5 py-1">
                {isEn ? "LOAD YOUTUBE GAMEPLAY" : "CARGAR VIDEO GAMEPLAY"}
              </span>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. GameActionLinksBar (grid flush de navegación interna)                  */
/* -------------------------------------------------------------------------- */

export function GameActionLinksBar({
  game,
  onCreateRoom,
}: {
  game: PublicGame;
  onCreateRoom?: () => void;
}) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";

  const cards = [
    {
      key: "rankings",
      title: isEn ? "Top 1CC Rankings" : "Rankings 1CC",
      description: isEn
        ? "See who leads the global arcade boards."
        : "Mira quién lidera las tablas arcade.",
      icon: <Trophy className="h-7 w-7 text-arcade-amber shrink-0" aria-hidden="true" />,
      href: "#rankings",
    },
    {
      key: "create-room",
      title: isEn ? "Create a Room" : "Crear Sala Netplay",
      description: isEn
        ? "Invite friends to play online in seconds."
        : "Invita amigos a jugar online al instante.",
      icon: <Wifi className="h-7 w-7 text-arcade-magenta shrink-0" aria-hidden="true" />,
      onClick: onCreateRoom,
      featured: true,
    },
    {
      key: "rooms",
      title: isEn ? "Live Rooms" : "Salas en Vivo",
      description: isEn
        ? "Join open multiplayer matches right now."
        : "Únete a partidas abiertas ahora mismo.",
      icon: <Users className="h-7 w-7 text-pure-white shrink-0" aria-hidden="true" />,
      href: "#rooms",
    },
    {
      key: "wiki",
      title: isEn ? "How 1CC Works" : "¿Cómo funciona el 1CC?",
      description: isEn
        ? "Quick guide to one-credit score runs."
        : "Guía rápida para récords de 1 crédito.",
      icon: <BookOpen className="h-7 w-7 text-silver-gray shrink-0" aria-hidden="true" />,
      href: "#wiki",
    },
    {
      key: "system",
      title: isEn ? `More ${game.system} Games` : `Más juegos ${game.system}`,
      description: isEn
        ? "Explore more classics from this arcade board."
        : "Explora más clásicos de esta misma placa.",
      icon: <Gamepad2 className="h-7 w-7 text-arcade-magenta shrink-0" aria-hidden="true" />,
      href: "#catalog",
      wide: true,
    },
  ];

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "EXPLORE & PLAY MORE" : "EXPLORA Y SIGUE JUGANDO"}
        icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-charcoal bg-obsidian/60">
        {cards.map((card) => {
          const inner = (
            <div className="flex items-center gap-4 w-full min-w-0">
              <div
                className={cn(
                  "h-14 w-14 shrink-0 border flex items-center justify-center transition-colors",
                  card.featured
                    ? "border-arcade-magenta/60 bg-arcade-magenta/10 group-hover:bg-arcade-magenta/20"
                    : "border-charcoal bg-pure-black group-hover:border-steel"
                )}
              >
                {card.icon}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5 text-left">
                <div className="font-display text-sm font-bold text-pure-white group-hover:text-arcade-magenta transition-colors truncate">
                  {card.title}
                </div>
                <p className="font-sans text-xs text-muted-gray leading-snug line-clamp-2">
                  {card.description}
                </p>
              </div>
              <ExternalLink
                className="h-4 w-4 shrink-0 text-muted-gray group-hover:text-pure-white transition-colors"
                aria-hidden="true"
              />
            </div>
          );

          const cellClasses = cn(
            "group p-4 flex items-center transition-colors cursor-pointer border-t first:border-t-0 border-charcoal",
            card.featured
              ? "bg-arcade-magenta/10 hover:bg-arcade-magenta/20"
              : "bg-carbon hover:bg-graphite/70",
            card.wide ? "sm:col-span-2" : ""
          );

          if (card.onClick) {
            return (
              <button
                key={card.key}
                type="button"
                onClick={card.onClick}
                aria-label={card.title || t.games.linkRooms}
                className={cellClasses}
              >
                {inner}
              </button>
            );
          }

          return (
            <a
              key={card.key}
              href={card.href}
              onClick={(e) => e.preventDefault()}
              className={cellClasses}
            >
              {inner}
            </a>
          );
        })}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. GameLeaderboardPreview (slot opcional estilo tabla densa perfil)       */
/* -------------------------------------------------------------------------- */

export function GameLeaderboardPreview({
  records,
}: {
  records: GameTopRecordMock[];
}) {
  const { locale } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameSectionHeader
        title={isEn ? "TOP 1CC RECORDS (MOCK SLOT)" : "TOP RÉCORDS 1CC (SLOT MOCK)"}
        count={records.length}
        icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="divide-y divide-charcoal">
        {records.map((rec) => (
          <div
            key={rec.id}
            className="grid grid-cols-[44px_38px_1fr_auto] sm:grid-cols-[44px_40px_1fr_100px_120px_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors font-mono tabular-nums"
          >
            <div className={cn("flex items-center justify-center bg-pure-black text-xs font-bold gap-0.5", getRankCellAccent(rec.rank))}>
              <Hash className="h-2.5 w-2.5 opacity-70" aria-hidden="true" />
              {rec.rank}
            </div>
            <div className="bg-obsidian p-1 flex items-center justify-center">
              <DiceBearAvatar
                seed={rec.avatar_seed}
                fallbackSeed={rec.username}
                size={32}
                alt={rec.username}
                className="!w-7 !h-7 !border-0 !p-0"
              />
            </div>
            <div className="px-3 py-2 flex items-center gap-2 min-w-0">
              <CountryFlag
                code={rec.country_code}
                className="h-3 w-4 shrink-0 border border-charcoal"
              />
              <span className="font-display text-xs sm:text-sm font-bold text-pure-white truncate">
                <UsernameWithBadge
                  username={rec.username}
                  isSupporter={rec.is_supporter}
                  globalPoints={rec.global_points}
                />
              </span>
              <span className="hidden md:inline text-[10px] text-muted-gray ml-auto">
                {formatRelativeDate(rec.achieved_at, locale)}
              </span>
            </div>
            <div className="hidden sm:flex items-center justify-center text-[10px] font-bold uppercase tracking-wider px-2">
              {rec.verification_status === "verified" ? (
                <span className="inline-flex items-center gap-1 text-arcade-magenta">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  OK
                </span>
              ) : (
                <span className="text-muted-gray">1CC</span>
              )}
            </div>
            <div className="hidden sm:flex items-center justify-end px-3 text-xs font-bold text-pure-white">
              {rec.score.toLocaleString(numberLocale)}
            </div>
            <div className="flex items-stretch">
              {rec.has_replay ? (
                <button
                  type="button"
                  className="px-3 flex items-center gap-1 bg-arcade-magenta/90 hover:bg-arcade-magenta text-pure-white text-[10px] font-bold uppercase tracking-wider cursor-pointer"
                >
                  <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                  <span className="hidden sm:inline">Replay</span>
                </button>
              ) : (
                <div className="px-3 flex items-center justify-center text-[10px] text-muted-gray">
                  —
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
