import { jsonResponse, type PagesContext } from "../../_lib/env";
import { sendSupporterCanceledEmail } from "../../_lib/email";
import { cancelFlowSubscription } from "../../_lib/flow";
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
    const sub = await admin.maybeSingle<{
      id: string;
      flow_subscription_id: string;
      period_end: string | null;
    }>(
      "flow_subscriptions",
      `select=id,flow_subscription_id,period_end&user_id=eq.${encodeURIComponent(user.id)}&status=eq.1&cancel_at_period_end=eq.false&order=created_at.desc&limit=1`
    );

    if (!sub) {
      return jsonResponse(
        { error: "No tienes una suscripción activa para cancelar." },
        404
      );
    }

    const updated = await cancelFlowSubscription(
      context.env,
      sub.flow_subscription_id,
      true
    );

    await admin.update(
      "flow_subscriptions",
      `id=eq.${encodeURIComponent(sub.id)}`,
      {
        cancel_at_period_end: true,
        status: updated.status,
        period_end: updated.period_end ?? sub.period_end,
        raw_response: updated,
        updated_at: new Date().toISOString(),
      }
    );

    const profile = await admin.maybeSingle<{ username: string | null }>(
      "profiles",
      `select=username&id=eq.${encodeURIComponent(user.id)}&limit=1`
    );

    const periodEndDate = updated.period_end ?? sub.period_end;
    const formattedEnd = periodEndDate
      ? new Intl.DateTimeFormat("es-CL", {
          timeZone: "America/Santiago",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(new Date(periodEndDate))
      : "el fin del período actual";

    if (user.email) {
      await sendSupporterCanceledEmail(
        context.env,
        user.email,
        profile?.username || "Jugador",
        formattedEnd
      ).catch(() => {});
    }

    return jsonResponse({
      ok: true,
      period_end: periodEndDate,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error al cancelar suscripción";
    return jsonResponse({ error: message }, 500);
  }
}
