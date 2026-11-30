import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  FLOW_SUPPORTER_PLAN_ID,
  FLOW_SUPPORTER_RETURN_URL,
  computeIsSupporterActive,
  createFlowCustomer,
  createFlowSubscription,
  ensureSupporterPlan,
  getFlowCustomer,
  registerFlowCard,
} from "@/lib/flow";

export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }

    if (!user.email || !user.email_confirmed_at) {
      return NextResponse.json(
        { error: "Necesitas un correo electrónico verificado para suscribirte." },
        { status: 400 }
      );
    }

    const admin = createAdminClient();

    // Prevent duplicate active/pending/unexpired subscriptions
    const { data: existingSubs } = await admin
      .from("flow_subscriptions")
      .select("id, status, cancel_at_period_end, period_end")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    const hasActiveOrPending = (existingSubs ?? []).some((sub) =>
      computeIsSupporterActive({
        status: sub.status,
        cancel_at_period_end: Boolean(sub.cancel_at_period_end),
        period_end: sub.period_end,
      })
    );

    if (hasActiveOrPending) {
      return NextResponse.json(
        {
          error:
            "Ya tienes una suscripción activa o un período vigente. Espera a que finalice tu período actual.",
        },
        { status: 409 }
      );
    }

    await ensureSupporterPlan();

    const { data: profile } = await admin
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .single();

    const { data: existingCustomer } = await admin
      .from("flow_customers")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    let flowCustomerId = existingCustomer?.flow_customer_id;
    let isAutomatic = false;

    if (flowCustomerId) {
      try {
        const remoteCustomer = await getFlowCustomer(flowCustomerId);
        isAutomatic = remoteCustomer.pay_mode === "automatic";
        await admin
          .from("flow_customers")
          .update({
            pay_mode: remoteCustomer.pay_mode,
            credit_card_type: remoteCustomer.creditCardType,
            last4_card_digits: remoteCustomer.last4CardDigits,
            raw_response: remoteCustomer,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id);
      } catch {
        isAutomatic = false;
      }
    } else {
      const created = await createFlowCustomer({
        name: profile?.username || user.email.split("@")[0] || "Supporter",
        email: user.email,
        externalId: user.id,
      });
      flowCustomerId = created.customerId;
      await admin.from("flow_customers").insert({
        user_id: user.id,
        flow_customer_id: created.customerId,
        email: created.email,
        pay_mode: created.pay_mode || "manual",
        raw_response: created,
      });
    }

    // If customer already has automatic card enrolled, subscribe directly
    if (isAutomatic && flowCustomerId) {
      const sub = await createFlowSubscription(flowCustomerId, FLOW_SUPPORTER_PLAN_ID);
      await admin.from("flow_subscriptions").insert({
        user_id: user.id,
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

      return NextResponse.json({
        subscribed: true,
        redirectUrl: "/profile?tab=supporter&flow_status=pending",
      });
    }

    // Otherwise redirect to Flow card enrollment
    const reg = await registerFlowCard(flowCustomerId!, FLOW_SUPPORTER_RETURN_URL);
    await admin
      .from("flow_customers")
      .update({
        register_token: reg.token,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    return NextResponse.json({
      subscribed: false,
      url: `${reg.url}?token=${encodeURIComponent(reg.token)}`,
      token: reg.token,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al iniciar suscripción";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

