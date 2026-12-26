"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { PublicGame } from "@/types/game";
import type { LatestReplayItem } from "@/lib/arcade-stats";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { useAuth } from "@/components/auth/auth-context";

const LiveGamePlayerModal = dynamic(
  () =>
    import("@/components/emulator/live-game-player-modal").then(
      (m) => m.LiveGamePlayerModal
    ),
  { ssr: false }
);

const ReplayPlayerModal = dynamic(
  () =>
    import("@/components/replay-player-modal").then(
      (m) => m.ReplayPlayerModal
    ),
  { ssr: false }
);

const CreateRoomModal = dynamic(
  () =>
    import("@/components/netplay/create-room-modal").then(
      (m) => m.CreateRoomModal
    ),
  { ssr: false }
);

const BugReportModal = dynamic(
  () => import("@/components/bug-report-modal").then((m) => m.BugReportModal),
  { ssr: false }
);
import {
  GameDetailExploreLinks,
  GameDetailHistoryPanel,
  GameDetailLeaderboard,
  GameDetailMarqueeBanner,
  GameDetailMediaGallery,
  GameDetailRomCard,
  GameDetailStatsGrid,
  GameDetailVideoPanel,
} from "@/components/games/game-detail-parts";
import { GameReviewsSection } from "@/components/reviews/game-reviews-section";
import { Difficulty1ccBadge } from "@/components/games/difficulty-1cc-badge";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { trackModal, trackNavigation } from "@/lib/analytics";
import { addBreadcrumb } from "@/lib/diagnostics";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

export function GameDetailView({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const { user, openAuthModal } = useAuth();
  const [isPlayingLive, setIsPlayingLive] = React.useState(false);
  const [createRoomOpen, setCreateRoomOpen] = React.useState(false);
  const [isBugModalOpen, setIsBugModalOpen] = React.useState(false);
  const [activeReplay, setActiveReplay] =
    React.useState<LatestReplayItem | null>(null);
  const [difficultyScore, setDifficultyScore] = React.useState<number | null>(null);
  const [bountyMsg, setBountyMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;
    void Promise.resolve().then(async () => {
      const supabase = getSupabaseBrowserClient();
      const { data } = await supabase.rpc("get_game_1cc_difficulty", {
        p_game_id: game.id,
      });
      const est = (data as { estimated_score?: number | null } | null)?.estimated_score;
      if (active && typeof est === "number") {
        setDifficultyScore(est);
      }
    });
    return () => {
      active = false;
    };
  }, [game.id]);

  const handleQuickCreateBounty = async () => {
    if (!user) {
      openAuthModal("login", `create_bounty_${game.slug}`);
      return;
    }
    setBountyMsg(null);
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.rpc("create_bounty", {
      p_game_id: game.id,
      p_bounty_type: "dethrone_rank1",
      p_target_score: null,
      p_amount_ap: 50,
      p_duration_days: 14,
    });
    setBountyMsg(
      error
        ? error.message.includes("INSUFFICIENT_AP")
          ? locale === "en" ? "You need 50 AP to post a bounty." : "Necesitas 50 AP para crear un bounty."
          : error.message
        : locale === "en" ? "Bounty created (50 AP locked in escrow)!" : "¡Bounty creado (50 AP en escrow)!"
    );
  };

  const canPlayInBrowser = Boolean(game.ipfs_cid && game.rom_filename);
  const gamesHref = localizePath("/games", locale);
  const homeHref = localizePath("/", locale);

  const handlePlayClick = () => {
    if (!canPlayInBrowser) return;
    if (!user) {
      openAuthModal("login", `play_${game.slug}`);
      return;
    }
    setIsPlayingLive(true);
    addBreadcrumb("game_detail", `play:${game.slug}`);
    trackModal("live_game_player", "open", game.slug);
  };

  const handleCreateRoomClick = () => {
    setCreateRoomOpen(true);
    addBreadcrumb("game_detail", `create_room:${game.slug}`);
    trackModal("create_room", "open", game.slug);
  };

  const handleReportBugClick = () => {
    if (!user) {
      openAuthModal("login", `game_detail_bug_${game.slug}`);
      return;
    }
    setIsBugModalOpen(true);
    addBreadcrumb("game_detail", `bug_report:${game.slug}`);
    trackModal("bug_report", "open", game.slug);
  };

  return (
    <div className="min-h-screen flex flex-col bg-obsidian text-pure-white">
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href={gamesHref}
              onClick={() =>
                trackNavigation(gamesHref, "game_detail_back", t.common.back)
              }
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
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

      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: Marquee (si existe), Telemetría y Métricas + Ficha Técnica, Récords 1CC e Historia */}
          <div className="lg:col-span-7 space-y-6 order-2 lg:order-1">
            <GameDetailMarqueeBanner game={game} />
            <GameDetailStatsGrid game={game} />
            <GameDetailLeaderboard
              game={game}
              onPlayReplay={(replay) => setActiveReplay(replay)}
            />
            <GameDetailHistoryPanel game={game} />
            <GameDetailExploreLinks
              game={game}
              onCreateRoom={handleCreateRoomClick}
            />
          </div>

          {/* Columna derecha: Tarjeta ROM (icono + título, 16:9 gameplay, portada grande sobresaliente, Jugar + Netplay), Video y Galería */}
          <aside className="lg:col-span-5 space-y-6 order-1 lg:order-2">
            <GameDetailRomCard
              game={game}
              canPlay={canPlayInBrowser}
              onPlay={handlePlayClick}
              onCreateRoom={handleCreateRoomClick}
              onReportBug={handleReportBugClick}
            />
            <GameDetailVideoPanel game={game} />
            <GameDetailMediaGallery game={game} />
          </aside>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 bg-carbon border border-charcoal px-4 py-3">
          <div className="flex items-center gap-3 flex-wrap">
            {difficultyScore !== null ? (
              <Difficulty1ccBadge score={difficultyScore} locale={locale} />
            ) : (
              <span className="font-mono text-[11px] text-muted-gray">
                {locale === "en" ? "1CC difficulty: pending data" : "Dificultad 1CC: recopilando datos"}
              </span>
            )}
            {bountyMsg && (
              <span className="font-mono text-xs text-arcade-amber">{bountyMsg}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleQuickCreateBounty()}
            className="px-3 py-1.5 bg-arcade-magenta text-pure-white font-display text-xs font-bold uppercase tracking-wider hover:opacity-90 rounded-none cursor-pointer"
          >
            {locale === "en" ? "Post Bounty (50 AP)" : "Crear Bounty (50 AP)"}
          </button>
        </div>
        <GameReviewsSection gameId={game.id} locale={locale} />
      </main>

      <CreateRoomModal
        open={createRoomOpen}
        initialGame={game}
        onClose={() => {
          setCreateRoomOpen(false);
          trackModal("create_room", "close", game.slug);
        }}
      />

      {activeReplay && (
        <ReplayPlayerModal
          replay={activeReplay}
          onClose={() => {
            setActiveReplay(null);
            trackModal("replay_player", "close", game.slug);
          }}
        />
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

      {isBugModalOpen && (
        <BugReportModal
          isOpen={isBugModalOpen}
          onClose={() => {
            setIsBugModalOpen(false);
            trackModal("bug_report", "close", game.slug);
          }}
        />
      )}
    </div>
  );
}
