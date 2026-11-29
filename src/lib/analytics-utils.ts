export type AnalyticsParams = Record<string, string | number | boolean | undefined>;

const REDACT_PATTERNS = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g,
];

/**
 * Redacts potential PII/tokens and truncates a string to 100 chars.
 */
export function sanitizeDiagnosticString(raw: string, maxLen = 100): string {
  let out = raw.replace(/\s+/g, " ").trim();
  for (const pattern of REDACT_PATTERNS) {
    out = out.replace(pattern, "[redacted]");
  }
  return out.slice(0, maxLen);
}

/**
 * Removes undefined values and truncates string parameters to GA4's 100-char limit.
 */
export function sanitizeAnalyticsParams(
  params?: AnalyticsParams
): Record<string, string | number | boolean> | undefined {
  if (!params) return undefined;

  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    cleaned[key] =
      typeof value === "string" ? sanitizeDiagnosticString(value, 100) : value;
  }

  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
}

/**
 * Sanitizes custom trace attribute keys and values for Firebase Performance.
 */
export function sanitizeTraceAttributes(
  attrs?: Record<string, string | undefined>
): Record<string, string> {
  if (!attrs) return {};
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(attrs)) {
    if (!value) continue;
    const safeKey = key.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 40);
    if (!safeKey) continue;
    cleaned[safeKey] = sanitizeDiagnosticString(value, 100);
  }
  return cleaned;
}
