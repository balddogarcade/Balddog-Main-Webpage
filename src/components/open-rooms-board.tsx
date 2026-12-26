"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { Plus, RefreshCw, Search, Users, Zap } from "lucide-react";
import { trackEvent, trackNavigation } from "@/lib/analytics";
import { useTranslation } from "@/components/i18n/locale-context";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { JoinByCodeBar } from "@/components/netplay/join-by-code-bar";

const CreateRoomModal = dynamic(
  () =>
    import("@/components/netplay/create-room-modal").then(
      (m) => m.CreateRoomModal
    ),
  { ssr: false }
);
import { Button } from "@/components/ui/button";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { localizePath } from "@/i18n/routing";
import {
  getPublicMatchmakingStats,
  getPublicOpenRooms,
  type MatchmakingStats,
  type PublicOpenRoom,
} from "@/lib/open-rooms";

interface OpenRoomsBoardProps {
  initialRooms?: PublicOpenRoom[];
  initialStats?: MatchmakingStats;
}

const EMPTY_STATS: MatchmakingStats = {
  total_searching: 0,
  total_playing: 0,
  by_game: [],
};

export function OpenRoomsBoard({
  initialRooms = [],
  initialStats = EMPTY_STATS,
}: OpenRoomsBoardProps) {
  const { locale, t } = useTranslation();
  const isEn = locale === "en";
  const [rooms, setRooms] = React.useState<PublicOpenRoom[]>(initialRooms);
  const [stats, setStats] = React.useState<MatchmakingStats>(initialStats);
  const [query, setQuery] = React.useState("");
  const [refreshing, setRefreshing] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);

  const refresh = React.useCallback(async () => {
    setRefreshing(true);
    try {
      const [nextRooms, nextStats] = await Promise.all([
        getPublicOpenRooms(),
        getPublicMatchmakingStats(),
      ]);
      setRooms(nextRooms);
      setStats(nextStats);
    } catch {
      // Silencioso en polling periódico
    } finally {
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const [nextRooms, nextStats] = await Promise.all([
          getPublicOpenRooms(),
          getPublicMatchmakingStats(),
        ]);
        if (active) {
          setRooms(nextRooms);
          setStats(nextStats);
        }
      } catch {
        // Silencioso en carga inicial
      }
    }
    void loadInitial();
    const id = setInterval(() => {
      void refresh();
    }, 12000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [refresh]);

  const statsBySlug = React.useMemo(() => {
    const map = new Map<string, { searching: number; playing: number; open_rooms: number }>();
    for (const row of stats.by_game) {
      map.set(row.game_slug, row);
    }
    return map;
  }, [stats]);

  const filteredRooms = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rooms;
    return rooms.filter(
      (r) =>
        r.game_title.toLowerCase().includes(q) ||
        r.game_slug.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q)
    );
  }, [rooms, query]);

  return (
    <div className="space-y-8">
      {/* Web Netplay Hero Action Bar */}
      <div className="border border-charcoal bg-carbon p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-arcade-magenta">
            <Zap className="h-3.5 w-3.5" />
            <span>{isEn ? "100% Browser WebRTC · 2–4 Players" : "100% Navegador WebRTC · 2–4 Jugadores"}</span>
          </div>
          <p className="text-sm text-silver-gray">
            {isEn
              ? "Create a public or private room and play Rollback or Delay Lockstep Netplay directly in your browser with zero installs."
              : "Crea una sala pública o privada y juega Netplay Rollback o Delay Lockstep directo desde el navegador, sin instalar nada."}
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <JoinByCodeBar />
          <Button
            size="sm"
            onClick={() => setCreateOpen(true)}
            className="gap-1.5 shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>{isEn ? "Create Room" : "Crear Sala"}</span>
          </Button>
        </div>
      </div>

      {/* Live Global Metrics Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="border border-charcoal bg-carbon p-4">
          <div className="text-xs font-mono uppercase text-muted-gray">{t.rooms.openRoomsBadge}</div>
          <div className="mt-1 font-display text-2xl font-bold text-pure-white">{rooms.length}</div>
        </div>
        <div className="border border-charcoal bg-carbon p-4">
          <div className="text-xs font-mono uppercase text-muted-gray">
            {isEn ? "Searching Match" : "Buscando Emparejamiento"}
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-arcade-magenta">{stats.total_searching}</div>
        </div>
        <div className="border border-charcoal bg-carbon p-4">
          <div className="text-xs font-mono uppercase text-muted-gray">
            {isEn ? "Playing Actively" : "Jugando Activamente"}
          </div>
          <div className="mt-1 font-display text-2xl font-bold text-pure-white">{stats.total_playing}</div>
        </div>
      </div>

      {/* Filter & Refresh */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-gray" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.rooms.filterPlaceholder}
            className="w-full border border-charcoal bg-carbon pl-9 pr-3 py-2.5 text-sm text-pure-white placeholder:text-muted-gray focus:border-pure-white focus:outline-none"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            trackEvent("rooms_refresh", { rooms_count: rooms.length });
            void refresh();
          }}
          disabled={refreshing}
          className="gap-2 border-charcoal bg-carbon text-pure-white hover:bg-graphite"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          <span>{t.rooms.refresh}</span>
        </Button>
      </div>

      {/* Rooms Grid */}
      {filteredRooms.length === 0 ? (
        <div className="border border-charcoal bg-carbon p-10 text-center space-y-4">
          <Users className="h-8 w-8 mx-auto text-muted-gray" />
          <h3 className="font-display text-lg font-bold text-pure-white">
            {t.rooms.emptyTitle}
          </h3>
          <p className="text-sm text-silver-gray max-w-md mx-auto">
            {t.rooms.emptyHint}
          </p>
          <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>{isEn ? "Create the first room" : "Crear la primera sala"}</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRooms.map((room) => {
            const roomHref = localizePath(`/room/${room.room_id}`, locale);
            const magicUrl = `https://bald.dog${roomHref}`;
            const gameStat = statsBySlug.get(room.game_slug);
            return (
              <div
                key={room.room_id}
                className="border border-charcoal bg-carbon p-5 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-block border border-charcoal bg-obsidian px-2 py-0.5 font-mono text-xs text-arcade-magenta">
                          #{room.code}
                        </span>
                        <span className="inline-block border border-charcoal bg-obsidian px-2 py-0.5 font-mono text-[10px] uppercase text-silver-gray">
                          {room.netplay_mode ?? "rollback"}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-pure-white leading-tight">
                        {room.game_title}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-muted-gray">
                        {room.player_count}/{room.max_players} {isEn ? "players" : "jugadores"}
                        {gameStat ? ` · ${gameStat.playing} ${isEn ? "playing" : "jugando"}` : ""}
                      </p>
                    </div>
                    <div className="bg-pure-white p-1.5 shrink-0">
                      <QRCodeSVG value={magicUrl} size={84} level="M" />
                    </div>
                  </div>

                  {/* Seated Players (zero IPs) */}
                  <div className="space-y-2 border-t border-charcoal pt-3">
                    <div className="text-[11px] font-mono uppercase text-muted-gray">
                      {isEn ? "In room now" : "En sala ahora"}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {room.players.map((p, idx) => (
                        <div
                          key={`${room.room_id}-${idx}`}
                          className="flex items-center gap-2 border border-charcoal bg-obsidian px-2.5 py-1.5"
                        >
                          <DiceBearAvatar seed={p.avatar_seed} fallbackSeed={p.username} size={22} />
                          <UsernameWithBadge
                            username={p.username}
                            isSupporter={p.is_supporter}
                            className="text-xs font-medium text-pure-white"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-charcoal pt-4">
                  <span className="text-[11px] font-mono text-muted-gray">
                    {t.rooms.scanQrHint}
                  </span>
                  <Link
                    href={roomHref}
                    onClick={() => trackNavigation(roomHref, "open_rooms_board", room.game_title)}
                  >
                    <Button size="sm" className="gap-1.5">
                      <Zap className="h-3.5 w-3.5" />
                      <span>{t.rooms.joinButton}</span>
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <CreateRoomModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </div>
  );
}
