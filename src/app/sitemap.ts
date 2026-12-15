import { MetadataRoute } from "next";
import { getPublicCatalog } from "@/lib/games";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = "https://bald.dog";
  const currentDate = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/games/`,
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/rankings/`,
      lastModified: currentDate,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/rooms/`,
      lastModified: currentDate,
      changeFrequency: "always",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/wiki/`,
      lastModified: currentDate,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/privacy/`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms/`,
      lastModified: currentDate,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const games = await getPublicCatalog();
  const gameRoutes: MetadataRoute.Sitemap = games
    .filter((game) => Boolean(game.slug && game.slug !== "_"))
    .map((game) => ({
      url: `${baseUrl}/games/${encodeURIComponent(game.slug)}/`,
      lastModified: game.created_at ? new Date(game.created_at) : currentDate,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));

  return [...staticRoutes, ...gameRoutes];
}
