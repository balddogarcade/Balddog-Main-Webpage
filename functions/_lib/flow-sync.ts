import type { PagesEnv } from "./env";
import type { SupabaseRestAdmin } from "./supabase-rest";
import {
  computeAccumulatedPeriod,
  computeIsSupporterActive,
  getFlowPaymentStatus,
  type FlowSubscriptionResponse,
} from "./flow";
import { sendSupporterThankYouEmail } from "./email";

export async function activateSubscriptionFromFlowResponse(
  env: PagesEnv,
  admin: SupabaseRestAdmin,
  userId: string,
  sub: FlowSubscriptionResponse
): Promise<void> {
  const subRow = await admin.upsert<{ id: string; thank_you_email_sent: boolean }>(
    "flow_subscriptions",
    {
      user_id: userId,
      flow_subscription_id: sub.subscriptionId,
      flow_plan_id: sub.planId,
      flow_customer_id: sub.customerId,
      status: Number(sub.status),
      morose: Number(sub.morose ?? 0),
      period_start: sub.period_start,
      period_end: sub.period_end,
      next_invoice_date: sub.next_invoice_date,
      cancel_at_period_end: Boolean(sub.cancel_at_period_end),
      raw_response: sub,
      updated_at: new Date().toISOString(),
    },
    "flow_subscription_id",
    true
  );

  for (const inv of sub.invoices ?? []) {
    await admin.upsert(
      "flow_invoices_transactions",
      {
        subscription_id: subRow?.id ?? null,
        user_id: userId,
        flow_invoice_id: inv.id,
        amount: Number(inv.amount),
        currency: inv.currency || "CLP",
        status: Number(inv.status),
        paid_at:
          Number(inv.status) === 1 || Number(inv.status) === 2
            ? new Date().toISOString()
            : null,
        raw_payload: inv,
      },
      "flow_invoice_id"
    );
  }

  const isActive = computeIsSupporterActive({
    status: Number(sub.status),
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
    period_end: sub.period_end,
  });

  if (isActive) {
    const profile = await admin.maybeSingle<{
      supporter_since: string | null;
      username: string | null;
    }>("profiles", `select=supporter_since,username&id=eq.${encodeURIComponent(userId)}&limit=1`);

    await admin.update("profiles", `id=eq.${encodeURIComponent(userId)}`, {
      is_supporter: true,
      supporter_since: profile?.supporter_since ?? new Date().toISOString(),
    });

    if (subRow && !subRow.thank_you_email_sent) {
      const email = await admin.getUserEmailById(userId);
      if (email) {
        const emailResult = await sendSupporterThankYouEmail(
          env,
          email,
          profile?.username || "Jugador"
        );
        if (emailResult.ok) {
          await admin.update(
            "flow_subscriptions",
            `id=eq.${encodeURIComponent(subRow.id)}`,
            { thank_you_email_sent: true }
          );
        } else {
          console.error("[flow-sync] thank-you email failed:", emailResult.error);
        }
      }
    }
  }
}

export async function creditSupporterPaymentFromToken(
  env: PagesEnv,
  admin: SupabaseRestAdmin,
  token: string
): Promise<{ status: number; creditedNow: boolean }> {
  const payment = await getFlowPaymentStatus(env, token);
  const paymentStatus = Number(payment.status);

  const tx = await admin.maybeSingle<{
    id: string;
    user_id: string;
    months: number;
    credited: boolean;
  }>(
    "flow_invoices_transactions",
    `select=id,user_id,months,credited&flow_token=eq.${encodeURIComponent(token)}&limit=1`
  );

  if (!tx) {
    return { status: paymentStatus, creditedNow: false };
  }

  const isPaid = paymentStatus === 2;
  await admin.update(
    "flow_invoices_transactions",
    `id=eq.${encodeURIComponent(tx.id)}`,
    {
      flow_order: payment.flowOrder,
      status: paymentStatus,
      paid_at: isPaid
        ? payment.paymentData?.date || new Date().toISOString()
        : null,
      raw_payload: payment,
    }
  );

  if (!isPaid || tx.credited) {
    return { status: paymentStatus, creditedNow: false };
  }

  const claimed = await admin.update<{ id: string }>(
    "flow_invoices_transactions",
    `id=eq.${encodeURIComponent(tx.id)}&credited=eq.false&select=id`,
    { credited: true },
    true
  );

  if (!claimed.length) {
    return { status: paymentStatus, creditedNow: false };
  }

  const profile = await admin.maybeSingle<{
    username: string | null;
    supporter_since: string | null;
    supporter_period_start: string | null;
    supporter_expires_at: string | null;
  }>(
    "profiles",
    `select=username,supporter_since,supporter_period_start,supporter_expires_at&id=eq.${encodeURIComponent(tx.user_id)}&limit=1`
  );

  const { periodStart, periodEnd } = computeAccumulatedPeriod({
    currentStart: profile?.supporter_period_start ?? null,
    currentEnd: profile?.supporter_expires_at ?? null,
    months: tx.months || 1,
  });

  await admin.update("profiles", `id=eq.${encodeURIComponent(tx.user_id)}`, {
    is_supporter: true,
    supporter_since: profile?.supporter_since ?? new Date().toISOString(),
    supporter_period_start: periodStart,
    supporter_expires_at: periodEnd,
  });

  const email = await admin.getUserEmailById(tx.user_id);
  if (email) {
    const emailResult = await sendSupporterThankYouEmail(
      env,
      email,
      profile?.username || "Jugador"
    );
    if (!emailResult.ok) {
      console.error("[flow-sync] thank-you email failed:", emailResult.error);
    }
  }

  return { status: paymentStatus, creditedNow: true };
}
