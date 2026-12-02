import { jsonResponse, type PagesContext } from "../../_lib/env";
import { SupabaseRestAdmin } from "../../_lib/supabase-rest";

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const cronSecret = context.env.FLOW_CRON_SECRET;
  const authHeader = context.request.headers.get("authorization");
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const admin = new SupabaseRestAdmin(context.env);
  const nowIso = new Date().toISOString();

  const expiredSubs = await admin.select<{ id: string; user_id: string }>(
    "flow_subscriptions",
    `select=id,user_id&cancel_at_period_end=eq.true&status=eq.1&period_end=lt.${encodeURIComponent(nowIso)}`
  );

  let expiredCount = 0;
  for (const sub of expiredSubs) {
    await admin.update(
      "flow_subscriptions",
      `id=eq.${encodeURIComponent(sub.id)}`,
      { status: 4, updated_at: nowIso }
    );
    await admin.update(
      "profiles",
      `id=eq.${encodeURIComponent(sub.user_id)}`,
      { is_supporter: false }
    );
    expiredCount += 1;
  }

  const expiredPrepaid = await admin.update<{ id: string }>(
    "profiles",
    `is_supporter=eq.true&supporter_expires_at=not.is.null&supporter_expires_at=lt.${encodeURIComponent(nowIso)}&select=id`,
    { is_supporter: false },
    true
  );

  expiredCount += expiredPrepaid.length;

  return jsonResponse({ ok: true, expiredCount });
}
