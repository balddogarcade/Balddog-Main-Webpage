"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, Crown, Loader2, Minus, Plus, RefreshCw } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { trackEvent, trackNavigation } from "@/lib/analytics";
import { measureAsync } from "@/lib/performance";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import type { FlowInvoiceTransactionRecord } from "@/types/flow";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";

interface SupporterTabProps {
  userId: string;
  isSupporter: boolean;
  supporterPeriodStart?: string | null;
  supporterExpiresAt?: string | null;
  onStatusRefresh?: () => void;
}

const MONTH_PRESETS = [1, 3, 6, 12];
const PRICE_PER_MONTH_CLP = 5000;

function formatChileDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function computeCountdownAndProgress(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  nowMs: number
): { label: string; progressPct: number; active: boolean } {
  if (!endIso) {
    return { label: "Sin membresía activa", progressPct: 0, active: false };
  }
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(endMs) || endMs <= nowMs) {
    return { label: "Expirada", progressPct: 0, active: false };
  }
  const remainingMs = endMs - nowMs;
  const totalSec = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  const label = `${days}d ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;

  const startMs = startIso ? new Date(startIso).getTime() : endMs - 30 * 86400_000;
  const span = Math.max(1, endMs - startMs);
  const progressPct = Math.max(0, Math.min(100, (remainingMs / span) * 100));

  return { label, progressPct, active: true };
}

export function SupporterTab({
  userId,
  isSupporter,
  supporterPeriodStart,
  supporterExpiresAt,
  onStatusRefresh,
}: SupporterTabProps) {
  const { locale, t } = useTranslation();
  const searchParams = useSearchParams();
  const flowStatus = searchParams.get("flow_status");

  const [months, setMonths] = useState<number>(1);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [polling, setPolling] = useState(flowStatus === "pending");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [errorMsg, setErrorMsg] = useState<string | null>(
    flowStatus === "cancelled"
      ? "El pago fue cancelado."
      : flowStatus === "error"
        ? t.profile.supporter.flowReturnError
        : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(
    flowStatus === "paid"
      ? t.profile.supporter.flowReturnSuccess
      : null
  );

  const [invoices, setInvoices] = useState<
    Array<FlowInvoiceTransactionRecord & { months?: number }>
  >([]);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const { data: invs } = await supabase
      .from("flow_invoices_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(15);

    setInvoices(
      (invs as Array<FlowInvoiceTransactionRecord & { months?: number }> | null) ??
        []
    );
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  // Live countdown ticker (every 1s when active)
  useEffect(() => {
    if (!supporterExpiresAt) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [supporterExpiresAt]);

  // Short polling only when returning from Flow with ?flow_status=pending
  useEffect(() => {
    if (flowStatus !== "pending") return;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      void loadData().then(() => {
        onStatusRefresh?.();
        if (attempts >= 7) {
          setPolling(false);
          clearInterval(timer);
        }
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [flowStatus, loadData, onStatusRefresh]);

  async function handlePayMonths() {
    setErrorMsg(null);
    setInfoMsg(null);
    setActionLoading(true);
    addBreadcrumb("flow", "prepaid_checkout_start");
    trackEvent("supporter_subscribe_click", {
      plan: "supporter_5000_clp",
      months,
    });

    try {
      const data = await measureAsync("flow_subscribe_api", async () => {
        const supabase = getSupabaseBrowserClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (session?.access_token) {
          headers.Authorization = `Bearer ${session.access_token}`;
        }

        const res = await fetch("/api/flow/subscribe", {
          method: "POST",
          headers,
          body: JSON.stringify({ months }),
        });
        const json = (await res.json()) as { error?: string; url?: string };
        if (!res.ok || !json.url) {
          throw new Error(json.error || "No se pudo iniciar el pago en Flow.");
        }
        return json;
      });

      window.location.href = data.url!;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "No pudimos conectar con Flow en este momento. Intenta nuevamente.";
      setErrorMsg(msg);
      recordNonFatal(err, { area: "flow", action: "subscribe" });
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-carbon border border-charcoal p-6 flex items-center gap-2 text-xs font-mono text-silver-gray">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t.profile.supporter.loadingInfo}
      </div>
    );
  }

  const countdown = computeCountdownAndProgress(
    supporterPeriodStart,
    supporterExpiresAt,
    nowMs
  );
  const totalClp = months * PRICE_PER_MONTH_CLP;
  const totalDays = months * 30;

  return (
    <div className="space-y-6">
      <div className="bg-carbon border border-charcoal p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-arcade-amber" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-pure-white">
              {t.profile.supporter.heading}
            </h2>
          </div>
          {(isSupporter || countdown.active) && (
            <span className="px-2.5 py-1 text-xs font-mono font-bold bg-arcade-amber/15 border border-arcade-amber/40 text-arcade-amber">
              {t.profile.supporter.activeBadge}
            </span>
          )}
        </div>

        <p className="text-xs font-mono text-silver-gray leading-relaxed">
          {t.profile.supporter.introLead}{" "}
          <strong className="text-pure-white">{t.profile.supporter.introStackable}</strong>{" "}
          <strong className="text-pure-white">{t.profile.supporter.introPrice}</strong>{" "}
          {t.profile.supporter.introNoAuto}{" "}
          <strong className="text-pure-white">{t.profile.supporter.introAddToRemaining}</strong>.{" "}
          <strong className="text-arcade-amber">
            {t.profile.supporter.introNoPerks}
          </strong>
          : {t.profile.supporter.introOnlyCrown}{" "}
          <Link
            href={localizePath("/wiki?article=supporter", locale)}
            onClick={() =>
              trackNavigation(
                localizePath("/wiki?article=supporter", locale),
                "supporter_tab",
                t.profile.supporter.wikiLink
              )
            }
            className="inline-flex items-center gap-1 text-arcade-amber hover:text-amber-300 underline underline-offset-2"
          >
            <BookOpen className="h-3 w-3" />
            <span>{t.profile.supporter.wikiLink}</span>
          </Link>
        </p>

        {/* Live Countdown & Progress Bar */}
        <div className="bg-obsidian border border-charcoal p-4 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2 text-xs font-mono">
            <span className="text-steel uppercase">{t.profile.supporter.remainingTime}</span>
            <span className="text-pure-white font-bold tabular-nums">
              {countdown.active ? countdown.label : t.profile.supporter.noActiveMembership}
            </span>
          </div>
          <div className="w-full h-2.5 bg-carbon border border-charcoal overflow-hidden">
            <div
              className="h-full bg-arcade-amber transition-all duration-500"
              style={{ width: `${countdown.progressPct.toFixed(1)}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-muted-gray">
            <span>{t.profile.supporter.startLabel} {formatChileDate(supporterPeriodStart)}</span>
            <span>{t.profile.supporter.expiresLabel} {formatChileDate(supporterExpiresAt)}</span>
          </div>
        </div>

        {polling && (
          <div className="flex items-center justify-between gap-3 bg-obsidian border border-arcade-amber/40 p-3 text-xs font-mono text-arcade-amber">
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {t.profile.supporter.confirmingFlow}
            </span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1 border border-arcade-amber/50 px-2 py-1 hover:bg-arcade-amber/10"
            >
              <RefreshCw className="h-3 w-3" />
              {t.profile.supporter.refreshStatus}
            </button>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-mono text-arcade-magenta">{errorMsg}</p>
        )}
        {infoMsg && (
          <p className="text-xs font-mono text-emerald-400">{infoMsg}</p>
        )}

        {/* Month Selector */}
        <div className="space-y-3 pt-1">
          <div className="text-xs font-mono uppercase text-silver-gray">
            {t.profile.supporter.chooseMonths}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {MONTH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setMonths(preset)}
                className={`px-3 py-1.5 text-xs font-mono border transition-colors ${
                  months === preset
                    ? "bg-pure-white text-pure-black border-pure-white font-bold"
                    : "bg-obsidian text-silver-gray border-charcoal hover:border-steel"
                }`}
              >
                {preset} {preset === 1 ? t.profile.supporter.monthSingular : t.profile.supporter.monthPlural}
              </button>
            ))}

            <div className="inline-flex items-center border border-charcoal bg-obsidian ml-auto">
              <button
                type="button"
                aria-label={t.profile.supporter.subMonthAria}
                onClick={() => setMonths((m) => Math.max(1, m - 1))}
                className="px-2.5 py-1.5 text-silver-gray hover:text-pure-white"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="px-3 py-1.5 text-xs font-mono font-bold text-pure-white tabular-nums">
                {months} {months === 1 ? t.profile.supporter.monthSingular : t.profile.supporter.monthPlural} (+{totalDays} {t.profile.supporter.daysSuffix})
              </span>
              <button
                type="button"
                aria-label={t.profile.supporter.addMonthAria}
                onClick={() => setMonths((m) => Math.min(24, m + 1))}
                className="px-2.5 py-1.5 text-silver-gray hover:text-pure-white"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            disabled={actionLoading}
            onClick={() => void handlePayMonths()}
            className="inline-flex items-center gap-2 bg-arcade-amber text-pure-black hover:bg-amber-400 px-5 py-2.5 text-xs font-display font-bold uppercase tracking-wider disabled:opacity-50"
          >
            {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            👑{" "}
            {(countdown.active ? t.profile.supporter.extendCta : t.profile.supporter.payCta)
              .replace("{months}", String(months))
              .replace("{unit}", months === 1 ? t.profile.supporter.monthSingular : t.profile.supporter.monthPlural)
              .replace("{total}", totalClp.toLocaleString("es-CL"))}
          </button>
        </div>
      </div>

      {/* Invoices / Payments History */}
      <div className="bg-carbon border border-charcoal p-6 space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
          {t.profile.supporter.invoicesTitle}
        </h3>
        {invoices.length === 0 ? (
          <p className="text-xs font-mono text-silver-gray">
            {t.profile.supporter.noInvoices}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-charcoal text-steel">
                <tr>
                  <th className="py-2 pr-4">{t.profile.supporter.colDate}</th>
                  <th className="py-2 pr-4">{t.profile.supporter.colDuration}</th>
                  <th className="py-2 pr-4">{t.profile.supporter.colAmount}</th>
                  <th className="py-2">{t.profile.supporter.colStatus}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/60">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2 pr-4 text-silver-gray">
                      {formatChileDate(inv.paid_at || inv.created_at)}
                    </td>
                    <td className="py-2 pr-4 text-silver-gray">
                      {inv.months ?? 1} {(inv.months ?? 1) === 1 ? t.profile.supporter.monthSingular : t.profile.supporter.monthPlural}
                    </td>
                    <td className="py-2 pr-4 text-pure-white">
                      ${Number(inv.amount).toLocaleString("es-CL")} {inv.currency}
                    </td>
                    <td className="py-2">
                      {inv.status === 1 || inv.status === 2 ? (
                        <span className="text-emerald-400">Pagado</span>
                      ) : inv.status === 3 || inv.status === 4 ? (
                        <span className="text-arcade-magenta">Fallido</span>
                      ) : (
                        <span className="text-arcade-amber">Pendiente</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
