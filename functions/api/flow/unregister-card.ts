import { jsonResponse, type PagesContext } from "../../_lib/env";
import { unregisterFlowCard } from "../../_lib/flow";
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

    const admin = new SupabaseRestAdmin(context.env);

    const activeSub = await admin.maybeSingle<{ id: string }>(
      "flow_subscriptions",
      `select=id&user_id=eq.${encodeURIComponent(user.id)}&status=eq.1&cancel_at_period_end=eq.false&limit=1`
    );

    if (activeSub) {
      return jsonResponse(
        {
          error:
            "Debes cancelar la renovación automática antes de eliminar tu tarjeta.",
        },
        409
      );
    }

    const customer = await admin.maybeSingle<{ flow_customer_id: string }>(
      "flow_customers",
      `select=flow_customer_id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
    );

    if (!customer?.flow_customer_id) {
      return jsonResponse(
        { error: "No tienes una tarjeta enrolada." },
        404
      );
    }

    const remote = await unregisterFlowCard(context.env, customer.flow_customer_id);

    await admin.update(
      "flow_customers",
      `user_id=eq.${encodeURIComponent(user.id)}`,
      {
        pay_mode: remote.pay_mode || "manual",
        credit_card_type: null,
        last4_card_digits: null,
        register_token: null,
        raw_response: remote,
        updated_at: new Date().toISOString(),
      }
    );

    return jsonResponse({ ok: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al eliminar la tarjeta.";
    return jsonResponse({ error: message }, 500);
  }
}
