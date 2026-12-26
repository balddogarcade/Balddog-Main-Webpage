import type { PagesContext } from "../_lib/env";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

const TYPE_ACCENTS: Record<string, { label: string; color: string }> = {
  record: { label: "VERIFIED 1CC RECORD", color: "#FF8A00" },
  bounty: { label: "WANTED · COMMUNITY BOUNTY", color: "#FF2A85" },
  clan: { label: "MECHA CLAN · VOXEL-BOT", color: "#06B6D4" },
  gotw: { label: "GAME OF THE WEEK", color: "#FF8A00" },
  milestone: { label: "ARCADE MILESTONE", color: "#FAFAFA" },
};

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawType = (url.searchParams.get("type") || "record").toLowerCase();
  const accent = TYPE_ACCENTS[rawType] ?? TYPE_ACCENTS.record;

  const title = escapeXml((url.searchParams.get("title") || "bald.dog ARCADE").slice(0, 56));
  const subtitle = escapeXml((url.searchParams.get("subtitle") || "Browser-native arcade preservation").slice(0, 88));
  const metric = escapeXml((url.searchParams.get("metric") || "").slice(0, 32));
  const tag = escapeXml((url.searchParams.get("tag") || "bald.dog").slice(0, 28));

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#050506"/>
  <rect x="32" y="32" width="1136" height="566" fill="#101012" stroke="#2A2A30" stroke-width="2"/>
  <rect x="32" y="32" width="1136" height="8" fill="${accent.color}"/>
  <text x="80" y="128" fill="${accent.color}" font-family="monospace" font-size="24" font-weight="700" letter-spacing="4">${accent.label}</text>
  <text x="80" y="250" fill="#FAFAFA" font-family="sans-serif" font-size="64" font-weight="800">${title}</text>
  <text x="80" y="320" fill="#C8C8D0" font-family="sans-serif" font-size="30">${subtitle}</text>
  ${metric ? `<rect x="80" y="385" width="460" height="96" fill="#050506" stroke="${accent.color}" stroke-width="2"/><text x="112" y="450" fill="${accent.color}" font-family="monospace" font-size="48" font-weight="700">${metric}</text>` : ""}
  <text x="80" y="545" fill="#8E8E98" font-family="monospace" font-size="22">${tag}</text>
  <text x="1120" y="545" text-anchor="end" fill="#FAFAFA" font-family="monospace" font-size="24" font-weight="700">bald.dog ARCADE</text>
</svg>`;

  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
