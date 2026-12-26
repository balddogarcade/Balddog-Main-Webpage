import type { PagesContext } from "../_lib/env";
import { renderOgPng } from "../_lib/og-png";

const TYPE_META: Record<string, { kicker: string; accent: string }> = {
  record: { kicker: "VERIFIED 1CC RECORD", accent: "#FF8A00" },
  bounty: { kicker: "WANTED - COMMUNITY BOUNTY", accent: "#FF2A85" },
  clan: { kicker: "MECHA CLAN - VOXEL-BOT", accent: "#06B6D4" },
  gotw: { kicker: "GAME OF THE WEEK", accent: "#FF8A00" },
  milestone: { kicker: "ARCADE PLAYER PROFILE", accent: "#FAFAFA" },
  pulse: { kicker: "ARCADE PULSE", accent: "#FF2A85" },
  collections: { kicker: "CURATED COLLECTIONS", accent: "#FF8A00" },
};

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawType = (url.searchParams.get("type") || "record").toLowerCase();
  const meta = TYPE_META[rawType] ?? TYPE_META.record!;

  const title = url.searchParams.get("title") || "BALD.DOG ARCADE";
  const subtitle = url.searchParams.get("subtitle") || "BROWSER-NATIVE ARCADE PRESERVATION";
  const metric = url.searchParams.get("metric") || "";
  const tag = url.searchParams.get("tag") || "BALD.DOG";

  try {
    const pngBytes = renderOgPng({
      accentHex: meta.accent,
      kicker: meta.kicker,
      title,
      subtitle,
      metric,
      tag,
    });
    const body = pngBytes.slice().buffer as ArrayBuffer;
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600, s-maxage=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return Response.redirect("https://bald.dog/images/og-default.png", 302);
  }
}
