import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth-utils";
import { recordNonFatal } from "@/lib/diagnostics";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
]);

function redirectAndClearNext(targetUrl: string): NextResponse {
  const res = NextResponse.redirect(targetUrl);
  res.cookies.delete("bd_auth_next");
  return res;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type") as EmailOtpType | null;

  const cookieStore = await cookies();
  const cookieNext = cookieStore.get("bd_auth_next")?.value;
  const rawNext = searchParams.get("next") ?? (cookieNext ? decodeURIComponent(cookieNext) : null);
  const nextPath = sanitizeRedirectPath(rawNext);

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        recordNonFatal(error, { area: "auth_callback", action: "exchange_code" });
        return redirectAndClearNext(`${origin}/?auth_error=oauth_failed`);
      }
      return redirectAndClearNext(`${origin}${nextPath}`);
    }

    if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
      const { error } = await supabase.auth.verifyOtp({
        type: typeParam,
        token_hash: tokenHash,
      });
      if (error) {
        recordNonFatal(error, { area: "auth_callback", action: "verify_otp" });
        return redirectAndClearNext(`${origin}/?auth_error=otp_failed`);
      }
      if (typeParam === "recovery") {
        return redirectAndClearNext(`${origin}/profile?reset=1`);
      }
      return redirectAndClearNext(`${origin}${nextPath}`);
    }

    return redirectAndClearNext(`${origin}/?auth_error=missing_code`);
  } catch (err) {
    recordNonFatal(err, { area: "auth_callback", action: "unexpected" });
    return redirectAndClearNext(`${origin}/?auth_error=callback_error`);
  }
}
