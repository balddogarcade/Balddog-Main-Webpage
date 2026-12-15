import { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/profile/",
        "/es/profile/",
        "/en/profile/",
        "/auth/",
        "/api/",
        "/games/_/",
        "/es/games/_/",
        "/en/games/_/",
        "/replays/_/",
        "/es/replays/_/",
        "/en/replays/_/",
        "/room/_/",
        "/es/room/_/",
        "/en/room/_/",
        "/u/_/",
        "/es/u/_/",
        "/en/u/_/",
      ],
    },
    sitemap: "https://bald.dog/sitemap.xml",
  };
}
