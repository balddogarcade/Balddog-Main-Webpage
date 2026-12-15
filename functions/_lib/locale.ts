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
  baseRoute: "replays" | "room" | "u" | "games",
  locale?: SupportedLocale | null
): string {
  return locale ? `/${locale}/${baseRoute}/_/` : `/${baseRoute}/_/`;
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
