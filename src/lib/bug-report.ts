export const BUG_CATEGORIES = [
  "game_rom",
  "leaderboard",
  "web_ui",
  "netplay",
  "other",
] as const;

export type BugCategory = (typeof BUG_CATEGORIES)[number];

export const BUG_REPORT_LIMITS = {
  titleMax: 80,
  gameMax: 80,
  descriptionMin: 10,
  descriptionMax: 1500,
  urlMax: 300,
  viewportMax: 40,
  userAgentMax: 180,
  threadNameMax: 100,
} as const;

const BUG_CATEGORY_SET = new Set<string>(BUG_CATEGORIES);

export const BUG_CATEGORY_LABELS: Record<BugCategory, { es: string; en: string }> = {
  game_rom: { es: "Juego / ROM", en: "Game / ROM" },
  leaderboard: { es: "Récord / Leaderboard", en: "Score / Leaderboard" },
  web_ui: { es: "Web / Diseño", en: "Web / UI" },
  netplay: { es: "Netplay / Salas", en: "Netplay / Rooms" },
  other: { es: "Otro", en: "Other" },
};

export interface BugReportInput {
  category?: unknown;
  title?: unknown;
  description?: unknown;
  game?: unknown;
  pageUrl?: unknown;
  locale?: unknown;
  viewport?: unknown;
  captchaToken?: unknown;
  honeypot?: unknown;
}

export interface ValidatedBugReport {
  category: BugCategory;
  title: string | null;
  description: string;
  game: string | null;
  pageUrl: string | null;
  locale: "es" | "en";
  viewport: string | null;
  captchaToken: string;
}

export type BugReportValidationResult =
  | { ok: true; skipped: true; reason: "honeypot" }
  | { ok: true; skipped: false; data: ValidatedBugReport }
  | { ok: false; error: string };

export function isValidBugCategory(value: unknown): value is BugCategory {
  return typeof value === "string" && BUG_CATEGORY_SET.has(value);
}

export function sanitizeHeaderSnippet(
  raw: string | null | undefined,
  maxLen: number = BUG_REPORT_LIMITS.userAgentMax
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
  if (trimmed.length > BUG_REPORT_LIMITS.urlMax) return null;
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

export function extractGameSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/^(?:\/(?:es|en))?\/games\/([^/?#]+)/i);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]).trim();
  if (!slug || slug === "_") return null;
  return slug.slice(0, BUG_REPORT_LIMITS.gameMax);
}

export function validateBugReportInput(
  input: BugReportInput
): BugReportValidationResult {
  const honeypot = typeof input.honeypot === "string" ? input.honeypot.trim() : "";
  if (honeypot.length > 0) {
    return { ok: true, skipped: true, reason: "honeypot" };
  }

  if (!isValidBugCategory(input.category)) {
    return { ok: false, error: "invalid_category" };
  }

  const rawDescription =
    typeof input.description === "string" ? input.description.trim() : "";
  if (rawDescription.length < BUG_REPORT_LIMITS.descriptionMin) {
    return { ok: false, error: "description_too_short" };
  }
  if (rawDescription.length > BUG_REPORT_LIMITS.descriptionMax) {
    return { ok: false, error: "description_too_long" };
  }

  const rawTitle = typeof input.title === "string" ? input.title.trim() : "";
  const title = rawTitle ? rawTitle.slice(0, BUG_REPORT_LIMITS.titleMax) : null;

  const rawGame = typeof input.game === "string" ? input.game.trim() : "";
  const game = rawGame ? rawGame.slice(0, BUG_REPORT_LIMITS.gameMax) : null;

  const rawPageUrl = typeof input.pageUrl === "string" ? input.pageUrl.trim() : "";
  if (rawPageUrl && !sanitizeHttpUrl(rawPageUrl)) {
    return { ok: false, error: "invalid_page_url" };
  }
  const pageUrl = rawPageUrl ? sanitizeHttpUrl(rawPageUrl) : null;

  const locale: "es" | "en" = input.locale === "en" ? "en" : "es";
  const viewport = sanitizeHeaderSnippet(
    typeof input.viewport === "string" ? input.viewport : null,
    BUG_REPORT_LIMITS.viewportMax
  );
  const captchaToken =
    typeof input.captchaToken === "string" ? input.captchaToken.trim() : "";

  return {
    ok: true,
    skipped: false,
    data: {
      category: input.category,
      title,
      description: rawDescription,
      game,
      pageUrl,
      locale,
      viewport,
      captchaToken,
    },
  };
}

export function buildBugReportThreadName(report: {
  category: BugCategory;
  title?: string | null;
  game?: string | null;
  description: string;
}): string {
  const label = BUG_CATEGORY_LABELS[report.category].es;
  const subject =
    report.title?.trim() ||
    (report.game?.trim()
      ? `${report.game.trim()} — ${report.description.replace(/\s+/g, " ").trim()}`
      : report.description.replace(/\s+/g, " ").trim());

  const gamePrefix =
    report.title?.trim() && report.game?.trim() ? `${report.game.trim()} — ` : "";

  const full = `[${label}] ${gamePrefix}${subject}`;
  if (full.length <= BUG_REPORT_LIMITS.threadNameMax) {
    return full;
  }
  return `${full.slice(0, BUG_REPORT_LIMITS.threadNameMax - 1).trimEnd()}…`;
}
