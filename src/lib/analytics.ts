import {
  getAnalytics,
  isSupported,
  logEvent,
  setUserId,
  setUserProperties,
  type Analytics,
} from "firebase/analytics";
import { getFirebaseApp, getFirebaseMeasurementId } from "./firebase";
import {
  dispatchGtagEvent,
  dispatchGtagUser,
  sanitizeAnalyticsParams,
  type AnalyticsParams,
} from "./analytics-utils";

export { sanitizeAnalyticsParams, type AnalyticsParams };

let analyticsInstance: Analytics | null = null;
let analyticsInitPromise: Promise<Analytics | null> | null = null;

/**
 * Lazily resolves the Firebase Analytics instance on supported browser environments.
 */
export async function getFirebaseAnalytics(): Promise<Analytics | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (analyticsInstance) {
    return analyticsInstance;
  }

  if (!analyticsInitPromise) {
    analyticsInitPromise = (async () => {
      try {
        const app = getFirebaseApp();
        if (!app) return null;

        const supported = await isSupported();
        if (!supported) return null;

        analyticsInstance = getAnalytics(app);
        return analyticsInstance;
      } catch {
        return null;
      }
    })();
  }

  return analyticsInitPromise;
}

/**
 * Sets or clears the Firebase Analytics user ID and non-PII user properties.
 */
export function setAnalyticsUser(
  uid: string | null,
  properties?: Record<string, string | undefined>
): void {
  if (typeof window === "undefined") return;

  let stringProps: Record<string, string> | undefined;
  if (properties) {
    const cleaned = sanitizeAnalyticsParams(properties);
    if (cleaned) {
      stringProps = {};
      for (const [k, v] of Object.entries(cleaned)) {
        stringProps[k] = String(v);
      }
    }
  }

  const measurementId = getFirebaseMeasurementId();
  if (measurementId && dispatchGtagUser(measurementId, uid, stringProps)) {
    return;
  }

  void getFirebaseAnalytics().then((analytics) => {
    if (!analytics) return;
    setUserId(analytics, uid);
    if (stringProps) {
      setUserProperties(analytics, stringProps);
    }
  });
}

/**
 * Logs a custom or recommended event to Firebase Analytics / GA4.
 * Safe to call in SSR or when Firebase is not configured.
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined") return;

  const sanitized = sanitizeAnalyticsParams(params);
  const measurementId = getFirebaseMeasurementId();
  if (measurementId && dispatchGtagEvent(measurementId, eventName, sanitized)) {
    return;
  }

  void getFirebaseAnalytics().then((analytics) => {
    if (!analytics) return;
    logEvent(analytics, eventName, sanitized);
  });
}

export function trackPageView(pagePath: string, pageTitle?: string): void {
  trackEvent("page_view", {
    page_path: pagePath,
    page_title: pageTitle ?? (typeof document !== "undefined" ? document.title : undefined),
    page_location: typeof window !== "undefined" ? window.location.href : undefined,
  });
}

export function trackNavigation(
  destination: string,
  source: string,
  label?: string,
  external = false
): void {
  trackEvent("navigation_click", {
    destination,
    source,
    label,
    external,
  });
}

export function trackDownload(
  assetName: string,
  source: string,
  url?: string
): void {
  trackEvent("apk_download_click", {
    asset_name: assetName,
    source,
    url,
  });
}

export function trackModal(
  modalName: string,
  action: "open" | "close",
  context?: string
): void {
  trackEvent("modal_interaction", {
    modal_name: modalName,
    action,
    context,
  });
}

export function trackFilter(
  filterType: string,
  value: string,
  source: string
): void {
  trackEvent("filter_change", {
    filter_type: filterType,
    value,
    source,
  });
}

export function trackShare(
  contentType: string,
  itemId: string,
  method = "web"
): void {
  trackEvent("share", {
    content_type: contentType,
    item_id: itemId,
    method,
  });
}

export function trackAuth(
  action: "login" | "sign_up" | "logout" | "password_reset",
  provider: "google" | "email" | "session" | "web3"
): void {
  const eventName =
    action === "login" || action === "sign_up" ? action : `auth_${action}`;
  trackEvent(eventName, { method: provider });
}

export function trackRomDownload(
  stage: "started" | "completed" | "failed",
  gameSlug: string,
  fromCache?: boolean
): void {
  trackEvent(`rom_download_${stage}`, {
    game_slug: gameSlug,
    from_cache: fromCache,
  });
}

export function trackGameLaunch(gameSlug: string, mode = "web_single"): void {
  trackEvent("game_launch", {
    game_slug: gameSlug,
    mode,
  });
}

export function trackGameSessionEnd(
  gameSlug: string,
  durationSeconds: number,
  score: number,
  is1cc: boolean
): void {
  trackEvent("game_session_end", {
    game_slug: gameSlug,
    duration_seconds: durationSeconds,
    score,
    is_1cc: is1cc,
  });
}

export function trackLeaderboardSubmit(
  gameSlug: string,
  score: number,
  isNewRecord: boolean
): void {
  trackEvent("leaderboard_score_submit", {
    game_slug: gameSlug,
    score,
    is_new_record: isNewRecord,
  });
  if (isNewRecord) {
    trackEvent("new_record_achieved", {
      game_slug: gameSlug,
      score,
    });
  }
}

export function trackSocialAction(
  action: "follow" | "unfollow" | "remove_follower",
  source: string
): void {
  trackEvent("social_follow_action", {
    action,
    source,
  });
}

export function trackControlRemap(device: "keyboard" | "gamepad"): void {
  trackEvent("control_remap", { device });
}

export function trackCacheCleanup(freedBytes: number): void {
  trackEvent("rom_cache_cleanup", { freed_bytes: freedBytes });
}
