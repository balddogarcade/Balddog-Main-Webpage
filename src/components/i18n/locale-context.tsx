"use client";

import * as React from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_STORAGE_KEY,
  type Locale,
} from "@/i18n/config";
import { es } from "@/i18n/es";
import type { Dictionary } from "@/i18n/types";

interface LocaleContextValue {
  locale: Locale;
  dictionary: Dictionary;
  persistLocale: (locale: Locale) => void;
}

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const persistLocale = React.useCallback((nextLocale: Locale) => {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  React.useEffect(() => {
    persistLocale(locale);
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale, persistLocale]);

  const value = React.useMemo<LocaleContextValue>(
    () => ({
      locale,
      dictionary,
      persistLocale,
    }),
    [locale, dictionary, persistLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): Locale {
  const ctx = React.useContext(LocaleContext);
  return ctx?.locale ?? DEFAULT_LOCALE;
}

export function useTranslation(): {
  locale: Locale;
  t: Dictionary;
  persistLocale: (locale: Locale) => void;
} {
  const ctx = React.useContext(LocaleContext);
  if (!ctx) {
    return {
      locale: DEFAULT_LOCALE,
      t: es,
      persistLocale: () => {},
    };
  }
  return {
    locale: ctx.locale,
    t: ctx.dictionary,
    persistLocale: ctx.persistLocale,
  };
}
