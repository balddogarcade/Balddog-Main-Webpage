import { jsonResponse, type PagesContext } from "../../_lib/env";
import { sendWelcomeEmail } from "../../_lib/email";
import {
  SupabaseRestAdmin,
  getSupabaseUserFromRequest,
} from "../../_lib/supabase-rest";

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const user = await getSupabaseUserFromRequest(context.request, context.env);
    if (!user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }
    if (!user.email) {
      return jsonResponse({ error: "User has no email" }, 400);
    }

    const admin = new SupabaseRestAdmin(context.env);
    const profile = await admin.maybeSingle<{
      username: string | null;
      welcome_email_sent: boolean | null;
    }>(
      "profiles",
      `select=username,welcome_email_sent&id=eq.${encodeURIComponent(user.id)}&limit=1`
    );

    if (profile?.welcome_email_sent) {
      return jsonResponse({ ok: true, alreadySent: true });
    }

    const result = await sendWelcomeEmail(
      context.env,
      user.email,
      profile?.username || "Jugador"
    );
    if (!result.ok) {
      return jsonResponse(
        { error: result.error || "Failed to send welcome email" },
        502
      );
    }

    await admin.update("profiles", `id=eq.${encodeURIComponent(user.id)}`, {
      welcome_email_sent: true,
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : "Unexpected error" },
      500
    );
  }
}
