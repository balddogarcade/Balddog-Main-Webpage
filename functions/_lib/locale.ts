export const SUPPORTED_LOCALES = ["es", "en"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export function resolveSupportedLocale(value: unknown): SupportedLocale | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  return normalized === "es" || normalized === "en" ? normalized : null;
}

export function buildLocalizedShellPath(
  baseRoute: "replays" | "room" | "u" | "games" | "clan",
  locale?: SupportedLocale | null
): string {
  const resolvedLocale = locale ?? "es";
  return `/${resolvedLocale}/${baseRoute}/_/`;
}

export function extractDynamicSegment(
  pathname: string,
  hasLocalePrefix: boolean
): string {
  const segments = pathname.split("/").filter(Boolean);
  const rawSegment = segments[hasLocalePrefix ? 2 : 1];
  if (!rawSegment) {
    return "";
  }
  try {
    return decodeURIComponent(rawSegment).trim();
  } catch {
    return rawSegment.trim();
  }
}

const LEGACY_UNLOCALIZED_PREFIX =
  /^\/(games|rankings|rooms|room|replays|u|clan|profile|wiki|pulse|gotw|clans|collections|bounties)(\/|$)/;

const LEGACY_LEGAL_SLUGS: Record<string, string> = {
  privacy: "politica-de-privacidad",
  terms: "terminos-de-servicio",
};

export function isEnglishPathname(pathname: string): boolean {
  return pathname === "/en" || pathname.startsWith("/en/");
}

export function resolveAcceptLanguageLocale(
  acceptLanguage: string | null
): SupportedLocale {
  if (!acceptLanguage) {
    return "es";
  }
  const primary = acceptLanguage.split(",")[0]?.trim().toLowerCase() ?? "";
  return primary.startsWith("en") ? "en" : "es";
}

export function resolveLegacyRedirectPath(
  pathname: string,
  acceptLanguage: string | null
): string | null {
  const legalMatch = pathname.match(/^\/(?:(es|en)\/)?(privacy|terms)\/?$/);
  if (legalMatch) {
    const locale =
      resolveSupportedLocale(legalMatch[1]) ??
      resolveAcceptLanguageLocale(acceptLanguage);
    const slug = LEGACY_LEGAL_SLUGS[legalMatch[2]];
    return `/${locale}/wiki/${slug}/`;
  }
  if (!LEGACY_UNLOCALIZED_PREFIX.test(pathname)) {
    return null;
  }
  const locale = resolveAcceptLanguageLocale(acceptLanguage);
  const normalized = pathname.endsWith("/") ? pathname : `${pathname}/`;
  return `/${locale}${normalized}`;
}
