import { redirectResponse, type PagesContext } from "../../_lib/env";
import {
  FLOW_SUPPORTER_PLAN_ID,
  computeIsSupporterActive,
  createFlowSubscription,
  getFlowRegisterStatus,
} from "../../_lib/flow";
import { activateSubscriptionFromFlowResponse } from "../../_lib/flow-sync";
import { SupabaseRestAdmin } from "../../_lib/supabase-rest";

async function handleReturn(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  let token = url.searchParams.get("token") || "";
  if (!token && context.request.method === "POST") {
    const form = await context.request.formData().catch(() => null);
    token = form ? String(form.get("token") ?? "") : "";
  }
  const mode = url.searchParams.get("mode");

  if (!token) {
    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=error", url.origin).toString()
    );
  }

  try {
    const admin = new SupabaseRestAdmin(context.env);
    const statusRes = await getFlowRegisterStatus(context.env, token);

    const customer = await admin.maybeSingle<{
      user_id: string;
      flow_customer_id: string;
    }>(
      "flow_customers",
      `select=user_id,flow_customer_id&flow_customer_id=eq.${encodeURIComponent(statusRes.customerId)}&limit=1`
    );

    if (!customer) {
      return redirectResponse(
        new URL("/profile?tab=supporter&flow_status=error", url.origin).toString()
      );
    }

    const isEnrolled = Number(statusRes.status) === 1;
    await admin.update(
      "flow_customers",
      `user_id=eq.${encodeURIComponent(customer.user_id)}`,
      {
        pay_mode: isEnrolled ? "automatic" : "manual",
        credit_card_type: statusRes.creditCardType,
        last4_card_digits: statusRes.last4CardDigits,
        raw_response: statusRes,
        updated_at: new Date().toISOString(),
      }
    );

    if (!isEnrolled) {
      return redirectResponse(
        new URL("/profile?tab=supporter&flow_status=cancelled", url.origin).toString()
      );
    }

    if (mode === "update_card") {
      return redirectResponse(
        new URL("/profile?tab=supporter&flow_status=card_updated", url.origin).toString()
      );
    }

    const existingSubs = await admin.select<{
      id: string;
      status: number;
      cancel_at_period_end: boolean | null;
      period_end: string | null;
    }>(
      "flow_subscriptions",
      `select=id,status,cancel_at_period_end,period_end&user_id=eq.${encodeURIComponent(customer.user_id)}&order=created_at.desc&limit=3`
    );

    const hasActive = existingSubs.some((s) =>
      computeIsSupporterActive({
        status: s.status,
        cancel_at_period_end: Boolean(s.cancel_at_period_end),
        period_end: s.period_end,
      })
    );

    if (!hasActive) {
      const sub = await createFlowSubscription(
        context.env,
        customer.flow_customer_id,
        FLOW_SUPPORTER_PLAN_ID
      );
      await activateSubscriptionFromFlowResponse(
        context.env,
        admin,
        customer.user_id,
        sub
      );
    }

    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=pending", url.origin).toString()
    );
  } catch {
    return redirectResponse(
      new URL("/profile?tab=supporter&flow_status=error", url.origin).toString()
    );
  }
}

export async function onRequestGet(context: PagesContext): Promise<Response> {
  return handleReturn(context);
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  return handleReturn(context);
}
