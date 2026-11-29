import type { EmailOtpType } from "@supabase/supabase-js";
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

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const typeParam = searchParams.get("type") as EmailOtpType | null;
  const nextPath = sanitizeRedirectPath(searchParams.get("next"));

  try {
    const supabase = await createSupabaseServerClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        recordNonFatal(error, { area: "auth_callback", action: "exchange_code" });
        return NextResponse.redirect(`${origin}/?auth_error=oauth_failed`);
      }
      return NextResponse.redirect(`${origin}${nextPath}`);
    }

    if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
      const { error } = await supabase.auth.verifyOtp({
        type: typeParam,
        token_hash: tokenHash,
      });
      if (error) {
        recordNonFatal(error, { area: "auth_callback", action: "verify_otp" });
        return NextResponse.redirect(`${origin}/?auth_error=otp_failed`);
      }
      if (typeParam === "recovery") {
        return NextResponse.redirect(`${origin}/profile?reset=1`);
      }
      return NextResponse.redirect(`${origin}${nextPath}`);
    }

    return NextResponse.redirect(`${origin}/?auth_error=missing_code`);
  } catch (err) {
    recordNonFatal(err, { area: "auth_callback", action: "unexpected" });
    return NextResponse.redirect(`${origin}/?auth_error=callback_error`);
  }
}
