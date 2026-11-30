import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { unregisterFlowCard } from "@/lib/flow";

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

    const admin = createAdminClient();

    const { data: activeSub } = await admin
      .from("flow_subscriptions")
      .select("id")
      .eq("user_id", user.id)
      .eq("status", 1)
      .eq("cancel_at_period_end", false)
      .limit(1)
      .maybeSingle();

    if (activeSub) {
      return NextResponse.json(
        {
          error:
            "Debes cancelar la renovación automática antes de desenrolar tu tarjeta.",
        },
        { status: 409 }
      );
    }

    const { data: customer } = await admin
      .from("flow_customers")
      .select("flow_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!customer?.flow_customer_id) {
      return NextResponse.json(
        { error: "No tienes una tarjeta enrolada." },
        { status: 404 }
      );
    }

    const remote = await unregisterFlowCard(customer.flow_customer_id);

    await admin
      .from("flow_customers")
      .update({
        pay_mode: remote.pay_mode || "manual",
        credit_card_type: null,
        last4_card_digits: null,
        register_token: null,
        raw_response: remote,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al desenrolar la tarjeta.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
