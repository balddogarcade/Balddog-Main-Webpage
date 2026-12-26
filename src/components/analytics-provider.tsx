"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView, trackWebVital } from "@/lib/analytics";
import { addBreadcrumb, installGlobalErrorHandlers } from "@/lib/diagnostics";

function rateLcp(value: number): "good" | "needs-improvement" | "poor" {
  if (value <= 2500) return "good";
  if (value <= 4000) return "needs-improvement";
  return "poor";
}

function rateCls(value: number): "good" | "needs-improvement" | "poor" {
  if (value <= 0.1) return "good";
  if (value <= 0.25) return "needs-improvement";
  return "poor";
}

function rateInp(value: number): "good" | "needs-improvement" | "poor" {
  if (value <= 200) return "good";
  if (value <= 500) return "needs-improvement";
  return "poor";
}

function installWebVitalsObservers(): () => void {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
    return () => {};
  }

  let lcpValue = 0;
  let clsValue = 0;
  let inpValue = 0;
  let reported = false;
  const observers: PerformanceObserver[] = [];

  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) lcpValue = last.startTime;
    });
    lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
    observers.push(lcpObserver);
  } catch {
    // unsupported entry type
  }

  try {
    const clsObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as Array<
        PerformanceEntry & { hadRecentInput?: boolean; value?: number }
      >) {
        if (!entry.hadRecentInput && typeof entry.value === "number") {
          clsValue += entry.value;
        }
      }
    });
    clsObserver.observe({ type: "layout-shift", buffered: true });
    observers.push(clsObserver);
  } catch {
    // unsupported entry type
  }

  try {
    const inpObserver = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > inpValue) inpValue = entry.duration;
      }
    });
    inpObserver.observe({
      type: "event",
      buffered: true,
      durationThreshold: 40,
    } as PerformanceObserverInit);
    observers.push(inpObserver);
  } catch {
    // unsupported entry type
  }

  const flush = () => {
    if (reported) return;
    reported = true;
    if (lcpValue > 0) trackWebVital("LCP", lcpValue, rateLcp(lcpValue));
    if (clsValue > 0) trackWebVital("CLS", clsValue, rateCls(clsValue));
    if (inpValue > 0) trackWebVital("INP", inpValue, rateInp(inpValue));
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") flush();
  };

  document.addEventListener("visibilitychange", handleVisibilityChange, {
    once: true,
  });
  window.addEventListener("pagehide", flush, { once: true });

  return () => {
    document.removeEventListener("visibilitychange", handleVisibilityChange);
    window.removeEventListener("pagehide", flush);
    for (const obs of observers) obs.disconnect();
  };
}

function AnalyticsRouteTracker() {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();

  useEffect(() => {
    installGlobalErrorHandlers();
    return installWebVitalsObservers();
  }, []);

  useEffect(() => {
    const query = searchParams?.toString();
    const fullPath = query ? `${pathname}?${query}` : pathname;
    const locale = pathname.startsWith("/en/") || pathname === "/en" ? "en" : "es";
    addBreadcrumb("navigation", fullPath);
    trackPageView(fullPath, undefined, locale);
  }, [pathname, searchParams]);

  return null;
}

/**
 * Tracks App Router page views, Core Web Vitals, and global error diagnostics via GA4.
 */
export function AnalyticsProvider() {
  return (
    <Suspense fallback={null}>
      <AnalyticsRouteTracker />
    </Suspense>
  );
}
