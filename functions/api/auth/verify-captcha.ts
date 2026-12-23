import {
  jsonResponse,
  type PagesContext,
  type PagesEnv,
} from "../../_lib/env";

const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
  hostname?: string;
}

export async function onRequestPost(
  context: PagesContext<PagesEnv>
): Promise<Response> {
  const { request, env } = context;
  const secret = env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    return jsonResponse(
      { ok: true, skipped: true, reason: "TURNSTILE_SECRET_KEY not configured" },
      200
    );
  }

  let token = "";
  try {
    const body = (await request.json()) as { token?: string };
    token = (body.token ?? "").trim();
  } catch {
    return jsonResponse({ ok: false, error: "Invalid JSON body" }, 400);
  }

  if (!token) {
    return jsonResponse({ ok: false, error: "Missing captcha token" }, 400);
  }

  const remoteIp = request.headers.get("CF-Connecting-IP") || "";
  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) form.set("remoteip", remoteIp);

  try {
    const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      body: form,
    });
    if (!verifyRes.ok) {
      return jsonResponse(
        { ok: false, error: `Turnstile service error (${verifyRes.status})` },
        502
      );
    }

    const result = (await verifyRes.json()) as TurnstileVerifyResponse;
    if (!result.success) {
      return jsonResponse(
        {
          ok: false,
          error: "Captcha verification failed",
          codes: result["error-codes"] ?? [],
        },
        403
      );
    }

    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse(
      { ok: false, error: "Failed to reach Turnstile verification service" },
      502
    );
  }
}
