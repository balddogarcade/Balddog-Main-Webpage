import { formatRawAmount, type DonationNetwork } from "../../src/lib/donations/networks.ts";
import {
  fetchJsonWithTimeout,
  type DetectedDonation,
  type NetworkWatchResult,
  type WatcherStateRow,
} from "./types.ts";

// ---------- XRP Ledger ----------
export async function watchXrpNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const rpcUrl = net.rpcUrls?.[0] || "https://xrplcluster.com";
  const resp = await fetchJsonWithTimeout<{
    result?: {
      transactions?: Array<{
        meta?: { TransactionResult?: string; delivered_amount?: string | Record<string, unknown> };
        tx_json?: { TransactionType?: string; Account?: string; Destination?: string; hash?: string; ledger_index?: number };
        tx?: { TransactionType?: string; Account?: string; Destination?: string; hash?: string; ledger_index?: number };
      }>;
    };
  }>(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      method: "account_tx",
      params: [{ account: net.address, limit: 20, ledger_index_min: (state?.last_block_number ?? 0) + 1 }],
    }),
  });

  const txs = resp.result?.transactions ?? [];
  const latestLedger = txs.reduce((m, t) => {
    const l = t.tx_json?.ledger_index ?? t.tx?.ledger_index ?? 0;
    return Math.max(m, l);
  }, state?.last_block_number ?? 0);

  if (!state?.last_cursor) {
    return {
      network: net.id,
      donations: [],
      nextCursor: "INIT",
      nextBlockNumber: latestLedger || null,
    };
  }

  const donations: DetectedDonation[] = [];
  for (const item of txs) {
    const tx = item.tx_json ?? item.tx;
    if (!tx || item.meta?.TransactionResult !== "tesSUCCESS") continue;
    if (tx.TransactionType !== "Payment" || tx.Destination !== net.address) continue;
    const delivered = item.meta?.delivered_amount;
    if (typeof delivered !== "string" || !tx.hash) continue;
    const drops = BigInt(delivered);
    if (drops <= 0n) continue;
    donations.push({
      network: net.id,
      networkLabel: net.name,
      chainFamily: "xrp",
      txHash: tx.hash,
      logIndex: 0,
      fromAddresses: tx.Account ? [tx.Account] : [],
      toAddress: net.address,
      assetSymbol: "XRP",
      assetContract: null,
      assetDecimals: 6,
      amountRaw: drops.toString(),
      amountFormatted: formatRawAmount(drops, 6),
      blockNumber: tx.ledger_index ?? null,
      txTimestamp: null,
      explorerUrl: net.explorerTxUrl(tx.hash),
    });
  }

  return {
    network: net.id,
    donations,
    nextCursor: latestLedger ? String(latestLedger) : state.last_cursor,
    nextBlockNumber: latestLedger || state.last_block_number,
  };
}

// ---------- Stellar ----------
export async function watchStellarNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const isInit = !state?.last_cursor;
  const url = isInit
    ? `https://horizon.stellar.org/accounts/${net.address}/payments?order=desc&limit=1`
    : `https://horizon.stellar.org/accounts/${net.address}/payments?order=asc&cursor=${encodeURIComponent(state.last_cursor!)}&limit=50`;

  const data = await fetchJsonWithTimeout<{
    _embedded?: {
      records?: Array<{
        id: string;
        paging_token: string;
        type: string;
        from?: string;
        to?: string;
        amount?: string;
        asset_type?: string;
        asset_code?: string;
        asset_issuer?: string;
        transaction_hash: string;
        created_at: string;
      }>;
    };
  }>(url);

  const records = data._embedded?.records ?? [];
  if (isInit) {
    return {
      network: net.id,
      donations: [],
      nextCursor: records[0]?.paging_token ?? "0",
      nextBlockNumber: null,
    };
  }

  let nextCursor = state.last_cursor;
  const donations: DetectedDonation[] = [];
  for (const r of records) {
    nextCursor = r.paging_token;
    if (r.type !== "payment" || r.to !== net.address) continue;
    const isNative = r.asset_type === "native";
    const isUsdc =
      r.asset_code === "USDC" &&
      r.asset_issuer === "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN";
    if (!isNative && !isUsdc) continue;
    const amountStr = r.amount ?? "0";
    if (Number(amountStr) <= 0) continue;
    donations.push({
      network: net.id,
      networkLabel: net.name,
      chainFamily: "stellar",
      txHash: r.transaction_hash,
      logIndex: 0,
      fromAddresses: r.from ? [r.from] : [],
      toAddress: net.address,
      assetSymbol: isNative ? "XLM" : "USDC",
      assetContract: isNative ? null : r.asset_issuer ?? null,
      assetDecimals: 7,
      amountRaw: amountStr,
      amountFormatted: amountStr.replace(/0+$/, "").replace(/\.$/, "") || "0",
      blockNumber: null,
      txTimestamp: r.created_at,
      explorerUrl: net.explorerTxUrl(r.transaction_hash),
    });
  }

  return {
    network: net.id,
    donations,
    nextCursor,
    nextBlockNumber: null,
  };
}

// ---------- Polkadot ----------
export async function watchPolkadotNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.SUBSCAN_API_KEY) {
    headers["X-API-Key"] = process.env.SUBSCAN_API_KEY;
  }
  const resp = await fetchJsonWithTimeout<{
    data?: {
      transfers?: Array<{
        hash: string;
        from: string;
        to: string;
        amount: string;
        block_num: number;
        block_timestamp: number;
        success: boolean;
      }>;
    };
  }>("https://polkadot.api.subscan.io/api/v2/scan/transfers", {
    method: "POST",
    headers,
    body: JSON.stringify({ address: net.address, row: 20, page: 0, direction: "received" }),
  });

  const transfers = resp.data?.transfers ?? [];
  const maxBlock = transfers.reduce((m, t) => Math.max(m, t.block_num), state?.last_block_number ?? 0);

  if (!state?.last_cursor) {
    return {
      network: net.id,
      donations: [],
      nextCursor: String(maxBlock || 0),
      nextBlockNumber: maxBlock || null,
    };
  }

  const prevBlock = state.last_block_number ?? 0;
  const donations: DetectedDonation[] = [];
  for (const t of transfers) {
    if (!t.success || t.to !== net.address || t.block_num <= prevBlock) continue;
    if (Number(t.amount) <= 0) continue;
    donations.push({
      network: net.id,
      networkLabel: net.name,
      chainFamily: "polkadot",
      txHash: t.hash,
      logIndex: 0,
      fromAddresses: [t.from],
      toAddress: net.address,
      assetSymbol: "DOT",
      assetContract: null,
      assetDecimals: 10,
      amountRaw: t.amount,
      amountFormatted: t.amount,
      blockNumber: t.block_num,
      txTimestamp: new Date(t.block_timestamp * 1000).toISOString(),
      explorerUrl: net.explorerTxUrl(t.hash),
    });
  }

  return {
    network: net.id,
    donations,
    nextCursor: String(maxBlock),
    nextBlockNumber: maxBlock,
  };
}

// ---------- Algorand ----------
export async function watchAlgorandNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const isInit = !state?.last_block_number;
  const minRound = isInit ? 0 : state.last_block_number! + 1;
  const url = `https://mainnet-idx.algonode.cloud/v2/accounts/${net.address}/transactions?limit=25${minRound > 0 ? `&min-round=${minRound}` : ""}`;

  const data = await fetchJsonWithTimeout<{
    "current-round"?: number;
    transactions?: Array<{
      id: string;
      sender: string;
      "confirmed-round"?: number;
      "round-time"?: number;
      "tx-type": string;
      "payment-transaction"?: { amount: number; receiver: string };
      "asset-transfer-transaction"?: { amount: number; receiver: string; "asset-id": number };
    }>;
  }>(url);

  const currentRound = data["current-round"] ?? state?.last_block_number ?? 0;
  if (isInit) {
    return {
      network: net.id,
      donations: [],
      nextCursor: String(currentRound),
      nextBlockNumber: currentRound || null,
    };
  }

  const asaMap = new Map(net.tokens.map((t) => [Number(t.contract), t]));
  const donations: DetectedDonation[] = [];

  for (const tx of data.transactions ?? []) {
    const ts = tx["round-time"] ? new Date(tx["round-time"] * 1000).toISOString() : null;
    if (tx["tx-type"] === "pay" && tx["payment-transaction"]?.receiver === net.address) {
      const amt = BigInt(tx["payment-transaction"].amount ?? 0);
      if (amt > 0n) {
        donations.push({
          network: net.id,
          networkLabel: net.name,
          chainFamily: "algorand",
          txHash: tx.id,
          logIndex: 0,
          fromAddresses: [tx.sender],
          toAddress: net.address,
          assetSymbol: "ALGO",
          assetContract: null,
          assetDecimals: 6,
          amountRaw: amt.toString(),
          amountFormatted: formatRawAmount(amt, 6),
          blockNumber: tx["confirmed-round"] ?? null,
          txTimestamp: ts,
          explorerUrl: net.explorerTxUrl(tx.id),
        });
      }
    } else if (tx["tx-type"] === "axfer" && tx["asset-transfer-transaction"]?.receiver === net.address) {
      const asa = asaMap.get(tx["asset-transfer-transaction"]["asset-id"]);
      if (!asa) continue;
      const amt = BigInt(tx["asset-transfer-transaction"].amount ?? 0);
      if (amt > 0n) {
        donations.push({
          network: net.id,
          networkLabel: net.name,
          chainFamily: "algorand",
          txHash: tx.id,
          logIndex: 0,
          fromAddresses: [tx.sender],
          toAddress: net.address,
          assetSymbol: asa.symbol,
          assetContract: asa.contract,
          assetDecimals: asa.decimals,
          amountRaw: amt.toString(),
          amountFormatted: formatRawAmount(amt, asa.decimals),
          blockNumber: tx["confirmed-round"] ?? null,
          txTimestamp: ts,
          explorerUrl: net.explorerTxUrl(tx.id),
        });
      }
    }
  }

  return {
    network: net.id,
    donations,
    nextCursor: String(currentRound),
    nextBlockNumber: currentRound,
  };
}
