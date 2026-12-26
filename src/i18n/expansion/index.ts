import type { Locale } from "../config";
import type { ExpansionDictionary } from "./types";
import { expansionEs } from "./es";
import { expansionEn } from "./en";

const EXPANSION_DICTIONARIES: Record<Locale, ExpansionDictionary> = {
  es: expansionEs,
  en: expansionEn,
};

export function getExpansionDictionary(locale: Locale): ExpansionDictionary {
  return EXPANSION_DICTIONARIES[locale] ?? EXPANSION_DICTIONARIES.es;
}

export * from "./types";
export { expansionEs, expansionEn };
