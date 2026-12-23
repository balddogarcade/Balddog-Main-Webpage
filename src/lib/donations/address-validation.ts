import type { ChainFamily } from "./networks.ts";

export type LinkableChainFamily = Exclude<ChainFamily, "monero">;

export const LINKABLE_CHAIN_FAMILIES: Array<{
  id: LinkableChainFamily;
  label: string;
  placeholder: string;
}> = [
  { id: "evm", label: "Ethereum / L2s / EVM (10 redes)", placeholder: "0x..." },
  { id: "bitcoin", label: "Bitcoin (BTC)", placeholder: "bc1... / 1... / 3..." },
  { id: "solana", label: "Solana (SOL)", placeholder: "Base58..." },
  { id: "tron", label: "TRON (TRX)", placeholder: "T..." },
  { id: "xrp", label: "XRP Ledger (XRP)", placeholder: "r..." },
  { id: "stellar", label: "Stellar (XLM)", placeholder: "G..." },
  { id: "polkadot", label: "Polkadot (DOT)", placeholder: "1..." },
  { id: "algorand", label: "Algorand (ALGO)", placeholder: "58 chars Base32..." },
];

const PATTERNS: Record<LinkableChainFamily, RegExp> = {
  evm: /^0x[0-9a-fA-F]{40}$/,
  bitcoin: /^(bc1[0-9a-z]{25,87}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/i,
  solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
  tron: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
  xrp: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/,
  stellar: /^G[A-Z2-7]{55}$/,
  polkadot: /^[1-9A-HJ-NP-Za-km-z]{45,50}$/,
  algorand: /^[A-Z2-7]{58}$/,
};

export function isValidWalletAddress(
  chainFamily: LinkableChainFamily,
  rawAddress: string
): boolean {
  const addr = rawAddress.trim();
  if (!addr) return false;
  return PATTERNS[chainFamily].test(addr);
}

export function normalizeWalletAddress(
  chainFamily: LinkableChainFamily,
  rawAddress: string
): string {
  const addr = rawAddress.trim();
  if (chainFamily === "evm" || chainFamily === "bitcoin") {
    return addr.toLowerCase();
  }
  return addr;
}

export function shortenAddress(address: string, head = 6, tail = 4): string {
  if (!address || address.length <= head + tail + 3) return address;
  return `${address.slice(0, head)}…${address.slice(-tail)}`;
}
