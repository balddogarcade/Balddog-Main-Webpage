export const LOCALES = ["es", "en"] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

export const LOCALE_STORAGE_KEY = "balddog_locale";

export interface LocaleMeta {
  code: Locale;
  shortLabel: string;
  nativeName: string;
  flagCode: "ES" | "US";
  ogLocale: string;
  hreflang: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  es: {
    code: "es",
    shortLabel: "ES",
    nativeName: "Español",
    flagCode: "ES",
    ogLocale: "es_ES",
    hreflang: "es",
  },
  en: {
    code: "en",
    shortLabel: "EN",
    nativeName: "English",
    flagCode: "US",
    ogLocale: "en_US",
    hreflang: "en",
  },
};

export function isValidLocale(value: string | null | undefined): value is Locale {
  if (!value) return false;
  return (LOCALES as readonly string[]).includes(value);
}

export function normalizeLocale(value: string | null | undefined): Locale {
  if (!value) return DEFAULT_LOCALE;
  const base = value.trim().toLowerCase().split(/[-_]/)[0];
  return isValidLocale(base) ? base : DEFAULT_LOCALE;
}

export function detectBrowserLocale(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;

  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isValidLocale(stored)) return stored;
  } catch {
    // Ignore storage access errors
  }

  const candidates = navigator.languages?.length
    ? navigator.languages
    : [navigator.language];

  for (const candidate of candidates) {
    const base = candidate?.trim().toLowerCase().split(/[-_]/)[0];
    if (isValidLocale(base)) return base;
  }

  return DEFAULT_LOCALE;
}
