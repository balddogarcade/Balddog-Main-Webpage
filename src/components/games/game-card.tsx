"use client";

import { Clock, Download, Gamepad2, HardDrive, Play, Users } from "lucide-react";
import type { CatalogGameSummary } from "@/types/game";
import { GameImage } from "@/components/games/game-image";
import { Difficulty1ccBadge } from "@/components/games/difficulty-1cc-badge";
import { TrackedLink } from "@/components/tracked-link";
import { trackGameCardClick } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

function formatCompactDuration(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return "0h";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "<1m";
}

function formatCompactSize(sizeBytes: number | null): string {
  if (!sizeBytes || sizeBytes <= 0) return "N/A";
  return `${Math.max(1, Math.round(sizeBytes / (1024 * 1024)))} MB`;
}

function formatCompactCount(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return String(count);
}

function getSystemAccentClass(system: string): string {
  const s = system.toUpperCase();
  if (s.includes("NEOGEO")) return "text-arcade-amber";
  if (s.includes("CPS")) return "text-arcade-magenta";
  if (s.includes("PGM")) return "text-pure-white";
  return "text-silver-gray";
}

export function GameCard({
  game,
  difficultyScore,
}: {
  game: CatalogGameSummary;
  difficultyScore?: number | null;
}) {
  const { locale, t } = useTranslation();
  const coverSrc =
    game.cover_url || game.url_image_title || game.url_image_flyer || game.url_icon;
  const ingameSrc = game.url_image_ingame || game.url_image_title || coverSrc;
  const iconSrc = game.url_icon || null;
  const accentText = getSystemAccentClass(game.system);
  const playersLabel = game.nplayers || `${game.players ?? game.max_players}P`;
  const durationLabel = formatCompactDuration(game.total_play_seconds);
  const sizeLabel = formatCompactSize(game.size_bytes);
  const formattedDownloads = game.download_count.toLocaleString(
    locale === "en" ? "en-US" : "es-ES",
  );

  return (
    <TrackedLink
      href={localizePath(`/games/${encodeURIComponent(game.slug)}`, locale)}
      source="games_catalog_card"
      label={game.title}
      onClick={() => trackGameCardClick(game.slug, "games_catalog_card", game.system)}
      className="group flex h-full flex-col rounded-none border border-charcoal bg-carbon hover:border-arcade-magenta transition-colors overflow-hidden shadow-[0_14px_36px_-18px_rgba(0,0,0,0.95)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcade-magenta"
    >
      {/* Cabecera estructurada: Icono pixel + Título (1 línea) + fabricante */}
      <div className="flex items-stretch border-b border-charcoal bg-pure-black">
        <div className="shrink-0 w-12 sm:w-14 flex items-center justify-center border-r border-charcoal bg-obsidian p-1.5">
          {iconSrc ? (
            <GameImage
              src={iconSrc}
              alt={`${game.title} icon`}
              loading="lazy"
              containerClassName="relative h-8 w-8 sm:h-9 sm:w-9 flex items-center justify-center bg-transparent"
              className="h-full w-full object-contain [image-rendering:pixelated]"
              fallbackText=""
            />
          ) : (
            <Gamepad2 className="h-5 w-5 text-muted-gray" aria-hidden="true" />
          )}
        </div>
        <div className="flex-1 min-w-0 px-3 py-2.5 flex flex-col justify-center min-h-[3.5rem]">
          <h2
            title={game.title}
            className="font-display text-sm sm:text-[15px] font-bold leading-snug text-pure-white truncate group-hover:text-arcade-magenta transition-colors"
          >
            {game.title}
          </h2>
          <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-wider text-muted-gray truncate mt-0.5">
            {game.manufacturer || "Arcade"}
          </p>
        </div>
      </div>

      {/* Captura in-game limpia */}
      <div className="relative aspect-[16/9] w-full shrink-0 bg-obsidian overflow-hidden border-b border-charcoal">
        <GameImage
          src={ingameSrc}
          alt={`${game.title} — ${t.games.cardCoverAltSuffix} ${game.system}`}
          loading="lazy"
          className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
        />
        {typeof difficultyScore === "number" && difficultyScore > 0 && (
          <Difficulty1ccBadge
            score={difficultyScore}
            locale={locale}
            showTooltip={false}
            className="absolute top-2 right-2 bg-obsidian/90 backdrop-blur-sm text-[10px] px-1.5 py-0.5"
          />
        )}
      </div>

      {/* Panel inferior flush: Portada sobresaliente (izq) | Grid + JUGAR sin margen (der) */}
      <div className="flex flex-1 items-stretch bg-carbon">
        {/* Columna izquierda: Portada vertical sobresaliendo sobre ingame, pegada al borde */}
        <div className="relative z-20 -mt-14 sm:-mt-16 w-[92px] sm:w-[104px] shrink-0 bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden">
          <GameImage
            src={coverSrc}
            alt={`${game.title} — ${t.games.cardCoverAltSuffix} ${game.system}`}
            loading="lazy"
            preferThumb
            containerClassName="relative h-full w-full min-h-[120px] bg-pure-black"
            className="h-full w-full object-cover object-top"
          />
        </div>

        {/* Columna derecha: Grid técnico flush + Botón JUGAR pegado sin margen */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Fila 1 del grid: Sistema | Género | Año */}
          <div className="grid grid-cols-[auto_1fr_auto] divide-x divide-charcoal border-b border-charcoal bg-obsidian/70 font-mono text-[9px] sm:text-[10px] tabular-nums">
            <span
              className={`px-2 py-2 font-bold uppercase tracking-wider whitespace-nowrap ${accentText}`}
            >
              {game.system}
            </span>
            <span className="px-2 py-2 uppercase tracking-wider text-silver-gray truncate text-center">
              {game.genre || "Arcade"}
            </span>
            <span className="px-2 py-2 text-silver-gray whitespace-nowrap">
              {game.year || "----"}
            </span>
          </div>

          {/* Fila 2 del grid: Jugadores | Descargas | Tiempo | Peso (con tooltips individuales) */}
          <div className="flex-1 grid grid-cols-3 sm:grid-cols-4 divide-x divide-charcoal bg-carbon font-mono text-[9px] sm:text-[10px] tabular-nums">
            <span
              title={`${t.games.tooltipPlayers}: ${playersLabel}${game.is_coop ? " (Co-op)" : ""}`}
              aria-label={`${t.games.tooltipPlayers}: ${playersLabel}${game.is_coop ? " (Co-op)" : ""}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-pure-white whitespace-nowrap cursor-help"
            >
              <Users className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              <span className="truncate">{playersLabel}</span>
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 transition-opacity shadow-lg"
              >
                {t.games.tooltipPlayers}
                {game.is_coop ? " (Co-op)" : ""}
              </span>
            </span>

            <span
              title={`${t.games.tooltipDownloads}: ${formattedDownloads}`}
              aria-label={`${t.games.tooltipDownloads}: ${formattedDownloads}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-arcade-amber font-bold whitespace-nowrap cursor-help"
            >
              <Download className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              {formatCompactCount(game.download_count)}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 transition-opacity shadow-lg"
              >
                {t.games.tooltipDownloads} ({formattedDownloads})
              </span>
            </span>

            <span
              title={`${t.games.tooltipPlaytime}: ${durationLabel}`}
              aria-label={`${t.games.tooltipPlaytime}: ${durationLabel}`}
              className="group/tip relative hidden sm:flex px-1.5 py-2 items-center justify-center gap-1 text-silver-gray whitespace-nowrap cursor-help"
            >
              <Clock className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              {durationLabel}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 transition-opacity shadow-lg"
              >
                {t.games.tooltipPlaytime}
              </span>
            </span>

            <span
              title={`${t.games.tooltipSize}: ${sizeLabel}`}
              aria-label={`${t.games.tooltipSize}: ${sizeLabel}`}
              className="group/tip relative px-1.5 py-2 flex items-center justify-center gap-1 text-silver-gray whitespace-nowrap cursor-help"
            >
              <HardDrive className="h-2.5 w-2.5 text-muted-gray shrink-0" aria-hidden="true" />
              {sizeLabel}
              <span
                role="tooltip"
                className="pointer-events-none absolute bottom-full right-0 mb-1.5 z-30 whitespace-nowrap bg-pure-black border border-steel px-2 py-1 font-mono text-[10px] font-normal text-pure-white opacity-0 group-hover/tip:opacity-100 transition-opacity shadow-lg"
              >
                {t.games.tooltipSize}
              </span>
            </span>
          </div>

          {/* CTA grande JUGAR pegado sin margen a la portada y al borde inferior */}
          <span className="h-10 sm:h-11 w-full shrink-0 border-t border-charcoal inline-flex items-center justify-center gap-2 bg-arcade-magenta group-hover:brightness-110 font-display text-xs font-bold uppercase tracking-[0.18em] text-pure-white transition-all rounded-none">
            <Play className="h-3.5 w-3.5 fill-current" />
            {t.games.cardPlay}
          </span>
        </div>
      </div>
    </TrackedLink>
  );
}
