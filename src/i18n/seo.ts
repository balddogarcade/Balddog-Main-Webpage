import type { Metadata } from "next";
import type { Locale } from "./config";

const SUPPORTED_LOCALES: readonly Locale[] = ["es", "en"];
const FALLBACK_LOCALE: Locale = "es";

function buildPathForLocale(path: string, locale: Locale): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  const stripped = clean.replace(/^\/(es|en)(?=\/|$)/, "") || "/";
  const joined = stripped === "/" ? `/${locale}/` : `/${locale}${stripped}`;
  return joined.endsWith("/") ? joined : `${joined}/`;
}

export function buildLocalizedAlternates(
  path: string,
  currentLocale: Locale = FALLBACK_LOCALE,
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = buildPathForLocale(path, locale);
  }
  languages["x-default"] = buildPathForLocale(path, FALLBACK_LOCALE);

  return {
    canonical: buildPathForLocale(path, currentLocale),
    languages,
  };
}
