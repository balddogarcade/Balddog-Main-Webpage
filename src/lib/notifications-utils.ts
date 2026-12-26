import type { Locale } from "../i18n/config.ts";
import { localizePath } from "../i18n/routing.ts";

/**
 * Converts stored notification hrefs into locale-aware internal paths.
 * Strips legacy `/es/` or `/en/` prefixes and redirects deprecated `?tab=bounties` / `?tab=gotw` links.
 */
export function localizeNotificationHref(
  href: string | null | undefined,
  locale: Locale
): string {
  const raw = (href ?? "").trim();
  if (!raw) return localizePath("/", locale);
  if (/^https?:\/\//i.test(raw)) return raw;

  let clean = raw.startsWith("/") ? raw : `/${raw}`;
  // Strip any stored locale prefix so notifications work in either language
  clean = clean.replace(/^\/(?:es|en)(?=\/|$|\?|#)/i, "") || "/";

  // Redirect legacy rankings tab URLs to their dedicated routes
  if (/^\/rankings\/?\?tab=bounties\b/i.test(clean)) {
    clean = "/bounties/";
  } else if (/^\/rankings\/?\?tab=gotw\b/i.test(clean)) {
    clean = "/gotw/";
  }

  return localizePath(clean, locale);
}

/**
 * Marks a single notification as read immutably without overwriting an existing `read_at`.
 */
export function markNotificationReadById<
  T extends { id: string; read_at?: string | null },
>(items: T[], id: string, nowIso: string): T[] {
  return items.map((item) =>
    item.id === id && !item.read_at ? { ...item, read_at: nowIso } : item
  );
}
