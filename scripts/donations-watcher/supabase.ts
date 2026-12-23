import type { DetectedDonation, WatcherStateRow } from "./types.ts";

export interface SupabaseWatcherConfig {
  url: string;
  serviceRoleKey: string;
}

export interface RecordedDonationResult {
  donation_id: string;
  inserted: boolean;
  matched_user_id: string | null;
  matched_username: string | null;
  matched_email: string | null;
  newly_granted_supporter: boolean;
}

function getHeaders(cfg: SupabaseWatcherConfig): Record<string, string> {
  return {
    apikey: cfg.serviceRoleKey,
    Authorization: `Bearer ${cfg.serviceRoleKey}`,
    "Content-Type": "application/json",
  };
}

export async function getWatcherState(
  cfg: SupabaseWatcherConfig,
  network: string
): Promise<WatcherStateRow | null> {
  const res = await fetch(
    `${cfg.url}/rest/v1/donation_watcher_state?network=eq.${encodeURIComponent(network)}&select=*`,
    { headers: getHeaders(cfg) }
  );
  if (!res.ok) {
    throw new Error(`getWatcherState(${network}) HTTP ${res.status}`);
  }
  const rows = (await res.json()) as WatcherStateRow[];
  return rows[0] ?? null;
}

export async function upsertWatcherState(
  cfg: SupabaseWatcherConfig,
  payload: {
    network: string;
    last_cursor?: string | null;
    last_block_number?: number | null;
    last_error?: string | null;
    success: boolean;
  }
): Promise<void> {
  const now = new Date().toISOString();
  const body: Record<string, unknown> = {
    network: payload.network,
    last_checked_at: now,
    updated_at: now,
    last_error: payload.success ? null : (payload.last_error ?? "Unknown error").slice(0, 500),
  };
  if (payload.success) {
    body.last_success_at = now;
  }
  if (payload.last_cursor !== undefined) {
    body.last_cursor = payload.last_cursor;
  }
  if (payload.last_block_number !== undefined) {
    body.last_block_number = payload.last_block_number;
  }

  const res = await fetch(`${cfg.url}/rest/v1/donation_watcher_state?on_conflict=network`, {
    method: "POST",
    headers: {
      ...getHeaders(cfg),
      Prefer: "resolution=merge-duplicates,return=minimal",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`upsertWatcherState(${payload.network}) HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
}

export async function recordCryptoDonation(
  cfg: SupabaseWatcherConfig,
  d: DetectedDonation
): Promise<RecordedDonationResult> {
  const res = await fetch(`${cfg.url}/rest/v1/rpc/record_crypto_donation`, {
    method: "POST",
    headers: getHeaders(cfg),
    body: JSON.stringify({
      p_network: d.network,
      p_chain_family: d.chainFamily,
      p_tx_hash: d.txHash,
      p_log_index: d.logIndex,
      p_from_addresses: d.fromAddresses,
      p_to_address: d.toAddress,
      p_asset_symbol: d.assetSymbol,
      p_asset_contract: d.assetContract,
      p_asset_decimals: d.assetDecimals,
      p_amount_raw: d.amountRaw,
      p_amount_formatted: d.amountFormatted,
      p_block_number: d.blockNumber,
      p_tx_timestamp: d.txTimestamp,
      p_raw_payload: d.rawPayload ?? null,
    }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`record_crypto_donation(${d.network}:${d.txHash}) HTTP ${res.status}: ${text.slice(0, 250)}`);
  }
  const rows = (await res.json()) as RecordedDonationResult[];
  if (!rows[0]) {
    throw new Error(`record_crypto_donation returned empty result for ${d.txHash}`);
  }
  return rows[0];
}

export async function markDonationNotified(
  cfg: SupabaseWatcherConfig,
  donationId: string,
  field: "admin_notified" | "donor_notified"
): Promise<void> {
  await fetch(`${cfg.url}/rest/v1/crypto_donations?id=eq.${encodeURIComponent(donationId)}`, {
    method: "PATCH",
    headers: { ...getHeaders(cfg), Prefer: "return=minimal" },
    body: JSON.stringify({ [field]: true }),
  });
}
