import {
  formatRawAmount,
  type DonationNetwork,
} from "../../src/lib/donations/networks.ts";
import {
  fetchJsonWithTimeout,
  type DetectedDonation,
  type NetworkWatchResult,
  type WatcherStateRow,
} from "./types.ts";

// keccak256("Transfer(address,address,uint256)")
const TRANSFER_TOPIC0 =
  "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

interface RpcResponse<T> {
  result?: T;
  error?: { message?: string };
}

interface RpcLog {
  address: string;
  topics: string[];
  data: string;
  blockNumber: string;
  transactionHash: string;
  logIndex: string;
}

interface BlockscoutTx {
  hash: string;
  from: string;
  to: string;
  value: string;
  blockNumber: string;
  timeStamp: string;
  isError?: string;
}

function padTopicAddress(addr: string): string {
  return `0x${addr.toLowerCase().replace(/^0x/, "").padStart(64, "0")}`;
}

function unpadTopicAddress(topic: string): string {
  return `0x${topic.slice(-40).toLowerCase()}`;
}

async function rpcCall<T>(rpcUrl: string, method: string, params: unknown[]): Promise<T> {
  const data = await fetchJsonWithTimeout<RpcResponse<T>>(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (data.error) {
    throw new Error(`RPC ${method} error: ${data.error.message ?? "unknown"}`);
  }
  if (data.result === undefined) {
    throw new Error(`RPC ${method} returned no result`);
  }
  return data.result;
}

async function getBlockNumberWithFallback(net: DonationNetwork): Promise<{ rpcUrl: string; block: number }> {
  const rpcs = net.rpcUrls ?? [];
  let lastErr: unknown;
  for (const rpcUrl of rpcs) {
    try {
      const hex = await rpcCall<string>(rpcUrl, "eth_blockNumber", []);
      return { rpcUrl, block: Number(BigInt(hex)) };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error(`No working RPC for ${net.id}`);
}

export function parseEvmTransferLog(
  net: DonationNetwork,
  log: RpcLog,
  token: { symbol: string; contract: string; decimals: number }
): DetectedDonation | null {
  if (!log.topics || log.topics.length < 3) return null;
  const from = unpadTopicAddress(log.topics[1]);
  const to = unpadTopicAddress(log.topics[2]);
  if (to.toLowerCase() !== net.address.toLowerCase()) return null;
  const amount = BigInt(log.data || "0x0");
  if (amount <= 0n) return null;
  return {
    network: net.id,
    networkLabel: net.name,
    chainFamily: "evm",
    txHash: log.transactionHash,
    logIndex: Number(BigInt(log.logIndex || "0x0")),
    fromAddresses: [from],
    toAddress: net.address,
    assetSymbol: token.symbol,
    assetContract: token.contract,
    assetDecimals: token.decimals,
    amountRaw: amount.toString(),
    amountFormatted: formatRawAmount(amount, token.decimals),
    blockNumber: Number(BigInt(log.blockNumber || "0x0")),
    txTimestamp: null,
    explorerUrl: net.explorerTxUrl(log.transactionHash),
  };
}

export async function watchEvmNetwork(
  net: DonationNetwork,
  state: WatcherStateRow | null
): Promise<NetworkWatchResult> {
  const { rpcUrl, block: headBlock } = await getBlockNumberWithFallback(net);

  // First run: anchor at current head so we don't spam alerts on historical activity
  if (!state?.last_block_number) {
    return {
      network: net.id,
      donations: [],
      nextCursor: String(headBlock),
      nextBlockNumber: headBlock,
    };
  }

  const fromBlock = state.last_block_number + 1;
  if (fromBlock > headBlock) {
    return {
      network: net.id,
      donations: [],
      nextCursor: state.last_cursor,
      nextBlockNumber: state.last_block_number,
    };
  }

  // Cap window to keep public RPCs fast and within getLogs limits
  const toBlock = Math.min(headBlock, fromBlock + 1999);
  const donations: DetectedDonation[] = [];

  // 1. Whitelisted ERC-20 Transfer logs (USDT, USDC, WETH)
  const targetTopic = padTopicAddress(net.address);
  for (const token of net.tokens) {
    try {
      const logs = await rpcCall<RpcLog[]>(rpcUrl, "eth_getLogs", [
        {
          address: token.contract,
          fromBlock: `0x${fromBlock.toString(16)}`,
          toBlock: `0x${toBlock.toString(16)}`,
          topics: [TRANSFER_TOPIC0, null, targetTopic],
        },
      ]);
      for (const log of logs) {
        const parsed = parseEvmTransferLog(net, log, token);
        if (parsed) donations.push(parsed);
      }
    } catch (err) {
      console.warn(`[evm:${net.id}] getLogs ${token.symbol} warning:`, err instanceof Error ? err.message : err);
    }
  }

  // 2. Native incoming transfers via Blockscout (when available)
  if (net.blockscoutApiUrl) {
    try {
      const url = `${net.blockscoutApiUrl}?module=account&action=txlist&address=${net.address}&startblock=${fromBlock}&endblock=${toBlock}&sort=asc`;
      const data = await fetchJsonWithTimeout<{ status: string; result: BlockscoutTx[] | string }>(url);
      if (Array.isArray(data.result)) {
        for (const tx of data.result) {
          if (tx.isError === "1") continue;
          if ((tx.to ?? "").toLowerCase() !== net.address.toLowerCase()) continue;
          const value = BigInt(tx.value || "0");
          if (value <= 0n) continue;
          donations.push({
            network: net.id,
            networkLabel: net.name,
            chainFamily: "evm",
            txHash: tx.hash,
            logIndex: -1, // sentinel for native tx to avoid collision with ERC-20 logIndex 0
            fromAddresses: [tx.from.toLowerCase()],
            toAddress: net.address,
            assetSymbol: net.nativeSymbol,
            assetContract: null,
            assetDecimals: net.nativeDecimals,
            amountRaw: value.toString(),
            amountFormatted: formatRawAmount(value, net.nativeDecimals),
            blockNumber: Number(tx.blockNumber),
            txTimestamp: tx.timeStamp ? new Date(Number(tx.timeStamp) * 1000).toISOString() : null,
            explorerUrl: net.explorerTxUrl(tx.hash),
          });
        }
      }
    } catch (err) {
      console.warn(`[evm:${net.id}] blockscout native txlist warning:`, err instanceof Error ? err.message : err);
    }
  }

  return {
    network: net.id,
    donations,
    nextCursor: String(toBlock),
    nextBlockNumber: toBlock,
  };
}
