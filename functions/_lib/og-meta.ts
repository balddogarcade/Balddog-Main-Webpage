import type { PagesEnv } from "./env";

export interface OpenGraphMetaInput {
  title: string;
  description: string;
  image: string;
  url: string;
  ogType?: "website" | "profile" | "article";
  jsonLd?: Record<string, unknown>;
}

export function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function getSupabasePublicConfig(env: PagesEnv): {
  supabaseUrl: string;
  anonKey: string;
} | null {
  const supabaseUrl = (
    env.SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).replace(/\/+$/, "");
  const anonKey =
    env.SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";

  if (!supabaseUrl || !anonKey) {
    return null;
  }
  return { supabaseUrl, anonKey };
}

export function injectOpenGraphMeta(
  html: string,
  meta: OpenGraphMetaInput
): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeImage = escapeHtmlAttr(meta.image);
  const safeUrl = escapeHtmlAttr(meta.url);
  const ogType = meta.ogType ?? "website";

  const isPng = meta.image.includes("/api/og") || meta.image.toLowerCase().endsWith(".png");
  const ogTags = [
    `<link rel="canonical" href="${safeUrl}" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:site_name" content="bald.dog ARCADE" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    ...(isPng ? [`<meta property="og:image:type" content="image/png" />`] : []),
    `<meta property="og:image:alt" content="${safeTitle}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:site" content="@BaldDogArcade" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
  ];

  if (meta.jsonLd) {
    const jsonString = JSON.stringify(meta.jsonLd).replaceAll("<", "\\u003c");
    ogTags.push(`<script type="application/ld+json">${jsonString}</script>`);
  }

  return html
    .replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${safeDesc}" />`
    )
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, "")
    .replace(
      /<meta\s+(?:property="og:(?:type|site_name|title|description|url|image(?::width|:height|:alt)?)"|name="twitter:(?:card|site|title|description|image)")\s+content="[^"]*"\s*\/?>/gi,
      ""
    )
    .replace("</head>", `${ogTags.join("")}</head>`);
}
