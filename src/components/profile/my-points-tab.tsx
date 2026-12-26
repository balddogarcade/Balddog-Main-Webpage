"use client";

import * as React from "react";
import { Coins, Download, Flame, Lock, Loader2, Search, TrendingUp, X } from "lucide-react";
import { ArcadePointsBadge, LedgerRow } from "@/components/ui/arcade-points";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import {
  emptyBalance,
  fetchMyLedgerHistory,
  fetchMyPointBalance,
  formatArcadePoints,
  summarizeLedgerTrace,
  type LedgerHistoryFilter,
  type LedgerHistoryItem,
  type UserPointBalance,
} from "@/lib/arcade-points";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function MyPointsTab({
  userId,
  locale = "es",
}: {
  userId: string;
  locale?: Locale;
}) {
  const isEn = locale === "en";
  const t = getExpansionDictionary(locale).arcadePoints;
  const [balance, setBalance] = React.useState<UserPointBalance>(() => emptyBalance(userId));
  const [history, setHistory] = React.useState<LedgerHistoryItem[]>([]);
  const [filter, setFilter] = React.useState<LedgerHistoryFilter>("all");
  const [loading, setLoading] = React.useState(true);
  const [traceTxId, setTraceTxId] = React.useState<string | null>(null);
  const [traceRows, setTraceRows] = React.useState<Array<Record<string, unknown>>>([]);
  const [traceError, setTraceError] = React.useState<string | null>(null);
  const [traceCopied, setTraceCopied] = React.useState(false);
  const [traceLoading, setTraceLoading] = React.useState(false);

  const handleInspectTrace = async (txGroupId: string) => {
    setTraceTxId(txGroupId);
    setTraceError(null);
    setTraceCopied(false);
    setTraceLoading(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error } = await supabase.rpc("ledger_trace_lifecycle", {
        p_tx_group_id: txGroupId,
      });
      if (error) {
        setTraceRows([]);
        setTraceError(error.message);
        return;
      }
      setTraceRows(Array.isArray(data) ? (data as Array<Record<string, unknown>>) : []);
    } finally {
      setTraceLoading(false);
    }
  };

  const downloadBlob = (content: string, mime: string, filename: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadBlob(
      JSON.stringify({ user_id: userId, balance, entries: history }, null, 2),
      "application/json",
      `balddog-ap-ledger-${new Date().toISOString().slice(0, 10)}.json`
    );
  };

  const handleExportCsv = () => {
    const header = "id,tx_group_id,entry_type,delta,balance_after,source_type,source_id,created_at";
    const lines = history.map((h) =>
      [
        h.id,
        h.tx_group_id,
        h.entry_type,
        h.delta,
        h.balance_after ?? "",
        h.source_type,
        h.source_id ?? "",
        h.created_at,
      ]
        .map((v) => `"${String(v).replaceAll('"', '""')}"`)
        .join(",")
    );
    downloadBlob(
      [header, ...lines].join("\n"),
      "text/csv;charset=utf-8",
      `balddog-ap-ledger-${new Date().toISOString().slice(0, 10)}.csv`
    );
  };

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const supabase = getSupabaseBrowserClient();
        const [bal, rows] = await Promise.all([
          fetchMyPointBalance(supabase, userId),
          fetchMyLedgerHistory(supabase, { limit: 40, filter }),
        ]);
        if (active) {
          setBalance(bal);
          setHistory(rows);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [userId, filter]);

  const filters: Array<{ id: LedgerHistoryFilter; label: string }> = [
    { id: "all", label: t.filterAll },
    { id: "mint", label: t.filterMint },
    { id: "burn", label: t.filterBurn },
    { id: "bounty", label: t.filterBounty },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-pure-white">
            {t.label}
          </h2>
          <InfoTooltip title={t.tooltipTitle} content={t.tooltipBody} />
        </div>
        <ArcadePointsBadge balance={balance.available_balance} locale={locale} showTooltip={false} />
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-carbon border border-arcade-amber/40 p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
            <Coins className="h-3.5 w-3.5 text-arcade-amber" aria-hidden="true" />
            <span>{t.availableBalance}</span>
          </div>
          <div className="font-display text-xl font-bold text-arcade-amber tabular-nums">
            {formatArcadePoints(balance.available_balance, locale)}
          </div>
        </div>
        <div className="bg-carbon border border-charcoal p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
            <TrendingUp className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>{t.earnedTotal}</span>
          </div>
          <div className="font-display text-xl font-bold text-emerald-400 tabular-nums">
            {formatArcadePoints(balance.lifetime_earned, locale)}
          </div>
        </div>
        <div className="bg-carbon border border-charcoal p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
            <Flame className="h-3.5 w-3.5 text-arcade-magenta" aria-hidden="true" />
            <span>{t.burnedTotal}</span>
          </div>
          <div className="font-display text-xl font-bold text-arcade-magenta tabular-nums">
            {formatArcadePoints(balance.lifetime_burned, locale)}
          </div>
        </div>
        <div className="bg-carbon border border-charcoal p-4 space-y-1">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-gray">
            <Lock className="h-3.5 w-3.5 text-arcade-cyan" aria-hidden="true" />
            <span>{t.escrowTotal}</span>
          </div>
          <div className="font-display text-xl font-bold text-arcade-cyan tabular-nums">
            {formatArcadePoints(balance.escrow_locked, locale)}
          </div>
        </div>
      </div>

      {/* History filters */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
            {t.historyTitle}
          </h3>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex border border-charcoal bg-obsidian p-0.5 gap-0.5">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={cn(
                    "px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider transition-colors rounded-none cursor-pointer",
                    filter === f.id
                      ? "bg-arcade-magenta text-pure-white font-bold"
                      : "text-muted-gray hover:text-pure-white"
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {history.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-carbon border border-charcoal hover:border-arcade-cyan font-mono text-[10px] uppercase text-silver-gray hover:text-pure-white rounded-none cursor-pointer"
                >
                  <Download className="h-3 w-3" /> JSON
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-carbon border border-charcoal hover:border-arcade-amber font-mono text-[10px] uppercase text-silver-gray hover:text-pure-white rounded-none cursor-pointer"
                >
                  <Download className="h-3 w-3" /> CSV
                </button>
              </>
            )}
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10 bg-carbon border border-charcoal">
            <Loader2 className="h-5 w-5 animate-spin text-muted-gray" aria-hidden="true" />
          </div>
        ) : history.length === 0 ? (
          <div className="bg-carbon border border-charcoal p-8 text-center text-sm text-muted-gray">
            {t.emptyHistory}
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((item) => (
              <LedgerRow
                key={item.id}
                item={item}
                locale={locale}
                onInspectTrace={(tx) => void handleInspectTrace(tx)}
              />
            ))}
          </div>
        )}
      </div>

      {traceTxId && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-obsidian/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Ledger Trace" : "Trazabilidad del Ledger"}
        >
          <div className="w-full max-w-lg bg-carbon border border-arcade-cyan/60 p-5 space-y-3 rounded-none">
            <div className="flex items-start justify-between gap-2 border-b border-charcoal pb-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-arcade-cyan font-bold">
                  <Search className="h-3 w-3" />
                  {isEn ? "DOUBLE-ENTRY LIFECYCLE TRACE" : "TRAZABILIDAD PARTIDA DOBLE"}
                </span>
                <p className="font-mono text-[11px] text-silver-gray truncate mt-0.5">{traceTxId}</p>
              </div>
              <button
                type="button"
                onClick={() => setTraceTxId(null)}
                className="text-muted-gray hover:text-pure-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {traceLoading ? (
              <div className="py-8 flex justify-center">
                <Loader2 className="h-5 w-5 animate-spin text-arcade-cyan" />
              </div>
            ) : traceError ? (
              <div className="bg-obsidian border border-arcade-magenta/50 p-3 text-xs font-mono text-arcade-magenta">
                {traceError}
              </div>
            ) : (
              (() => {
                const summary = summarizeLedgerTrace(traceRows);
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span
                        className={cn(
                          "px-2 py-0.5 border font-mono text-[10px] font-bold uppercase",
                          summary.isBalanced
                            ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-400"
                            : "border-arcade-magenta/50 bg-arcade-magenta/10 text-arcade-magenta"
                        )}
                      >
                        {summary.isBalanced
                          ? isEn ? `Balanced (Δ = 0 · ${summary.legsCount} legs)` : `Cuadrado (Δ = 0 · ${summary.legsCount} asientos)`
                          : isEn ? `Net Δ = ${summary.netDelta}` : `Suma neta Δ = ${summary.netDelta}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(JSON.stringify(traceRows, null, 2));
                          setTraceCopied(true);
                          window.setTimeout(() => setTraceCopied(false), 1800);
                        }}
                        className="px-2 py-0.5 bg-obsidian border border-charcoal hover:border-arcade-cyan font-mono text-[10px] uppercase text-silver-gray hover:text-pure-white rounded-none cursor-pointer"
                      >
                        {traceCopied ? (isEn ? "Copied" : "Copiado") : isEn ? "Copy JSON" : "Copiar JSON"}
                      </button>
                    </div>
                    <div className="max-h-60 overflow-auto border border-charcoal bg-obsidian">
                      <table className="w-full text-left border-collapse font-mono text-[10px]">
                        <thead>
                          <tr className="border-b border-charcoal bg-pure-black/60 text-muted-gray uppercase">
                            <th className="py-1.5 px-2">{isEn ? "Account" : "Cuenta"}</th>
                            <th className="py-1.5 px-2">{isEn ? "Type" : "Tipo"}</th>
                            <th className="py-1.5 px-2 text-right">Delta</th>
                            <th className="py-1.5 px-2 text-right">{isEn ? "After" : "Saldo"}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-charcoal/60">
                          {traceRows.map((row, idx) => {
                            const delta = Number(row.delta ?? 0);
                            return (
                              <tr key={String(row.id ?? idx)}>
                                <td className="py-1.5 px-2 text-silver-gray">{String(row.account_type ?? "")}</td>
                                <td className="py-1.5 px-2 text-pure-white">{String(row.entry_type ?? "")}</td>
                                <td
                                  className={cn(
                                    "py-1.5 px-2 text-right font-bold tabular-nums",
                                    delta >= 0 ? "text-emerald-400" : "text-arcade-magenta"
                                  )}
                                >
                                  {delta >= 0 ? `+${delta}` : delta}
                                </td>
                                <td className="py-1.5 px-2 text-right text-muted-gray tabular-nums">
                                  {row.balance_after === null || row.balance_after === undefined
                                    ? "—"
                                    : String(row.balance_after)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
}
