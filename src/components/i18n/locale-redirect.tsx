"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { detectBrowserLocale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";

interface LocaleRedirectProps {
  /** Fixed target path (without locale), e.g. "/" or "/games/". If omitted, uses current window.location.pathname. */
  targetPath?: string;
}

export function LocaleRedirect({ targetPath }: LocaleRedirectProps) {
  const router = useRouter();

  React.useEffect(() => {
    const locale = detectBrowserLocale();
    const basePath =
      targetPath ??
      (typeof window !== "undefined" ? window.location.pathname : "/");
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const destination = `${localizePath(basePath, locale)}${search}${hash}`;
    router.replace(destination);
  }, [router, targetPath]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-obsidian text-silver-gray font-mono text-xs uppercase tracking-widest">
      <span>bald.dog ARCADE...</span>
    </div>
  );
}
