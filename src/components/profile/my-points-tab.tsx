"use client";

import * as React from "react";
import { Coins, Flame, Lock, Loader2, TrendingUp } from "lucide-react";
import { ArcadePointsBadge, LedgerRow } from "@/components/ui/arcade-points";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import { getExpansionDictionary } from "@/i18n/expansion";
import type { Locale } from "@/i18n/config";
import {
  emptyBalance,
  fetchMyLedgerHistory,
  fetchMyPointBalance,
  formatArcadePoints,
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
  const t = getExpansionDictionary(locale).arcadePoints;
  const [balance, setBalance] = React.useState<UserPointBalance>(() => emptyBalance(userId));
  const [history, setHistory] = React.useState<LedgerHistoryItem[]>([]);
  const [filter, setFilter] = React.useState<LedgerHistoryFilter>("all");
  const [loading, setLoading] = React.useState(true);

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
              <LedgerRow key={item.id} item={item} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
