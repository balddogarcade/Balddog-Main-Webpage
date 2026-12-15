import type { PagesContext } from "../_lib/env";
import {
  getSupabasePublicConfig,
  injectOpenGraphMeta,
} from "../_lib/og-meta";
import { serveStaticShellFallback } from "../_lib/spa-fallback";

interface PublicProfileMetaRow {
  username?: string;
  country_code?: string | null;
  bio?: string | null;
  global_points?: number;
  total_1cc?: number;
  high_scores?: Array<{
    game_title?: string;
    cover_url?: string | null;
  }>;
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const shellRes = await serveStaticShellFallback(context, "/u/_/");
  const url = new URL(context.request.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const username = segments[1] ? decodeURIComponent(segments[1]).trim() : "";

  if (!username || username === "_") {
    return shellRes;
  }

  const config = getSupabasePublicConfig(context.env);
  if (!config) {
    return shellRes;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);

    const profileRes = await fetch(
      `${config.supabaseUrl}/rest/v1/rpc/get_public_web_profile`,
      {
        method: "POST",
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ p_username: username }),
        signal: controller.signal,
      }
    );

    clearTimeout(timeout);

    if (!profileRes.ok) {
      return shellRes;
    }

    const profile = (await profileRes.json()) as PublicProfileMetaRow | null;
    if (!profile?.username) {
      return shellRes;
    }

    const points = Number(profile.global_points ?? 0);
    const total1cc = Number(profile.total_1cc ?? 0);
    const topScore = profile.high_scores?.[0];
    const image =
      topScore?.cover_url || "https://bald.dog/images/brand-logo-arcade.webp";
    const bioSnippet = profile.bio?.trim()
      ? ` — ${profile.bio.trim().slice(0, 110)}`
      : "";
    const canonicalUrl = `https://bald.dog/u/${encodeURIComponent(profile.username)}/`;

    const html = await shellRes.text();
    const enriched = injectOpenGraphMeta(html, {
      ogType: "profile",
      title: `@${profile.username} — Perfil Arcade (${points.toLocaleString("es-ES")} pts) | bald.dog ARCADE`,
      description: `Perfil público de @${profile.username} en bald.dog ARCADE: ${points.toLocaleString("es-ES")} puntos globales y ${total1cc} récords 1CC verificados${bioSnippet}.`,
      image,
      url: canonicalUrl,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "ProfilePage",
        url: canonicalUrl,
        mainEntity: {
          "@type": "Person",
          name: profile.username,
          alternateName: `@${profile.username}`,
          url: canonicalUrl,
          ...(profile.bio?.trim() ? { description: profile.bio.trim() } : {}),
        },
      },
    });

    const headers = new Headers(shellRes.headers);
    headers.set("content-type", "text/html; charset=utf-8");
    return new Response(enriched, {
      status: shellRes.status,
      headers,
    });
  } catch {
    return shellRes;
  }
}
