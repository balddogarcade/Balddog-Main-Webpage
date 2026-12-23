import { formatRawAmount, type DonationNetwork } from "../../src/lib/donations/networks.ts";
import {
  fetchJsonWithTimeout,
  type DetectedDonation,
  type NetworkWatchResult,
  type WatcherStateRow,
} from "./types.ts";

interface MempoolTx {
  txid: string;
  status: { confirmed: boolean; block_height?: number; block_time?: number };
  vin: Array<{ prevout?: { scriptpubkey_address?: string } }>;
  vout: Array<{ scriptpubkey_address?: string; value: number }>;
}

export function parseBitcoinTx(
  net: DonationNetwork,
  tx: MempoolTx
): DetectedDonation | null {
  if (!tx.status?.confirmed) return null;
  let receivedSats = 0n;
  for (const out of tx.vout ?? []) {
    if (out.scriptpubkey_address === net.address && out.value > 0) {
      receivedSats += BigInt(out.value);
    }
  }
  if (receivedSats <= 0n) return null;

  const senders = Array.from(
    new Set(
      (tx.vin ?? [])
        .map((inp) => inp.prevout?.scriptpubkey_address)
        .filter((a): a is string => Boolean(a))
    )
  );

  return {
    network: net.id,
    networkLabel: net.name,
    chainFamily: "bitcoin",
    txHash: tx.txid,
    logIndex: 0,
    fromAddresses: senders,
    toAddress: net.address,
    assetSymbol: "BTC",
    assetContract: null,
    assetDecimals: 8,
    amountRaw: receivedSats.toString(),
    amountFormatted: formatRawAmount(receivedSats, 8),
    blockNumber: tx.status.block_height ?? null,
    txTimestamp: tx.status.block_time ? new Date(tx.status.block_time * 1000).toISOString() : null,
    explorerUrl: net.explorerTxUrl(tx.txid),
  };
}

export async function watchBitcoinNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const txs = await fetchJsonWithTimeout<MempoolTx[]>(
    `https://mempool.space/api/address/${net.address}/txs`
  );
  const confirmed = txs.filter((t) => t.status?.confirmed);
  const latestTxid = confirmed[0]?.txid ?? null;

  if (!state?.last_cursor) {
    return {
      network: net.id,
      donations: [],
      nextCursor: latestTxid ?? "INIT",
      nextBlockNumber: confirmed[0]?.status?.block_height ?? null,
    };
  }

  const donations: DetectedDonation[] = [];
  for (const tx of confirmed) {
    if (tx.txid === state.last_cursor) break;
    const parsed = parseBitcoinTx(net, tx);
    if (parsed) donations.push(parsed);
  }

  return {
    network: net.id,
    donations: donations.reverse(),
    nextCursor: latestTxid ?? state.last_cursor,
    nextBlockNumber: confirmed[0]?.status?.block_height ?? state.last_block_number,
  };
}
