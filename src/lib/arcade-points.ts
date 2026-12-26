import type { SupabaseClient } from "@supabase/supabase-js";
import { getOneCcRewardAp } from "./economy-config.ts";

export interface UserPointBalance {
  user_id: string;
  available_balance: number;
  lifetime_earned: number;
  lifetime_burned: number;
  escrow_locked: number;
  updated_at: string;
}

export interface LedgerHistoryItem {
  id: string;
  tx_group_id: string;
  entry_type: string;
  delta: number;
  balance_after: number | null;
  source_type: string;
  source_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type LedgerHistoryFilter = "all" | "mint" | "burn" | "bounty";

export function formatArcadePoints(amount: number, locale: "es" | "en" = "es"): string {
  const safe = Math.trunc(Number.isFinite(amount) ? amount : 0);
  return `${safe.toLocaleString(locale === "en" ? "en-US" : "es-ES")} AP`;
}

export function getLedgerEntryLabel(
  entryType: string,
  locale: "es" | "en" = "es"
): string {
  const isEn = locale === "en";
  switch (entryType) {
    case "mint_1cc":
      return isEn ? "Verified 1CC reward" : "Recompensa 1CC verificada";
    case "mint_mission":
      return isEn ? "Mission completed" : "Misión completada";
    case "mint_viral_share":
      return isEn ? "Viral share bonus" : "Bono por compartir";
    case "mint_streak":
      return isEn ? "Weekly streak reward" : "Recompensa racha semanal";
    case "mint_gotw":
      return isEn ? "Game of the Week prize" : "Premio Juego de la Semana";
    case "bounty_lock":
      return isEn ? "Bounty escrow lock" : "Bloqueo escrow Bounty";
    case "bounty_payout":
      return isEn ? "Bounty claimed (95%)" : "Bounty cobrado (95%)";
    case "bounty_refund":
      return isEn ? "Expired bounty refund" : "Reembolso Bounty expirado";
    case "clan_create":
      return isEn ? "Clan creation burn" : "Quema por fundar Clan";
    case "clan_rename":
      return isEn ? "Clan rename/TAG burn" : "Quema por renombrar Clan/TAG";
    case "streak_freeze_buy":
      return isEn ? "Streak freeze shield" : "Compra escudo de racha";
    case "collection_create":
      return isEn ? "Extra public collection" : "Lista pública adicional";
    case "cosmetic_unlock":
      return isEn ? "Cosmetic unlocked" : "Cosmético desbloqueado";
    default:
      return entryType;
  }
}

export function buildOneCcMintKey(gameId: string, scoreId: string): string {
  return `1cc:${gameId}:${scoreId}`;
}

export function previewOneCcApForRank(rank: number): number {
  return getOneCcRewardAp(rank);
}

export function emptyBalance(userId: string): UserPointBalance {
  return {
    user_id: userId,
    available_balance: 0,
    lifetime_earned: 0,
    lifetime_burned: 0,
    escrow_locked: 0,
    updated_at: new Date(0).toISOString(),
  };
}

export interface LedgerTraceSummary {
  legsCount: number;
  netDelta: number;
  isBalanced: boolean;
}

export function summarizeLedgerTrace(
  rows: Array<{ delta?: number | string | null }>
): LedgerTraceSummary {
  let netDelta = 0;
  for (const row of rows) {
    const val = Number(row.delta ?? 0);
    if (Number.isFinite(val)) netDelta += val;
  }
  return {
    legsCount: rows.length,
    netDelta,
    isBalanced: rows.length > 0 && netDelta === 0,
  };
}

export async function fetchMyPointBalance(
  supabase: SupabaseClient,
  userId: string
): Promise<UserPointBalance> {
  const { data, error } = await supabase
    .from("user_point_balances")
    .select("user_id, available_balance, lifetime_earned, lifetime_burned, escrow_locked, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) {
    return emptyBalance(userId);
  }
  return {
    user_id: data.user_id,
    available_balance: Number(data.available_balance ?? 0),
    lifetime_earned: Number(data.lifetime_earned ?? 0),
    lifetime_burned: Number(data.lifetime_burned ?? 0),
    escrow_locked: Number(data.escrow_locked ?? 0),
    updated_at: String(data.updated_at ?? new Date().toISOString()),
  };
}

export async function fetchMyLedgerHistory(
  supabase: SupabaseClient,
  options: { limit?: number; offset?: number; filter?: LedgerHistoryFilter } = {}
): Promise<LedgerHistoryItem[]> {
  const { data, error } = await supabase.rpc("ledger_get_my_history", {
    p_limit: options.limit ?? 30,
    p_offset: options.offset ?? 0,
    p_filter: options.filter ?? "all",
  });

  if (error || !Array.isArray(data)) {
    return [];
  }

  return data.map((row) => ({
    id: String(row.id),
    tx_group_id: String(row.tx_group_id),
    entry_type: String(row.entry_type),
    delta: Number(row.delta ?? 0),
    balance_after:
      row.balance_after === null || row.balance_after === undefined
        ? null
        : Number(row.balance_after),
    source_type: String(row.source_type),
    source_id: String(row.source_id),
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : {},
    created_at: String(row.created_at),
  }));
}
