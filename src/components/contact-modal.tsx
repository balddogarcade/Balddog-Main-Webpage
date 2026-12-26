"use client";

import * as React from "react";
import { Check, CheckCircle2, Copy, Loader2, Mail, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import {
  isTurnstileEnabled,
  TurnstileWidget,
} from "@/components/auth/turnstile-widget";
import { useTranslation } from "@/components/i18n/locale-context";
import {
  CONTACT_EMAIL,
  CONTACT_LIMITS,
  CONTACT_TOPICS,
  CONTACT_TOPIC_LABELS,
  isValidContactEmail,
  type ContactTopic,
} from "@/lib/contact";
import { trackEvent, trackModal } from "@/lib/analytics";
import { addBreadcrumb, recordNonFatal } from "@/lib/diagnostics";
import { measureAsync } from "@/lib/performance";

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ContactModal({ isOpen, onClose }: ContactModalProps) {
  const { locale, t } = useTranslation();
  const { user, profile, session } = useAuth();
  const copy = t.contact;

  const openedAtRef = React.useRef<number>(0);
  const [topic, setTopic] = React.useState<ContactTopic>("general");
  const [name, setName] = React.useState(
    () => profile?.username || user?.email?.split("@")[0] || ""
  );
  const [email, setEmail] = React.useState(() => user?.email || "");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [honeypot, setHoneypot] = React.useState("");
  const [captchaToken, setCaptchaToken] = React.useState("");
  const [captchaReset, setCaptchaReset] = React.useState(0);
  const [copiedEmail, setCopiedEmail] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [sent, setSent] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      openedAtRef.current = Date.now();
      trackModal("contact", "open");
      addBreadcrumb("contact", `modal_open:${locale}`);
    }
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

  if (!isOpen) return null;

  const resetCaptcha = () => {
    setCaptchaToken("");
    setCaptchaReset((n) => n + 1);
  };

  const handleClose = () => {
    if (isSubmitting) return;
    trackModal("contact", "close");
    onClose();
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      trackEvent("contact_email_copied", { locale });
      addBreadcrumb("contact", "email_copied");
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch (err) {
      recordNonFatal(err, { area: "contact", action: "copy_email" });
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    if (name.trim().length < CONTACT_LIMITS.nameMin) {
      setError(copy.errNameShort);
      return;
    }

    if (!isValidContactEmail(email)) {
      setError(copy.errInvalidEmail);
      return;
    }

    if (message.trim().length < CONTACT_LIMITS.messageMin) {
      setError(copy.errMessageShort);
      return;
    }

    if (isTurnstileEnabled && !captchaToken) {
      setError(copy.errCaptcha);
      return;
    }

    setIsSubmitting(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await measureAsync(
        "contact_submit",
        async () =>
          fetch("/api/contact", {
            method: "POST",
            headers,
            body: JSON.stringify({
              topic,
              name: name.trim(),
              email: email.trim(),
              subject: subject.trim() || undefined,
              message: message.trim(),
              pageUrl:
                typeof window !== "undefined" ? window.location.href : undefined,
              locale,
              viewport:
                typeof window !== "undefined"
                  ? `${window.innerWidth}x${window.innerHeight}`
                  : undefined,
              captchaToken,
              honeypot,
              elapsedMs:
                openedAtRef.current > 0
                  ? Date.now() - openedAtRef.current
                  : undefined,
            }),
          }),
        { topic }
      );

      if (response.ok) {
        setSent(true);
        setSubject("");
        setMessage("");
        setHoneypot("");
        resetCaptcha();
        trackEvent("contact_submitted", {
          topic,
          locale,
          authenticated: Boolean(session?.access_token),
        });
        addBreadcrumb("contact", `submitted:${topic}`);
        return;
      }

      const data = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      const errCode = data?.error;

      if (response.status === 429) {
        setError(copy.errRateLimit);
      } else if (
        errCode === "missing_captcha_token" ||
        errCode === "captcha_failed"
      ) {
        setError(copy.errCaptcha);
      } else if (errCode === "invalid_email") {
        setError(copy.errInvalidEmail);
      } else if (errCode === "name_too_short") {
        setError(copy.errNameShort);
      } else if (errCode === "message_too_short") {
        setError(copy.errMessageShort);
      } else {
        setError(copy.errGeneric);
      }
      resetCaptcha();
      recordNonFatal(new Error(`contact HTTP ${response.status}`), {
        area: "contact",
        action: errCode ?? "unknown",
      });
    } catch (err) {
      setError(copy.errGeneric);
      resetCaptcha();
      recordNonFatal(err, { area: "contact", action: "submit" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const authenticatedLabel =
    profile?.username || user?.email?.split("@")[0] || null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.ariaLabel}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto border border-charcoal bg-obsidian text-pure-white shadow-2xl rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-charcoal bg-carbon px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Mail className="h-4 w-4 text-arcade-cyan shrink-0" />
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-pure-white">
                {copy.title}
              </h2>
              {authenticatedLabel && (
                <p className="mt-0.5 text-[11px] font-mono text-muted-gray">
                  {copy.sendingAs}{" "}
                  <span className="text-silver-gray">@{authenticatedLabel}</span>
                </p>
              )}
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
                {copy.successBody}{" "}
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="font-mono text-arcade-cyan hover:text-pure-white underline underline-offset-4 transition-colors"
                >
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center justify-center bg-arcade-cyan hover:bg-arcade-cyan/90 px-5 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-black transition-colors rounded-none"
            >
              {copy.close}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 px-5 py-4">
            <p className="text-xs text-muted-gray leading-relaxed">
              {copy.subtitle}
            </p>

            {/* Direct Email Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 border border-arcade-cyan/30 bg-arcade-cyan/5 px-3.5 py-2.5">
              <div className="space-y-0.5">
                <p className="text-[11px] text-muted-gray">
                  {copy.directEmailLabel}
                </p>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  onClick={() => trackEvent("contact_email_clicked", { locale })}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-arcade-cyan hover:text-pure-white transition-colors"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span>{CONTACT_EMAIL}</span>
                </a>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 border border-charcoal bg-carbon hover:border-arcade-cyan px-2.5 py-1.5 text-[10px] font-display font-bold uppercase tracking-wider text-silver-gray hover:text-pure-white transition-colors rounded-none cursor-pointer"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-400" />
                    <span>{copy.copiedEmail}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>{copy.copyEmail}</span>
                  </>
                )}
              </button>
            </div>

            {/* Honeypot oculto para bots */}
            <div aria-hidden="true" className="hidden">
              <label htmlFor="contact-website">Website</label>
              <input
                id="contact-website"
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
                  htmlFor="contact-topic"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.topicLabel}
                </label>
                <select
                  id="contact-topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as ContactTopic)}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white focus:border-arcade-cyan focus:outline-none rounded-none"
                >
                  {CONTACT_TOPICS.map((item) => (
                    <option key={item} value={item}>
                      {CONTACT_TOPIC_LABELS[item][locale === "en" ? "en" : "es"]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-name"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.nameLabel}
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  minLength={CONTACT_LIMITS.nameMin}
                  maxLength={CONTACT_LIMITS.nameMax}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={copy.namePlaceholder}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-cyan focus:outline-none rounded-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="contact-email"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.emailLabel}
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  maxLength={CONTACT_LIMITS.emailMax}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={copy.emailPlaceholder}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-cyan focus:outline-none rounded-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contact-subject"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.subjectLabel}
                </label>
                <input
                  id="contact-subject"
                  type="text"
                  maxLength={CONTACT_LIMITS.subjectMax}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder={copy.subjectPlaceholder}
                  className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-cyan focus:outline-none rounded-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="contact-message"
                  className="block text-[11px] font-display font-bold uppercase tracking-wider text-silver-gray"
                >
                  {copy.messageLabel}
                </label>
                <span className="text-[10px] font-mono text-muted-gray tabular-nums">
                  {message.length} / {CONTACT_LIMITS.messageMax}
                </span>
              </div>
              <textarea
                id="contact-message"
                rows={4}
                required
                minLength={CONTACT_LIMITS.messageMin}
                maxLength={CONTACT_LIMITS.messageMax}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={copy.messagePlaceholder}
                className="w-full border border-charcoal bg-carbon px-3 py-2 text-xs text-pure-white placeholder:text-muted-gray/70 focus:border-arcade-cyan focus:outline-none rounded-none resize-y"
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
                className="inline-flex items-center gap-2 bg-arcade-cyan hover:bg-arcade-cyan/90 disabled:opacity-50 disabled:cursor-not-allowed px-4 py-2 text-xs font-display font-bold uppercase tracking-wider text-pure-black transition-colors rounded-none"
              >
                {isSubmitting && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                <span>{isSubmitting ? copy.submitting : copy.submit}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
