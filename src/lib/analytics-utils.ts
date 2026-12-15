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

export type GtagCommand = "js" | "config" | "event" | "set";

export type GtagFunction = (
  command: GtagCommand,
  targetOrEvent: string | Date | Record<string, unknown>,
  params?: Record<string, unknown>
) => void;

interface GtagWindow extends Window {
  dataLayer?: unknown[];
  gtag?: GtagFunction;
}

const configuredMeasurementIds = new Set<string>();
let gtagJsInitialized = false;

/**
 * Resets internal gtag initialization state (intended for unit tests).
 */
export function resetGtagStateForTests(): void {
  configuredMeasurementIds.clear();
  gtagJsInitialized = false;
}

/**
 * Ensures `window.dataLayer`, `window.gtag`, and the `gtag.js` script tag are
 * initialized once for the given GA4 Measurement ID.
 */
export function ensureGtagInitialized(
  measurementId: string
): GtagFunction | null {
  if (
    !measurementId ||
    typeof window === "undefined" ||
    typeof document === "undefined"
  ) {
    return null;
  }

  const win = window as GtagWindow;
  win.dataLayer = win.dataLayer ?? [];

  if (typeof win.gtag !== "function") {
    win.gtag = function gtag() {
      // gtag.js requires the Arguments object pushed into dataLayer
      // eslint-disable-next-line prefer-rest-params
      win.dataLayer?.push(arguments);
    };
  }

  const existingScript = document.querySelector(
    'script[src*="googletagmanager.com/gtag/js"]'
  );
  if (!existingScript && document.head) {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
      measurementId
    )}`;
    document.head.appendChild(script);
  }

  if (!gtagJsInitialized) {
    win.gtag("js", new Date());
    gtagJsInitialized = true;
  }

  if (!configuredMeasurementIds.has(measurementId)) {
    win.gtag("config", measurementId, { send_page_view: false });
    configuredMeasurementIds.add(measurementId);
  }

  return win.gtag;
}

/**
 * Sends a GA4 event directly via `gtag` targeting the given Measurement ID.
 */
export function dispatchGtagEvent(
  measurementId: string,
  eventName: string,
  params?: Record<string, string | number | boolean>
): boolean {
  const gtag = ensureGtagInitialized(measurementId);
  if (!gtag) return false;

  gtag("event", eventName, {
    ...params,
    send_to: measurementId,
  });
  return true;
}

/**
 * Updates GA4 `user_id` and non-PII `user_properties` via `gtag`.
 */
export function dispatchGtagUser(
  measurementId: string,
  uid: string | null,
  properties?: Record<string, string>
): boolean {
  const gtag = ensureGtagInitialized(measurementId);
  if (!gtag) return false;

  gtag("config", measurementId, {
    send_page_view: false,
    user_id: uid ?? undefined,
  });

  if (properties && Object.keys(properties).length > 0) {
    gtag("set", "user_properties", properties);
  }
  return true;
}
