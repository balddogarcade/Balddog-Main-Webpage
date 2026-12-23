import type { ChainFamily } from "../../src/lib/donations/networks.ts";

export interface DetectedDonation {
  network: string;
  networkLabel: string;
  chainFamily: ChainFamily;
  txHash: string;
  logIndex: number;
  fromAddresses: string[];
  toAddress: string;
  assetSymbol: string;
  assetContract: string | null;
  assetDecimals: number;
  amountRaw: string;
  amountFormatted: string;
  blockNumber: number | null;
  txTimestamp: string | null;
  explorerUrl: string;
  rawPayload?: Record<string, unknown>;
}

export interface WatcherStateRow {
  network: string;
  last_cursor: string | null;
  last_block_number: number | null;
  last_checked_at: string | null;
  last_success_at: string | null;
  last_error: string | null;
}

export interface NetworkWatchResult {
  network: string;
  donations: DetectedDonation[];
  nextCursor: string | null;
  nextBlockNumber: number | null;
}

export async function fetchJsonWithTimeout<T>(
  url: string,
  init: RequestInit = {},
  timeoutMs = 15_000
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "User-Agent": "balddog-donations-watcher/1.0",
        Accept: "application/json",
        ...(init.headers ?? {}),
      },
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status} from ${url}: ${body.slice(0, 180)}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}
