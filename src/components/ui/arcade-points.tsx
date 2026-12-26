"use client";

import * as React from "react";
import { Coins, Flame, ArrowDownLeft, ArrowUpRight, Lock } from "lucide-react";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import {
  formatArcadePoints,
  getLedgerEntryLabel,
  type LedgerHistoryItem,
} from "@/lib/arcade-points";
import { cn } from "@/lib/utils";

export interface ArcadePointsBadgeProps {
  balance: number;
  locale?: "es" | "en";
  showTooltip?: boolean;
  size?: "sm" | "md";
  className?: string;
}

export function ArcadePointsBadge({
  balance,
  locale = "es",
  showTooltip = true,
  size = "md",
  className,
}: ArcadePointsBadgeProps) {
  const isEn = locale === "en";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 bg-carbon border border-arcade-amber/40 text-arcade-amber font-mono tabular-nums rounded-none",
        size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs",
        className
      )}
    >
      <Coins className={size === "sm" ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      <span className="font-bold">{formatArcadePoints(balance, locale)}</span>
      {showTooltip && (
        <InfoTooltip
          title={isEn ? "Arcade Points (AP)" : "Arcade Points (AP)"}
          content={
            isEn
              ? "Traceable, immutable balance separate from global_points. Never expires and spending it never lowers your rank."
              : "Saldo trazable e inmutable separado de tus global_points. Nunca expira y gastarlo no baja tu rango."
          }
          ariaLabel={isEn ? "About Arcade Points" : "Sobre Arcade Points"}
        />
      )}
    </span>
  );
}

export function LedgerRow({
  item,
  locale = "es",
  onInspectTrace,
}: {
  item: LedgerHistoryItem;
  locale?: "es" | "en";
  onInspectTrace?: (txGroupId: string) => void;
}) {
  const isPositive = item.delta > 0;
  const isBurn = !isPositive && item.entry_type !== "bounty_lock";
  const isEscrow = item.entry_type === "bounty_lock";

  const dateLabel = React.useMemo(() => {
    try {
      return new Intl.DateTimeFormat(locale === "en" ? "en-US" : "es-ES", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(item.created_at));
    } catch {
      return item.created_at;
    }
  }, [item.created_at, locale]);

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 bg-carbon border border-charcoal hover:border-steel transition-colors rounded-none">
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={cn(
            "h-8 w-8 shrink-0 flex items-center justify-center border rounded-none",
            isPositive
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
              : isEscrow
                ? "border-arcade-cyan/40 bg-arcade-cyan/10 text-arcade-cyan"
                : "border-arcade-magenta/40 bg-arcade-magenta/10 text-arcade-magenta"
          )}
        >
          {isPositive ? (
            <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
          ) : isEscrow ? (
            <Lock className="h-4 w-4" aria-hidden="true" />
          ) : isBurn ? (
            <Flame className="h-4 w-4" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0">
          <div className="font-display text-xs sm:text-sm font-bold text-pure-white truncate">
            {getLedgerEntryLabel(item.entry_type, locale)}
          </div>
          <div className="font-mono text-[10px] text-muted-gray truncate flex items-center gap-1.5">
            <span>{dateLabel} · {item.source_type}</span>
            {onInspectTrace ? (
              <button
                type="button"
                onClick={() => onInspectTrace(item.tx_group_id)}
                className="text-arcade-cyan hover:text-pure-white underline decoration-dotted cursor-pointer"
                title={item.tx_group_id}
              >
                tx:{item.tx_group_id.slice(0, 8)}
              </button>
            ) : (
              <span>tx:{item.tx_group_id.slice(0, 8)}</span>
            )}
          </div>
        </div>
      </div>

      <div className="text-right shrink-0">
        <div
          className={cn(
            "font-mono text-xs sm:text-sm font-bold tabular-nums",
            isPositive ? "text-emerald-400" : isEscrow ? "text-arcade-cyan" : "text-arcade-magenta"
          )}
        >
          {isPositive ? "+" : ""}
          {formatArcadePoints(item.delta, locale)}
        </div>
        {item.balance_after !== null && (
          <div className="font-mono text-[10px] text-muted-gray tabular-nums">
            = {formatArcadePoints(item.balance_after, locale)}
          </div>
        )}
      </div>
    </div>
  );
}
