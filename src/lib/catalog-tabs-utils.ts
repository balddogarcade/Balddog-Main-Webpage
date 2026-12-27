import type { Locale } from "@/i18n/config";

export const CATALOG_TABS = ["catalog", "gotw", "collections", "bounties"] as const;

export type CatalogTab = (typeof CATALOG_TABS)[number];

export interface CatalogTabMeta {
  label: string;
  title: string;
  description: string;
}

export const CATALOG_TAB_META: Record<Locale, Record<CatalogTab, CatalogTabMeta>> = {
  es: {
    catalog: {
      label: "Catálogo",
      title: "Catálogo Arcade NeoGeo y CPS2 — Juega Gratis",
      description:
        "Explora el catálogo completo de clásicos arcade NeoGeo y CPS2 en bald.dog ARCADE. Juega gratis directo en tu navegador.",
    },
    gotw: {
      label: "GOTW",
      title: "Juego de la Semana (GOTW)",
      description:
        "Participa en el Juego de la Semana autogestionado y vota por el próximo título clásico de bald.dog ARCADE.",
    },
    collections: {
      label: "Colecciones",
      title: "Colecciones",
      description: "Listas curadas oficiales y de la comunidad arcade.",
    },
    bounties: {
      label: "Bounties",
      title: "Bounties",
      description:
        "Explora recompensas comunitarias en Arcade Points (AP) con escrow automático y quema deflacionaria del 5%.",
    },
  },
  en: {
    catalog: {
      label: "Catalog",
      title: "NeoGeo & CPS2 Arcade Catalog — Play Free",
      description:
        "Browse the complete NeoGeo and CPS2 classic arcade catalog on bald.dog ARCADE. Play free directly in your browser.",
    },
    gotw: {
      label: "GOTW",
      title: "Game of the Week (GOTW)",
      description:
        "Compete in the self-managing Game of the Week and vote for next week's classic title on bald.dog ARCADE.",
    },
    collections: {
      label: "Collections",
      title: "Collections",
      description: "Curated official and community arcade game collections.",
    },
    bounties: {
      label: "Bounties",
      title: "Bounties",
      description:
        "Browse community-funded Arcade Points (AP) bounties with automatic escrow and 5% deflationary burn.",
    },
  },
};

const TAB_ALIASES: Record<string, CatalogTab> = {
  catalog: "catalog",
  catalogo: "catalog",
  games: "catalog",
  gotw: "gotw",
  collections: "collections",
  colecciones: "collections",
  bounties: "bounties",
};

/**
 * Resolves a tab slug or query alias into a valid CatalogTab, defaulting to `"catalog"`.
 */
export function resolveCatalogTab(param: string | null | undefined): CatalogTab {
  const normalized = param?.trim().toLowerCase();
  if (!normalized) return "catalog";
  return TAB_ALIASES[normalized] ?? "catalog";
}

/**
 * Builds the canonical static URL for a catalog tab.
 */
export function buildCatalogTabUrl(
  tab: CatalogTab,
  locale?: Locale
): string {
  const prefix = locale ? `/${locale}` : "";
  if (tab === "catalog") {
    return `${prefix}/games/`;
  }
  return `${prefix}/games/${tab}/`;
}
