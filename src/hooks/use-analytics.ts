"use client";

import { useCallback } from "react";
import {
  trackEvent,
  trackFilter,
  trackGameCardClick,
  trackLanguageSwitch,
  trackModal,
  trackNavigation,
  trackPlayWebCtaClick,
  trackPwaInstallClick,
  trackSearch,
  trackShare,
  type AnalyticsParams,
} from "@/lib/analytics";

/**
 * Convenience hook for client components to log Google Analytics 4 (GA4) events.
 */
export function useAnalytics() {
  const event = useCallback((name: string, params?: AnalyticsParams) => {
    trackEvent(name, params);
  }, []);

  const navigation = useCallback(
    (destination: string, source: string, label?: string, external = false) => {
      trackNavigation(destination, source, label, external);
    },
    []
  );

  const pwaInstall = useCallback((source: string, url?: string) => {
    trackPwaInstallClick(source, url);
  }, []);

  const playWebCta = useCallback((source: string, label?: string) => {
    trackPlayWebCtaClick(source, label);
  }, []);

  const gameCard = useCallback(
    (gameSlug: string, source: string, system?: string) => {
      trackGameCardClick(gameSlug, source, system);
    },
    []
  );

  const search = useCallback((searchTerm: string, resultsCount: number) => {
    trackSearch(searchTerm, resultsCount);
  }, []);

  const languageSwitch = useCallback(
    (fromLocale: string, toLocale: string, path: string) => {
      trackLanguageSwitch(fromLocale, toLocale, path);
    },
    []
  );

  const modal = useCallback(
    (modalName: string, action: "open" | "close", context?: string) => {
      trackModal(modalName, action, context);
    },
    []
  );

  const filter = useCallback(
    (filterType: string, value: string, source: string) => {
      trackFilter(filterType, value, source);
    },
    []
  );

  const share = useCallback(
    (contentType: string, itemId: string, method: string) => {
      trackShare(contentType, itemId, method);
    },
    []
  );

  return {
    event,
    navigation,
    pwaInstall,
    playWebCta,
    gameCard,
    search,
    languageSwitch,
    modal,
    filter,
    share,
  };
}
