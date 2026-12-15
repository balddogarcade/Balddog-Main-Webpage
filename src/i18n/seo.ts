import type { Metadata } from "next";
import { DEFAULT_LOCALE, LOCALES, type Locale } from "./config";
import { localizePath } from "./routing";

export function buildLocalizedAlternates(
  path: string,
  currentLocale: Locale = DEFAULT_LOCALE,
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const locale of LOCALES) {
    languages[locale] = localizePath(path, locale);
  }
  languages["x-default"] = localizePath(path, DEFAULT_LOCALE);

  return {
    canonical: localizePath(path, currentLocale),
    languages,
  };
}
