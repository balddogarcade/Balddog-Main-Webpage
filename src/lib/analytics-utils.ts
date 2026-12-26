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
 * Sanitizes custom performance trace attribute keys and values for GA4.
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

/**
 * Resolves a logical GA4 `content_group` from a localized or unlocalized pathname.
 */
export function resolveContentGroup(pathname: string): string {
  const withoutLocale = pathname.replace(/^\/(?:es|en)(?=\/|$)/, "") || "/";
  const normalized = withoutLocale.replace(/\/+$/, "") || "/";
  if (normalized === "/") return "home";
  if (normalized === "/games") return "catalog";
  if (normalized.startsWith("/games/")) return "game_detail";
  if (normalized.startsWith("/rankings")) return "rankings";
  if (normalized.startsWith("/rooms") || normalized.startsWith("/room/")) {
    return "rooms";
  }
  if (normalized.startsWith("/profile") || normalized.startsWith("/u/")) {
    return "profile";
  }
  if (normalized.startsWith("/wiki")) return "wiki";
  if (normalized.startsWith("/replays/")) return "replay";
  if (normalized.startsWith("/auth/")) return "auth";
  return "other";
}

/**
 * Returns true if the visitor has enabled Do Not Track in their browser.
 */
export function isDoNotTrackEnabled(): boolean {
  if (typeof navigator === "undefined") return false;
  const win = typeof window !== "undefined" ? (window as unknown as { doNotTrack?: string }) : undefined;
  return (
    navigator.doNotTrack === "1" ||
    win?.doNotTrack === "1" ||
    (navigator as unknown as { msDoNotTrack?: string }).msDoNotTrack === "1"
  );
}

/**
 * Returns the configured GA4 Measurement ID (e.g. G-XXXXXXXXXX) if present.
 */
export function getGaMeasurementId(): string | undefined {
  const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
  return id ? id : undefined;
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
let gtagScriptScheduled = false;

/**
 * Resets internal gtag initialization state (intended for unit tests).
 */
export function resetGtagStateForTests(): void {
  configuredMeasurementIds.clear();
  gtagJsInitialized = false;
  gtagScriptScheduled = false;
}

function injectGtagScriptOnce(measurementId: string): void {
  if (typeof document === "undefined") return;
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
}

/**
 * Ensures `window.dataLayer` and `window.gtag` are initialized synchronously
 * (so early events are queued without loss) and schedules `gtag.js` injection
 * during idle time to avoid competing with critical rendering / LCP.
 */
export function ensureGtagInitialized(
  measurementId: string,
  options?: { immediateScript?: boolean }
): GtagFunction | null {
  if (
    !measurementId ||
    typeof window === "undefined" ||
    typeof document === "undefined" ||
    isDoNotTrackEnabled()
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

  if (options?.immediateScript) {
    injectGtagScriptOnce(measurementId);
    gtagScriptScheduled = true;
  } else if (!gtagScriptScheduled) {
    gtagScriptScheduled = true;
    const ric = (
      win as unknown as {
        requestIdleCallback?: (
          cb: () => void,
          options?: { timeout?: number }
        ) => number;
      }
    ).requestIdleCallback;
    if (typeof ric === "function") {
      ric(() => injectGtagScriptOnce(measurementId), {
        timeout: 2500,
      });
    } else if (typeof setTimeout === "function") {
      setTimeout(() => injectGtagScriptOnce(measurementId), 1500);
    } else {
      injectGtagScriptOnce(measurementId);
    }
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
