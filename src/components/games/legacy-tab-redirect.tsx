"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Locale } from "@/i18n/config";
import { localizePath } from "@/i18n/routing";

export function LegacyTabRedirect({
  locale,
  targetPath,
}: {
  locale: Locale;
  targetPath: string;
}) {
  const router = useRouter();

  React.useEffect(() => {
    const search = typeof window !== "undefined" ? window.location.search : "";
    const base = localizePath(targetPath, locale);
    router.replace(search ? `${base}${search}` : base);
  }, [locale, router, targetPath]);

  return null;
}
