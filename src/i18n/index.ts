import type { Locale } from "./config";
import type { Dictionary } from "./types";
import { es } from "./es";
import { en } from "./en";

const DICTIONARIES: Record<Locale, Dictionary> = {
  es,
  en,
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.es;
}

export * from "./config";
export * from "./types";
export * from "./routing";
