import type { PagesContext } from "./env";
import { buildLocalizedShellPath, extractDynamicSegment, type SupportedLocale } from "./locale";
import { getSupabasePublicConfig, injectOpenGraphMeta } from "./og-meta";
import { serveStaticShellFallback } from "./spa-fallback";

export async function handleClanRequest(
  context: PagesContext,
  locale?: SupportedLocale
): Promise<Response> {
  const shellRes = await serveStaticShellFallback(
    context,
    buildLocalizedShellPath("clan", locale)
  );
  const url = new URL(context.request.url);
  const slug = extractDynamicSegment(url.pathname, Boolean(locale));
  if (!slug || slug === "_") return shellRes;

  const config = getSupabasePublicConfig(context.env);
  if (!config) return shellRes;

  try {
    const res = await fetch(
      `${config.supabaseUrl}/rest/v1/clans?slug=eq.${encodeURIComponent(slug)}&select=name,tag,mecha_name,accumulated_power,description&limit=1`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
        },
      }
    );
    if (!res.ok) return shellRes;
    const rows = (await res.json()) as Array<{
      name?: string;
      tag?: string;
      mecha_name?: string;
      accumulated_power?: number;
      description?: string;
    }>;
    const clan = rows[0];
    if (!clan?.name) return shellRes;

    const html = await shellRes.text();
    const ogUrl = `https://bald.dog/api/og?type=clan&title=${encodeURIComponent(`[${clan.tag || "CLAN"}] ${clan.name}`)}`;
    const enriched = injectOpenGraphMeta(html, {
      title: `[${clan.tag || "CLAN"}] ${clan.name} — Mecha Clan | bald.dog ARCADE`,
      description:
        clan.description?.trim() ||
        `${clan.mecha_name || "Voxel-Bot Mecha"} · ${Number(clan.accumulated_power ?? 0)} PWR on bald.dog ARCADE.`,
      image: ogUrl,
      url: url.toString(),
    });

    const headers = new Headers(shellRes.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(enriched, { status: shellRes.status, headers });
  } catch {
    return shellRes;
  }
}
