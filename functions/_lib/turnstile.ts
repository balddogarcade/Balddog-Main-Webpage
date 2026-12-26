export const TURNSTILE_VERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface TurnstileVerifyResponse {
  success: boolean;
  "error-codes"?: string[];
}

export type TurnstileVerifyResult =
  | { ok: true }
  | { ok: false; status: number; error: string };

/**
 * Verifies a Cloudflare Turnstile token server-side via the siteverify API.
 */
export async function verifyTurnstile(
  token: string,
  secret: string,
  remoteIp: string
): Promise<TurnstileVerifyResult> {
  if (!token) {
    return { ok: false, status: 400, error: "missing_captcha_token" };
  }

  const form = new URLSearchParams();
  form.set("secret", secret);
  form.set("response", token);
  if (remoteIp) form.set("remoteip", remoteIp);

  const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
    method: "POST",
    body: form,
  });

  if (!verifyRes.ok) {
    return {
      ok: false,
      status: 502,
      error: "captcha_service_error",
    };
  }

  const result = (await verifyRes.json()) as TurnstileVerifyResponse;
  if (!result.success) {
    return {
      ok: false,
      status: 403,
      error: "captcha_failed",
    };
  }

  return { ok: true };
}
