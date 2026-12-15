"use client";

import { Clock, Download, Gamepad2, HardDrive, Play } from "lucide-react";
import type { PublicGame } from "@/types/game";
import { IpfsImage } from "@/components/games/ipfs-image";
import { TrackedLink } from "@/components/tracked-link";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

function formatCompactDuration(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return "<1m";
}

export function GameCard({ game }: { game: PublicGame }) {
  const { locale, t } = useTranslation();
  const imageSrc =
    game.cover_url || game.url_image_title || game.url_icon || game.url_image_ingame;
  const sizeMb =
    game.size_bytes && game.size_bytes > 0
      ? Math.max(1, Math.round(game.size_bytes / (1024 * 1024)))
      : null;

  return (
    <TrackedLink
      href={localizePath(`/games/${encodeURIComponent(game.slug)}`, locale)}
      source="games_catalog_card"
      label={game.title}
      className="group bg-carbon border border-charcoal hover:border-steel transition-colors rounded-none flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[3/4] w-full bg-obsidian overflow-hidden border-b border-charcoal p-1.5">
        <IpfsImage
          src={imageSrc}
          alt={`${game.title} — ${t.games.cardCoverAltSuffix} ${game.system}`}
          loading="lazy"
          widthHint={384}
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          <span className="bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-bold uppercase tracking-wider text-pure-white">
            {game.system}
          </span>
          <span className="inline-flex items-center gap-1 bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white">
            <Gamepad2 className="h-3 w-3 shrink-0" />
            {game.nplayers || `${game.players ?? game.max_players}P`}
          </span>
          <span className="inline-flex items-center gap-1 bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white">
            <Download className="h-3 w-3 shrink-0" />
            {game.download_count}
          </span>
          {sizeMb !== null && (
            <span className="inline-flex items-center gap-1 bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white">
              <HardDrive className="h-3 w-3 shrink-0" />
              {sizeMb} MB
            </span>
          )}
          {game.total_play_seconds > 0 && (
            <span className="inline-flex items-center gap-1 bg-obsidian/85 border border-steel px-2 py-0.5 text-xs font-mono font-medium text-pure-white">
              <Clock className="h-3 w-3 shrink-0" />
              {formatCompactDuration(game.total_play_seconds)}
            </span>
          )}
        </div>
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
        <h2 className="font-display text-sm font-bold text-pure-white group-hover:text-arcade-magenta transition-colors line-clamp-2 min-h-[2.5rem]">
          {game.title}
        </h2>

        <span className="inline-flex items-center justify-center gap-1.5 w-full h-9 bg-graphite border border-steel group-hover:bg-pure-white group-hover:text-pure-black group-hover:border-pure-white text-pure-white font-display font-bold text-[11px] uppercase tracking-wider transition-colors rounded-none">
          <Play className="h-3.5 w-3.5 fill-current" />
          {t.games.cardPlay}
        </span>
      </div>
    </TrackedLink>
  );
}
