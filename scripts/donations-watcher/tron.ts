import { formatRawAmount, type DonationNetwork } from "../../src/lib/donations/networks.ts";
import {
  fetchJsonWithTimeout,
  type DetectedDonation,
  type NetworkWatchResult,
  type WatcherStateRow,
} from "./types.ts";

interface TronTrc20Tx {
  transaction_id: string;
  block_timestamp: number;
  from: string;
  to: string;
  value: string;
  token_info: { address: string; symbol: string; decimals: number };
}

interface TronNativeTx {
  txID: string;
  blockNumber?: number;
  block_timestamp: number;
  ret?: Array<{ contractRet?: string }>;
  raw_data?: {
    contract?: Array<{
      type?: string;
      parameter?: { value?: { amount?: number; owner_address?: string; to_address?: string } };
    }>;
  };
}

export async function watchTronNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const headers: Record<string, string> = {};
  if (process.env.TRONGRID_API_KEY) {
    headers["TRON-PRO-API-KEY"] = process.env.TRONGRID_API_KEY;
  }

  const sinceMs = state?.last_cursor && state.last_cursor !== "INIT"
    ? Number(state.last_cursor)
    : null;

  const nowMs = Date.now();
  if (sinceMs === null || Number.isNaN(sinceMs)) {
    return {
      network: net.id,
      donations: [],
      nextCursor: String(nowMs),
      nextBlockNumber: null,
    };
  }

  const donations: DetectedDonation[] = [];
  const tokenMap = new Map(net.tokens.map((t) => [t.contract, t]));

  // 1. TRC-20 whitelisted transfers (USDT, USDC)
  const trc20 = await fetchJsonWithTimeout<{ data?: TronTrc20Tx[] }>(
    `https://api.trongrid.io/v1/accounts/${net.address}/transactions/trc20?only_to=true&only_confirmed=true&min_timestamp=${sinceMs + 1}&limit=50`,
    { headers }
  );
  let maxTs = sinceMs;
  for (const tx of trc20.data ?? []) {
    maxTs = Math.max(maxTs, tx.block_timestamp);
    if (tx.to !== net.address) continue;
    const token = tokenMap.get(tx.token_info?.address);
    if (!token) continue;
    const amt = BigInt(tx.value || "0");
    if (amt <= 0n) continue;
    donations.push({
      network: net.id,
      networkLabel: net.name,
      chainFamily: "tron",
      txHash: tx.transaction_id,
      logIndex: 0,
      fromAddresses: [tx.from],
      toAddress: net.address,
      assetSymbol: token.symbol,
      assetContract: token.contract,
      assetDecimals: token.decimals,
      amountRaw: amt.toString(),
      amountFormatted: formatRawAmount(amt, token.decimals),
      blockNumber: null,
      txTimestamp: new Date(tx.block_timestamp).toISOString(),
      explorerUrl: net.explorerTxUrl(tx.transaction_id),
    });
  }

  // 2. Native TRX transfers
  const nativeData = await fetchJsonWithTimeout<{ data?: TronNativeTx[] }>(
    `https://api.trongrid.io/v1/accounts/${net.address}/transactions?only_to=true&only_confirmed=true&min_timestamp=${sinceMs + 1}&limit=50`,
    { headers }
  );
  for (const tx of nativeData.data ?? []) {
    maxTs = Math.max(maxTs, tx.block_timestamp);
    if (tx.ret?.[0]?.contractRet && tx.ret[0].contractRet !== "SUCCESS") continue;
    const c = tx.raw_data?.contract?.[0];
    if (c?.type !== "TransferContract") continue;
    const amt = BigInt(c.parameter?.value?.amount ?? 0);
    if (amt <= 0n) continue;
    donations.push({
      network: net.id,
      networkLabel: net.name,
      chainFamily: "tron",
      txHash: tx.txID,
      logIndex: -1,
      fromAddresses: c.parameter?.value?.owner_address ? [c.parameter.value.owner_address] : [],
      toAddress: net.address,
      assetSymbol: "TRX",
      assetContract: null,
      assetDecimals: 6,
      amountRaw: amt.toString(),
      amountFormatted: formatRawAmount(amt, 6),
      blockNumber: tx.blockNumber ?? null,
      txTimestamp: new Date(tx.block_timestamp).toISOString(),
      explorerUrl: net.explorerTxUrl(tx.txID),
    });
  }

  return {
    network: net.id,
    donations,
    nextCursor: String(maxTs),
    nextBlockNumber: null,
  };
}
