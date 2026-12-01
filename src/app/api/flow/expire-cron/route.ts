import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Daily expiration endpoint (invoked by Cloudflare Cron Trigger or admin).
 * Deactivates `profiles.is_supporter` when `cancel_at_period_end = true`
 * and `period_end < now()`.
 */
export async function POST(req: NextRequest) {
  const cronSecret = process.env.FLOW_CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data: expiredSubs, error } = await admin
    .from("flow_subscriptions")
    .select("id, user_id")
    .eq("cancel_at_period_end", true)
    .eq("status", 1)
    .lt("period_end", nowIso);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  let expiredCount = 0;
  for (const sub of expiredSubs ?? []) {
    await admin
      .from("flow_subscriptions")
      .update({ status: 4, updated_at: nowIso })
      .eq("id", sub.id);

    await admin
      .from("profiles")
      .update({ is_supporter: false })
      .eq("id", sub.user_id);

    expiredCount += 1;
  }

  // Also expire prepaid Supporter passes past supporter_expires_at
  const { data: expiredPrepaid } = await admin
    .from("profiles")
    .update({ is_supporter: false })
    .eq("is_supporter", true)
    .not("supporter_expires_at", "is", null)
    .lt("supporter_expires_at", nowIso)
    .select("id");

  expiredCount += expiredPrepaid?.length ?? 0;

  return NextResponse.json({ ok: true, expiredCount });
}

