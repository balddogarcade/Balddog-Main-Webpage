import type { PagesContext } from "../_lib/env";
import { renderOgPng } from "../_lib/og-png";

const TYPE_ACCENTS: Record<string, string> = {
  record: "#FF8A00",
  bounty: "#FF2A85",
  clan: "#06B6D4",
  gotw: "#FF8A00",
  milestone: "#FAFAFA",
};

export async function onRequestGet(context: PagesContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawType = (url.searchParams.get("type") || "record").toLowerCase();
  const accent = TYPE_ACCENTS[rawType] ?? "#FF8A00";

  try {
    const pngBytes = renderOgPng(accent);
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
