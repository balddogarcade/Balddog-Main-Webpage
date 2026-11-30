import type { SupabaseClient } from "@supabase/supabase-js";
import { computeIsSupporterActive, type FlowSubscriptionResponse } from "./flow";
import { sendSupporterThankYouEmail } from "./email";

export async function activateSubscriptionFromFlowResponse(
  admin: SupabaseClient,
  userId: string,
  sub: FlowSubscriptionResponse
): Promise<void> {
  const { data: subRow } = await admin
    .from("flow_subscriptions")
    .upsert(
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
      { onConflict: "flow_subscription_id" }
    )
    .select("id, thank_you_email_sent")
    .single();

  for (const inv of sub.invoices ?? []) {
    await admin.from("flow_invoices_transactions").upsert(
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
      { onConflict: "flow_invoice_id" }
    );
  }

  const isActive = computeIsSupporterActive({
    status: Number(sub.status),
    cancel_at_period_end: Boolean(sub.cancel_at_period_end),
    period_end: sub.period_end,
  });

  if (isActive) {
    const { data: profile } = await admin
      .from("profiles")
      .select("supporter_since, username")
      .eq("id", userId)
      .single();

    await admin
      .from("profiles")
      .update({
        is_supporter: true,
        supporter_since: profile?.supporter_since ?? new Date().toISOString(),
      })
      .eq("id", userId);

    if (subRow && !subRow.thank_you_email_sent) {
      const { data: authUser } = await admin.auth.admin.getUserById(userId);
      const email = authUser.user?.email;
      if (email) {
        const emailResult = await sendSupporterThankYouEmail(
          email,
          profile?.username || "Jugador"
        );
        if (emailResult.ok) {
          await admin
            .from("flow_subscriptions")
            .update({ thank_you_email_sent: true })
            .eq("id", subRow.id);
        } else {
          console.error(
            "[flow-sync] thank-you email failed:",
            emailResult.error
          );
        }
      }
    }
  }
}
