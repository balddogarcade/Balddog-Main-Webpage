import { jsonResponse, type PagesContext } from "../../_lib/env";
import { FLOW_SUPPORTER_RETURN_URL, registerFlowCard } from "../../_lib/flow";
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
    const customer = await admin.maybeSingle<{ flow_customer_id: string }>(
      "flow_customers",
      `select=flow_customer_id&user_id=eq.${encodeURIComponent(user.id)}&limit=1`
    );

    if (!customer?.flow_customer_id) {
      return jsonResponse(
        { error: "No se encontró un cliente de Flow asociado a tu cuenta." },
        404
      );
    }

    const reg = await registerFlowCard(
      context.env,
      customer.flow_customer_id,
      `${FLOW_SUPPORTER_RETURN_URL}?mode=update_card`
    );

    await admin.update(
      "flow_customers",
      `user_id=eq.${encodeURIComponent(user.id)}`,
      {
        register_token: reg.token,
        updated_at: new Date().toISOString(),
      }
    );

    return jsonResponse({
      url: `${reg.url}?token=${encodeURIComponent(reg.token)}`,
      token: reg.token,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al actualizar tarjeta";
    return jsonResponse({ error: message }, 500);
  }
}
