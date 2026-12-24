import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import type {
  NetplayMode,
  NetplayRoomMessage,
  NetplayRoomRow,
} from "@/lib/netplay/types";
import { WASM_VERSION } from "@/lib/wasm-version";

export interface CreateWebRoomParams {
  gameId: string;
  maxPlayers: number;
  isPrivate: boolean;
  netplayMode: NetplayMode;
  inputDelay: number;
  romCrc32?: string | null;
}

export async function createWebRoom(
  params: CreateWebRoomParams
): Promise<NetplayRoomRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("create_web_room", {
    p_game_id: params.gameId,
    p_max_players: Math.max(2, Math.min(4, params.maxPlayers)),
    p_is_private: params.isPrivate,
    p_netplay_mode: params.netplayMode,
    p_input_delay: Math.max(0, Math.min(10, params.inputDelay)),
    p_wasm_version: WASM_VERSION,
    p_rom_crc32: params.romCrc32 ?? null,
  });
  if (error || !data) {
    recordNonFatal(error ?? new Error("create_web_room empty"), {
      area: "netplay",
      action: "create_room",
    });
    throw new Error(error?.message || "No se pudo crear la sala");
  }
  addBreadcrumb("netplay", `room_created:${params.netplayMode}:${params.maxPlayers}P`);
  return data as NetplayRoomRow;
}

export async function getRoomById(roomId: string): Promise<NetplayRoomRow | null> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", roomId)
    .maybeSingle();
  if (error) {
    recordNonFatal(error, { area: "netplay", action: "get_room" });
    return null;
  }
  return (data as NetplayRoomRow | null) ?? null;
}

export async function joinRoomByCode(code: string): Promise<NetplayRoomRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("join_room_by_code", {
    p_code: code.trim().toUpperCase(),
  });
  if (error || !data) {
    throw new Error(error?.message || "Sala no encontrada o llena");
  }
  addBreadcrumb("netplay", "room_joined_by_code");
  return data as NetplayRoomRow;
}

export async function updateRoomSlot(params: {
  roomId: string;
  action: "join" | "claim" | "ready" | "leave" | "kick" | "start" | "status" | "close_stale";
  slotIndex?: number | null;
  ready?: boolean | null;
  status?: "waiting" | "playing" | "closed" | null;
}): Promise<NetplayRoomRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("update_room_slot", {
    p_room_id: params.roomId,
    p_action: params.action,
    p_slot_index: params.slotIndex ?? null,
    p_ready: params.ready ?? null,
    p_status: params.status ?? null,
    p_endpoint: "",
    p_voice_endpoint: null,
    p_relay_endpoint: null,
    p_voice_relay_endpoint: null,
  });
  if (error || !data) {
    throw new Error(error?.message || "No se pudo actualizar la sala");
  }
  return data as NetplayRoomRow;
}

export async function updateRoomNetplaySettings(params: {
  roomId: string;
  netplayMode?: NetplayMode;
  inputDelay?: number;
}): Promise<NetplayRoomRow> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("update_room_netplay_settings", {
    p_room_id: params.roomId,
    p_netplay_mode: params.netplayMode ?? null,
    p_input_delay: params.inputDelay ?? null,
  });
  if (error || !data) {
    throw new Error(error?.message || "No se pudo actualizar la configuración");
  }
  return data as NetplayRoomRow;
}

export async function touchRoomHeartbeat(roomId: string): Promise<void> {
  try {
    const supabase = getSupabaseBrowserClient();
    await supabase.rpc("touch_room_heartbeat", { p_room_id: roomId });
  } catch {
    // Non-critical keepalive
  }
}

export async function fetchRoomMessages(roomId: string): Promise<NetplayRoomMessage[]> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("room_messages")
    .select("id, room_id, user_id, username, message, created_at")
    .eq("room_id", roomId)
    .order("created_at", { ascending: true })
    .limit(80);
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id),
    room_id: String(row.room_id),
    user_id: String(row.user_id),
    username: String(row.username),
    body: String(row.message),
    created_at: String(row.created_at),
  }));
}

export async function sendRoomMessage(
  roomId: string,
  text: string
): Promise<NetplayRoomMessage> {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase.rpc("post_room_message", {
    p_room_id: roomId,
    p_message: text.trim().slice(0, 240),
  });
  if (error || !data) {
    throw new Error(error?.message || "No se pudo enviar el mensaje");
  }
  return {
    id: String(data.id),
    room_id: String(data.room_id),
    user_id: String(data.user_id),
    username: String(data.username),
    body: String(data.message),
    created_at: String(data.created_at),
  };
}

export async function recordNetplayMatchHistory(params: {
  clientSessionId: string;
  gameId: string;
  roomId: string;
  isPrivate: boolean;
  players: Array<{ user_id: string; username: string; slot: number }>;
  startedAtIso: string;
  endedAtIso: string;
  durationSeconds: number;
}): Promise<void> {
  try {
    const supabase = getSupabaseBrowserClient();
    await supabase.rpc("record_match_history", {
      p_client_session_id: params.clientSessionId,
      p_game_id: params.gameId,
      p_mode: "online",
      p_room_id: params.roomId,
      p_is_private: params.isPrivate,
      p_players_json: params.players,
      p_participant_ids: params.players.map((p) => p.user_id),
      p_started_at: params.startedAtIso,
      p_ended_at: params.endedAtIso,
      p_duration_seconds: Math.max(0, Math.floor(params.durationSeconds)),
      p_score: null,
    });
  } catch (err) {
    recordNonFatal(err, { area: "netplay", action: "record_history" });
  }
}

export function subscribeToRoom(
  roomId: string,
  handlers: {
    onRoomUpdate: (room: NetplayRoomRow) => void;
    onMessage: (msg: NetplayRoomMessage) => void;
  }
): () => void {
  const supabase = getSupabaseBrowserClient();
  const channel = supabase
    .channel(`room-db:${roomId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "rooms",
        filter: `id=eq.${roomId}`,
      },
      (payload: { new?: unknown }) => {
        if (payload.new) {
          handlers.onRoomUpdate(payload.new as NetplayRoomRow);
        }
      }
    )
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "room_messages",
        filter: `room_id=eq.${roomId}`,
      },
      (payload: { new?: unknown }) => {
        const row = payload.new as Record<string, unknown> | undefined;
        if (!row) return;
        handlers.onMessage({
          id: String(row.id ?? ""),
          room_id: String(row.room_id ?? roomId),
          user_id: String(row.user_id ?? ""),
          username: String(row.username ?? "Player"),
          body: String(row.message ?? ""),
          created_at: String(row.created_at ?? new Date().toISOString()),
        });
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function findMySlotIndex(
  room: NetplayRoomRow | null,
  userId: string | null | undefined
): number | null {
  if (!room || !userId) return null;
  for (const [key, slot] of Object.entries(room.slots_json ?? {})) {
    if (slot?.user_id === userId) {
      const idx = Number.parseInt(key, 10);
      if (Number.isInteger(idx) && idx >= 0 && idx < 4) return idx;
    }
  }
  return null;
}

export function getSortedRoomSlots(
  room: NetplayRoomRow | null
): Array<{ slot: number; player: NetplayRoomRow["slots_json"][string] }> {
  if (!room) return [];
  return Object.entries(room.slots_json ?? {})
    .map(([key, player]) => ({ slot: Number.parseInt(key, 10), player }))
    .filter((entry) => Number.isInteger(entry.slot) && Boolean(entry.player?.user_id))
    .sort((a, b) => a.slot - b.slot);
}
