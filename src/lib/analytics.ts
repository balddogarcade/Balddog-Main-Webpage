import {
  dispatchGtagEvent,
  dispatchGtagUser,
  getGaMeasurementId,
  isDoNotTrackEnabled,
  resolveContentGroup,
  sanitizeAnalyticsParams,
  type AnalyticsParams,
} from "./analytics-utils";

export {
  getGaMeasurementId,
  isDoNotTrackEnabled,
  resolveContentGroup,
  sanitizeAnalyticsParams,
  type AnalyticsParams,
};

/**
 * Sets or clears the GA4 user ID and non-PII user properties.
 * Safe to call during SSR, when Do Not Track is enabled, or without a Measurement ID.
 */
export function setAnalyticsUser(
  uid: string | null,
  properties?: Record<string, string | undefined>
): void {
  if (typeof window === "undefined" || isDoNotTrackEnabled()) return;

  const measurementId = getGaMeasurementId();
  if (!measurementId) return;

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

  dispatchGtagUser(measurementId, uid, stringProps);
}

/**
 * Logs a custom or recommended event to Google Analytics 4 (`gtag.js`).
 * Events fired before the deferred `gtag.js` script finishes loading are
 * buffered in `window.dataLayer`.
 */
export function trackEvent(eventName: string, params?: AnalyticsParams): void {
  if (typeof window === "undefined" || isDoNotTrackEnabled()) return;

  const measurementId = getGaMeasurementId();
  if (!measurementId) return;

  const sanitized = sanitizeAnalyticsParams(params);
  dispatchGtagEvent(measurementId, eventName, sanitized);
}

export function trackPageView(
  pagePath: string,
  pageTitle?: string,
  locale?: string
): void {
  const pathnameOnly = pagePath.split("?")[0] ?? pagePath;
  trackEvent("page_view", {
    page_path: pagePath,
    page_title:
      pageTitle ?? (typeof document !== "undefined" ? document.title : undefined),
    page_location:
      typeof window !== "undefined" ? window.location.href : undefined,
    locale,
    content_group: resolveContentGroup(pathnameOnly),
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

export function trackPwaInstallClick(source: string, url?: string): void {
  trackEvent("pwa_install_click", {
    source,
    url,
  });
}

export function trackPlayWebCtaClick(source: string, label?: string): void {
  trackEvent("play_web_cta_click", {
    source,
    label,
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

export function trackSearch(searchTerm: string, resultsCount: number): void {
  trackEvent("search", {
    search_term: searchTerm,
    results_count: resultsCount,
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

export function trackGameCardClick(
  gameSlug: string,
  source: string,
  system?: string
): void {
  trackEvent("game_card_click", {
    game_slug: gameSlug,
    source,
    system,
  });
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

export function trackEmulatorError(
  gameSlug: string,
  stage: string,
  reason: string
): void {
  trackEvent("emulator_error", {
    game_slug: gameSlug,
    stage,
    reason,
  });
}

export function trackReplayWatchStart(
  replayId: string,
  gameSlug?: string
): void {
  trackEvent("replay_watch_start", {
    replay_id: replayId,
    game_slug: gameSlug,
  });
}

export function trackReplayWatchComplete(
  replayId: string,
  durationSeconds: number,
  gameSlug?: string
): void {
  trackEvent("replay_watch_complete", {
    replay_id: replayId,
    duration_seconds: Math.round(durationSeconds),
    game_slug: gameSlug,
  });
}

export function trackWikiArticleRead(
  slug: string,
  locale: string,
  category?: string
): void {
  trackEvent("wiki_article_read", {
    slug,
    locale,
    category,
  });
}

export function trackLanguageSwitch(
  fromLocale: string,
  toLocale: string,
  path: string
): void {
  trackEvent("language_switch", {
    from_locale: fromLocale,
    to_locale: toLocale,
    path,
  });
}

export function trackSupporterWalletConnect(
  network: string,
  method = "injected"
): void {
  trackEvent("supporter_wallet_connect", {
    network,
    method,
  });
}

export function trackDonationAddressCopy(
  network: string,
  symbol?: string
): void {
  trackEvent("donation_address_copy", {
    network,
    symbol,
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

export function trackWebVital(
  name: "LCP" | "CLS" | "INP" | "FCP" | "TTFB",
  value: number,
  rating: "good" | "needs-improvement" | "poor"
): void {
  const roundedValue = name === "CLS" ? Math.round(value * 1000) / 1000 : Math.round(value);
  trackEvent("web_vital", {
    metric_name: name,
    metric_value: roundedValue,
    metric_rating: rating,
  });
}
