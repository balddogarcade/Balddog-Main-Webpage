"use client";

import * as React from "react";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import {
  BookOpen,
  Check,
  Copy,
  Crown,
  ExternalLink,
  Info,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Wallet,
} from "lucide-react";
import { useAccount, useConnect, useDisconnect, useSignMessage } from "wagmi";
import { injected } from "wagmi/connectors";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { useAuth } from "@/components/auth/auth-context";
import { Web3Provider } from "@/components/web3/web3-provider";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  trackDonationAddressCopy,
  trackSupporterWalletConnect,
} from "@/lib/analytics";
import { localizePath } from "@/i18n/routing";
import {
  DONATION_NETWORKS,
  EVM_NETWORKS,
  NON_EVM_NETWORKS,
  getDonationNetworkById,
  type DonationNetwork,
} from "@/lib/donations/networks";
import {
  LINKABLE_CHAIN_FAMILIES,
  isValidWalletAddress,
  shortenAddress,
  type LinkableChainFamily,
} from "@/lib/donations/address-validation";
import {
  CryptoNetworkIcon,
  CryptoTokenIcon,
} from "@/components/donations/crypto-icon";

interface SupporterTabProps {
  userId: string;
  isSupporter: boolean;
  supporterSince?: string | null;
  onStatusRefresh?: () => void;
}

interface UserWalletRow {
  id: string;
  chain_family: string;
  address: string;
  verified_signature: boolean;
  label: string | null;
  created_at: string;
}

interface CryptoDonationRow {
  id: string;
  network: string;
  asset_symbol: string;
  amount_formatted: string;
  tx_hash: string;
  tx_timestamp: string | null;
  created_at: string;
}

function formatDate(iso: string | null | undefined, locale: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-CL", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function SupporterTab(props: SupporterTabProps) {
  return (
    <Web3Provider>
      <SupporterTabInner {...props} />
    </Web3Provider>
  );
}

function SupporterTabInner({
  userId,
  isSupporter,
  supporterSince,
  onStatusRefresh,
}: SupporterTabProps) {
  const { locale, t } = useTranslation();
  const { session } = useAuth();
  const isEn = locale === "en";

  const { address: connectedEvmAddress, isConnected } = useAccount();
  const { connectAsync, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { signMessageAsync, isPending: isSigning } = useSignMessage();

  const [groupFilter, setGroupFilter] = React.useState<"all" | "evm" | "non-evm">("all");
  const [selectedNetworkId, setSelectedNetworkId] = React.useState<string>("base");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const [wallets, setWallets] = React.useState<UserWalletRow[]>([]);
  const [donations, setDonations] = React.useState<CryptoDonationRow[]>([]);
  const [loadingData, setLoadingData] = React.useState(true);

  const [linkFamily, setLinkFamily] = React.useState<LinkableChainFamily>("bitcoin");
  const [linkAddress, setLinkAddress] = React.useState("");
  const [linkLabel, setLinkLabel] = React.useState("");
  const [walletBusy, setWalletBusy] = React.useState(false);
  const [walletMsg, setWalletMsg] = React.useState<{ type: "ok" | "err"; text: string } | null>(null);

  const selectedNetwork: DonationNetwork =
    getDonationNetworkById(selectedNetworkId) ?? DONATION_NETWORKS[0];

  const visibleNetworks = React.useMemo(() => {
    if (groupFilter === "evm") return EVM_NETWORKS;
    if (groupFilter === "non-evm") return NON_EVM_NETWORKS;
    return DONATION_NETWORKS;
  }, [groupFilter]);

  const fetchSupporterData = React.useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const [walletsRes, donationsRes] = await Promise.all([
      supabase
        .from("user_wallets")
        .select("id,chain_family,address,verified_signature,label,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("crypto_donations")
        .select("id,network,asset_symbol,amount_formatted,tx_hash,tx_timestamp,created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(30),
    ]);
    return {
      wallets: (walletsRes.data as UserWalletRow[] | null) ?? [],
      donations: (donationsRes.data as CryptoDonationRow[] | null) ?? [],
    };
  }, [userId]);

  const loadData = React.useCallback(async () => {
    setLoadingData(true);
    try {
      const data = await fetchSupporterData();
      setWallets(data.wallets);
      setDonations(data.donations);
    } finally {
      setLoadingData(false);
    }
  }, [fetchSupporterData]);

  React.useEffect(() => {
    let cancelled = false;
    void fetchSupporterData()
      .then((data) => {
        if (!cancelled) {
          setWallets(data.wallets);
          setDonations(data.donations);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingData(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fetchSupporterData]);

  async function handleCopy(text: string, id: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      const net = getDonationNetworkById(id);
      trackDonationAddressCopy(id, net?.nativeSymbol);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleLinkConnectedEvm() {
    setWalletMsg(null);
    if (!session?.access_token) {
      setWalletMsg({
        type: "err",
        text: isEn ? "Sign in first to link a wallet." : "Inicia sesión para vincular tu billetera.",
      });
      return;
    }

    setWalletBusy(true);
    try {
      let addr = connectedEvmAddress;
      if (!isConnected || !addr) {
        const res = await connectAsync({ connector: injected() });
        addr = res.accounts[0];
      }
      if (!addr) throw new Error(isEn ? "No wallet account found." : "No se encontró ninguna cuenta.");

      const message = `Vinculo esta billetera (${addr.toLowerCase()}) a mi cuenta bald.dog ARCADE (${userId}) para recibir la insignia Supporter.`;
      const signature = await signMessageAsync({ message });

      const apiRes = await fetch("/api/wallets/link", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          chainFamily: "evm",
          address: addr,
          message,
          signature,
          label: "EVM Wallet (10 redes)",
        }),
      });
      const data = (await apiRes.json()) as { error?: string };
      if (!apiRes.ok) {
        throw new Error(data.error || `HTTP ${apiRes.status}`);
      }

      setWalletMsg({
        type: "ok",
        text: isEn
          ? "EVM wallet verified and linked! Covers all 10 EVM networks."
          : "¡Billetera EVM verificada y vinculada! Cubre automáticamente las 10 redes EVM.",
      });
      trackSupporterWalletConnect("evm", "injected");
      await loadData();
      onStatusRefresh?.();
    } catch (err) {
      setWalletMsg({
        type: "err",
        text: err instanceof Error ? err.message : isEn ? "Failed to link wallet." : "No se pudo vincular la billetera.",
      });
    } finally {
      setWalletBusy(false);
    }
  }

  async function handleLinkNonEvm(e: React.FormEvent) {
    e.preventDefault();
    setWalletMsg(null);
    if (!session?.access_token) return;
    const trimmed = linkAddress.trim();
    if (!isValidWalletAddress(linkFamily, trimmed)) {
      setWalletMsg({
        type: "err",
        text: isEn
          ? `Invalid ${linkFamily} address format.`
          : `El formato de dirección para ${linkFamily} no es válido.`,
      });
      return;
    }

    setWalletBusy(true);
    try {
      const apiRes = await fetch("/api/wallets/link", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          chainFamily: linkFamily,
          address: trimmed,
          label: linkLabel.trim() || undefined,
        }),
      });
      const data = (await apiRes.json()) as { error?: string };
      if (!apiRes.ok) throw new Error(data.error || `HTTP ${apiRes.status}`);

      setLinkAddress("");
      setLinkLabel("");
      setWalletMsg({
        type: "ok",
        text: isEn ? "Address registered for donation matching." : "Dirección registrada para detectar tus donaciones.",
      });
      await loadData();
    } catch (err) {
      setWalletMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Error",
      });
    } finally {
      setWalletBusy(false);
    }
  }

  async function handleRemoveWallet(id: string) {
    if (!session?.access_token) return;
    setWalletBusy(true);
    try {
      await fetch(`/api/wallets/link?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      await loadData();
    } finally {
      setWalletBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Status Header */}
      <div className="bg-carbon border border-charcoal p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Crown className={`h-5 w-5 ${isSupporter ? "text-arcade-amber" : "text-muted-gray"}`} />
            <h2 className="font-display text-lg font-bold uppercase text-pure-white">
              {t.profile.supporter.heading}
            </h2>
          </div>
          <span
            className={`px-3 py-1 text-xs font-mono uppercase border ${
              isSupporter
                ? "border-arcade-amber/60 bg-arcade-amber/10 text-arcade-amber"
                : "border-charcoal bg-obsidian text-muted-gray"
            }`}
          >
            {isSupporter ? t.profile.supporter.activeBadge : t.profile.supporter.noActiveMembership}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-silver-gray leading-relaxed">
          {isEn
            ? "Support bald.dog ARCADE with an open, voluntary crypto donation — no minimum amount and no expiration date. Anyone who donates keeps the 👑 Supporter crown forever (purely visual recognition, zero gameplay advantages)."
            : "Apoya a bald.dog ARCADE con una donación cripto voluntaria abierta, sin monto mínimo ni fecha de vencimiento. Quien realice una donación conserva la insignia 👑 Supporter de por vida (reconocimiento puramente visual, sin ventajas en juegos)."}
        </p>

        {isSupporter && (
          <p className="text-xs font-mono text-arcade-amber">
            {isEn
              ? `👑 Lifetime Supporter${supporterSince ? ` since ${formatDate(supporterSince, locale)}` : ""}`
              : `👑 Supporter vitalicio${supporterSince ? ` desde el ${formatDate(supporterSince, locale)}` : ""}`}
          </p>
        )}

        <Link
          href={localizePath("/wiki/rol-supporter", locale)}
          className="inline-flex items-center gap-1.5 text-xs font-mono text-arcade-cyan hover:underline"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>{t.profile.supporter.wikiLink}</span>
        </Link>
      </div>

      {/* Explicit Optional Wallet Connection Notice */}
      <div className="bg-obsidian border border-arcade-cyan/50 p-4 sm:p-5 flex gap-3 items-start">
        <Info className="h-5 w-5 text-arcade-cyan shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm text-silver-gray leading-relaxed">
          <p className="font-display font-bold uppercase text-pure-white">
            {t.profile.supporter.optionalWalletTitle}
          </p>
          <p>{t.profile.supporter.optionalWalletBody}</p>
        </div>
      </div>

      {/* Split Screen: Official Donation Addresses & Linked Wallets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Network Selector + Active Address & QR */}
        <div className="lg:col-span-7 bg-carbon border border-charcoal p-5 sm:p-6 space-y-5 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {isEn ? "Official Donation Addresses (18 Networks)" : "Direcciones Oficiales de Donación (18 Redes)"}
            </h3>
            <div className="flex items-center gap-1.5">
              {(
                [
                  ["all", isEn ? "All (18)" : "Todas (18)"],
                  ["evm", "EVM (10)"],
                  ["non-evm", isEn ? "Other (8)" : "Otras (8)"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setGroupFilter(id)}
                  className={`cursor-pointer px-2.5 py-1 text-[11px] font-mono uppercase border transition-colors ${
                    groupFilter === id
                      ? "border-arcade-amber bg-arcade-amber/15 text-arcade-amber"
                      : "border-charcoal bg-obsidian text-muted-gray hover:text-pure-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Network Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {visibleNetworks.map((net) => {
              const active = net.id === selectedNetwork.id;
              return (
                <button
                  key={net.id}
                  type="button"
                  onClick={() => setSelectedNetworkId(net.id)}
                  className={`cursor-pointer flex items-center gap-2 px-3 py-2.5 border text-left transition-colors ${
                    active
                      ? "border-arcade-amber bg-arcade-amber/10 text-pure-white"
                      : "border-charcoal bg-obsidian text-silver-gray hover:border-steel hover:text-pure-white"
                  }`}
                >
                  <CryptoNetworkIcon iconKey={net.iconKey} size={20} className="shrink-0" />
                  <span className="text-xs font-mono truncate">{net.name}</span>
                </button>
              );
            })}
          </div>

          {/* Selected Network Details */}
          <div className="bg-obsidian border border-charcoal p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-12 lg:grid-cols-1 xl:grid-cols-12 gap-5 items-center">
            <div className="sm:col-span-8 lg:col-span-1 xl:col-span-8 space-y-4 min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <CryptoNetworkIcon iconKey={selectedNetwork.iconKey} size={32} />
              <div>
                <h4 className="font-display text-base font-bold text-pure-white">
                  {selectedNetwork.name}
                </h4>
                <p className="text-[11px] font-mono text-muted-gray">
                  {selectedNetwork.anonymousOnly
                    ? isEn
                      ? "100% Anonymous • No automatic badge matching"
                      : "100% Anónima • Sin cruce automático de insignia"
                    : isEn
                      ? "Auto-detected every ~15 min for linked wallets"
                      : "Monitoreada cada ~15 min para billeteras vinculadas"}
                </p>
              </div>
            </div>

            {/* Accepted Assets */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase text-muted-gray mr-1">
                {isEn ? "Accepted:" : "Aceptados:"}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-carbon border border-charcoal text-xs font-mono text-pure-white">
                <CryptoTokenIcon symbol={selectedNetwork.nativeSymbol} size={15} />
                {selectedNetwork.nativeSymbol}
              </span>
              {selectedNetwork.tokens.map((tok) => (
                <span
                  key={tok.symbol}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-carbon border border-charcoal text-xs font-mono text-pure-white"
                >
                  <CryptoTokenIcon symbol={tok.symbol} size={15} />
                  {tok.symbol}
                </span>
              ))}
            </div>

            {/* Address Copy Box */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-muted-gray">
                {isEn ? "Official receiving address" : "Dirección oficial de recepción"}
              </label>
              <div className="flex items-stretch gap-2">
                <code className="flex-1 min-w-0 break-all bg-carbon border border-charcoal px-3 py-2.5 text-xs font-mono text-arcade-amber">
                  {selectedNetwork.address}
                </code>
                <button
                  type="button"
                  onClick={() => void handleCopy(selectedNetwork.address, selectedNetwork.id)}
                  className="cursor-pointer shrink-0 inline-flex items-center gap-1.5 px-3 bg-pure-white text-pure-black hover:bg-silver-gray text-xs font-display font-bold uppercase tracking-wider transition-colors"
                >
                  {copiedId === selectedNetwork.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>{isEn ? "Copied" : "Copiado"}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{isEn ? "Copy" : "Copiar"}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {selectedNetwork.anonymousOnly && (
              <p className="text-xs font-mono text-arcade-magenta border border-arcade-magenta/40 bg-carbon px-3 py-2">
                {isEn
                  ? "Monero hides senders cryptographically. Donations in XMR are deeply appreciated and remain 100% anonymous (cannot grant the automatic 👑 badge)."
                  : "Monero oculta al remitente por diseño criptográfico. Las donaciones en XMR son 100% anónimas y no pueden vincularse automáticamente a la insignia 👑."}
              </p>
            )}

            <a
              href={selectedNetwork.explorerAddressUrl(selectedNetwork.address)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-mono text-silver-gray hover:text-pure-white underline underline-offset-4"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>{isEn ? "View address on block explorer" : "Ver dirección en el explorador"}</span>
            </a>
          </div>

          {/* QR Code */}
          <div className="sm:col-span-4 lg:col-span-1 xl:col-span-4 flex flex-col items-center justify-center gap-2 p-3.5 bg-pure-white text-pure-black">
            <QRCodeSVG value={selectedNetwork.address} size={140} level="M" />
            <span className="text-[10px] font-mono uppercase tracking-wider text-pure-black/80 text-center">
              {selectedNetwork.name} ({selectedNetwork.nativeSymbol})
            </span>
          </div>
        </div>
      </div>

      {/* Optional Wallet Linking Section */}
      <div className="lg:col-span-5 bg-carbon border border-charcoal p-5 sm:p-6 space-y-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-arcade-amber shrink-0" />
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
              {isEn
                ? "Linked Wallets (Optional — for 👑 Supporter Badge)"
                : "Billeteras Vinculadas (Opcional — para insignia 👑 Supporter)"}
            </h3>
          </div>
          {isConnected && connectedEvmAddress && (
            <button
              type="button"
              onClick={() => disconnect()}
              className="cursor-pointer text-[11px] font-mono text-muted-gray hover:text-pure-white underline"
            >
              {isEn ? "Disconnect" : "Desconectar"} ({shortenAddress(connectedEvmAddress)})
            </button>
          )}
        </div>

        {/* One-click EVM Connect + Sign */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={walletBusy || isConnecting || isSigning}
            onClick={() => void handleLinkConnectedEvm()}
            className="cursor-pointer inline-flex items-center gap-2 bg-arcade-amber text-pure-black hover:bg-amber-400 px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {(walletBusy || isConnecting || isSigning) && (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            )}
            <ShieldCheck className="h-4 w-4" />
            <span>
              {isEn
                ? "Connect & Verify EVM Wallet (10 networks)"
                : "Conectar y Verificar Billetera EVM (10 redes)"}
            </span>
          </button>
          <span className="text-[11px] font-mono text-muted-gray">
            {isEn
              ? "Free off-chain signature (zero gas)."
              : "Firma off-chain gratuita (cero gas)."}
          </span>
        </div>

        {/* Register Non-EVM sender address */}
        <form onSubmit={(e) => void handleLinkNonEvm(e)} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2 border-t border-charcoal/70">
          <select
            value={linkFamily}
            onChange={(e) => setLinkFamily(e.target.value as LinkableChainFamily)}
            className="sm:col-span-5 cursor-pointer bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none"
          >
            {LINKABLE_CHAIN_FAMILIES.filter((f) => f.id !== "evm").map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder={isEn ? "Label (optional)" : "Etiqueta (opcional)"}
            className="sm:col-span-7 bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none"
          />
          <input
            type="text"
            value={linkAddress}
            onChange={(e) => setLinkAddress(e.target.value)}
            placeholder={
              LINKABLE_CHAIN_FAMILIES.find((f) => f.id === linkFamily)?.placeholder ??
              "Address"
            }
            className="sm:col-span-9 bg-obsidian border border-charcoal px-3 py-2 text-xs font-mono text-pure-white outline-none"
          />
          <button
            type="submit"
            disabled={walletBusy || !linkAddress.trim()}
            className="sm:col-span-3 cursor-pointer inline-flex items-center justify-center gap-1.5 bg-obsidian border border-steel hover:bg-graphite px-3 py-2 text-xs font-display font-bold uppercase text-pure-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{isEn ? "Add" : "Añadir"}</span>
          </button>
        </form>

        {walletMsg && (
          <p
            className={`text-xs font-mono px-3 py-2 border ${
              walletMsg.type === "ok"
                ? "text-emerald-400 border-emerald-500/40 bg-obsidian"
                : "text-arcade-magenta border-arcade-magenta/40 bg-obsidian"
            }`}
          >
            {walletMsg.text}
          </p>
        )}

        {/* Linked Wallets List */}
        {wallets.length > 0 ? (
          <div className="space-y-2 pt-1">
            {wallets.map((w) => (
              <div
                key={w.id}
                className="flex flex-wrap items-center justify-between gap-2 bg-obsidian border border-charcoal px-3 py-2.5 text-xs font-mono"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="uppercase px-1.5 py-0.5 border border-steel text-[10px] text-silver-gray">
                    {w.chain_family}
                  </span>
                  <span className="text-pure-white truncate">{shortenAddress(w.address, 10, 6)}</span>
                  {w.verified_signature && (
                    <span className="text-emerald-400 text-[10px] inline-flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" />
                      {isEn ? "Verified" : "Verificada"}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveWallet(w.id)}
                  className="cursor-pointer text-muted-gray hover:text-arcade-magenta p-1"
                  aria-label="Remove wallet"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        ) : !loadingData ? (
          <p className="text-xs font-mono text-muted-gray">
            {isEn
              ? "No wallets linked yet. Remember: you can still donate anonymously without linking any wallet."
              : "Aún no tienes billeteras vinculadas. Recuerda: igualmente puedes donar de forma anónima sin vincular nada."}
          </p>
        ) : null}
        </div>
      </div>

      {/* Donation History */}
      <div className="bg-carbon border border-charcoal p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
            {isEn ? "Detected Donations" : "Historial de Donaciones Detectadas"}
          </h3>
          <button
            type="button"
            onClick={() => void loadData()}
            className="cursor-pointer inline-flex items-center gap-1.5 text-xs font-mono text-silver-gray hover:text-pure-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
            <span>{isEn ? "Refresh" : "Actualizar"}</span>
          </button>
        </div>

        {loadingData ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-arcade-amber" />
          </div>
        ) : donations.length === 0 ? (
          <p className="text-xs font-mono text-muted-gray">
            {isEn
              ? "No donations matched to your account yet. Our watcher scans every ~15 minutes."
              : "Aún no hay donaciones asociadas a tu cuenta. El watcher escanea automáticamente cada ~15 minutos."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-charcoal text-muted-gray text-left">
                  <th className="py-2 pr-3">{isEn ? "Network" : "Red"}</th>
                  <th className="py-2 pr-3">{isEn ? "Amount" : "Monto"}</th>
                  <th className="py-2 pr-3">{isEn ? "Date" : "Fecha"}</th>
                  <th className="py-2">Tx</th>
                </tr>
              </thead>
              <tbody>
                {donations.map((d) => {
                  const net = getDonationNetworkById(d.network);
                  return (
                    <tr key={d.id} className="border-b border-charcoal/50 text-silver-gray">
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex items-center gap-1.5 text-pure-white">
                          {net && <CryptoNetworkIcon iconKey={net.iconKey} size={16} />}
                          {net?.name ?? d.network}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-arcade-amber">
                        <span className="inline-flex items-center gap-1.5">
                          <CryptoTokenIcon symbol={d.asset_symbol} size={14} />
                          {d.amount_formatted} {d.asset_symbol}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">{formatDate(d.tx_timestamp || d.created_at, locale)}</td>
                      <td className="py-2.5">
                        {net ? (
                          <a
                            href={net.explorerTxUrl(d.tx_hash)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-arcade-cyan hover:underline"
                          >
                            {shortenAddress(d.tx_hash, 6, 4)}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          shortenAddress(d.tx_hash, 6, 4)
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
