import { jsonResponse, type PagesContext } from "../../_lib/env";
import {
  sendSupporterPaymentFailedEmail,
  sendSupporterThankYouEmail,
} from "../../_lib/email";
import {
  computeIsSupporterActive,
  getFlowPaymentStatus,
  getFlowSubscription,
} from "../../_lib/flow";
import { creditSupporterPaymentFromToken } from "../../_lib/flow-sync";
import { SupabaseRestAdmin } from "../../_lib/supabase-rest";

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const admin = new SupabaseRestAdmin(context.env);
  let token = "";
  const rawBody: Record<string, string> = {};

  try {
    const contentType = context.request.headers.get("content-type") || "";
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await context.request.text();
      const params = new URLSearchParams(text);
      for (const [k, v] of params.entries()) rawBody[k] = v;
      token = params.get("token") || "";
    } else if (contentType.includes("multipart/form-data")) {
      const form = await context.request.formData();
      for (const [k, v] of form.entries()) rawBody[k] = String(v);
      token = String(form.get("token") ?? "");
    } else {
      const json = (await context.request.json().catch(() => ({}))) as Record<
        string,
        string
      >;
      Object.assign(rawBody, json);
      token = json.token || "";
    }
  } catch {
    // Ignore parse error, logged below
  }

  const eventRow = await admin.insert<{ id: string }>(
    "flow_webhook_events",
    {
      token: token || null,
      event_type: rawBody.subscriptionId ? "subscription" : "payment",
      raw_payload: rawBody,
      processed: false,
    },
    true
  );

  if (!token) {
    return jsonResponse({ error: "Missing token" }, 400);
  }

  try {
    if (!rawBody.subscriptionId) {
      await creditSupporterPaymentFromToken(context.env, admin, token);
      if (eventRow?.id) {
        await admin.update(
          "flow_webhook_events",
          `id=eq.${encodeURIComponent(eventRow.id)}`,
          { processed: true }
        );
      }
      return jsonResponse({ ok: true });
    }

    const payment = await getFlowPaymentStatus(context.env, token);
    const paymentStatusNum = Number(payment.status);
    const isPaid = paymentStatusNum === 2;
    const isRejected = paymentStatusNum === 3 || paymentStatusNum === 4;

    const subscriptionId = rawBody.subscriptionId || null;
    let userId: string | null = null;
    let subRecordId: string | null = null;
    let thankYouAlreadySent = false;

    if (subscriptionId) {
      const remoteSub = await getFlowSubscription(context.env, subscriptionId);
      const subRow = await admin.maybeSingle<{
        id: string;
        user_id: string;
        thank_you_email_sent: boolean | null;
      }>(
        "flow_subscriptions",
        `select=id,user_id,thank_you_email_sent&flow_subscription_id=eq.${encodeURIComponent(subscriptionId)}&limit=1`
      );

      if (subRow) {
        userId = subRow.user_id;
        subRecordId = subRow.id;
        thankYouAlreadySent = Boolean(subRow.thank_you_email_sent);

        await admin.update(
          "flow_subscriptions",
          `id=eq.${encodeURIComponent(subRow.id)}`,
          {
            status: Number(remoteSub.status),
            morose: Number(remoteSub.morose ?? 0),
            period_start: remoteSub.period_start,
            period_end: remoteSub.period_end,
            next_invoice_date: remoteSub.next_invoice_date,
            cancel_at_period_end: Boolean(remoteSub.cancel_at_period_end),
            raw_response: remoteSub,
            updated_at: new Date().toISOString(),
          }
        );

        const isActive = computeIsSupporterActive({
          status: Number(remoteSub.status),
          cancel_at_period_end: Boolean(remoteSub.cancel_at_period_end),
          period_end: remoteSub.period_end,
        });

        const profile = await admin.maybeSingle<{
          supporter_since: string | null;
          username: string | null;
        }>(
          "profiles",
          `select=supporter_since,username&id=eq.${encodeURIComponent(userId)}&limit=1`
        );

        await admin.update("profiles", `id=eq.${encodeURIComponent(userId)}`, {
          is_supporter: isActive,
          supporter_since:
            isActive && !profile?.supporter_since
              ? new Date().toISOString()
              : profile?.supporter_since ?? null,
        });

        const email = await admin.getUserEmailById(userId);
        if (email) {
          if (isPaid && isActive && !thankYouAlreadySent) {
            const emailRes = await sendSupporterThankYouEmail(
              context.env,
              email,
              profile?.username || "Jugador"
            );
            if (emailRes.ok) {
              await admin.update(
                "flow_subscriptions",
                `id=eq.${encodeURIComponent(subRow.id)}`,
                { thank_you_email_sent: true }
              );
            }
          } else if (isRejected) {
            await sendSupporterPaymentFailedEmail(
              context.env,
              email,
              profile?.username || "Jugador"
            );
          }
        }
      }
    }

    await admin.upsert(
      "flow_invoices_transactions",
      {
        subscription_id: subRecordId,
        user_id: userId,
        flow_order: payment.flowOrder,
        flow_token: token,
        amount: Number(payment.amount ?? 5000),
        currency: payment.currency || "CLP",
        status: paymentStatusNum,
        paid_at: isPaid ? payment.paymentData?.date || new Date().toISOString() : null,
        raw_payload: payment,
      },
      "flow_token"
    );

    if (eventRow?.id) {
      await admin.update(
        "flow_webhook_events",
        `id=eq.${encodeURIComponent(eventRow.id)}`,
        { processed: true }
      );
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Callback processing failed";
    if (eventRow?.id) {
      await admin.update(
        "flow_webhook_events",
        `id=eq.${encodeURIComponent(eventRow.id)}`,
        { error_message: message }
      );
    }
    return jsonResponse({ error: message }, 500);
  }
}
