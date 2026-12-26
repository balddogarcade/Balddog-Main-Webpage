"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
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
  Loader2,
  Maximize2,
  Play,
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
import { GameImage } from "@/components/games/game-image";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { CountryFlag } from "@/components/country-flag";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { useAuth } from "@/components/auth/auth-context";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import { formatPlayDuration, type LatestReplayItem } from "@/lib/arcade-stats";
import { getGlobalPointsByUsernames } from "@/lib/arcade-profile";
import { fetchClanTagsForUsers } from "@/lib/clan-tags";
import { formatRelativeDate } from "@/lib/profile-data";
import {
  buildLeaderboardReplayItem,
  type LeaderboardReplayRow,
} from "@/lib/replay-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getSupporterUsernames } from "@/lib/supporters";
import { trackModal, trackNavigation } from "@/lib/analytics";
import { recordNonFatal } from "@/lib/diagnostics";
import { cn } from "@/lib/utils";

const FALLBACK_GRID_STYLE: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
  backgroundSize: "24px 24px",
};

function getSystemAccentText(system?: string | null): string {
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

function formatBytes(bytes?: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}

function isRankedGame(game: PublicGame): boolean {
  return Boolean(game.score_config?.lboard && String(game.score_config.lboard).trim());
}

/* -------------------------------------------------------------------------- */
/* SectionHeader                                                              */
/* -------------------------------------------------------------------------- */

export function GameDetailSectionHeader({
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
/* IconTile                                                                   */
/* -------------------------------------------------------------------------- */

export function GameDetailIconTile({
  src,
  alt,
  className,
}: {
  src?: string | null;
  alt: string;
  className?: string;
}) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const effectiveSrc = src?.trim() || null;
  const showFallback = !effectiveSrc || failedSrc === effectiveSrc;

  return (
    <div
      className={cn(
        "shrink-0 flex items-center justify-center rounded-none overflow-hidden select-none bg-obsidian",
        className
      )}
    >
      {showFallback ? (
        <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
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

/* -------------------------------------------------------------------------- */
/* MarqueeBanner (sobre Telemetría y Métricas cuando existe)                  */
/* -------------------------------------------------------------------------- */

export function GameDetailMarqueeBanner({ game }: { game: PublicGame }) {
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);
  const marqueeSrc = game.url_image_marquee?.trim() || null;

  if (!marqueeSrc || failedSrc === marqueeSrc) {
    return null;
  }

  return (
    <div className="w-full border border-charcoal bg-pure-black px-4 py-3 flex items-center justify-center overflow-hidden rounded-none">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={marqueeSrc}
        alt={`${game.title} — marquee arcade ${game.system}`}
        onError={() => setFailedSrc(marqueeSrc)}
        className="max-h-24 sm:max-h-28 w-auto max-w-full object-contain"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* RomCard (columna derecha: icono + título + 16:9 + portada grande + 2 CTA)  */
/* -------------------------------------------------------------------------- */

export function GameDetailRomCard({
  game,
  canPlay,
  onPlay,
  onCreateRoom,
  onReportBug,
}: {
  game: PublicGame;
  canPlay: boolean;
  onPlay: () => void;
  onCreateRoom: () => void;
  onReportBug: () => void;
}) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const bannerSrc = game.url_image_ingame || game.url_image_title || game.cover_url;
  const coverSrc = game.cover_url || game.url_image_title;
  const bugLabel = isEn ? "Report a bug" : "Reportar bug";

  return (
    <article className="border border-charcoal bg-carbon rounded-none overflow-hidden">
      <header className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-12 sm:w-14 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          <GameDetailIconTile
            src={game.url_icon}
            alt={`${game.title} — icono ${game.system}`}
            className="h-9 w-9"
          />
        </div>
        <div className="flex-1 min-w-0 px-3.5 py-2.5 flex flex-col justify-center">
          <h1 className="font-display text-base sm:text-lg font-bold leading-snug text-pure-white truncate">
            {game.title}
          </h1>
          {game.manufacturer && (
            <p className="font-mono text-[11px] text-muted-gray truncate">
              {game.manufacturer}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onReportBug}
          title={bugLabel}
          aria-label={bugLabel}
          className="shrink-0 w-12 sm:w-14 flex items-center justify-center border-l border-charcoal bg-obsidian hover:bg-graphite transition-colors cursor-pointer"
        >
          <span aria-hidden="true" className="text-base leading-none">
            🐞
          </span>
        </button>
      </header>

      <div className="relative aspect-[16/9] w-full bg-pure-black overflow-hidden border-b border-charcoal">
        <GameImage
          src={bannerSrc}
          alt={`${game.title} — captura gameplay ${game.system}`}
          widthHint={800}
          containerClassName="relative h-full w-full bg-pure-black"
          className="h-full w-full object-cover object-center"
          fallbackText={isEn ? "NO IMAGE" : "SIN IMAGEN"}
        />
      </div>

      <div className="flex items-stretch bg-carbon">
        <div className="relative z-20 -mt-24 sm:-mt-28 md:-mt-32 w-40 sm:w-44 md:w-48 shrink-0 aspect-[3/4] bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-10px_28px_rgba(0,0,0,0.85)] overflow-hidden">
          <GameImage
            src={coverSrc}
            alt={`${game.title} — portada arcade ${game.system}`}
            widthHint={384}
            containerClassName="relative h-full w-full bg-pure-black"
            className="h-full w-full object-cover object-top"
            fallbackText={isEn ? "NO COVER" : "SIN PORTADA"}
          />
        </div>

        <div className="flex-1 min-w-0 flex flex-col divide-y divide-charcoal">
          <button
            type="button"
            disabled={!canPlay}
            onClick={onPlay}
            className="flex-1 min-h-[48px] px-4 inline-flex items-center justify-center gap-2 bg-arcade-magenta hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-pure-white font-display text-xs sm:text-sm font-bold uppercase tracking-[0.16em] transition-all cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            {canPlay
              ? t.common.playNow
              : isEn
                ? "ROM UNAVAILABLE"
                : "ROM NO DISPONIBLE"}
          </button>
          <button
            type="button"
            onClick={onCreateRoom}
            className="flex-1 min-h-[48px] px-4 inline-flex items-center justify-center gap-2 bg-obsidian hover:bg-graphite text-pure-white font-mono text-[11px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            <Wifi className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
            NETPLAY
          </button>
        </div>
      </div>
    </article>
  );
}

/* -------------------------------------------------------------------------- */
/* StatsGrid unificado (métricas + ficha técnica, todas las celdas con icono) */
/* -------------------------------------------------------------------------- */

export function GameDetailStatsGrid({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const ranked = isRankedGame(game);

  const cells: Array<{
    key: string;
    label: string;
    value: string;
    accent: string;
    icon: React.ReactNode;
    large?: boolean;
  }> = [
    {
      key: "downloads",
      label: isEn ? "DOWNLOADS" : "DESCARGAS",
      value: game.download_count.toLocaleString(numberLocale),
      accent: "text-pure-white",
      icon: <Download className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
      large: true,
    },
    {
      key: "playtime",
      label: isEn ? "PLAYTIME" : "TIEMPO JUGADO",
      value: formatPlayDuration(game.total_play_seconds),
      accent: "text-pure-white",
      icon: <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
      large: true,
    },
    {
      key: "players",
      label: isEn ? "PLAYERS" : "JUGADORES",
      value: game.nplayers || `${game.max_players}P`,
      accent: "text-silver-gray",
      icon: <Users className="h-4 w-4 sm:h-5 sm:w-5 text-silver-gray shrink-0" aria-hidden="true" />,
      large: true,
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
      large: true,
    },
    {
      key: "coop",
      label: isEn ? "CO-OP" : "COOPERATIVO",
      value: game.is_coop ? (isEn ? "YES" : "SÍ") : "NO",
      accent: game.is_coop ? "text-arcade-magenta" : "text-muted-gray",
      icon: <Wifi className="h-4 w-4 sm:h-5 sm:w-5 text-arcade-magenta shrink-0" aria-hidden="true" />,
      large: true,
    },
    {
      key: "size",
      label: isEn ? "ROM SIZE" : "PESO ROM",
      value: formatBytes(game.size_bytes) || "—",
      accent: "text-pure-white",
      icon: <HardDrive className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
      large: true,
    },
    {
      key: "buttons",
      label: isEn ? "BUTTONS" : "BOTONES",
      value: game.input_buttons != null ? String(game.input_buttons) : "—",
      accent: "text-silver-gray",
      icon: <Cpu className="h-4 w-4 sm:h-5 sm:w-5 text-silver-gray shrink-0" aria-hidden="true" />,
      large: true,
    },
    {
      key: "year",
      label: isEn ? "YEAR" : "AÑO",
      value: game.year || "—",
      accent: "text-pure-white",
      icon: <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-muted-gray shrink-0" aria-hidden="true" />,
      large: true,
    },
  ];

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

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
        title={isEn ? "TELEMETRY & METRICS" : "TELEMETRÍA Y MÉTRICAS"}
        count={cells.length}
        icon={<BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />}
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 divide-x divide-y divide-charcoal bg-obsidian/70 font-mono tabular-nums">
        {cells.map((cell) => (
          <div
            key={cell.key}
            className="px-3 py-3.5 flex flex-col items-center text-center gap-1 min-w-0"
          >
            <div
              className={cn(
                "inline-flex items-center justify-center gap-1.5 font-bold leading-tight max-w-full",
                cell.large ? "text-lg sm:text-xl" : "text-xs sm:text-sm",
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
/* Leaderboard 1CC real desde Supabase (`get_game_leaderboard_v2`)            */
/* -------------------------------------------------------------------------- */

interface GameLeaderRow extends LeaderboardReplayRow {
  rank: number;
  clan_tag?: string | null;
}

export function GameDetailLeaderboard({
  game,
  onPlayReplay,
}: {
  game: PublicGame;
  onPlayReplay: (replay: LatestReplayItem) => void;
}) {
  const { locale } = useTranslation();
  const { user } = useAuth();
  const isEn = locale === "en";
  const numberLocale = isEn ? "en-US" : "es-ES";
  const isAuthenticated = Boolean(user);

  const [rows, setRows] = React.useState<GameLeaderRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState(false);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setLoadError(false);
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase.rpc("get_game_leaderboard_v2", {
          p_game_id: game.id,
        });
        if (error) throw error;
        if (!active || !Array.isArray(data)) return;

        const rawRows = data as LeaderboardReplayRow[];
        const usernames = rawRows.map((r) => r.username);
        const missingReplayPaths =
          isAuthenticated && rawRows.some((r) => !r.replay_path);

        const [supporters, globalPointsMap, clanTags, fallbackScores] = await Promise.all([
          getSupporterUsernames(usernames).catch(() => new Set<string>()),
          getGlobalPointsByUsernames(usernames).catch(() => new Map<string, number>()),
          fetchClanTagsForUsers(supabase, rawRows.map((r) => r.user_id)),
          missingReplayPaths
            ? supabase
                .from("high_scores")
                .select("user_id, replay_path, replay_size_bytes, achieved_at")
                .eq("game_id", game.id)
                .then(({ data: hsData }) =>
                  Array.isArray(hsData)
                    ? new Map(
                        hsData.map((h) => [
                          h.user_id as string,
                          h as {
                            user_id: string;
                            replay_path: string | null;
                            replay_size_bytes: number | null;
                            achieved_at: string | null;
                          },
                        ])
                      )
                    : new Map()
                )
            : Promise.resolve(new Map()),
        ]);

        if (!active) return;

        setRows(
          rawRows.slice(0, 10).map((r, idx) => {
            const hs = fallbackScores.get(r.user_id);
            return {
              ...r,
              rank: idx + 1,
              replay_path: r.replay_path ?? hs?.replay_path ?? null,
              replay_size_bytes: r.replay_size_bytes ?? hs?.replay_size_bytes ?? null,
              achieved_at: r.achieved_at ?? hs?.achieved_at ?? null,
              is_supporter: supporters.has(r.username),
              global_points: globalPointsMap.get(r.username) ?? null,
              clan_tag: clanTags.get(r.user_id) ?? null,
            };
          })
        );
      } catch (err) {
        recordNonFatal(err, { area: "game_detail", action: "load_leaderboard" });
        if (active) {
          setLoadError(true);
          setRows([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [game.id, isAuthenticated]);

  const supabaseBaseUrl = getSupabaseConfig().url;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
        title={isEn ? "TOP 1CC RECORDS" : "TOP RÉCORDS 1CC"}
        count={loading ? undefined : rows.length}
        icon={<Award className="h-3.5 w-3.5" aria-hidden="true" />}
      />

      {loading ? (
        <div className="p-5 flex items-center justify-center gap-2 font-mono text-xs text-muted-gray bg-obsidian/60">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-arcade-magenta" aria-hidden="true" />
          <span>{isEn ? "Loading records..." : "Cargando récords..."}</span>
        </div>
      ) : loadError ? (
        <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/60">
          {isEn
            ? "Could not load records right now."
            : "No se pudieron cargar los récords en este momento."}
        </div>
      ) : rows.length === 0 ? (
        <div className="p-5 font-mono text-xs text-muted-gray bg-obsidian/60">
          {isEn
            ? "No 1CC records logged for this game yet. Be the first!"
            : "Aún no hay récords 1CC registrados para este juego. ¡Sé el primero!"}
        </div>
      ) : (
        <div className="divide-y divide-charcoal">
          {rows.map((rec) => {
            const replayItem = buildLeaderboardReplayItem(
              rec,
              game,
              supabaseBaseUrl
            );
            const profileHref = localizePath(
              `/u/${encodeURIComponent(rec.username)}`,
              locale
            );

            return (
              <div
                key={`${rec.user_id}-${rec.rank}`}
                className="grid grid-cols-[44px_38px_1fr_auto] sm:grid-cols-[44px_40px_1fr_84px_120px_auto] items-stretch divide-x divide-charcoal bg-carbon hover:bg-graphite/60 transition-colors font-mono tabular-nums"
              >
                <div
                  className={cn(
                    "flex items-center justify-center bg-pure-black text-xs font-bold gap-0.5",
                    getRankCellAccent(rec.rank)
                  )}
                >
                  <Hash className="h-2.5 w-2.5 opacity-70" aria-hidden="true" />
                  {rec.rank}
                </div>

                <div className="bg-obsidian p-1 flex items-center justify-center">
                  <Link href={profileHref} className="block">
                    <DiceBearAvatar
                      seed={rec.avatar_seed}
                      fallbackSeed={rec.username}
                      size={32}
                      alt={rec.username}
                      className="!w-7 !h-7 !border-0 !p-0"
                    />
                  </Link>
                </div>

                <div className="px-3 py-2 flex items-center gap-2 min-w-0">
                  {rec.country_code && (
                    <CountryFlag
                      code={rec.country_code}
                      className="h-3 w-4 shrink-0 border border-charcoal"
                    />
                  )}
                  <Link
                    href={profileHref}
                    onClick={() =>
                      trackNavigation(profileHref, "game_detail_leaderboard", rec.username)
                    }
                    className="font-display text-xs sm:text-sm font-bold text-pure-white hover:text-arcade-magenta transition-colors truncate"
                  >
                    <UsernameWithBadge
                      username={rec.username}
                      clanTag={rec.clan_tag}
                      isSupporter={rec.is_supporter}
                      globalPoints={rec.global_points ?? undefined}
                    />
                  </Link>
                  {rec.achieved_at && (
                    <span className="hidden md:inline text-[10px] text-muted-gray ml-auto whitespace-nowrap">
                      {formatRelativeDate(rec.achieved_at, locale)}
                    </span>
                  )}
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
                  {replayItem ? (
                    <button
                      type="button"
                      onClick={() => {
                        onPlayReplay(replayItem);
                        trackModal("replay_player", "open", `${game.slug}:${rec.username}`);
                      }}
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
            );
          })}
        </div>
      )}
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* HistoryPanel                                                               */
/* -------------------------------------------------------------------------- */

export function GameDetailHistoryPanel({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const [expanded, setExpanded] = React.useState(false);

  if (!game.history) return null;

  const isLong = game.history.length > 360;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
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
                  <ChevronUp className="h-3 w-3" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>{isEn ? "More" : "Más"}</span>
                  <ChevronDown className="h-3 w-3" aria-hidden="true" />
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
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* VideoPanel (poster click-to-play)                                          */
/* -------------------------------------------------------------------------- */

export function GameDetailVideoPanel({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const [activated, setActivated] = React.useState(false);

  if (!game.youtube_video_id) return null;

  const poster = game.url_image_ingame || game.url_image_title || game.cover_url;

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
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
            onClick={() => {
              setActivated(true);
              trackModal("game_youtube_video", "open", game.slug);
            }}
            className="group relative h-full w-full flex items-center justify-center bg-pure-black cursor-pointer"
          >
            {poster ? (
              <GameImage
                src={poster}
                alt={`${game.title} — vista previa gameplay ${game.system}`}
                widthHint={640}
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
/* MediaGallery (imagen principal + thumbnails debajo + lightbox)             */
/* -------------------------------------------------------------------------- */

interface GameMediaAsset {
  key: "ingame" | "title" | "marquee" | "cover" | "cabinet" | "flyer" | "icon";
  label: string;
  url: string;
  aspect: "wide" | "tall" | "banner" | "square";
  pixelated?: boolean;
}

export function GameDetailMediaGallery({ game }: { game: PublicGame }) {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const assets = React.useMemo<GameMediaAsset[]>(() => {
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
  }, [game, isEn]);

  const [lightboxIdx, setLightboxIdx] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowLeft") {
        setLightboxIdx((idx) =>
          idx === null ? null : (idx - 1 + assets.length) % assets.length
        );
      }
      if (e.key === "ArrowRight") {
        setLightboxIdx((idx) =>
          idx === null ? null : (idx + 1) % assets.length
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, assets.length]);

  if (assets.length === 0) return null;

  const primaryWide = assets.find((a) => a.key === "ingame") ?? assets[0];
  const rest = assets.filter((a) => a.key !== primaryWide.key);
  const lightboxItem = lightboxIdx !== null ? assets[lightboxIdx] : null;

  const openLightboxByKey = (key: GameMediaAsset["key"]) => {
    const idx = assets.findIndex((a) => a.key === key);
    if (idx >= 0) {
      setLightboxIdx(idx);
      trackModal("game_gallery_lightbox", "open", `${game.slug}:${key}`);
    }
  };

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
        title={isEn ? "MEDIA & ARTWORK" : "GALERÍA Y PRESENTACIONES"}
        count={assets.length}
        icon={<ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />}
      />

      <div className="flex flex-col divide-y divide-charcoal bg-obsidian/60">
        <button
          type="button"
          onClick={() => openLightboxByKey(primaryWide.key)}
          className="group relative aspect-[16/10] w-full bg-pure-black overflow-hidden text-left cursor-pointer"
        >
          <GameImage
            src={primaryWide.url}
            alt={`${game.title} — ${primaryWide.label} (${game.system})`}
            widthHint={640}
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
                    alt={`${game.title} — ${item.label} (${game.system})`}
                    loading="lazy"
                    widthHint={320}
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
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-pure-white truncate pr-3">
                {game.title} — {lightboxItem.label}
              </span>
              <div className="flex items-center divide-x divide-charcoal border border-charcoal shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + assets.length) % assets.length)
                  }
                  aria-label={isEn ? "Previous" : "Anterior"}
                  className="p-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % assets.length)}
                  aria-label={isEn ? "Next" : "Siguiente"}
                  className="p-1.5 bg-obsidian hover:bg-graphite text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label={isEn ? "Close" : "Cerrar"}
                  className="p-1.5 bg-obsidian hover:bg-arcade-magenta text-silver-gray hover:text-pure-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="bg-pure-black p-4 flex items-center justify-center min-h-[320px] max-h-[75vh]">
              {lightboxItem.pixelated ? (
                <div className="h-36 w-36 p-4 border border-charcoal bg-obsidian flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lightboxItem.url}
                    alt={`${game.title} — ${lightboxItem.label} (${game.system})`}
                    className="h-full w-full object-contain [image-rendering:pixelated]"
                  />
                </div>
              ) : (
                <GameImage
                  src={lightboxItem.url}
                  alt={`${game.title} — ${lightboxItem.label} (${game.system})`}
                  widthHint={1080}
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
/* ExploreLinksGrid (grid amigable con iconos grandes debajo de Historia)     */
/* -------------------------------------------------------------------------- */

export function GameDetailExploreLinks({
  game,
  onCreateRoom,
}: {
  game: PublicGame;
  onCreateRoom: () => void;
}) {
  const { locale } = useTranslation();
  const isEn = locale === "en";

  const cards = [
    {
      key: "rankings",
      title: isEn ? "Top 1CC Rankings" : "Rankings 1CC",
      description: isEn
        ? "See who leads the global arcade boards."
        : "Mira quién lidera las tablas arcade.",
      icon: <Trophy className="h-7 w-7 text-arcade-amber shrink-0" aria-hidden="true" />,
      href: localizePath("/rankings", locale),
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
      href: localizePath("/rooms", locale),
    },
    {
      key: "wiki",
      title: isEn ? "How 1CC Works" : "¿Cómo funciona el 1CC?",
      description: isEn
        ? "Quick guide to one-credit score runs."
        : "Guía rápida para récords de 1 crédito.",
      icon: <BookOpen className="h-7 w-7 text-silver-gray shrink-0" aria-hidden="true" />,
      href: localizePath("/wiki/que-es-1cc-arcade-verificar-records", locale),
    },
    {
      key: "system",
      title: isEn ? `More ${game.system} Games` : `Más juegos ${game.system}`,
      description: isEn
        ? "Explore more classics from this arcade board."
        : "Explora más clásicos de esta misma placa.",
      icon: <Gamepad2 className="h-7 w-7 text-arcade-magenta shrink-0" aria-hidden="true" />,
      href: localizePath("/games", locale),
      wide: true,
    },
  ];

  return (
    <section className="border border-charcoal bg-carbon rounded-none">
      <GameDetailSectionHeader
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
                className={cellClasses}
              >
                {inner}
              </button>
            );
          }

          return (
            <Link
              key={card.key}
              href={card.href!}
              onClick={() =>
                trackNavigation(card.href!, `game_detail_explore_${card.key}`, card.title)
              }
              className={cellClasses}
            >
              {inner}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
