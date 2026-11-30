"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CreditCard, Crown, Loader2, RefreshCw } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { trackEvent } from "@/lib/analytics";
import { measureAsync } from "@/lib/performance";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import type {
  FlowCustomerRecord,
  FlowInvoiceTransactionRecord,
  FlowSubscriptionRecord,
} from "@/types/flow";

interface SupporterTabProps {
  userId: string;
  isSupporter: boolean;
  onStatusRefresh?: () => void;
}

function formatChileDate(iso: string | null): string {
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

export function SupporterTab({
  userId,
  isSupporter,
  onStatusRefresh,
}: SupporterTabProps) {
  const searchParams = useSearchParams();
  const flowStatus = searchParams.get("flow_status");

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [polling, setPolling] = useState(flowStatus === "pending");
  const [errorMsg, setErrorMsg] = useState<string | null>(
    flowStatus === "cancelled"
      ? "El enrolamiento de tarjeta fue cancelado."
      : flowStatus === "error"
        ? "Ocurrió un problema al procesar el retorno desde Flow."
        : null
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(
    flowStatus === "card_updated"
      ? "Tu tarjeta fue actualizada correctamente."
      : null
  );

  const [customer, setCustomer] = useState<FlowCustomerRecord | null>(null);
  const [subscription, setSubscription] = useState<FlowSubscriptionRecord | null>(null);
  const [invoices, setInvoices] = useState<FlowInvoiceTransactionRecord[]>([]);

  const loadData = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const [{ data: cust }, { data: sub }, { data: invs }] = await Promise.all([
      supabase
        .from("flow_customers")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("flow_subscriptions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("flow_invoices_transactions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(12),
    ]);

    setCustomer((cust as FlowCustomerRecord | null) ?? null);
    setSubscription((sub as FlowSubscriptionRecord | null) ?? null);
    setInvoices((invs as FlowInvoiceTransactionRecord[] | null) ?? []);
    setLoading(false);
    return sub as FlowSubscriptionRecord | null;
  }, [userId]);

  const [nowMs] = useState(() => Date.now());

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  // Short polling only when returning from Flow with ?flow_status=pending
  useEffect(() => {
    if (flowStatus !== "pending") return;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      void loadData().then((sub) => {
        if (sub?.status === 1 && isSupporter) {
          setPolling(false);
          clearInterval(timer);
          onStatusRefresh?.();
        } else if (attempts >= 7) {
          setPolling(false);
          clearInterval(timer);
        }
      });
    }, 2000);
    return () => clearInterval(timer);
  }, [flowStatus, isSupporter, loadData, onStatusRefresh]);

  async function handleSubscribe() {
    setErrorMsg(null);
    setInfoMsg(null);
    setActionLoading(true);
    addBreadcrumb("flow", "subscribe_start");
    trackEvent("supporter_subscribe_click", { plan: "supporter_5000_clp" });

    try {
      const data = await measureAsync("flow_subscribe_api", async () => {
        const res = await fetch("/api/flow/subscribe", { method: "POST" });
        const json = (await res.json()) as {
          error?: string;
          url?: string;
          subscribed?: boolean;
          redirectUrl?: string;
        };
        if (!res.ok) throw new Error(json.error || "No se pudo iniciar la suscripción.");
        return json;
      });

      if (data.url) {
        window.location.href = data.url;
      } else if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        await loadData();
        onStatusRefresh?.();
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "No pudimos conectar con Flow en este momento. Intenta nuevamente.";
      setErrorMsg(msg);
      recordNonFatal(err, { area: "flow", action: "subscribe" });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUpdateCard() {
    setErrorMsg(null);
    setActionLoading(true);
    addBreadcrumb("flow", "update_card_start");
    trackEvent("supporter_update_card_click", {});

    try {
      const res = await fetch("/api/flow/update-card", { method: "POST" });
      const json = (await res.json()) as { error?: string; url?: string };
      if (!res.ok || !json.url) {
        throw new Error(json.error || "No se pudo iniciar el cambio de tarjeta.");
      }
      window.location.href = json.url;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al iniciar actualización de tarjeta.";
      setErrorMsg(msg);
      recordNonFatal(err, { area: "flow", action: "update_card" });
      setActionLoading(false);
    }
  }

  async function handleCancel() {
    setErrorMsg(null);
    setInfoMsg(null);
    setActionLoading(true);
    addBreadcrumb("flow", "cancel_start");
    trackEvent("supporter_cancel_click", {});

    try {
      const res = await fetch("/api/flow/cancel", { method: "POST" });
      const json = (await res.json()) as { error?: string; period_end?: string };
      if (!res.ok) throw new Error(json.error || "No se pudo cancelar la suscripción.");
      setInfoMsg(
        `Renovación cancelada. Mantendrás tu insignia 👑 hasta el ${formatChileDate(
          json.period_end ?? null
        )}.`
      );
      await loadData();
      onStatusRefresh?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al cancelar la suscripción.";
      setErrorMsg(msg);
      recordNonFatal(err, { area: "flow", action: "cancel" });
    } finally {
      setActionLoading(false);
    }
  }

  async function handleUnregisterCard() {
    setErrorMsg(null);
    setInfoMsg(null);
    setActionLoading(true);
    addBreadcrumb("flow", "unregister_card_start");
    trackEvent("supporter_unregister_card_click", {});

    try {
      const res = await fetch("/api/flow/unregister-card", { method: "POST" });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error || "No se pudo desenrolar la tarjeta.");
      }
      setInfoMsg("Tarjeta desenrolada correctamente.");
      await loadData();
      onStatusRefresh?.();
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Error al desenrolar la tarjeta.";
      setErrorMsg(msg);
      recordNonFatal(err, { area: "flow", action: "unregister_card" });
    } finally {
      setActionLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-carbon border border-charcoal p-6 flex items-center gap-2 text-xs font-mono text-silver-gray">
        <Loader2 className="h-4 w-4 animate-spin" />
        Cargando información de suscripción...
      </div>
    );
  }

  const hasActivePeriod =
    subscription &&
    subscription.status === 1 &&
    (!subscription.cancel_at_period_end ||
      (subscription.period_end &&
        new Date(subscription.period_end).getTime() > nowMs));

  return (
    <div className="space-y-6">
      <div className="bg-carbon border border-charcoal p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2">
            <Crown className="h-5 w-5 text-arcade-amber" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-pure-white">
              Suscripción Supporter ($5.000 CLP / mes)
            </h2>
          </div>
          {isSupporter && (
            <span className="px-2.5 py-1 text-xs font-mono font-bold bg-arcade-amber/15 border border-arcade-amber/40 text-arcade-amber">
              👑 Supporter Activo
            </span>
          )}
        </div>

        <p className="text-xs font-mono text-silver-gray leading-relaxed">
          Esta suscripción mensual autorenovable de{" "}
          <strong className="text-pure-white">$5.000 CLP / mes</strong> (duración
          indefinida, primer cobro el día 0) es un{" "}
          <strong className="text-pure-white">apoyo 100% voluntario</strong> para
          mantener bald.dog ARCADE.{" "}
          <strong className="text-arcade-amber">
            No otorga ningún beneficio extra ni ventajas en los juegos
          </strong>
          : únicamente agrega la medalla visual <strong>👑</strong> junto a tu
          nombre de usuario en toda la plataforma.
        </p>

        {polling && (
          <div className="flex items-center justify-between gap-3 bg-obsidian border border-arcade-amber/40 p-3 text-xs font-mono text-arcade-amber">
            <span className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Confirmando pago con Flow...
            </span>
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-1 border border-arcade-amber/50 px-2 py-1 hover:bg-arcade-amber/10"
            >
              <RefreshCw className="h-3 w-3" />
              Actualizar estado
            </button>
          </div>
        )}

        {subscription && subscription.morose > 0 && (
          <div className="flex items-start gap-2 bg-red-950/40 border border-red-700/50 p-3 text-xs font-mono text-red-200">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <span>
              Hay un cobro automático pendiente. Flow realizará reintentos
              automáticos; si necesitas cambiar tu tarjeta, usa{" "}
              <strong>Actualizar tarjeta</strong>.
            </span>
          </div>
        )}

        {errorMsg && (
          <p className="text-xs font-mono text-arcade-magenta">{errorMsg}</p>
        )}
        {infoMsg && (
          <p className="text-xs font-mono text-emerald-400">{infoMsg}</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs font-mono">
          <div className="bg-obsidian border border-charcoal p-3">
            <div className="text-steel">Estado</div>
            <div className="text-pure-white font-bold mt-1">
              {hasActivePeriod
                ? subscription?.cancel_at_period_end
                  ? "Cancelada (vigente hasta fin de período)"
                  : "Activa"
                : "Sin suscripción activa"}
            </div>
          </div>
          <div className="bg-obsidian border border-charcoal p-3">
            <div className="text-steel">Próxima renovación / Fin</div>
            <div className="text-pure-white font-bold mt-1">
              {formatChileDate(
                subscription?.cancel_at_period_end
                  ? subscription.period_end
                  : subscription?.next_invoice_date ?? subscription?.period_end ?? null
              )}
            </div>
          </div>
          <div className="bg-obsidian border border-charcoal p-3">
            <div className="text-steel">Tarjeta enrolada</div>
            <div className="text-pure-white font-bold mt-1">
              {customer?.last4_card_digits
                ? `${customer.credit_card_type || "Tarjeta"} **** ${customer.last4_card_digits}`
                : "Sin tarjeta enrolada"}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          {!hasActivePeriod && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => void handleSubscribe()}
              className="inline-flex items-center gap-2 bg-arcade-amber text-pure-black hover:bg-amber-400 px-4 py-2 text-xs font-display font-bold uppercase tracking-wider disabled:opacity-50"
            >
              {actionLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              👑 Suscribirme ($5.000 CLP / mes)
            </button>
          )}

          {customer?.flow_customer_id && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => void handleUpdateCard()}
              className="inline-flex items-center gap-2 border border-steel bg-obsidian hover:border-pure-white px-4 py-2 text-xs font-mono text-pure-white disabled:opacity-50"
            >
              <CreditCard className="h-3.5 w-3.5" />
              Actualizar tarjeta
            </button>
          )}

          {customer?.last4_card_digits && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => void handleUnregisterCard()}
              className="inline-flex items-center gap-2 border border-charcoal bg-obsidian hover:border-red-500 px-4 py-2 text-xs font-mono text-silver-gray hover:text-red-300 disabled:opacity-50"
            >
              Desenrolar tarjeta
            </button>
          )}

          {hasActivePeriod && !subscription?.cancel_at_period_end && (
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => void handleCancel()}
              className="inline-flex items-center gap-2 border border-red-800/70 bg-obsidian hover:border-red-500 px-4 py-2 text-xs font-mono text-red-300 disabled:opacity-50"
            >
              Cancelar renovación
            </button>
          )}
        </div>
      </div>

      {/* Invoices History */}
      <div className="bg-carbon border border-charcoal p-6 space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
          Historial de cobros
        </h3>
        {invoices.length === 0 ? (
          <p className="text-xs font-mono text-silver-gray">
            Aún no hay cobros registrados.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="border-b border-charcoal text-steel">
                <tr>
                  <th className="py-2 pr-4">Fecha</th>
                  <th className="py-2 pr-4">Monto</th>
                  <th className="py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/60">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2 pr-4 text-silver-gray">
                      {formatChileDate(inv.paid_at || inv.created_at)}
                    </td>
                    <td className="py-2 pr-4 text-pure-white">
                      ${Number(inv.amount).toLocaleString("es-CL")} {inv.currency}
                    </td>
                    <td className="py-2">
                      {inv.status === 2 ? (
                        <span className="text-emerald-400">Pagada</span>
                      ) : inv.status === 3 || inv.status === 4 ? (
                        <span className="text-arcade-magenta">Fallida</span>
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
