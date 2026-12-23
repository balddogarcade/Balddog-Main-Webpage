export type ChainFamily =
  | "evm"
  | "bitcoin"
  | "solana"
  | "tron"
  | "xrp"
  | "monero"
  | "stellar"
  | "polkadot"
  | "algorand";

export type NetworkGroup = "evm" | "non-evm";

export interface WhitelistedToken {
  symbol: "USDT" | "USDC" | "WETH";
  name: string;
  contract: string;
  decimals: number;
}

export interface DonationNetwork {
  id: string;
  chainFamily: ChainFamily;
  group: NetworkGroup;
  name: string;
  shortName: string;
  evmChainId?: number;
  nativeSymbol: string;
  nativeName: string;
  nativeDecimals: number;
  address: string;
  explorerUrl: string;
  explorerTxUrl: (txHash: string) => string;
  explorerAddressUrl: (address: string) => string;
  iconKey: string;
  watchable: boolean;
  supportsAutoSupporter: boolean;
  anonymousOnly?: boolean;
  tokens: WhitelistedToken[];
  rpcUrls?: string[];
  blockscoutApiUrl?: string;
  noteKey?: "moneroAnonymous" | "evmShared";
}

export const DONATION_ADMIN_EMAIL = "bald.dog.arcade@gmail.com";

export const EVM_DONATION_ADDRESS =
  "0xC9939bd7eB890803Ac67C5787ae17689B7076506" as const;

export const DONATION_NETWORKS: DonationNetwork[] = [
  // ======================== 10 EVM Networks ========================
  {
    id: "ethereum",
    chainFamily: "evm",
    group: "evm",
    name: "Ethereum",
    shortName: "ETH",
    evmChainId: 1,
    nativeSymbol: "ETH",
    nativeName: "Ether",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://etherscan.io",
    explorerTxUrl: (tx) => `https://etherscan.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://etherscan.io/address/${a}`,
    iconKey: "ethereum",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://eth.llamarpc.com", "https://ethereum-rpc.publicnode.com"],
    blockscoutApiUrl: "https://eth.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
        decimals: 18,
      },
    ],
  },
  {
    id: "base",
    chainFamily: "evm",
    group: "evm",
    name: "Base",
    shortName: "BASE",
    evmChainId: 8453,
    nativeSymbol: "ETH",
    nativeName: "Ether",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://basescan.org",
    explorerTxUrl: (tx) => `https://basescan.org/tx/${tx}`,
    explorerAddressUrl: (a) => `https://basescan.org/address/${a}`,
    iconKey: "base",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://mainnet.base.org", "https://base-rpc.publicnode.com"],
    blockscoutApiUrl: "https://base.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0xfde4C96c8593536E31F229EA8f37b2ADa2699bb2",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0x4200000000000000000000000000000000000006",
        decimals: 18,
      },
    ],
  },
  {
    id: "optimism",
    chainFamily: "evm",
    group: "evm",
    name: "OP Mainnet",
    shortName: "OP",
    evmChainId: 10,
    nativeSymbol: "ETH",
    nativeName: "Ether",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://optimistic.etherscan.io",
    explorerTxUrl: (tx) => `https://optimistic.etherscan.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://optimistic.etherscan.io/address/${a}`,
    iconKey: "optimism",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://mainnet.optimism.io", "https://optimism-rpc.publicnode.com"],
    blockscoutApiUrl: "https://optimism.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0x4200000000000000000000000000000000000006",
        decimals: 18,
      },
    ],
  },
  {
    id: "arbitrum",
    chainFamily: "evm",
    group: "evm",
    name: "Arbitrum One",
    shortName: "ARB",
    evmChainId: 42161,
    nativeSymbol: "ETH",
    nativeName: "Ether",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://arbiscan.io",
    explorerTxUrl: (tx) => `https://arbiscan.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://arbiscan.io/address/${a}`,
    iconKey: "arbitrum-one",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://arb1.arbitrum.io/rpc", "https://arbitrum-one-rpc.publicnode.com"],
    blockscoutApiUrl: "https://arbitrum.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",
        decimals: 18,
      },
    ],
  },
  {
    id: "polygon",
    chainFamily: "evm",
    group: "evm",
    name: "Polygon",
    shortName: "POL",
    evmChainId: 137,
    nativeSymbol: "POL",
    nativeName: "Polygon Ecosystem Token",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://polygonscan.com",
    explorerTxUrl: (tx) => `https://polygonscan.com/tx/${tx}`,
    explorerAddressUrl: (a) => `https://polygonscan.com/address/${a}`,
    iconKey: "polygon",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://polygon-rpc.com", "https://polygon-bor-rpc.publicnode.com"],
    blockscoutApiUrl: "https://polygon.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0x7ceB23fD6bC0adD59E62ac25578270cFf1b9f619",
        decimals: 18,
      },
    ],
  },
  {
    id: "bsc",
    chainFamily: "evm",
    group: "evm",
    name: "BNB Smart Chain",
    shortName: "BSC",
    evmChainId: 56,
    nativeSymbol: "BNB",
    nativeName: "BNB",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://bscscan.com",
    explorerTxUrl: (tx) => `https://bscscan.com/tx/${tx}`,
    explorerAddressUrl: (a) => `https://bscscan.com/address/${a}`,
    iconKey: "binance-smart-chain",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://bsc-dataseed.binance.org", "https://bsc-rpc.publicnode.com"],
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
        decimals: 18,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0x55d398326f99059fF775485246999027B3197955",
        decimals: 18,
      },
      {
        symbol: "WETH",
        name: "Binance-Peg Ethereum",
        contract: "0x2170Ed0880ac9A755fd29B2688956BD959F933F8",
        decimals: 18,
      },
    ],
  },
  {
    id: "robinhood",
    chainFamily: "evm",
    group: "evm",
    name: "Robinhood Chain",
    shortName: "RH",
    evmChainId: 4663,
    nativeSymbol: "ETH",
    nativeName: "Ether",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://robinhoodchain.blockscout.com",
    explorerTxUrl: (tx) => `https://robinhoodchain.blockscout.com/tx/${tx}`,
    explorerAddressUrl: (a) => `https://robinhoodchain.blockscout.com/address/${a}`,
    iconKey: "robinhood",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://rpc.mainnet.chain.robinhood.com"],
    blockscoutApiUrl: "https://robinhoodchain.blockscout.com/api",
    tokens: [],
  },
  {
    id: "avalanche",
    chainFamily: "evm",
    group: "evm",
    name: "Avalanche C-Chain",
    shortName: "AVAX",
    evmChainId: 43114,
    nativeSymbol: "AVAX",
    nativeName: "Avalanche",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://snowtrace.io",
    explorerTxUrl: (tx) => `https://snowtrace.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://snowtrace.io/address/${a}`,
    iconKey: "avalanche",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://api.avax.network/ext/bc/C/rpc", "https://avalanche-c-chain-rpc.publicnode.com"],
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0x9702230A8Ea53601f5cD2dc00fDBc13d4dF4A8c7",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether (WETH.e)",
        contract: "0x49D5c2BdFfac6CE2BFdB6640F4F80f226bc10bAB",
        decimals: 18,
      },
    ],
  },
  {
    id: "gnosis",
    chainFamily: "evm",
    group: "evm",
    name: "Gnosis Chain",
    shortName: "GNO",
    evmChainId: 100,
    nativeSymbol: "XDAI",
    nativeName: "xDAI",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://gnosisscan.io",
    explorerTxUrl: (tx) => `https://gnosisscan.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://gnosisscan.io/address/${a}`,
    iconKey: "gnosis",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://rpc.gnosischain.com", "https://gnosis-rpc.publicnode.com"],
    blockscoutApiUrl: "https://gnosis.blockscout.com/api",
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin (USDC.e)",
        contract: "0x2a22f9c3b484c3629090FeED35F17Ff8F88f76F0",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD",
        contract: "0x4ECaBa5870353805a9F068101a40E0f32Ed605C6",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0x6A023CCd1ff6F2045C33097b8dAd2068A437461D",
        decimals: 18,
      },
    ],
  },
  {
    id: "ronin",
    chainFamily: "evm",
    group: "evm",
    name: "Ronin",
    shortName: "RON",
    evmChainId: 2020,
    nativeSymbol: "RON",
    nativeName: "Ronin",
    nativeDecimals: 18,
    address: EVM_DONATION_ADDRESS,
    explorerUrl: "https://app.roninchain.com",
    explorerTxUrl: (tx) => `https://app.roninchain.com/tx/${tx}`,
    explorerAddressUrl: (a) => `https://app.roninchain.com/address/${a}`,
    iconKey: "ronin",
    watchable: true,
    supportsAutoSupporter: true,
    noteKey: "evmShared",
    rpcUrls: ["https://api.roninchain.com/rpc"],
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin",
        contract: "0x0B7007c13325C48911F73A2daD5FA5dCBf808aDc",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether",
        contract: "0xc99a6a985ed2cac1ef41640596c5a5f9f4e19ef5",
        decimals: 18,
      },
    ],
  },

  // ======================== 8 Non-EVM Networks ========================
  {
    id: "bitcoin",
    chainFamily: "bitcoin",
    group: "non-evm",
    name: "Bitcoin",
    shortName: "BTC",
    nativeSymbol: "BTC",
    nativeName: "Bitcoin",
    nativeDecimals: 8,
    address: "bc1qlj9m0xdg5zmdgcmuczcfv85rksppnpswkefzf7",
    explorerUrl: "https://mempool.space",
    explorerTxUrl: (tx) => `https://mempool.space/tx/${tx}`,
    explorerAddressUrl: (a) => `https://mempool.space/address/${a}`,
    iconKey: "bitcoin",
    watchable: true,
    supportsAutoSupporter: true,
    tokens: [],
  },
  {
    id: "solana",
    chainFamily: "solana",
    group: "non-evm",
    name: "Solana",
    shortName: "SOL",
    nativeSymbol: "SOL",
    nativeName: "Solana",
    nativeDecimals: 9,
    address: "HxxQWar31uZ4HzSJFz2wJgbdsJS8N8y9Wgv7NDURG4Q",
    explorerUrl: "https://solscan.io",
    explorerTxUrl: (tx) => `https://solscan.io/tx/${tx}`,
    explorerAddressUrl: (a) => `https://solscan.io/account/${a}`,
    iconKey: "solana",
    watchable: true,
    supportsAutoSupporter: true,
    rpcUrls: ["https://api.mainnet-beta.solana.com"],
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin (SPL)",
        contract: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD (SPL)",
        contract: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB",
        decimals: 6,
      },
      {
        symbol: "WETH",
        name: "Wrapped Ether (Wormhole)",
        contract: "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs",
        decimals: 8,
      },
    ],
  },
  {
    id: "tron",
    chainFamily: "tron",
    group: "non-evm",
    name: "TRON (TRX)",
    shortName: "TRX",
    nativeSymbol: "TRX",
    nativeName: "TRON",
    nativeDecimals: 6,
    address: "TLiHy6ZvXJQYsvKJeTsTqxma9yXMEDoAmU",
    explorerUrl: "https://tronscan.org",
    explorerTxUrl: (tx) => `https://tronscan.org/#/transaction/${tx}`,
    explorerAddressUrl: (a) => `https://tronscan.org/#/address/${a}`,
    iconKey: "tron",
    watchable: true,
    supportsAutoSupporter: true,
    tokens: [
      {
        symbol: "USDT",
        name: "Tether USD (TRC-20)",
        contract: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
        decimals: 6,
      },
      {
        symbol: "USDC",
        name: "USD Coin (TRC-20)",
        contract: "TEkxiTehnzSmSe2XqrBj4w32RUN966rdz8",
        decimals: 6,
      },
    ],
  },
  {
    id: "xrp",
    chainFamily: "xrp",
    group: "non-evm",
    name: "XRP Ledger",
    shortName: "XRP",
    nativeSymbol: "XRP",
    nativeName: "XRP",
    nativeDecimals: 6,
    address: "r96zKWyML9EgDuyFsD1QXMmrMgmBcYHzPx",
    explorerUrl: "https://xrpscan.com",
    explorerTxUrl: (tx) => `https://xrpscan.com/tx/${tx}`,
    explorerAddressUrl: (a) => `https://xrpscan.com/account/${a}`,
    iconKey: "xrp",
    watchable: true,
    supportsAutoSupporter: true,
    rpcUrls: ["https://xrplcluster.com"],
    tokens: [],
  },
  {
    id: "monero",
    chainFamily: "monero",
    group: "non-evm",
    name: "Monero",
    shortName: "XMR",
    nativeSymbol: "XMR",
    nativeName: "Monero",
    nativeDecimals: 12,
    address:
      "48iVXKp9h42eaAFzrQpRKAZrP1FY9TrYtJJk5zQYERuShNiRCKbUuQFGyqva8jyiSrarSYzneXEbXUke2vbhChsa7fTqRDc",
    explorerUrl: "https://xmrchain.net",
    explorerTxUrl: (tx) => `https://xmrchain.net/tx/${tx}`,
    explorerAddressUrl: () => "https://www.getmonero.org",
    iconKey: "monero",
    watchable: false,
    supportsAutoSupporter: false,
    anonymousOnly: true,
    noteKey: "moneroAnonymous",
    tokens: [],
  },
  {
    id: "stellar",
    chainFamily: "stellar",
    group: "non-evm",
    name: "Stellar",
    shortName: "XLM",
    nativeSymbol: "XLM",
    nativeName: "Lumens",
    nativeDecimals: 7,
    address: "GBEHIORFZK2OJAEMRGM6JVH25YUFW4NVWWWG5PBMPEYF6C777B7TVAYD",
    explorerUrl: "https://stellar.expert/explorer/public",
    explorerTxUrl: (tx) => `https://stellar.expert/explorer/public/tx/${tx}`,
    explorerAddressUrl: (a) => `https://stellar.expert/explorer/public/account/${a}`,
    iconKey: "stellar",
    watchable: true,
    supportsAutoSupporter: true,
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin (Stellar)",
        contract: "GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN",
        decimals: 7,
      },
    ],
  },
  {
    id: "polkadot",
    chainFamily: "polkadot",
    group: "non-evm",
    name: "Polkadot",
    shortName: "DOT",
    nativeSymbol: "DOT",
    nativeName: "Polkadot",
    nativeDecimals: 10,
    address: "12mZAsMnfrzbCwMdQzBK7VU1EwhEMY2kJR613Fqs1oA9YVXH",
    explorerUrl: "https://polkadot.subscan.io",
    explorerTxUrl: (tx) => `https://polkadot.subscan.io/extrinsic/${tx}`,
    explorerAddressUrl: (a) => `https://polkadot.subscan.io/account/${a}`,
    iconKey: "polkadot",
    watchable: true,
    supportsAutoSupporter: true,
    tokens: [],
  },
  {
    id: "algorand",
    chainFamily: "algorand",
    group: "non-evm",
    name: "Algorand",
    shortName: "ALGO",
    nativeSymbol: "ALGO",
    nativeName: "Algorand",
    nativeDecimals: 6,
    address: "OOA6UDCBI43STNSC5S6AGYF4SCTYSVCLWWR2WEWVW35EERYAWRPJX7DH2E",
    explorerUrl: "https://allo.info",
    explorerTxUrl: (tx) => `https://allo.info/tx/${tx}`,
    explorerAddressUrl: (a) => `https://allo.info/account/${a}`,
    iconKey: "algorand",
    watchable: true,
    supportsAutoSupporter: true,
    tokens: [
      {
        symbol: "USDC",
        name: "USD Coin (ASA 31566704)",
        contract: "31566704",
        decimals: 6,
      },
      {
        symbol: "USDT",
        name: "Tether USD (ASA 312769)",
        contract: "312769",
        decimals: 6,
      },
    ],
  },
];

export const WATCHABLE_NETWORKS = DONATION_NETWORKS.filter((n) => n.watchable);
export const EVM_NETWORKS = DONATION_NETWORKS.filter((n) => n.group === "evm");
export const NON_EVM_NETWORKS = DONATION_NETWORKS.filter((n) => n.group === "non-evm");

export function getDonationNetworkById(id: string): DonationNetwork | undefined {
  return DONATION_NETWORKS.find((n) => n.id === id);
}

export function formatRawAmount(raw: string | bigint, decimals: number, maxFrac = 8): string {
  const value = typeof raw === "bigint" ? raw : BigInt(raw);
  if (decimals <= 0) return value.toString();
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const frac = value % base;
  if (frac === 0n) return whole.toString();
  const fracStr = frac.toString().padStart(decimals, "0").slice(0, maxFrac).replace(/0+$/, "");
  return fracStr ? `${whole.toString()}.${fracStr}` : whole.toString();
}
