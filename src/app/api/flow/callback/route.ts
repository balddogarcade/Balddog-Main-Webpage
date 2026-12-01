import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeIsSupporterActive,
  getFlowPaymentStatus,
  getFlowSubscription,
} from "@/lib/flow";
import {
  sendSupporterPaymentFailedEmail,
  sendSupporterThankYouEmail,
} from "@/lib/email";
import { creditSupporterPaymentFromToken } from "@/lib/flow-sync";

export async function POST(req: NextRequest) {
  const admin = createAdminClient();
  let token = "";
  let rawBody: Record<string, string> = {};

  try {
    const contentType = req.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await req.text();
      const params = new URLSearchParams(text);
      for (const [k, v] of params.entries()) rawBody[k] = v;
      token = params.get("token") || "";
    } else if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      for (const [k, v] of form.entries()) rawBody[k] = String(v);
      token = String(form.get("token") ?? "");
    } else {
      rawBody = (await req.json().catch(() => ({}))) as Record<string, string>;
      token = rawBody.token || "";
    }
  } catch {
    // Ignore parse error, logged below
  }

  const { data: eventRow } = await admin
    .from("flow_webhook_events")
    .insert({
      token: token || null,
      event_type: rawBody.subscriptionId ? "subscription" : "payment",
      raw_payload: rawBody,
      processed: false,
    })
    .select("id")
    .single();

  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  try {
    // Handle prepaid Supporter payment created via /payment/create
    if (!rawBody.subscriptionId) {
      await creditSupporterPaymentFromToken(admin, token);
      if (eventRow?.id) {
        await admin
          .from("flow_webhook_events")
          .update({ processed: true })
          .eq("id", eventRow.id);
      }
      return NextResponse.json({ ok: true });
    }

    // Always validate against Flow API using the token (anti-spoofing)
    const payment = await getFlowPaymentStatus(token);
    const paymentStatusNum = Number(payment.status);
    const isPaid = paymentStatusNum === 2; // Flow payment status 2 = Pagada
    const isRejected = paymentStatusNum === 3 || paymentStatusNum === 4;

    const subscriptionId = rawBody.subscriptionId || null;
    let userId: string | null = null;
    let subRecordId: string | null = null;
    let thankYouAlreadySent = false;

    if (subscriptionId) {
      const remoteSub = await getFlowSubscription(subscriptionId);
      const { data: subRow } = await admin
        .from("flow_subscriptions")
        .select("id, user_id, thank_you_email_sent")
        .eq("flow_subscription_id", subscriptionId)
        .maybeSingle();

      if (subRow) {
        userId = subRow.user_id;
        subRecordId = subRow.id;
        thankYouAlreadySent = Boolean(subRow.thank_you_email_sent);

        const isActive = computeIsSupporterActive({
          status: remoteSub.status,
          cancel_at_period_end: Boolean(remoteSub.cancel_at_period_end),
          period_end: remoteSub.period_end,
        });

        await admin
          .from("flow_subscriptions")
          .update({
            status: remoteSub.status,
            morose: remoteSub.morose ?? 0,
            period_start: remoteSub.period_start,
            period_end: remoteSub.period_end,
            next_invoice_date: remoteSub.next_invoice_date,
            cancel_at_period_end: Boolean(remoteSub.cancel_at_period_end),
            raw_response: remoteSub,
            updated_at: new Date().toISOString(),
          })
          .eq("id", subRow.id);

        const { data: profile } = await admin
          .from("profiles")
          .select("supporter_since, username")
          .eq("id", userId)
          .single();

        await admin
          .from("profiles")
          .update({
            is_supporter: isActive && (isPaid || Number(remoteSub.status) === 1),
            supporter_since:
              profile?.supporter_since ??
              (isPaid ? new Date().toISOString() : null),
          })
          .eq("id", userId);

        if (isPaid && !thankYouAlreadySent) {
          const { data: authUser } = await admin.auth.admin.getUserById(
            subRow.user_id
          );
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
                "[flow/callback] thank-you email failed:",
                emailResult.error
              );
            }
          }
        } else if (isRejected) {
          const { data: authUser } = await admin.auth.admin.getUserById(
            subRow.user_id
          );
          const email = authUser.user?.email;
          if (email) {
            void sendSupporterPaymentFailedEmail(
              email,
              profile?.username || "Jugador"
            ).catch(() => {});
          }
        }
      }
    }

    if (userId) {
      await admin.from("flow_invoices_transactions").upsert(
        {
          subscription_id: subRecordId,
          user_id: userId,
          flow_order: payment.flowOrder,
          amount: payment.amount,
          currency: payment.currency || "CLP",
          status: payment.status,
          paid_at: isPaid
            ? payment.paymentData?.date || new Date().toISOString()
            : null,
          raw_payload: payment,
        },
        { onConflict: "flow_invoice_id" }
      );
    }

    if (eventRow?.id) {
      await admin
        .from("flow_webhook_events")
        .update({ processed: true })
        .eq("id", eventRow.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Callback processing error";
    if (eventRow?.id) {
      await admin
        .from("flow_webhook_events")
        .update({ processed: false, error_message: msg })
        .eq("id", eventRow.id);
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

