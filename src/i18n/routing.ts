import type { Locale } from "./config";

const SUPPORTED_LOCALES: readonly string[] = ["es", "en"];

function isLocaleSegment(value: string | undefined): value is Locale {
  return Boolean(value && SUPPORTED_LOCALES.includes(value));
}

/**
 * Strips any leading `/es` or `/en` locale prefix from a pathname.
 * Always returns a path starting with `/` (e.g. `"/games/"` or `"/"`).
 */
export function stripLocalePrefix(pathname: string): string {
  if (!pathname) return "/";
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const segments = normalized.split("/");
  // segments[0] is "", segments[1] is potential locale
  if (segments.length > 1 && isLocaleSegment(segments[1])) {
    const rest = "/" + segments.slice(2).join("/");
    return rest === "/" ? "/" : rest;
  }
  return normalized;
}

/**
 * Extracts the locale from a pathname if present, or returns null.
 */
export function extractLocaleFromPath(pathname: string): Locale | null {
  if (!pathname) return null;
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const firstSegment = normalized.split("/")[1];
  return isLocaleSegment(firstSegment) ? firstSegment : null;
}

/**
 * Prefixes an internal path with the given locale, respecting `trailingSlash: true`
 * while preserving query strings and hashes.
 */
export function localizePath(path: string, locale: Locale = "es"): string {
  if (!path) return `/${locale}/`;
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) return path;

  const hashIndex = path.indexOf("#");
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const withoutHash = hashIndex >= 0 ? path.slice(0, hashIndex) : path;

  const queryIndex = withoutHash.indexOf("?");
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : "";
  const rawPathname = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;

  const cleanPath = stripLocalePrefix(rawPathname);
  const joined = cleanPath === "/" ? `/${locale}/` : `/${locale}${cleanPath}`;
  const withTrailingSlash = joined.endsWith("/") ? joined : `${joined}/`;

  return `${withTrailingSlash}${query}${hash}`;
}

/**
 * Switches the locale of the current pathname while preserving subpath, query, and hash.
 */
export function switchLocalePath(
  pathname: string,
  targetLocale: Locale,
  search = "",
  hash = "",
): string {
  const base = localizePath(stripLocalePrefix(pathname), targetLocale);
  const cleanSearch = search && !search.startsWith("?") ? `?${search}` : search;
  const cleanHash = hash && !hash.startsWith("#") ? `#${hash}` : hash;
  return `${base}${cleanSearch}${cleanHash}`;
}
