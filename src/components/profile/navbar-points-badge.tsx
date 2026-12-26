"use client";

import * as React from "react";
import Link from "next/link";
import { Coins } from "lucide-react";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";
import { trackNavigation } from "@/lib/analytics";
import {
  fetchMyPointBalance,
  formatArcadePoints,
} from "@/lib/arcade-points";
import { recordNonFatal } from "@/lib/diagnostics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export interface NavbarPointsBadgeProps {
  userId: string;
  locale: Locale;
  compact?: boolean;
  className?: string;
}

export function NavbarPointsBadge({
  userId,
  locale,
  compact = false,
  className,
}: NavbarPointsBadgeProps) {
  const [balance, setBalance] = React.useState<number | null>(null);
  const rawInstanceId = React.useId();
  const instanceId = rawInstanceId.replace(/[^a-zA-Z0-9_-]/g, "");

  React.useEffect(() => {
    let active = true;
    const supabase = getSupabaseBrowserClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;

    async function load() {
      try {
        const data = await fetchMyPointBalance(supabase, userId);
        if (active) {
          setBalance(data.available_balance);
        }
      } catch (err) {
        recordNonFatal(err, { area: "navbar_points", action: "load" });
      }
    }

    void load();

    try {
      channel = supabase
        .channel(`point_balances:${userId}:${instanceId}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "user_point_balances",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const next = payload.new as { available_balance?: number } | null;
            if (typeof next?.available_balance === "number") {
              setBalance(next.available_balance);
            }
          }
        )
        .subscribe();
    } catch (err) {
      recordNonFatal(err, { area: "navbar_points", action: "subscribe" });
    }

    return () => {
      active = false;
      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [userId, instanceId]);

  const pointsHref = localizePath("/profile?tab=points", locale);
  const formatted =
    balance === null
      ? "— AP"
      : formatArcadePoints(balance, locale);

  return (
    <Link
      href={pointsHref}
      onClick={() =>
        trackNavigation(pointsHref, compact ? "navbar_mobile_ap" : "navbar_desktop_ap", "Arcade Points")
      }
      title={locale === "en" ? "Arcade Points balance" : "Saldo de Arcade Points"}
      aria-label={
        locale === "en"
          ? `Arcade Points: ${formatted}`
          : `Arcade Points: ${formatted}`
      }
      className={cn(
        "inline-flex items-center gap-1.5 h-9 bg-carbon border border-arcade-amber/40 hover:border-arcade-amber text-arcade-amber hover:text-amber-300 font-mono font-bold tabular-nums transition-colors rounded-none shrink-0",
        compact ? "px-2 text-[11px]" : "px-2.5 text-xs",
        className
      )}
    >
      <Coins className={compact ? "h-3 w-3 shrink-0" : "h-3.5 w-3.5 shrink-0"} aria-hidden="true" />
      <span>{formatted}</span>
    </Link>
  );
}
