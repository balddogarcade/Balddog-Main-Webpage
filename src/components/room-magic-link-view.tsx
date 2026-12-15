"use client";

import * as React from "react";
import { Download, Smartphone, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { TrackedLink } from "@/components/tracked-link";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { Button } from "@/components/ui/button";
import { getPublicOpenRooms, type PublicOpenRoom } from "@/lib/open-rooms";
import { useTranslation } from "@/components/i18n/locale-context";
import { stripLocalePrefix } from "@/i18n/routing";

function extractRoomIdFromPath(): string {
  if (typeof window === "undefined") return "";
  const cleanPath = stripLocalePrefix(window.location.pathname);
  const match = cleanPath.match(/^\/room\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function RoomMagicLinkView() {
  const { t } = useTranslation();
  const [roomId, setRoomId] = React.useState("_");
  const [room, setRoom] = React.useState<PublicOpenRoom | null>(null);

  React.useEffect(() => {
    let active = true;
    async function load() {
      const resolved = extractRoomIdFromPath();
      if (!active || !resolved || resolved === "_") return;
      setRoomId(resolved);
      try {
        const openRooms = await getPublicOpenRooms();
        if (!active) return;
        const found = openRooms.find(
          (r) => r.room_id.toLowerCase() === resolved.toLowerCase()
        );
        setRoom(found ?? null);
      } catch {
        // Silencioso; se muestra fallback genérico
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const deepLinkScheme = `balddog://room/${roomId}`;
  const magicUrl = `https://bald.dog/room/${roomId}`;

  return (
    <main className="flex-1 mx-auto w-full max-w-2xl px-4 py-16">
      <div className="border border-charcoal bg-carbon p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <span className="inline-block border border-charcoal bg-obsidian px-2.5 py-1 font-mono text-xs text-arcade-magenta">
            {t.rooms.magicBadge}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-pure-white">
            {room ? room.game_title : t.rooms.magicFallbackTitle}
          </h1>
          <p className="text-sm text-silver-gray">
            {room
              ? t.rooms.magicRoomOpenDesc
                  .replace("{code}", room.code)
                  .replace("{count}", String(room.player_count))
                  .replace("{max}", String(room.max_players))
              : t.rooms.magicFallbackDesc}
          </p>
        </div>

        {room && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 border-y border-charcoal py-5">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-mono uppercase text-muted-gray">
                <Users className="h-3.5 w-3.5" />
                <span>{t.rooms.playersWaiting}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {room.players.map((p, idx) => (
                  <div
                    key={`${room.room_id}-player-${idx}`}
                    className="flex items-center gap-2 border border-charcoal bg-obsidian px-2.5 py-1.5"
                  >
                    <DiceBearAvatar
                      seed={p.avatar_seed}
                      fallbackSeed={p.username}
                      size={24}
                    />
                    <span className="text-xs font-medium text-pure-white">
                      {p.username}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-pure-white p-2 shrink-0">
              <QRCodeSVG value={magicUrl} size={96} level="M" />
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <TrackedLink
            href={deepLinkScheme}
            source="room_deep_link"
            label="Abrir en bald.dog ARCADE"
            external
            className="flex-1"
          >
            <Button className="w-full gap-2">
              <Smartphone className="h-4 w-4" />
              <span>Abrir en bald.dog ARCADE</span>
            </Button>
          </TrackedLink>
          <TrackedLink
            href="/#download"
            source="room_deep_link_fallback"
            label="Descargar APK Android"
            className="flex-1"
          >
            <Button
              variant="outline"
              className="w-full gap-2 border-charcoal bg-obsidian text-pure-white hover:bg-graphite"
            >
              <Download className="h-4 w-4" />
              <span>Descargar APK Android</span>
            </Button>
          </TrackedLink>
        </div>

        <div className="pt-2 text-center">
          <TrackedLink
            href="/rooms"
            source="room_deep_link"
            label="Ver todas las salas abiertas"
            className="text-xs font-mono text-silver-gray hover:text-pure-white underline"
          >
            Ver todas las salas abiertas
          </TrackedLink>
        </div>
      </div>
    </main>
  );
}
