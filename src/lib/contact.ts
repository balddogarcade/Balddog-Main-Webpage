export const CONTACT_EMAIL = "hola@bald.dog";

export const CONTACT_TOPICS = [
  "general",
  "support",
  "partnership",
  "press",
  "legal",
  "other",
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  emailMax: 160,
  subjectMax: 100,
  messageMin: 10,
  messageMax: 2000,
  urlMax: 300,
  viewportMax: 40,
  userAgentMax: 180,
  threadNameMax: 100,
  minSubmitElapsedMs: 1200,
} as const;

const CONTACT_TOPIC_SET = new Set<string>(CONTACT_TOPICS);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const CONTACT_TOPIC_LABELS: Record<
  ContactTopic,
  { es: string; en: string }
> = {
  general: { es: "Consulta general", en: "General inquiry" },
  support: { es: "Soporte / Cuenta", en: "Support / Account" },
  partnership: { es: "Colaboración / Alianzas", en: "Partnership / Collab" },
  press: { es: "Prensa / Media", en: "Press / Media" },
  legal: { es: "Legal / Privacidad", en: "Legal / Privacy" },
  other: { es: "Otro", en: "Other" },
};

export interface ContactInput {
  topic?: unknown;
  name?: unknown;
  email?: unknown;
  subject?: unknown;
  message?: unknown;
  pageUrl?: unknown;
  locale?: unknown;
  viewport?: unknown;
  captchaToken?: unknown;
  honeypot?: unknown;
  elapsedMs?: unknown;
}

export interface ValidatedContact {
  topic: ContactTopic;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  pageUrl: string | null;
  locale: "es" | "en";
  viewport: string | null;
  captchaToken: string;
}

export type ContactValidationResult =
  | { ok: true; skipped: true; reason: "honeypot" | "too_fast" }
  | { ok: true; skipped: false; data: ValidatedContact }
  | { ok: false; error: string };

export function isValidContactTopic(value: unknown): value is ContactTopic {
  return typeof value === "string" && CONTACT_TOPIC_SET.has(value);
}

export function isValidContactEmail(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > CONTACT_LIMITS.emailMax) return false;
  return EMAIL_PATTERN.test(trimmed);
}

export function sanitizeContactSnippet(
  raw: string | null | undefined,
  maxLen: number = CONTACT_LIMITS.userAgentMax
): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

function sanitizeHttpUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.length > CONTACT_LIMITS.urlMax) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function isAllowedContactOrigin(
  originHeader: string | null | undefined
): boolean {
  if (!originHeader) return true;
  try {
    const parsed = new URL(originHeader);
    const host = parsed.hostname.toLowerCase();
    return (
      host === "bald.dog" ||
      host === "www.bald.dog" ||
      host.endsWith(".balddog-main-webpage.pages.dev") ||
      host === "localhost" ||
      host === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

export function validateContactInput(
  input: ContactInput
): ContactValidationResult {
  const honeypot =
    typeof input.honeypot === "string" ? input.honeypot.trim() : "";
  if (honeypot.length > 0) {
    return { ok: true, skipped: true, reason: "honeypot" };
  }

  if (
    typeof input.elapsedMs === "number" &&
    Number.isFinite(input.elapsedMs) &&
    input.elapsedMs >= 0 &&
    input.elapsedMs < CONTACT_LIMITS.minSubmitElapsedMs
  ) {
    return { ok: true, skipped: true, reason: "too_fast" };
  }

  if (!isValidContactTopic(input.topic)) {
    return { ok: false, error: "invalid_topic" };
  }

  const rawName = typeof input.name === "string" ? input.name.trim() : "";
  if (rawName.length < CONTACT_LIMITS.nameMin) {
    return { ok: false, error: "name_too_short" };
  }
  const name = rawName.replace(/\s+/g, " ").slice(0, CONTACT_LIMITS.nameMax);

  const rawEmail = typeof input.email === "string" ? input.email.trim() : "";
  if (!isValidContactEmail(rawEmail)) {
    return { ok: false, error: "invalid_email" };
  }
  const email = rawEmail.toLowerCase();

  const rawSubject =
    typeof input.subject === "string" ? input.subject.trim() : "";
  const subject = rawSubject
    ? rawSubject.replace(/\s+/g, " ").slice(0, CONTACT_LIMITS.subjectMax)
    : null;

  const rawMessage =
    typeof input.message === "string" ? input.message.trim() : "";
  if (rawMessage.length < CONTACT_LIMITS.messageMin) {
    return { ok: false, error: "message_too_short" };
  }
  if (rawMessage.length > CONTACT_LIMITS.messageMax) {
    return { ok: false, error: "message_too_long" };
  }

  const rawPageUrl =
    typeof input.pageUrl === "string" ? input.pageUrl.trim() : "";
  if (rawPageUrl && !sanitizeHttpUrl(rawPageUrl)) {
    return { ok: false, error: "invalid_page_url" };
  }
  const pageUrl = rawPageUrl ? sanitizeHttpUrl(rawPageUrl) : null;

  const locale: "es" | "en" = input.locale === "en" ? "en" : "es";
  const viewport = sanitizeContactSnippet(
    typeof input.viewport === "string" ? input.viewport : null,
    CONTACT_LIMITS.viewportMax
  );
  const captchaToken =
    typeof input.captchaToken === "string" ? input.captchaToken.trim() : "";

  return {
    ok: true,
    skipped: false,
    data: {
      topic: input.topic,
      name,
      email,
      subject,
      message: rawMessage,
      pageUrl,
      locale,
      viewport,
      captchaToken,
    },
  };
}

export function buildContactThreadName(contact: {
  topic: ContactTopic;
  name: string;
  subject?: string | null;
  message: string;
}): string {
  const label = CONTACT_TOPIC_LABELS[contact.topic].es;
  const cleanName = contact.name.replace(/\s+/g, " ").trim();
  const baseSubject =
    contact.subject?.trim() || contact.message.replace(/\s+/g, " ").trim();

  const full = `[${label}] ${cleanName} — ${baseSubject}`;
  if (full.length <= CONTACT_LIMITS.threadNameMax) {
    return full;
  }
  return `${full.slice(0, CONTACT_LIMITS.threadNameMax - 1).trimEnd()}…`;
}
