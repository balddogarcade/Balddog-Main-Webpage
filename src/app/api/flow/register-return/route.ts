import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  FLOW_SUPPORTER_PLAN_ID,
  computeIsSupporterActive,
  createFlowSubscription,
  getFlowRegisterStatus,
} from "@/lib/flow";

async function handleReturn(req: NextRequest) {
  const token =
    req.nextUrl.searchParams.get("token") ||
    (req.method === "POST"
      ? String((await req.formData()).get("token") ?? "")
      : "");
  const mode = req.nextUrl.searchParams.get("mode");

  if (!token) {
    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=error", req.url)
    );
  }

  try {
    const admin = createAdminClient();
    const statusRes = await getFlowRegisterStatus(token);

    const { data: customer } = await admin
      .from("flow_customers")
      .select("user_id, flow_customer_id")
      .eq("flow_customer_id", statusRes.customerId)
      .maybeSingle();

    if (!customer) {
      return NextResponse.redirect(
        new URL("/profile?tab=supporter&flow_status=error", req.url)
      );
    }

    const isEnrolled = Number(statusRes.status) === 1;
    await admin
      .from("flow_customers")
      .update({
        pay_mode: isEnrolled ? "automatic" : "manual",
        credit_card_type: statusRes.creditCardType,
        last4_card_digits: statusRes.last4CardDigits,
        raw_response: statusRes,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", customer.user_id);

    if (!isEnrolled) {
      return NextResponse.redirect(
        new URL("/profile?tab=supporter&flow_status=cancelled", req.url)
      );
    }

    if (mode === "update_card") {
      return NextResponse.redirect(
        new URL("/profile?tab=supporter&flow_status=card_updated", req.url)
      );
    }

    // Check if user already has an active subscription
    const { data: existingSubs } = await admin
      .from("flow_subscriptions")
      .select("id, status, cancel_at_period_end, period_end")
      .eq("user_id", customer.user_id)
      .order("created_at", { ascending: false })
      .limit(3);

    const hasActive = (existingSubs ?? []).some((s) =>
      computeIsSupporterActive({
        status: s.status,
        cancel_at_period_end: Boolean(s.cancel_at_period_end),
        period_end: s.period_end,
      })
    );

    if (!hasActive) {
      const sub = await createFlowSubscription(
        customer.flow_customer_id,
        FLOW_SUPPORTER_PLAN_ID
      );
      await admin.from("flow_subscriptions").insert({
        user_id: customer.user_id,
        flow_subscription_id: sub.subscriptionId,
        flow_plan_id: sub.planId,
        flow_customer_id: sub.customerId,
        status: sub.status,
        morose: sub.morose ?? 0,
        period_start: sub.period_start,
        period_end: sub.period_end,
        next_invoice_date: sub.next_invoice_date,
        cancel_at_period_end: Boolean(sub.cancel_at_period_end),
        raw_response: sub,
      });
    }

    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=pending", req.url)
    );
  } catch {
    return NextResponse.redirect(
      new URL("/profile?tab=supporter&flow_status=error", req.url)
    );
  }
}

export async function GET(req: NextRequest) {
  return handleReturn(req);
}

export async function POST(req: NextRequest) {
  return handleReturn(req);
}

