"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Cpu, Gamepad2, Play, Users, X } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { GameImage } from "@/components/games/game-image";
import { useAuth } from "@/components/auth/auth-context";
import { LiveGamePlayerModal } from "@/components/emulator/live-game-player-modal";
import { trackModal, trackNavigation } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { CreateRoomModal } from "@/components/netplay/create-room-modal";
import { localizePath } from "@/i18n/routing";

export function GameDetailView({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const gallery = React.useMemo(
    () =>
      [
        { key: "ingame", label: t.games.galleryInGame, url: game.url_image_ingame },
        { key: "title", label: t.games.galleryTitleScreen, url: game.url_image_title },
        { key: "cabinet", label: t.games.galleryCabinet, url: game.url_image_cabinet },
        { key: "flyer", label: t.games.galleryFlyer, url: game.url_image_flyer },
      ].filter((item): item is { key: string; label: string; url: string } => Boolean(item.url)),
    [game, t.games.galleryCabinet, t.games.galleryFlyer, t.games.galleryInGame, t.games.galleryTitleScreen]
  );

  const [lightbox, setLightbox] = React.useState<{ label: string; url: string } | null>(null);
  const [isPlayingLive, setIsPlayingLive] = React.useState(false);
  const { user, openAuthModal } = useAuth();
  const [createRoomOpen, setCreateRoomOpen] = React.useState(false);

  const canPlayInBrowser = Boolean(game.ipfs_cid && game.rom_filename);

  const handlePlayClick = () => {
    if (!user) {
      openAuthModal("login", `play_${game.slug}`);
      return;
    }
    setIsPlayingLive(true);
    trackModal("live_game_player", "open", game.slug);
  };

  const specs = [
    { label: t.games.specGenre, value: game.genre },
    { label: t.games.specPlayers, value: game.nplayers || (game.players ? `${game.players}` : null) },
    { label: t.games.specControls, value: game.input_controls },
    { label: t.games.specButtons, value: game.input_buttons != null ? `${game.input_buttons}` : null },
    { label: t.games.specMameRef, value: game.emulator_name },
    { label: t.games.specRom, value: game.game_name || game.slug },
  ].filter((s): s is { label: string; value: string } => Boolean(s.value));

  const gamesHref = localizePath("/games", locale);
  const homeHref = localizePath("/", locale);

  return (
    <div className="min-h-screen bg-obsidian text-pure-white">
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href={gamesHref}
              onClick={() => trackNavigation(gamesHref, "game_detail_back", t.common.back)}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.common.back}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white truncate">
              {t.games.detailSheetTitle}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: t.navbar.home, href: homeHref },
              { label: t.navbar.catalog, href: gamesHref },
              { label: game.title },
            ]}
          />
        </div>
      </div>
      <main className="mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">

      {/* Hero */}
      <section className="bg-carbon border border-charcoal p-6 rounded-none space-y-6">
        {game.url_image_marquee && (
          <div className="w-full overflow-hidden border border-charcoal bg-obsidian">
            <GameImage
              src={game.url_image_marquee}
              alt={`${game.title} — marquee arcade ${game.system}`}
              widthHint={800}
              containerClassName="relative w-full min-h-24 max-h-32 overflow-hidden bg-obsidian flex items-center justify-center"
              className="w-full max-h-32 object-contain mx-auto"
              fallbackText={t.games.marqueeUnavailable}
            />
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <div className="w-40 shrink-0 aspect-[3/4] bg-obsidian border border-charcoal overflow-hidden">
            <GameImage
              src={game.cover_url || game.url_image_title}
              alt={`${game.title} — portada arcade ${game.system}`}
              widthHint={384}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {game.serie && (
                <span className="bg-obsidian border border-steel px-2.5 py-0.5 text-[11px] font-mono text-arcade-magenta uppercase">
                  {game.serie}
                </span>
              )}
              {game.year && (
                <span className="bg-obsidian border border-charcoal px-2.5 py-0.5 text-[11px] font-mono text-silver-gray">
                  {game.year}
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-4xl font-bold text-pure-white">
              {game.title}
            </h1>

            {game.manufacturer && (
              <p className="text-sm font-mono text-silver-gray">
                {t.games.developedBy} <span className="text-pure-white">{game.manufacturer}</span>
              </p>
            )}

            <div className="flex flex-wrap gap-4 pt-2 text-xs font-mono text-muted-gray">
              <span className="inline-flex items-center gap-1.5">
                <Gamepad2 className="h-3.5 w-3.5 text-arcade-magenta" />
                {game.system}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="h-3.5 w-3.5 text-arcade-magenta" />
                {game.nplayers || `${game.max_players} ${t.games.playersSuffix}`}
              </span>
              {game.input_controls && (
                <span className="inline-flex items-center gap-1.5">
                  <Cpu className="h-3.5 w-3.5 text-arcade-magenta" />
                  {game.input_controls}
                </span>
              )}
            </div>

            {canPlayInBrowser && (
              <div className="pt-3 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handlePlayClick}
                  className="inline-flex items-center gap-2 bg-pure-white text-pure-black hover:bg-silver-gray px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors rounded-none"
                >
                  <Play className="h-4 w-4 fill-current" />
                  {t.common.playNow}
                </button>
                {!user && Boolean(game.score_config?.lboard?.trim()) && (
                  <span className="text-[11px] font-mono text-muted-gray">
                    {t.games.requiresLogin1cc}
                  </span>
                )}
                {!game.score_config?.lboard?.trim() && (
                  <span className="text-[11px] font-mono text-muted-gray">
                    {t.games.freePlayMode}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Galería local WebP */}
      {gallery.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold text-pure-white">{t.games.galleryTitle}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {gallery.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => {
                  setLightbox(item);
                  trackModal("game_gallery_lightbox", "open", `${game.slug}:${item.key}`);
                }}
                className="group bg-carbon border border-charcoal hover:border-steel overflow-hidden text-left rounded-none"
              >
                <div className="aspect-video bg-obsidian overflow-hidden">
                  <GameImage
                    src={item.url}
                    alt={`${game.title} — captura ${item.label.toLowerCase()} (${game.system})`}
                    loading="lazy"
                    widthHint={640}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    fallbackText={t.games.unavailable}
                  />
                </div>
                <div className="px-3 py-1.5 text-[11px] font-mono text-silver-gray border-t border-charcoal">
                  {item.label}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Ficha técnica + Historia / Video */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {specs.length > 0 && (
          <section className="bg-carbon border border-charcoal p-5 rounded-none space-y-3 h-fit">
            <h2 className="font-display text-base font-bold text-pure-white">{t.games.specsTitle}</h2>
            <dl className="divide-y divide-charcoal/70 text-xs font-mono">
              {specs.map((s) => (
                <div key={s.label} className="py-2.5 flex justify-between gap-4">
                  <dt className="text-muted-gray">{s.label}</dt>
                  <dd className="text-pure-white text-right">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        <div className="lg:col-span-2 space-y-6">
          {game.youtube_video_id && (
            <section className="bg-carbon border border-charcoal p-5 rounded-none space-y-3">
              <div className="flex items-center gap-2 font-display text-base font-bold text-pure-white">
                <Play className="h-4 w-4 text-arcade-magenta" />
                <h2>{t.games.gameplayTitle}</h2>
              </div>
              <div className="aspect-video w-full bg-obsidian border border-charcoal overflow-hidden">
                <iframe
                  src={`https://www.youtube.com/embed/${game.youtube_video_id}`}
                  title={`${game.title} gameplay`}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
            </section>
          )}

          {game.history && (
            <section className="bg-carbon border border-charcoal p-5 rounded-none space-y-3">
              <h2 className="font-display text-base font-bold text-pure-white">{t.games.historyTitle}</h2>
              <p className="text-sm text-silver-gray whitespace-pre-line leading-relaxed">
                {game.history}
              </p>
              {game.history_copyright_long && (
                <p className="text-[11px] font-mono text-muted-gray pt-2 border-t border-charcoal/70">
                  {game.history_copyright_long}
                </p>
              )}
            </section>
          )}

          {/* Guía SEO y Detalles Técnicos de Preservación */}
          <section className="bg-carbon border border-charcoal p-5 rounded-none space-y-4">
            <h2 className="font-display text-base font-bold text-pure-white">
              {t.games.seoHeadingPrefix} {game.title} {t.games.seoHeadingSuffix}
            </h2>
            <p className="text-sm text-silver-gray leading-relaxed">
              {game.title}
              {game.year ? ` (${game.year})` : ""}
              {game.manufacturer ? ` — ${game.manufacturer} —` : ""} {t.games.seoAvailablePrefix}{" "}
              <strong className="text-pure-white font-semibold">{t.common.brandName}</strong> {t.games.seoEmulationWord}{" "}
              <strong className="text-pure-white font-semibold">{game.system}</strong>
              {game.genre ? ` ${t.games.seoInGenre} ${game.genre}` : ""}.{" "}
              {game.is_coop || game.max_players > 1
                ? t.games.seoCoopSupported.replace("{max}", String(game.max_players))
                : t.games.seoSoloOptimized}
            </p>
            <p className="text-sm text-silver-gray leading-relaxed">
              {game.score_config?.lboard?.trim()
                ? t.games.seoHas1cc
                : t.games.seoFreeModeDesc}
              {game.input_controls
                ? ` ${t.games.seoOriginalControls} ${game.input_controls}${game.input_buttons != null ? ` (${game.input_buttons} ${t.games.seoButtonsSuffix})` : ""}.`
                : ""}
            </p>
            {(game.rom_filename || game.crc32 || game.sha256) && (
              <div className="bg-obsidian border border-charcoal p-3 text-[11px] font-mono text-muted-gray space-y-1">
                {game.rom_filename && (
                  <div>
                    ROM: <span className="text-silver-gray">{game.rom_filename}</span>
                    {game.size_bytes ? ` (${Math.max(1, Math.round(game.size_bytes / (1024 * 1024)))} MB)` : ""}
                  </div>
                )}
                {game.crc32 && (
                  <div>
                    CRC32: <span className="text-silver-gray">{game.crc32}</span>
                  </div>
                )}
                {game.sha256 && (
                  <div className="truncate">
                    SHA-256: <span className="text-silver-gray">{game.sha256}</span>
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Link
                href={localizePath("/rankings", locale)}
                className="bg-obsidian border border-charcoal hover:border-arcade-magenta px-3 py-1.5 text-xs font-mono text-silver-gray hover:text-pure-white transition-colors rounded-none"
              >
                {t.games.linkRankings1cc}
              </Link>
              <button
                type="button"
                onClick={() => setCreateRoomOpen(true)}
                className="bg-arcade-magenta/15 border border-arcade-magenta/60 hover:border-arcade-magenta px-3 py-1.5 text-xs font-mono font-bold text-pure-white transition-colors rounded-none cursor-pointer"
              >
                {locale === "en" ? "Create Netplay Room" : "Crear Sala Netplay"}
              </button>
              <Link
                href={localizePath("/rooms", locale)}
                className="bg-obsidian border border-charcoal hover:border-arcade-magenta px-3 py-1.5 text-xs font-mono text-silver-gray hover:text-pure-white transition-colors rounded-none"
              >
                {t.games.linkRooms}
              </Link>
              <Link
                href={localizePath("/wiki/que-es-1cc-arcade-verificar-records", locale)}
                className="bg-obsidian border border-charcoal hover:border-arcade-magenta px-3 py-1.5 text-xs font-mono text-silver-gray hover:text-pure-white transition-colors rounded-none"
              >
                {t.games.linkHow1cc}
              </Link>
              <Link
                href={gamesHref}
                className="bg-obsidian border border-charcoal hover:border-arcade-magenta px-3 py-1.5 text-xs font-mono text-silver-gray hover:text-pure-white transition-colors rounded-none"
              >
                {t.games.linkMoreSystem} {game.system}
              </Link>
            </div>
          </section>
        </div>
      </div>

      <CreateRoomModal
        open={createRoomOpen}
        initialGame={game}
        onClose={() => setCreateRoomOpen(false)}
      />

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-obsidian/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="max-w-4xl w-full bg-carbon border border-steel p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-silver-gray">
                {game.title} — {lightbox.label}
              </span>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="text-silver-gray hover:text-pure-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <GameImage
              src={lightbox.url}
              alt={`${game.title} — ${lightbox.label} (${game.system})`}
              widthHint={1080}
              containerClassName="relative w-full min-h-[40vh] max-h-[75vh] overflow-hidden bg-obsidian flex items-center justify-center"
              className="w-full max-h-[75vh] object-contain bg-obsidian"
              fallbackText={t.games.imageUnavailable}
            />
          </div>
        </div>
      )}
      {isPlayingLive && (
        <LiveGamePlayerModal
          game={game}
          onClose={() => {
            setIsPlayingLive(false);
            trackModal("live_game_player", "close", game.slug);
          }}
        />
      )}
      </main>
    </div>
  );
}
