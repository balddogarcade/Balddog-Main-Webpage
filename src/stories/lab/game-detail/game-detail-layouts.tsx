"use client";

import * as React from "react";
import { ArrowLeft, Cpu, Flame, Gamepad2, Play, Users, Wifi } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { mockGameTopRecords } from "@/stories/fixtures/game-detail-mocks";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { GameImage } from "@/components/games/game-image";
import { useTranslation } from "@/components/i18n/locale-context";
import { cn } from "@/lib/utils";
import {
  type BannerVariant,
  type MediaPresentation,
  GameActionLinksBar,
  GameControlsPanel,
  GameHistoryPanel,
  GameIconShowcase,
  GameIdentityHeader,
  GameLeaderboardPreview,
  GameMediaShowcase,
  GamePreservationPanel,
  GameShowcaseBanner,
  GameSpecsGrid,
  GameStatsGrid,
  GameVideoPanel,
  getSystemAccentText,
  isRankedGame,
} from "./game-detail-primitives";

export interface GameDetailLayoutProps {
  game: PublicGame;
  bannerVariant?: BannerVariant;
  mediaPresentation?: MediaPresentation;
  scanlinesOnBanner?: boolean;
  showLeaderboardSlot?: boolean;
}

/* -------------------------------------------------------------------------- */
/* Shell obligatorio según AGENTS.md                                          */
/* -------------------------------------------------------------------------- */

function GameDetailPageShell({
  game,
  children,
}: {
  game: PublicGame;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <a
              href="#games"
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              {t.common.back}
            </a>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {t.games.detailSheetTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: "#home" },
              { label: t.navbar.catalog, href: "#games" },
              { label: game.title },
            ]}
          />
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        {children}
      </main>
    </div>
  );
}

function useShareFeedback() {
  const [copied, setCopied] = React.useState(false);
  const handleShare = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return { copied, handleShare };
}

/* -------------------------------------------------------------------------- */
/* Layout A · Arcade Dossier (Recomendado — espejo de PublicProfileView)      */
/* -------------------------------------------------------------------------- */

export function LayoutArcadeDossier({
  game,
  bannerVariant = "marquee",
  mediaPresentation = "bento-grid",
  scanlinesOnBanner = false,
  showLeaderboardSlot = true,
}: GameDetailLayoutProps) {
  const { copied, handleShare } = useShareFeedback();

  return (
    <GameDetailPageShell game={game}>
      {/* Hero unificado */}
      <section className="border border-charcoal bg-carbon rounded-none">
        <GameShowcaseBanner
          game={game}
          variant={bannerVariant}
          scanlines={scanlinesOnBanner}
          copied={copied}
          onShare={handleShare}
        />
        <GameIdentityHeader game={game} artworkMode="cover-plus-icon" />
      </section>

      {/* Grid 4 / 8 igual que PublicProfileView */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 space-y-6">
          <GameStatsGrid game={game} columns={2} />
          <GameControlsPanel game={game} />
          <GameSpecsGrid game={game} />
          <GamePreservationPanel game={game} />
        </aside>

        <div className="lg:col-span-8 space-y-6">
          <GameMediaShowcase game={game} presentation={mediaPresentation} />
          <GameHistoryPanel game={game} />
          <GameVideoPanel game={game} />
          {showLeaderboardSlot && (
            <GameLeaderboardPreview records={mockGameTopRecords} />
          )}
          <GameIconShowcase game={game} />
        </div>
      </div>

      <GameActionLinksBar game={game} />
    </GameDetailPageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout B · Unified Blueprint Frame (todo en un único marco hairline)       */
/* -------------------------------------------------------------------------- */

export function LayoutUnifiedBlueprint({
  game,
  bannerVariant = "split-marquee",
  mediaPresentation = "tabs-stage",
  scanlinesOnBanner = false,
  showLeaderboardSlot = true,
}: GameDetailLayoutProps) {
  const { copied, handleShare } = useShareFeedback();

  return (
    <GameDetailPageShell game={game}>
      <div className="border border-charcoal bg-carbon divide-y divide-charcoal rounded-none">
        {/* Bloque superior: banner + identidad */}
        <div>
          <GameShowcaseBanner
            game={game}
            variant={bannerVariant}
            scanlines={scanlinesOnBanner}
            copied={copied}
            onShare={handleShare}
          />
          <GameIdentityHeader game={game} artworkMode="dual-artwork" />
        </div>

        {/* Telemetría a ancho completo 4x2 sin borde duplicado */}
        <div className="[&>section]:border-0">
          <GameStatsGrid game={game} columns={4} />
        </div>

        {/* Cuerpo dividido 8 / 4 flush */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-charcoal">
          <div className="lg:col-span-8 divide-y divide-charcoal [&>section]:border-0">
            <GameMediaShowcase game={game} presentation={mediaPresentation} />
            <GameHistoryPanel game={game} />
            <GameVideoPanel game={game} />
            {showLeaderboardSlot && (
              <GameLeaderboardPreview records={mockGameTopRecords} />
            )}
          </div>

          <aside className="lg:col-span-4 divide-y divide-charcoal [&>section]:border-0 bg-obsidian/40">
            <GameSpecsGrid game={game} />
            <GameControlsPanel game={game} />
            <GamePreservationPanel game={game} />
            <GameIconShowcase game={game} />
          </aside>
        </div>

        {/* Navegación inferior flush */}
        <div className="[&>section]:border-0">
          <GameActionLinksBar game={game} />
        </div>
      </div>
    </GameDetailPageShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Layout C · Cabinet Stage First (Stage interactivo + Dossier lateral)       */
/* -------------------------------------------------------------------------- */

export function LayoutCabinetStageFirst({
  game,
  mediaPresentation = "bento-grid",
  showLeaderboardSlot = true,
}: GameDetailLayoutProps) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const ranked = isRankedGame(game);
  const canPlay = Boolean(game.rom_filename);
  const bannerSrc = game.url_image_ingame || game.url_image_title || game.cover_url;
  const coverSrc = game.cover_url || game.url_image_title;

  return (
    <GameDetailPageShell game={game}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Ficha técnica + Telemetría, Controles, Preservación y Récords debajo */}
        <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <GameSpecsGrid game={game} />
            <GameStatsGrid game={game} columns={2} />
          </div>

          <GameControlsPanel game={game} />
          <GameHistoryPanel game={game} />
          <GamePreservationPanel game={game} />

          {showLeaderboardSlot && (
            <GameLeaderboardPreview records={mockGameTopRecords} />
          )}
        </div>

        {/* Columna derecha: Dossier principal (imagen in-game + portada sobresaliente), Video y Galería debajo */}
        <aside className="lg:col-span-5 space-y-6 order-1 lg:order-2">
          <section className="border border-charcoal bg-carbon divide-y divide-charcoal rounded-none overflow-hidden">
            {/* Banner con la imagen del juego (gameplay / título), sin marquee */}
            <div className="relative aspect-[16/9] w-full bg-pure-black overflow-hidden">
              <GameImage
                src={bannerSrc}
                alt={`${game.title} — gameplay ${game.system}`}
                containerClassName="relative h-full w-full bg-pure-black"
                className="h-full w-full object-cover object-center"
                fallbackText={isEn ? "NO IMAGE" : "SIN IMAGEN"}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-obsidian/80 via-obsidian/35 to-transparent"
              />
            </div>

            {/* Portada vertical sobresaliente estilo Perfil Público / Record Card + Título */}
            <div className="flex items-stretch bg-obsidian/70">
              <div className="relative z-20 -mt-14 sm:-mt-16 ml-4 mb-0 w-24 sm:w-28 shrink-0 aspect-[3/4] bg-pure-black border-t-2 border-r border-carbon ring-1 ring-inset ring-pure-white/20 shadow-[0_-6px_20px_rgba(0,0,0,0.75)] overflow-hidden self-end">
                <GameImage
                  src={coverSrc}
                  alt={`${game.title} — portada ${game.system}`}
                  containerClassName="relative h-full w-full bg-pure-black"
                  className="h-full w-full object-cover object-top"
                  fallbackText={isEn ? "NO COVER" : "SIN PORTADA"}
                />
              </div>

              <div className="flex-1 min-w-0 px-4 py-3 flex flex-col justify-center gap-1">
                <div className="flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider">
                  <span className={getSystemAccentText(game.system)}>{game.system}</span>
                  {game.year && (
                    <>
                      <span className="text-charcoal">/</span>
                      <span className="text-silver-gray">{game.year}</span>
                    </>
                  )}
                </div>
                <h1 className="font-display text-lg sm:text-xl font-bold text-pure-white leading-tight">
                  {game.title}
                </h1>
                {game.manufacturer && (
                  <p className="font-mono text-[11px] text-muted-gray truncate">
                    {game.manufacturer}
                  </p>
                )}
              </div>
            </div>

            {/* Modo / jugadores / input en grid flush */}
            <div className="grid grid-cols-3 divide-x divide-charcoal font-mono text-[10px] uppercase tracking-wider bg-pure-black/60">
              <div className="px-2.5 py-2.5 flex flex-col items-center gap-1 text-center">
                {ranked ? (
                  <Flame className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
                ) : (
                  <Gamepad2 className="h-3.5 w-3.5 text-muted-gray" aria-hidden="true" />
                )}
                <span className={cn("font-bold", ranked ? "text-arcade-amber" : "text-silver-gray")}>
                  {ranked ? "1CC" : isEn ? "FREE" : "LIBRE"}
                </span>
              </div>
              <div className="px-2.5 py-2.5 flex flex-col items-center gap-1 text-center">
                <Users className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
                <span className="font-bold text-pure-white truncate max-w-full">
                  {game.nplayers || `${game.max_players}P`}
                </span>
              </div>
              <div className="px-2.5 py-2.5 flex flex-col items-center gap-1 text-center">
                <Cpu className="h-3.5 w-3.5 text-silver-gray" aria-hidden="true" />
                <span className="font-bold text-silver-gray truncate max-w-full">
                  {game.input_controls || "ARCADE"}
                </span>
              </div>
            </div>

            {/* Acciones principales flush abajo */}
            <div className="grid grid-cols-1 divide-y divide-charcoal">
              <button
                type="button"
                disabled={!canPlay}
                className="h-12 px-5 inline-flex items-center justify-center gap-2 bg-pure-white hover:bg-silver-gray disabled:opacity-40 text-pure-black font-display text-xs font-bold uppercase tracking-[0.16em] transition-colors cursor-pointer"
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
                className="h-11 px-5 inline-flex items-center justify-center gap-2 bg-obsidian hover:bg-arcade-magenta/20 text-pure-white font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Wifi className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
                {isEn ? "Create Netplay Room" : "Crear Sala Netplay"}
              </button>
            </div>
          </section>

          <GameVideoPanel game={game} />
          <GameMediaShowcase game={game} presentation={mediaPresentation} />
        </aside>
      </div>
    </GameDetailPageShell>
  );
}
