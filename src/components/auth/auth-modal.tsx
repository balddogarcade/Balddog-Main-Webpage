"use client";

import * as React from "react";
import { Loader2, MailCheck, Wallet, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { isValidUsername } from "@/lib/auth-utils";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { trackAuth } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { measureAsync } from "@/lib/performance";
import { useTranslation } from "@/components/i18n/locale-context";
import { localizePath } from "@/i18n/routing";
import {
  isTurnstileEnabled,
  TurnstileWidget,
} from "@/components/auth/turnstile-widget";

export function AuthModal() {
  const { locale, t } = useTranslation();
  const {
    isAuthModalOpen,
    authModalMode,
    setAuthModalMode,
    closeAuthModal,
  } = useAuth();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [username, setUsername] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [infoMsg, setInfoMsg] = React.useState<string | null>(null);
  const [pendingConfirmEmail, setPendingConfirmEmail] = React.useState<string | null>(null);
  const [captchaToken, setCaptchaToken] = React.useState<string | null>(null);
  const [captchaResetSignal, setCaptchaResetSignal] = React.useState(0);

  const resetCaptcha = React.useCallback(() => {
    setCaptchaToken(null);
    setCaptchaResetSignal((n) => n + 1);
  }, []);

  const verifyCaptchaIfEnabled = React.useCallback(async (): Promise<boolean> => {
    if (!isTurnstileEnabled) return true;
    if (!captchaToken) {
      setErrorMsg(t.auth.errorCaptchaRequired);
      return false;
    }
    const res = await fetch("/api/auth/verify-captcha", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token: captchaToken }),
    });
    if (!res.ok) {
      setErrorMsg(t.auth.errorCaptchaFailed);
      resetCaptcha();
      return false;
    }
    return true;
  }, [captchaToken, resetCaptcha, t.auth.errorCaptchaFailed, t.auth.errorCaptchaRequired]);

  const switchMode = React.useCallback(
    (nextMode: "login" | "register" | "recovery") => {
      setErrorMsg(null);
      setInfoMsg(null);
      setPendingConfirmEmail(null);
      resetCaptcha();
      setAuthModalMode(nextMode);
    },
    [resetCaptcha, setAuthModalMode]
  );

  const handleClose = React.useCallback(() => {
    setErrorMsg(null);
    setInfoMsg(null);
    setPendingConfirmEmail(null);
    resetCaptcha();
    closeAuthModal();
  }, [closeAuthModal, resetCaptcha]);

  if (!isAuthModalOpen) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const next = `${window.location.pathname}${window.location.search}`;
      document.cookie = `bd_auth_next=${encodeURIComponent(next)}; path=/; max-age=300; SameSite=Lax`;
      const redirectTo = `${window.location.origin}/auth/callback/`;
      addBreadcrumb("auth", "google_oauth_start");
      const { error } = await measureAsync("auth_google_oauth", () =>
        supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        })
      );
      if (error) throw error;
      trackAuth("login", "google");
    } catch (err) {
      recordNonFatal(err, { area: "auth_modal", action: "google_oauth" });
      setErrorMsg(err instanceof Error ? err.message : t.auth.errorGoogle);
      setSubmitting(false);
    }
  };

  const handleWalletLogin = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const ethWindow = window as unknown as { ethereum?: unknown };
      if (!ethWindow.ethereum) {
        throw new Error(
          locale === "en"
            ? "No EVM wallet extension detected (MetaMask, Rabby, Coinbase Wallet...)."
            : "No se detectó una billetera EVM en tu navegador (MetaMask, Rabby, Coinbase Wallet...)."
        );
      }
      addBreadcrumb("auth", "web3_siwe_start");
      const { error } = await measureAsync("auth_web3_siwe", () =>
        supabase.auth.signInWithWeb3({
          chain: "ethereum",
          statement:
            locale === "en"
              ? "Sign in to bald.dog ARCADE with your Ethereum wallet."
              : "Inicia sesión en bald.dog ARCADE con tu billetera Ethereum.",
        })
      );
      if (error) throw error;
      trackAuth("login", "web3");
      closeAuthModal();
    } catch (err) {
      recordNonFatal(err, { area: "auth_modal", action: "web3_siwe" });
      setErrorMsg(
        err instanceof Error
          ? err.message
          : locale === "en"
            ? "Could not sign in with wallet."
            : "No se pudo iniciar sesión con la billetera."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg(t.auth.errorInvalidEmail);
      return;
    }

    setSubmitting(true);
    try {
      const captchaOk = await verifyCaptchaIfEnabled();
      if (!captchaOk) {
        setSubmitting(false);
        return;
      }

      const supabase = getSupabaseBrowserClient();

      if (authModalMode === "recovery") {
        const localizedProfile = localizePath("/profile", locale);
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(localizedProfile)}`;
        const { error } = await measureAsync("auth_password_reset", () =>
          supabase.auth.resetPasswordForEmail(trimmedEmail, { redirectTo })
        );
        if (error) throw error;
        trackAuth("password_reset", "email");
        setInfoMsg(t.auth.recoverySent);
        setSubmitting(false);
        return;
      }

      if (authModalMode === "register") {
        const cleanUser = username.trim();
        if (!isValidUsername(cleanUser)) {
          setErrorMsg(t.auth.errorInvalidUsername);
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg(t.auth.errorPasswordMin);
          setSubmitting(false);
          return;
        }

        const { data, error } = await measureAsync("auth_email_signup", () =>
          supabase.auth.signUp({
            email: trimmedEmail,
            password,
            options: {
              data: { username: cleanUser },
              emailRedirectTo: `${window.location.origin}/auth/callback`,
            },
          })
        );
        if (error) throw error;
        trackAuth("sign_up", "email");

        if (!data.session) {
          setPendingConfirmEmail(trimmedEmail);
          setSubmitting(false);
          return;
        }

        closeAuthModal();
        return;
      }

      // Login con Email
      const { error } = await measureAsync("auth_email_login", () =>
        supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        })
      );
      if (error) throw error;
      trackAuth("login", "email");
      closeAuthModal();
    } catch (err) {
      recordNonFatal(err, { area: "auth_modal", action: authModalMode });
      setErrorMsg(err instanceof Error ? err.message : t.auth.errorAuthGeneric);
      resetCaptcha();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!pendingConfirmEmail) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingConfirmEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) throw error;
      setInfoMsg(t.auth.confirmationResent);
    } catch (err) {
      recordNonFatal(err, { area: "auth_modal", action: "resend_signup" });
      setErrorMsg(err instanceof Error ? err.message : t.auth.errorResendGeneric);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-pure-black/85 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.auth.dialogAriaLabel}
    >
      <div className="w-full max-w-md bg-carbon border border-charcoal rounded-none p-6 space-y-5 relative">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-muted-gray hover:text-pure-white p-1"
          aria-label={t.common.close}
        >
          <X className="h-4 w-4" />
        </button>

        {pendingConfirmEmail ? (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto h-12 w-12 bg-obsidian border border-steel flex items-center justify-center">
              <MailCheck className="h-6 w-6 text-arcade-magenta" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-bold text-pure-white uppercase">
                {t.auth.checkEmailTitle}
              </h2>
              <p className="text-xs font-mono text-silver-gray leading-relaxed">
                {t.auth.checkEmailBodyPrefix}{" "}
                <span className="text-pure-white font-bold">{pendingConfirmEmail}</span>
                {t.auth.checkEmailBodySuffix}
              </p>
            </div>
            {infoMsg && (
              <p className="text-xs font-mono text-emerald-400">{infoMsg}</p>
            )}
            {errorMsg && (
              <p className="text-xs font-mono text-arcade-magenta">{errorMsg}</p>
            )}
            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handleResendConfirmation}
                className="w-full bg-obsidian border border-charcoal hover:border-steel px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider text-pure-white transition-colors"
              >
                {t.auth.resendEmail}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full bg-pure-white text-pure-black px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider hover:bg-silver-gray transition-colors"
              >
                {t.auth.understood}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1 pr-6">
              <p className="text-[11px] font-mono uppercase tracking-widest text-arcade-magenta">
                {t.common.brandName}
              </p>
              <h2 className="font-display text-xl font-bold text-pure-white uppercase">
                {authModalMode === "login"
                  ? t.auth.titleLogin
                  : authModalMode === "register"
                    ? t.auth.titleRegister
                    : t.auth.titleRecovery}
              </h2>
              <p className="text-xs font-mono text-muted-gray">
                {t.auth.subtitle}
              </p>
            </div>

            {authModalMode !== "recovery" && (
              <>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleGoogleLogin}
                  className="w-full inline-flex items-center justify-center gap-2.5 bg-pure-white text-pure-black hover:bg-silver-gray px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <svg
                        viewBox="0 0 24 24"
                        className="h-[18px] w-[18px] shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          fill="#4285F4"
                          d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                        />
                      </svg>
                      <span>{t.auth.continueWithGoogle}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleWalletLogin}
                  className="w-full inline-flex items-center justify-center gap-2.5 bg-obsidian border border-arcade-amber/60 hover:bg-graphite text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Wallet className="h-4 w-4 text-arcade-amber shrink-0" />
                      <span>
                        {locale === "en"
                          ? "Continue with Wallet (SIWE)"
                          : "Continuar con Billetera (SIWE)"}
                      </span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-3 text-[11px] font-mono text-muted-gray">
                  <div className="h-px flex-1 bg-charcoal" />
                  <span>{t.auth.orWithEmail}</span>
                  <div className="h-px flex-1 bg-charcoal" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {authModalMode === "register" && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono uppercase text-silver-gray">
                    {t.auth.usernameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={t.auth.usernamePlaceholder}
                    className="w-full bg-obsidian border border-charcoal focus:border-steel px-3 py-2 text-sm font-mono text-pure-white outline-none rounded-none"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-mono uppercase text-silver-gray">
                  {t.auth.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full bg-obsidian border border-charcoal focus:border-steel px-3 py-2 text-sm font-mono text-pure-white outline-none rounded-none"
                />
              </div>

              {authModalMode !== "recovery" && (
                <div className="space-y-1">
                  <label className="block text-[11px] font-mono uppercase text-silver-gray">
                    {t.auth.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-obsidian border border-charcoal focus:border-steel px-3 py-2 text-sm font-mono text-pure-white outline-none rounded-none"
                  />
                </div>
              )}

              {errorMsg && (
                <p className="text-xs font-mono text-arcade-magenta bg-obsidian border border-arcade-magenta/40 px-3 py-2">
                  {errorMsg}
                </p>
              )}

              {infoMsg && (
                <p className="text-xs font-mono text-emerald-400 bg-obsidian border border-emerald-500/40 px-3 py-2">
                  {infoMsg}
                </p>
              )}

              <TurnstileWidget
                resetSignal={captchaResetSignal}
                onSuccess={(token) => {
                  setCaptchaToken(token);
                  setErrorMsg((prev) =>
                    prev === t.auth.errorCaptchaRequired || prev === t.auth.errorCaptchaFailed
                      ? null
                      : prev
                  );
                }}
                onExpire={() => setCaptchaToken(null)}
                onError={() => {
                  setCaptchaToken(null);
                  setErrorMsg(t.auth.errorCaptchaFailed);
                }}
              />

              <button
                type="submit"
                disabled={submitting || (isTurnstileEnabled && !captchaToken)}
                className="w-full inline-flex items-center justify-center gap-2 bg-obsidian border border-steel hover:bg-graphite text-pure-white px-4 py-2.5 text-xs font-display font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {authModalMode === "login"
                    ? t.auth.submitLogin
                    : authModalMode === "register"
                      ? t.auth.submitRegister
                      : t.auth.submitRecovery}
                </span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono text-muted-gray border-t border-charcoal">
              {authModalMode === "login" ? (
                <>
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="hover:text-pure-white underline"
                  >
                    {t.auth.createNewAccount}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("recovery")}
                    className="hover:text-pure-white underline"
                  >
                    {t.auth.forgotPassword}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className="hover:text-pure-white underline"
                >
                  {t.auth.backToLogin}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
