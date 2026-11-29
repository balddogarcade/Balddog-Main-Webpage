"use client";

import { Suspense, useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView } from "@/lib/analytics";
import { addBreadcrumb, installGlobalErrorHandlers } from "@/lib/diagnostics";

function AnalyticsRouteTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    installGlobalErrorHandlers();
  }, []);

  useEffect(() => {
    const query = searchParams?.toString();
    const fullPath = query ? `${pathname}?${query}` : pathname;
    addBreadcrumb("navigation", fullPath);
    trackPageView(fullPath);
  }, [pathname, searchParams]);

  return null;
}

/**
 * Tracks App Router page views and installs global Firebase diagnostics on the client.
 */
export function AnalyticsProvider() {
  return (
    <Suspense fallback={null}>
      <AnalyticsRouteTracker />
    </Suspense>
  );
}
