"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { Loader2 } from "lucide-react";
import { sanitizeRedirectPath } from "@/lib/auth-utils";
import { recordNonFatal } from "@/lib/diagnostics";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { detectBrowserLocale } from "@/i18n/config";
import { extractLocaleFromPath, localizePath } from "@/i18n/routing";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "email",
  "recovery",
  "invite",
  "magiclink",
  "email_change",
]);

function readNextCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)bd_auth_next=([^;]+)/);
  if (!match?.[1]) return null;
  document.cookie = "bd_auth_next=; Path=/; Max-Age=0; SameSite=Lax";
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return null;
  }
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [label, setLabel] = React.useState("bald.dog ARCADE...");

  React.useEffect(() => {
    let active = true;

    async function handleCallback() {
      const savedLocale = detectBrowserLocale();
      setLabel(
        savedLocale === "en"
          ? "Authenticating session on bald.dog ARCADE..."
          : "Autenticando sesión en bald.dog ARCADE...",
      );
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const typeParam = params.get("type") as EmailOtpType | null;
      const rawNext = params.get("next") ?? readNextCookie();
      const sanitizedNext = sanitizeRedirectPath(rawNext);
      const nextLocale = extractLocaleFromPath(sanitizedNext) ?? savedLocale;
      const nextPath = localizePath(sanitizedNext, nextLocale);

      try {
        const supabase = getSupabaseBrowserClient();

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            recordNonFatal(error, { area: "auth_callback", action: "exchange_code" });
            if (active) router.replace(localizePath("/?auth_error=oauth_failed", savedLocale));
            return;
          }
          if (active) router.replace(nextPath);
          return;
        }

        if (tokenHash && typeParam && ALLOWED_OTP_TYPES.has(typeParam)) {
          const { error } = await supabase.auth.verifyOtp({
            type: typeParam,
            token_hash: tokenHash,
          });
          if (error) {
            recordNonFatal(error, { area: "auth_callback", action: "verify_otp" });
            if (active) router.replace(localizePath("/?auth_error=otp_failed", savedLocale));
            return;
          }
          if (typeParam === "recovery") {
            if (active) router.replace(localizePath("/profile?reset=1", savedLocale));
            return;
          }
          if (active) router.replace(nextPath);
          return;
        }

        // Si ya hay hash/sesión procesada automáticamente por detectSessionInUrl
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          if (active) router.replace(nextPath);
          return;
        }

        if (active) router.replace(localizePath("/?auth_error=missing_code", savedLocale));
      } catch (err) {
        recordNonFatal(err, { area: "auth_callback", action: "unexpected" });
        if (active) router.replace(localizePath("/?auth_error=callback_error", savedLocale));
      }
    }

    void handleCallback();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-obsidian text-pure-white px-4">
      <div className="flex items-center gap-3 border border-charcoal bg-carbon px-6 py-4 font-mono text-xs text-silver-gray">
        <Loader2 className="h-4 w-4 animate-spin text-arcade-magenta" />
        <span>{label}</span>
      </div>
    </div>
  );
}
