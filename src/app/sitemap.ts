import { MetadataRoute } from "next";
import { getPublicCatalog } from "@/lib/games";
import { getAllWikiDocuments } from "@/lib/wiki-content";
import { RANKINGS_TABS } from "@/lib/rankings-url-utils";
import { LOCALES, localizePath } from "@/i18n";

export const dynamic = "force-static";

const BASE_URL = "https://bald.dog";

function buildLanguageAlternates(path: string): Record<string, string> {
  return {
    es: `${BASE_URL}${localizePath(path, "es")}`,
    en: `${BASE_URL}${localizePath(path, "en")}`,
    "x-default": `${BASE_URL}${localizePath(path, "es")}`,
  };
}

function expandLocalizedEntries(
  path: string,
  options: {
    lastModified: Date;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  },
): MetadataRoute.Sitemap {
  const languages = buildLanguageAlternates(path);
  return LOCALES.map((locale) => ({
    url: `${BASE_URL}${localizePath(path, locale)}`,
    lastModified: options.lastModified,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: { languages },
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const currentDate = new Date();

  const staticPaths: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/games/", changeFrequency: "daily", priority: 0.9 },
    { path: "/games/gotw/", changeFrequency: "daily", priority: 0.8 },
    { path: "/games/collections/", changeFrequency: "weekly", priority: 0.7 },
    { path: "/games/bounties/", changeFrequency: "daily", priority: 0.8 },
    { path: "/rankings/", changeFrequency: "daily", priority: 0.9 },
    { path: "/pulse/", changeFrequency: "hourly", priority: 0.8 },
    { path: "/clans/", changeFrequency: "daily", priority: 0.8 },
    { path: "/rooms/", changeFrequency: "always", priority: 0.8 },
    { path: "/wiki/", changeFrequency: "weekly", priority: 0.8 },
  ];

  const staticRoutes = staticPaths.flatMap((entry) =>
    expandLocalizedEntries(entry.path, {
      lastModified: currentDate,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
    }),
  );

  const rankingsRoutes = RANKINGS_TABS.flatMap((tab) =>
    expandLocalizedEntries(`/rankings/${tab}/`, {
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 0.9,
    }),
  );

  const wikiRoutes = getAllWikiDocuments("es").flatMap((doc) =>
    expandLocalizedEntries(`/wiki/${encodeURIComponent(doc.meta.slug)}/`, {
      lastModified: new Date(doc.meta.updatedAt),
      changeFrequency: "monthly",
      priority: 0.8,
    }),
  );

  const games = await getPublicCatalog();
  const gameRoutes = games
    .filter((game) => Boolean(game.slug && game.slug !== "_"))
    .flatMap((game) =>
      expandLocalizedEntries(`/games/${encodeURIComponent(game.slug)}/`, {
        lastModified: game.created_at ? new Date(game.created_at) : currentDate,
        changeFrequency: "weekly",
        priority: 0.8,
      }),
    );

  return [...staticRoutes, ...rankingsRoutes, ...wikiRoutes, ...gameRoutes];
}
