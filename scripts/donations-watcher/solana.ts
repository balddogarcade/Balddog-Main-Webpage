import { formatRawAmount, type DonationNetwork } from "../../src/lib/donations/networks.ts";
import {
  fetchJsonWithTimeout,
  type DetectedDonation,
  type NetworkWatchResult,
  type WatcherStateRow,
} from "./types.ts";

interface SolanaSig {
  signature: string;
  slot: number;
  blockTime: number | null;
  err: unknown;
}

interface SolanaParsedTx {
  slot: number;
  blockTime: number | null;
  meta?: {
    err: unknown;
    preBalances?: number[];
    postBalances?: number[];
    preTokenBalances?: Array<{ owner?: string; mint?: string; uiTokenAmount?: { amount?: string; decimals?: number } }>;
    postTokenBalances?: Array<{ owner?: string; mint?: string; uiTokenAmount?: { amount?: string; decimals?: number } }>;
  };
  transaction?: {
    message?: {
      accountKeys?: Array<{ pubkey: string; signer?: boolean } | string>;
    };
  };
}

async function solRpc<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T> {
  const data = await fetchJsonWithTimeout<{ result?: T; error?: { message?: string } }>(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (data.error) throw new Error(`Solana ${method}: ${data.error.message ?? "error"}`);
  if (data.result === undefined) throw new Error(`Solana ${method}: empty result`);
  return data.result;
}

export async function watchSolanaNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const rpcUrl = process.env.SOLANA_RPC_URL || net.rpcUrls?.[0] || "https://api.mainnet-beta.solana.com";
  const sigs = await solRpc<SolanaSig[]>(rpcUrl, "getSignaturesForAddress", [
    net.address,
    { limit: 25 },
  ]);
  const latestSig = sigs[0]?.signature ?? null;

  if (!state?.last_cursor) {
    return {
      network: net.id,
      donations: [],
      nextCursor: latestSig ?? "INIT",
      nextBlockNumber: sigs[0]?.slot ?? null,
    };
  }

  const tokenByMint = new Map(net.tokens.map((t) => [t.contract, t]));
  const donations: DetectedDonation[] = [];

  for (const sig of sigs) {
    if (sig.signature === state.last_cursor) break;
    if (sig.err) continue;

    const tx = await solRpc<SolanaParsedTx | null>(rpcUrl, "getTransaction", [
      sig.signature,
      { encoding: "jsonParsed", maxSupportedTransactionVersion: 0 },
    ]);
    if (!tx || tx.meta?.err) continue;

    const keys = (tx.transaction?.message?.accountKeys ?? []).map((k) =>
      typeof k === "string" ? { pubkey: k, signer: false } : k
    );
    const signer = keys.find((k) => k.signer)?.pubkey ?? keys[0]?.pubkey ?? "";
    const ourIdx = keys.findIndex((k) => k.pubkey === net.address);
    const ts = tx.blockTime ? new Date(tx.blockTime * 1000).toISOString() : null;

    // 1. Native SOL delta
    if (ourIdx >= 0 && tx.meta?.preBalances && tx.meta?.postBalances) {
      const delta = BigInt(tx.meta.postBalances[ourIdx] ?? 0) - BigInt(tx.meta.preBalances[ourIdx] ?? 0);
      if (delta > 0n && signer && signer !== net.address) {
        donations.push({
          network: net.id,
          networkLabel: net.name,
          chainFamily: "solana",
          txHash: sig.signature,
          logIndex: 0,
          fromAddresses: [signer],
          toAddress: net.address,
          assetSymbol: "SOL",
          assetContract: null,
          assetDecimals: 9,
          amountRaw: delta.toString(),
          amountFormatted: formatRawAmount(delta, 9),
          blockNumber: tx.slot,
          txTimestamp: ts,
          explorerUrl: net.explorerTxUrl(sig.signature),
        });
      }
    }

    // 2. Whitelisted SPL token deltas (USDC, USDT, WETH)
    const preMap = new Map<string, bigint>();
    for (const b of tx.meta?.preTokenBalances ?? []) {
      if (b.owner === net.address && b.mint && tokenByMint.has(b.mint)) {
        preMap.set(b.mint, BigInt(b.uiTokenAmount?.amount ?? "0"));
      }
    }
    let idx = 1;
    for (const b of tx.meta?.postTokenBalances ?? []) {
      if (b.owner === net.address && b.mint && tokenByMint.has(b.mint)) {
        const token = tokenByMint.get(b.mint)!;
        const post = BigInt(b.uiTokenAmount?.amount ?? "0");
        const pre = preMap.get(b.mint) ?? 0n;
        const delta = post - pre;
        if (delta > 0n && signer && signer !== net.address) {
          donations.push({
            network: net.id,
            networkLabel: net.name,
            chainFamily: "solana",
            txHash: sig.signature,
            logIndex: idx++,
            fromAddresses: [signer],
            toAddress: net.address,
            assetSymbol: token.symbol,
            assetContract: token.contract,
            assetDecimals: token.decimals,
            amountRaw: delta.toString(),
            amountFormatted: formatRawAmount(delta, token.decimals),
            blockNumber: tx.slot,
            txTimestamp: ts,
            explorerUrl: net.explorerTxUrl(sig.signature),
          });
        }
      }
    }
  }

  return {
    network: net.id,
    donations: donations.reverse(),
    nextCursor: latestSig ?? state.last_cursor,
    nextBlockNumber: sigs[0]?.slot ?? state.last_block_number,
  };
}
