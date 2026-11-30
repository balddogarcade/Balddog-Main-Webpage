import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cancelFlowSubscription } from "@/lib/flow";
import { sendSupporterCanceledEmail } from "@/lib/email";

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
    const { data: sub } = await admin
      .from("flow_subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .eq("status", 1)
      .eq("cancel_at_period_end", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!sub) {
      return NextResponse.json(
        { error: "No tienes una suscripción activa para cancelar." },
        { status: 404 }
      );
    }

    const updated = await cancelFlowSubscription(sub.flow_subscription_id, true);

    await admin
      .from("flow_subscriptions")
      .update({
        cancel_at_period_end: true,
        status: updated.status,
        period_end: updated.period_end ?? sub.period_end,
        raw_response: updated,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sub.id);

    const { data: profile } = await admin
      .from("profiles")
      .select("username")
      .eq("id", user.id)
      .single();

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
      void sendSupporterCanceledEmail(
        user.email,
        profile?.username || "Jugador",
        formattedEnd
      ).catch(() => {});
    }

    return NextResponse.json({
      ok: true,
      period_end: periodEndDate,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al cancelar suscripción";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

