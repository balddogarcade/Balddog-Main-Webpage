export interface DiagnosticBreadcrumb {
  timestamp: string;
  category: string;
  message: string;
}

const MAX_BREADCRUMBS = 50;
const breadcrumbs: DiagnosticBreadcrumb[] = [];

const REDACT_PATTERNS = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
];

/**
 * Redacts potential PII/tokens and truncates a string to maxLen chars.
 */
export function sanitizeDiagnosticMessage(raw: string, maxLen = 100): string {
  let out = raw.replace(/\s+/g, " ").trim();
  for (const pattern of REDACT_PATTERNS) {
    out = out.replace(pattern, "[redacted]");
  }
  return out.slice(0, maxLen);
}

/**
 * Formats an unknown error into a sanitized short string.
 */
export function formatNonFatalMessage(error: unknown): string {
  const rawMessage =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === "string"
        ? error
        : "Unknown error";

  return sanitizeDiagnosticMessage(rawMessage, 100);
}

/**
 * Records a state-transition breadcrumb in an in-memory ring buffer (PII-sanitized).
 */
export function addBreadcrumb(category: string, message: string): void {
  const entry: DiagnosticBreadcrumb = {
    timestamp: new Date().toISOString(),
    category: sanitizeDiagnosticMessage(category, 32),
    message: sanitizeDiagnosticMessage(message, 100),
  };
  if (breadcrumbs.length >= MAX_BREADCRUMBS) {
    breadcrumbs.shift();
  }
  breadcrumbs.push(entry);
}

/**
 * Returns a snapshot of recent diagnostic breadcrumbs.
 */
export function getBreadcrumbs(): DiagnosticBreadcrumb[] {
  return [...breadcrumbs];
}

/**
 * Clears in-memory breadcrumbs (primarily for testing).
 */
export function clearBreadcrumbs(): void {
  breadcrumbs.length = 0;
}
