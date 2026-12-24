"use client";

import * as React from "react";
import { Bug, CheckCircle2, Loader2, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import {
  isTurnstileEnabled,
  TurnstileWidget,
} from "@/components/auth/turnstile-widget";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  BUG_CATEGORIES,
  BUG_CATEGORY_LABELS,
  BUG_REPORT_LIMITS,
  extractGameSlugFromPath,
  type BugCategory,
} from "@/lib/bug-report";
import { trackEvent, trackModal } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { measureAsync } from "@/lib/performance";

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const COPY = {
  es: {
    ariaLabel: "Reportar un bug en bald.dog ARCADE",
    title: "Reportar bug",
    subtitle:
      "Tu reporte se publicará en el foro de Discord como un hilo nuevo junto con los datos básicos de esta página.",
    categoryLabel: "Categoría",
    titleLabel: "Título breve (opcional)",
    titlePlaceholder: "Ej. Pantalla negra al iniciar nivel 2",
    gameLabel: "Juego afectado (opcional)",
    gamePlaceholder: "Ej. mslugx o Metal Slug X",
    descriptionLabel: "Descripción del problema",
    descriptionPlaceholder:
      "Cuéntanos qué estabas haciendo, qué pasó y cómo reproducirlo…",
    captchaHint: "Completa la verificación antes de enviar.",
    submit: "Enviar reporte",
    submitting: "Enviando…",
    cancel: "Cancelar",
    close: "Cerrar",
    successTitle: "¡Reporte enviado!",
    successBody:
      "Gracias por avisar. Creamos un hilo en el canal de bugs de Discord para revisarlo.",
    errDescriptionShort: `Describe el problema con al menos ${BUG_REPORT_LIMITS.descriptionMin} caracteres.`,
    errCaptcha: "Completa la verificación captcha para continuar.",
    errUnauthorized: "Tu sesión expiró. Inicia sesión nuevamente para enviar el reporte.",
    errRateLimit: "Demasiados envíos seguidos. Espera un momento e inténtalo de nuevo.",
    errGeneric: "No se pudo enviar el reporte. Inténtalo nuevamente.",
    reportingAs: "Enviando como",
  },
  en: {
    ariaLabel: "Report a bug on bald.dog ARCADE",
    title: "Report a bug",
    subtitle:
      "Your report will be posted as a new thread in our Discord forum along with basic page context.",
    categoryLabel: "Category",
    titleLabel: "Short title (optional)",
    titlePlaceholder: "e.g. Black screen when starting stage 2",
    gameLabel: "Affected game (optional)",
    gamePlaceholder: "e.g. mslugx or Metal Slug X",
    descriptionLabel: "Issue description",
    descriptionPlaceholder:
      "Tell us what you were doing, what happened, and how to reproduce it…",
    captchaHint: "Complete the verification before submitting.",
    submit: "Send report",
    submitting: "Sending…",
    cancel: "Cancel",
    close: "Close",
    successTitle: "Report sent!",
    successBody:
      "Thanks for the heads-up. We opened a new thread in the Discord bugs forum so we can look into it.",
    errDescriptionShort: `Please describe the issue using at least ${BUG_REPORT_LIMITS.descriptionMin} characters.`,
    errCaptcha: "Please complete the captcha verification to continue.",
    errUnauthorized: "Your session expired. Please sign in again to submit the report.",
    errRateLimit: "Too many submissions in a row. Please wait a moment and try again.",
    errGeneric: "Could not send the report. Please try again.",
    reportingAs: "Reporting as",
  },
} as const;

export function BugReportModal({ isOpen, onClose }: BugReportModalProps) {
  const { locale } = useTranslation();
  const { user, profile, session, openAuthModal } = useAuth();
  const copy = locale === "en" ? COPY.en : COPY.es;

  const [category, setCategory] = React.useState<BugCategory>("game_rom");
  const [title, setTitle] = React.useState("");
  const [game, setGame] = React.useState(() =>
    typeof window !== "undefined"
      ? extractGameSlugFromPath(window.location.pathname) ?? ""
      : ""
  );
  const [description, setDescription] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [captchaToken, setCaptchaToken] = React.useState("");
  const [captchaReset, setCaptchaReset] = React.useState(0);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) return;
    trackModal("bug_report", "open");
    addBreadcrumb("bug_report", `modal_open:${locale}`);
  }, [isOpen, locale]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !user) return null;

  const resetCaptcha = () => {
    setCaptchaToken("");
    setCaptchaReset((n) => n + 1);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    trackModal("bug_report", "close");
    onClose();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmedDesc = description.trim();
    if (trimmedDesc.length < BUG_REPORT_LIMITS.descriptionMin) {
      setError(copy.errDescriptionShort);
      return;
    }

    if (isTurnstileEnabled && !captchaToken) {
      setError(copy.errCaptcha);
      return;
    }

    const token = session?.access_token;
    if (!token) {
      setError(copy.errUnauthorized);
      onClose();
      openAuthModal("login", "bug_report_expired");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await measureAsync(
        "bug_report_submit",
        async () =>
          fetch("/api/bug-report", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              category,
              title: title.trim() || undefined,
              game: game.trim() || undefined,
              description: trimmedDesc,
              pageUrl: typeof window !== "undefined" ? window.location.href : undefined,
              locale,
              viewport:
                typeof window !== "undefined"
                  ? `${window.innerWidth}x${window.innerHeight}`
                  : undefined,
              captchaToken,
              honeypot,
            }),
          }),
        { category }
      );

      if (response.ok) {
        setSent(true);
        setTitle("");
        setDescription("");
        setHoneypot("");
        resetCaptcha();
        trackEvent("bug_report_submitted", { category, locale });
        addBreadcrumb("bug_report", `submitted:${category}`);
        return;
      }

      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      const errCode = data?.error;
      if (response.status === 401) {
        setError(copy.errUnauthorized);
      } else if (response.status === 429) {
        setError(copy.errRateLimit);
      } else if (errCode === "missing_captcha_token" || errCode === "captcha_failed") {
        setError(copy.errCaptcha);
      } else if (errCode === "description_too_short") {
        setError(copy.errDescriptionShort);
      } else {
        setError(copy.errGeneric);
      }
      resetCaptcha();
      recordNonFatal(new Error(`bug_report HTTP ${response.status}`), {
        area: "bug_report",
        action: errCode ?? "unknown",
      });
    } catch (err) {
      setError(copy.errGeneric);
      resetCaptcha();
      recordNonFatal(err, { area: "bug_report", action: "submit" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const reporterName = profile?.username || user.email?.split("@")[0] || "player";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.ariaLabel}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg border border-charcoal bg-obsidian text-pure-white shadow-2xl rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-charcoal bg-carbon px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bug className="h-4 w-4 text-arcade-magenta shrink-0" />
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                {copy.title}
              </h2>
              <p className="mt-0.5 text-[11px] font-mono text-muted-gray">
                {copy.reportingAs} <span className="text-silver-gray">@{reporterName}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={copy.close}
            className="p-1 text-muted-gray hover:text-pure-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="px-5 py-8 text-center space-y-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <div className="space-y-1.5">
              <h3 className="font-display text-base font-bold uppercase tracking-wider text-pure-white">
                {copy.successTitle}
              </h3>
              <p className="text-xs sm:text-sm text-silver-gray max-w-sm mx-auto leading-relaxed">
                {copy.successBody}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center justify-center bg-arcade-magenta hover:bg-arcade-magenta/90 px-5 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-white transition-colors rounded-none"
            >
              {copy.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
            <p className="text-xs text-muted-gray leading-relaxed">{copy.subtitle}</p>

            {/* Honeypot oculto para bots */}
            <div aria-hidden="true" className="hidden">
              <label htmlFor="bug-report-website">Website</label>
              <input
                id="bug-report-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="bug-report-category"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.categoryLabel}
                </label>
                <select
                  id="bug-report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BugCategory)}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white focus:border-arcade-magenta focus:outline-none rounded-none"
                >
                  {BUG_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {BUG_CATEGORY_LABELS[cat][locale === "en" ? "en" : "es"]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="bug-report-game"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.gameLabel}
                </label>
                <input
                  id="bug-report-game"
                  type="text"
                  maxLength={BUG_REPORT_LIMITS.gameMax}
                  value={game}
                  onChange={(e) => setGame(e.target.value)}
                  placeholder={copy.gamePlaceholder}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-magenta focus:outline-none rounded-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="bug-report-title"
                className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
              >
                {copy.titleLabel}
              </label>
              <input
                id="bug-report-title"
                type="text"
                maxLength={BUG_REPORT_LIMITS.titleMax}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={copy.titlePlaceholder}
                className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-magenta focus:outline-none rounded-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="bug-report-description"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.descriptionLabel}
                </label>
                <span className="text-[10px] font-mono text-muted-gray tabular-nums">
                  {description.length} / {BUG_REPORT_LIMITS.descriptionMax}
                </span>
              </div>
              <textarea
                id="bug-report-description"
                rows={4}
                required
                minLength={BUG_REPORT_LIMITS.descriptionMin}
                maxLength={BUG_REPORT_LIMITS.descriptionMax}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={copy.descriptionPlaceholder}
                className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-magenta focus:outline-none rounded-none resize-y"
              />
            </div>

            {isTurnstileEnabled && (
              <div className="space-y-1">
                <TurnstileWidget
                  onSuccess={(token) => {
                    setCaptchaToken(token);
                    setError(null);
                  }}
                  onExpire={() => setCaptchaToken("")}
                  onError={() => setCaptchaToken("")}
                  resetSignal={captchaReset}
                />
                {!captchaToken && (
                  <p className="text-center text-[10px] text-muted-gray">
                    {copy.captchaHint}
                  </p>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="border border-red-500/40 bg-red-950/40 px-3 py-2 text-xs text-red-200"
              >
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="border border-charcoal bg-carbon px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-silver-gray hover:border-steel hover:text-pure-white disabled:opacity-50 transition-colors rounded-none"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || (isTurnstileEnabled && !captchaToken)}
                className="inline-flex items-center gap-2 bg-arcade-magenta hover:bg-arcade-magenta/90 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-white transition-colors rounded-none"
              >
                {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{isSubmitting ? copy.submitting : copy.submit}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
