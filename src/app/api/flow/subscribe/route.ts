import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  FLOW_SUPPORTER_AMOUNT_CLP,
  createFlowPayment,
} from "@/lib/flow";

export async function POST(req: NextRequest) {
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
        { error: "Necesitas un correo electrónico verificado para apoyar." },
        { status: 400 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as { months?: unknown };
    const rawMonths = Number(body.months ?? 1);
    const months = Number.isInteger(rawMonths)
      ? Math.min(24, Math.max(1, rawMonths))
      : 1;
    const amount = months * FLOW_SUPPORTER_AMOUNT_CLP;
    const commerceOrder = `BD-${user.id.slice(0, 8)}-${Date.now()}`;

    const payment = await createFlowPayment({
      commerceOrder,
      subject: `Apoyo Supporter bald.dog (${months} ${months === 1 ? "mes" : "meses"})`,
      amount,
      email: user.email,
    });

    const admin = createAdminClient();
    await admin.from("flow_invoices_transactions").insert({
      user_id: user.id,
      flow_order: payment.flowOrder,
      flow_token: payment.token,
      months,
      amount,
      currency: "CLP",
      status: 0,
      credited: false,
      raw_payload: payment,
    });

    return NextResponse.json({
      url: `${payment.url}?token=${encodeURIComponent(payment.token)}`,
      token: payment.token,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al iniciar el pago en Flow.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
