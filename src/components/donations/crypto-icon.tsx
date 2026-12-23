"use client";

import * as React from "react";
import {
  NetworkAlgorand,
  NetworkArbitrumOne,
  NetworkAvalanche,
  NetworkBase,
  NetworkBinanceSmartChain,
  NetworkBitcoin,
  NetworkEthereum,
  NetworkGnosis,
  NetworkOptimism,
  NetworkPolkadot,
  NetworkPolygon,
  NetworkRobinhood,
  NetworkRonin,
  NetworkSolana,
  NetworkStellar,
  NetworkTron,
  NetworkXrp,
  TokenALGO,
  TokenAVAX,
  TokenBNB,
  TokenBTC,
  TokenDOT,
  TokenETH,
  TokenPOL,
  TokenSOL,
  TokenTRX,
  TokenUSDC,
  TokenUSDT,
  TokenXLM,
  TokenXMR,
  TokenXRP,
} from "@web3icons/react";

type IconComponent = React.ComponentType<{
  size?: number | string;
  variant?: "mono" | "branded" | "background";
  className?: string;
}>;

const NETWORK_ICON_MAP: Record<string, IconComponent> = {
  ethereum: NetworkEthereum,
  optimism: NetworkOptimism,
  base: NetworkBase,
  polygon: NetworkPolygon,
  "binance-smart-chain": NetworkBinanceSmartChain,
  robinhood: NetworkRobinhood,
  avalanche: NetworkAvalanche,
  "arbitrum-one": NetworkArbitrumOne,
  gnosis: NetworkGnosis,
  ronin: NetworkRonin,
  bitcoin: NetworkBitcoin,
  solana: NetworkSolana,
  tron: NetworkTron,
  xrp: NetworkXrp,
  monero: TokenXMR,
  stellar: NetworkStellar,
  polkadot: NetworkPolkadot,
  algorand: NetworkAlgorand,
};

const TOKEN_ICON_MAP: Record<string, IconComponent> = {
  USDC: TokenUSDC,
  USDT: TokenUSDT,
  WETH: TokenETH,
  ETH: TokenETH,
  POL: TokenPOL,
  BNB: TokenBNB,
  AVAX: TokenAVAX,
  XDAI: NetworkGnosis,
  RON: NetworkRonin,
  BTC: TokenBTC,
  SOL: TokenSOL,
  TRX: TokenTRX,
  XRP: TokenXRP,
  XMR: TokenXMR,
  XLM: TokenXLM,
  DOT: TokenDOT,
  ALGO: TokenALGO,
};

export function CryptoNetworkIcon({
  iconKey,
  size = 24,
  variant = "branded",
  className,
}: {
  iconKey: string;
  size?: number;
  variant?: "mono" | "branded" | "background";
  className?: string;
}) {
  const Icon = NETWORK_ICON_MAP[iconKey] ?? NetworkEthereum;
  return <Icon size={size} variant={variant} className={className} />;
}

export function CryptoTokenIcon({
  symbol,
  size = 18,
  variant = "branded",
  className,
}: {
  symbol: string;
  size?: number;
  variant?: "mono" | "branded" | "background";
  className?: string;
}) {
  const Icon = TOKEN_ICON_MAP[symbol.toUpperCase()] ?? TokenETH;
  return <Icon size={size} variant={variant} className={className} />;
}
