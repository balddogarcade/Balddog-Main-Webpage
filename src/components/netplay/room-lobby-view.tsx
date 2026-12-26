"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Loader2,
  LogOut,
  Play,
  Share2,
  UserMinus,
  Users,
  Zap,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import type { PublicGame } from "@/types/game";
import { useAuth } from "@/components/auth/auth-context";
import { DiceBearAvatar } from "@/components/dicebear-avatar";
import { useTranslation } from "@/components/i18n/locale-context";
import { NetplayHintTooltip } from "@/components/netplay/netplay-hint-tooltip";

const NetplayGameModal = dynamic(
  () =>
    import("@/components/netplay/netplay-game-modal").then(
      (m) => m.NetplayGameModal
    ),
  { ssr: false }
);
import { RoomChatPanel } from "@/components/netplay/room-chat-panel";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { UsernameWithBadge } from "@/components/ui/username-with-badge";
import { localizePath, stripLocalePrefix } from "@/i18n/routing";
import { trackEvent } from "@/lib/analytics";
import { getPublicCatalog } from "@/lib/games";
import {
  fetchRoomMessages,
  findMySlotIndex,
  getRoomById,
  getSortedRoomSlots,
  sendRoomMessage,
  subscribeToRoom,
  touchRoomHeartbeat,
  updateRoomNetplaySettings,
  updateRoomSlot,
} from "@/lib/netplay/rooms-service";
import type {
  NetplayMode,
  NetplayRoomMessage,
  NetplayRoomRow,
} from "@/lib/netplay/types";

function extractRoomIdFromPath(): string {
  if (typeof window === "undefined") return "";
  const cleanPath = stripLocalePrefix(window.location.pathname);
  const match = cleanPath.match(/^\/room\/([^/]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

export function RoomLobbyView() {
  const router = useRouter();
  const { locale } = useTranslation();
  const { user, openAuthModal } = useAuth();
  const isEn = locale === "en";

  const [roomId, setRoomId] = React.useState("");
  const [room, setRoom] = React.useState<NetplayRoomRow | null>(null);
  const [game, setGame] = React.useState<PublicGame | null>(null);
  const [messages, setMessages] = React.useState<NetplayRoomMessage[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState<"link" | "code" | null>(null);
  const [inMatch, setInMatch] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      const resolved = extractRoomIdFromPath();
      if (!resolved || resolved === "_") {
        setLoading(false);
        return;
      }
      setRoomId(resolved);
    });
    return () => {
      active = false;
    };
  }, []);

  React.useEffect(() => {
    if (!roomId) return;
    let active = true;

    async function load() {
      setLoading(true);
      try {
        const [roomData, catalog, msgs] = await Promise.all([
          getRoomById(roomId),
          getPublicCatalog(),
          user && !user.is_anonymous
            ? fetchRoomMessages(roomId)
            : Promise.resolve([]),
        ]);
        if (!active) return;
        setRoom(roomData);
        setMessages(msgs);
        if (roomData) {
          const matchedGame =
            catalog.find((g) => g.id === roomData.game_id) ?? null;
          setGame(matchedGame);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : isEn
                ? "Could not load room."
                : "No se pudo cargar la sala."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();

    const unsubscribe = subscribeToRoom(roomId, {
      onRoomUpdate: (nextRoom) => {
        setRoom(nextRoom);
        if (nextRoom.status === "playing") {
          setInMatch(true);
        }
      },
      onMessage: (msg) => {
        setMessages((prev) =>
          prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
        );
      },
    });

    const heartbeatId = setInterval(() => {
      void touchRoomHeartbeat(roomId);
    }, 45000);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(heartbeatId);
    };
  }, [roomId, isEn, user]);

  const mySlot = findMySlotIndex(room, user?.id);
  const isHost = Boolean(room && user && room.host_id === user.id);
  const sortedSlots = getSortedRoomSlots(room);
  const allReady =
    sortedSlots.length >= 2 && sortedSlots.every((s) => s.player.ready);

  const shareUrl =
    typeof window !== "undefined" && room
      ? `${window.location.origin}${localizePath(`/room/${room.id}`, locale)}`
      : room
        ? `https://bald.dog${localizePath(`/room/${room.id}`, locale)}`
        : "";

  const copyText = async (text: string, kind: "link" | "code") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const runAction = async (fn: () => Promise<NetplayRoomRow>) => {
    setBusy(true);
    setError(null);
    try {
      const updated = await fn();
      setRoom(updated);
      if (updated.status === "playing") {
        setInMatch(true);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Action failed."
            : "No se pudo completar la acción."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!room) return;
    setBusy(true);
    try {
      await updateRoomSlot({ roomId: room.id, action: "leave" });
    } catch {
      // ignore
    } finally {
      setBusy(false);
      router.push(localizePath("/rooms", locale));
    }
  };

  if (inMatch && room && game && mySlot !== null) {
    return (
      <NetplayGameModal
        game={game}
        room={room}
        localSlot={mySlot}
        onExit={() => {
          setInMatch(false);
          router.push(localizePath("/rooms", locale));
        }}
      />
    );
  }

  return (
    <>
      <div className="border-b border-charcoal bg-pure-black">
        <div className="mx-auto max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-3 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              href={localizePath("/rooms", locale)}
              className="inline-flex items-center gap-1.5 bg-carbon border border-charcoal hover:border-steel px-3 py-1.5 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {isEn ? "Back" : "Volver"}
            </Link>
            <span className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {room
                ? `${isEn ? "Room" : "Sala"} #${room.code}`
                : isEn
                  ? "Netplay Lobby"
                  : "Lobby Netplay"}
            </span>
          </div>
          <Breadcrumb
            items={[
              { label: isEn ? "Home" : "Inicio", href: localizePath("/", locale) },
              {
                label: isEn ? "Live Rooms" : "Salas en Vivo",
                href: localizePath("/rooms", locale),
              },
              { label: room ? `#${room.code}` : isEn ? "Lobby" : "Lobby" },
            ]}
          />
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-screen-2xl px-4 sm:px-5 lg:px-6 py-6 sm:py-8 space-y-6">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-20 text-sm font-mono text-muted-gray">
            <Loader2 className="h-5 w-5 animate-spin text-arcade-magenta" />
            <span>{isEn ? "Loading room..." : "Cargando sala..."}</span>
          </div>
        ) : !room || room.status === "closed" ? (
          <div className="border border-charcoal bg-carbon p-10 text-center space-y-4">
            <Users className="h-8 w-8 mx-auto text-muted-gray" />
            <h2 className="font-display text-xl font-bold text-pure-white">
              {isEn
                ? "This room is closed or does not exist"
                : "Esta sala está cerrada o no existe"}
            </h2>
            <Link href={localizePath("/rooms", locale)}>
              <Button>{isEn ? "Browse Open Rooms" : "Ver Salas Abiertas"}</Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 cols: Header, Slots P1-P4, Controls */}
            <div className="lg:col-span-2 space-y-6">
              <div className="border border-charcoal bg-carbon p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="border border-arcade-magenta/50 bg-obsidian px-2 py-0.5 font-mono text-xs text-arcade-magenta">
                      #{room.code}
                    </span>
                    <span className="border border-charcoal bg-obsidian px-2 py-0.5 font-mono text-[11px] uppercase text-silver-gray">
                      {room.netplay_mode ?? "rollback"}
                    </span>
                    <span className="font-mono text-[11px] text-muted-gray">
                      D{room.input_delay ?? 2} · {sortedSlots.length}/{room.max_players}P
                    </span>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-pure-white">
                    {game?.title ?? "Arcade Game"}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void copyText(room.code, "code")}
                    className="gap-1.5"
                  >
                    {copied === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {room.code}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void copyText(shareUrl, "link")}
                    className="gap-1.5"
                  >
                    {copied === "link" ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />}
                    {isEn ? "Copy link" : "Copiar enlace"}
                  </Button>
                </div>
              </div>

              {error ? (
                <div className="border border-red-500/50 bg-red-950/40 px-4 py-2.5 text-xs text-red-200">
                  {error}
                </div>
              ) : null}

              {/* P1-P4 Slot Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Array.from({ length: room.max_players }, (_, slotIdx) => {
                  const occupant = room.slots_json?.[String(slotIdx)];
                  const isMe = Boolean(occupant && user && occupant.user_id === user.id);
                  const isSlotHost = Boolean(occupant && occupant.user_id === room.host_id);
                  return (
                    <div
                      key={slotIdx}
                      className={`border p-4 flex items-center justify-between gap-3 ${
                        isMe
                          ? "border-pure-white bg-carbon"
                          : "border-charcoal bg-obsidian"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-bold text-arcade-magenta w-7">
                          P{slotIdx + 1}
                        </span>
                        {occupant ? (
                          <>
                            <DiceBearAvatar
                              seed={occupant.avatar_seed}
                              fallbackSeed={occupant.username}
                              size={36}
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-pure-white truncate">
                                <UsernameWithBadge
                                  username={occupant.username}
                                  isSupporter={occupant.is_supporter}
                                />
                                {isSlotHost ? (
                                  <Crown className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                ) : null}
                              </div>
                              <div
                                className={`font-mono text-[11px] ${
                                  occupant.ready ? "text-emerald-400" : "text-muted-gray"
                                }`}
                              >
                                {occupant.ready
                                  ? isEn
                                    ? "READY"
                                    : "LISTO"
                                  : isEn
                                    ? "NOT READY"
                                    : "ESPERANDO"}
                              </div>
                            </div>
                          </>
                        ) : (
                          <span className="text-xs font-mono text-muted-gray">
                            {isEn ? "Open slot" : "Asiento libre"}
                          </span>
                        )}
                      </div>

                      {occupant ? (
                        isHost && !isMe ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void runAction(() =>
                                updateRoomSlot({
                                  roomId: room.id,
                                  action: "kick",
                                  slotIndex: slotIdx,
                                })
                              )
                            }
                            aria-label={isEn ? "Kick player" : "Expulsar"}
                          >
                            <UserMinus className="h-3.5 w-3.5" />
                          </Button>
                        ) : null
                      ) : user && !user.is_anonymous ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy || room.status !== "waiting"}
                          onClick={() =>
                            void runAction(() =>
                              updateRoomSlot({
                                roomId: room.id,
                                action: mySlot === null ? "join" : "claim",
                                slotIndex: slotIdx,
                              })
                            )
                          }
                        >
                          {isEn ? "Take slot" : "Ocupar"}
                        </Button>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* Action Bar */}
              <div className="border border-charcoal bg-carbon p-4 flex flex-wrap items-center justify-between gap-3">
                {!user || user.is_anonymous ? (
                  <Button onClick={() => openAuthModal()} className="gap-2">
                    <Zap className="h-4 w-4" />
                    {isEn ? "Sign in to join room" : "Inicia sesión para unirte"}
                  </Button>
                ) : mySlot === null ? (
                  <Button
                    disabled={busy || room.status !== "waiting"}
                    onClick={() =>
                      void runAction(() =>
                        updateRoomSlot({ roomId: room.id, action: "join" })
                      )
                    }
                    className="gap-2"
                  >
                    <Users className="h-4 w-4" />
                    {isEn ? "Join Room" : "Entrar a la Sala"}
                  </Button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {!isHost ? (
                      <Button
                        disabled={busy || room.status !== "waiting"}
                        onClick={() =>
                          void runAction(() =>
                            updateRoomSlot({
                              roomId: room.id,
                              action: "ready",
                              ready: !room.slots_json?.[String(mySlot)]?.ready,
                            })
                          )
                        }
                        variant="outline"
                      >
                        {room.slots_json?.[String(mySlot)]?.ready
                          ? isEn
                            ? "Cancel Ready"
                            : "Cancelar Listo"
                          : isEn
                            ? "Mark Ready"
                            : "Estoy Listo"}
                      </Button>
                    ) : (
                      <Button
                        disabled={busy || !allReady || !game}
                        onClick={() => {
                          trackEvent("netplay_room_start_clicked", {
                            game_slug: game?.slug ?? "unknown",
                            players: sortedSlots.length,
                          });
                          void runAction(() =>
                            updateRoomSlot({
                              roomId: room.id,
                              action: "start",
                              status: "playing",
                            })
                          );
                        }}
                        className="gap-2"
                      >
                        <Play className="h-4 w-4" />
                        {isEn ? "Start Match" : "Iniciar Partida"}
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void handleLeave()}
                      className="gap-1.5 text-red-300 border-red-500/40"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      {isEn ? "Leave" : "Salir"}
                    </Button>
                  </div>
                )}

                {isHost && room.status === "waiting" ? (
                  <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-silver-gray">
                    <div className="flex items-center gap-1.5">
                      <select
                        value={room.netplay_mode ?? "rollback"}
                        onChange={(e) =>
                          void runAction(() =>
                            updateRoomNetplaySettings({
                              roomId: room.id,
                              netplayMode: e.target.value as NetplayMode,
                            })
                          )
                        }
                        className="border border-charcoal bg-obsidian px-2 py-1 text-xs text-pure-white"
                      >
                        <option value="rollback">Rollback</option>
                        <option value="delay">Delay Lockstep</option>
                      </select>
                      <NetplayHintTooltip
                        align="right"
                        text={
                          isEn
                            ? "Rollback predicts inputs for lower latency; Delay Lockstep waits for every player each frame for maximum stability."
                            : "Rollback predice controles para menor latencia; Delay Lockstep espera a todos en cada frame para máxima estabilidad."
                        }
                      />
                    </div>
                    <label className="flex items-center gap-1.5">
                      <span>D{room.input_delay ?? 2}</span>
                      <input
                        type="range"
                        min={0}
                        max={6}
                        value={room.input_delay ?? 2}
                        onChange={(e) =>
                          void runAction(() =>
                            updateRoomNetplaySettings({
                              roomId: room.id,
                              inputDelay: Number(e.target.value),
                            })
                          )
                        }
                        className="w-20 accent-arcade-magenta"
                      />
                      <NetplayHintTooltip
                        align="right"
                        text={
                          isEn
                            ? "Input delay in frames (~16.7 ms each). Increase if ping is high or unstable."
                            : "Delay de controles en frames (~16.7 ms c/u). Súbelo si el ping es alto o inestable."
                        }
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </div>

            {/* Right column: QR Share + Chat */}
            <div className="space-y-6">
              <div className="border border-charcoal bg-carbon p-4 flex items-center gap-4">
                <div className="bg-pure-white p-1.5 shrink-0">
                  <QRCodeSVG value={shareUrl || "https://bald.dog"} size={84} level="M" />
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-mono font-bold uppercase text-pure-white">
                    {isEn ? "Invite via browser" : "Invitar en navegador"}
                  </div>
                  <p className="text-silver-gray leading-relaxed">
                    {isEn
                      ? "Scan this QR or share the link so friends join directly in their browser."
                      : "Escanea este QR o comparte el enlace para unirse directo desde el navegador."}
                  </p>
                </div>
              </div>

              <RoomChatPanel
                messages={messages}
                disabled={mySlot === null || !user || Boolean(user.is_anonymous)}
                onSend={async (text) => {
                  const sent = await sendRoomMessage(room.id, text);
                  setMessages((prev) =>
                    prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
                  );
                }}
              />
            </div>
          </div>
        )}
      </main>
    </>
  );
}
