import { jsonResponse, type PagesContext } from "../../_lib/env";
import { FLOW_SUPPORTER_AMOUNT_CLP, createFlowPayment } from "../../_lib/flow";
import {
  SupabaseRestAdmin,
  getSupabaseUserFromRequest,
} from "../../_lib/supabase-rest";

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const user = await getSupabaseUserFromRequest(context.request, context.env);
    if (!user) {
      return jsonResponse({ error: "No autenticado." }, 401);
    }

    if (!user.email || !user.email_confirmed_at) {
      return jsonResponse(
        { error: "Necesitas un correo electrónico verificado para apoyar." },
        400
      );
    }

    const body = (await context.request.json().catch(() => ({}))) as {
      months?: unknown;
    };
    const rawMonths = Number(body.months ?? 1);
    const months = Number.isInteger(rawMonths)
      ? Math.min(24, Math.max(1, rawMonths))
      : 1;
    const amount = months * FLOW_SUPPORTER_AMOUNT_CLP;
    const commerceOrder = `BD-${user.id.slice(0, 8)}-${Date.now()}`;

    const payment = await createFlowPayment(context.env, {
      commerceOrder,
      subject: `Apoyo Supporter bald.dog (${months} ${months === 1 ? "mes" : "meses"})`,
      amount,
      email: user.email,
    });

    const admin = new SupabaseRestAdmin(context.env);
    await admin.insert("flow_invoices_transactions", {
      user_id: user.id,
      flow_order: payment.flowOrder,
      flow_token: payment.token,
      months,
      amount,
      currency: "CLP",
      status: 1,
      credited: false,
      raw_payload: payment,
    });

    return jsonResponse({
      url: `${payment.url}?token=${encodeURIComponent(payment.token)}`,
      token: payment.token,
      months,
      amount,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al iniciar el pago en Flow";
    return jsonResponse({ error: message }, 500);
  }
}
