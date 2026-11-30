import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { FLOW_SUPPORTER_RETURN_URL, registerFlowCard } from "@/lib/flow";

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
    const { data: customer } = await admin
      .from("flow_customers")
      .select("flow_customer_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!customer?.flow_customer_id) {
      return NextResponse.json(
        { error: "No se encontró un cliente de Flow asociado a tu cuenta." },
        { status: 404 }
      );
    }

    const reg = await registerFlowCard(
      customer.flow_customer_id,
      `${FLOW_SUPPORTER_RETURN_URL}?mode=update_card`
    );

    await admin
      .from("flow_customers")
      .update({
        register_token: reg.token,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", user.id);

    return NextResponse.json({
      url: `${reg.url}?token=${encodeURIComponent(reg.token)}`,
      token: reg.token,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al actualizar tarjeta";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

