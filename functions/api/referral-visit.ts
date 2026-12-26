import { jsonResponse, type PagesContext } from "../_lib/env";
import { getSupabasePublicConfig } from "../_lib/og-meta";
import {
  deriveServerVisitorHash,
  isValidReferrerUsername,
  sanitizeReferralPath,
} from "../_lib/referral-hash";

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let body: { referrer?: unknown; targetPath?: unknown };
  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  if (!isValidReferrerUsername(body.referrer)) {
    return jsonResponse({ ok: false, error: "Invalid referrer" }, 400);
  }

  const referrer = String(body.referrer).trim().toLowerCase();
  const targetPath = sanitizeReferralPath(body.targetPath);

  const config = getSupabasePublicConfig(context.env);
  const serviceKey = context.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !serviceKey) {
    return jsonResponse({ ok: true, skipped: true }, 200);
  }

  const ip =
    context.request.headers.get("CF-Connecting-IP") ||
    context.request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "0.0.0.0";
  const ua = context.request.headers.get("User-Agent") || "unknown";
  const utcDay = new Date().toISOString().slice(0, 10);
  const salt = serviceKey.slice(0, 16);

  const visitorHash = await deriveServerVisitorHash(ip, ua, utcDay, salt);

  try {
    const rpcRes = await fetch(`${config.supabaseUrl}/rest/v1/rpc/record_referral_visit`, {
      method: "POST",
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        p_referrer_username: referrer,
        p_visitor_hash: visitorHash,
        p_target_path: targetPath,
      }),
    });

    if (!rpcRes.ok) {
      return jsonResponse({ ok: false, recorded: false }, 502);
    }

    const result = await rpcRes.json();
    return jsonResponse(result, 200);
  } catch {
    return jsonResponse({ ok: false, recorded: false }, 502);
  }
}
