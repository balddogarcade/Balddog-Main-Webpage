import type { PagesContext } from "./env";
import {
  buildLocalizedShellPath,
  extractDynamicSegment,
  type SupportedLocale,
} from "./locale";
import { getSupabasePublicConfig, injectOpenGraphMeta } from "./og-meta";
import { serveStaticShellFallback } from "./spa-fallback";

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

export async function handleProfileRequest(
  context: PagesContext,
  locale?: SupportedLocale
): Promise<Response> {
  const shellRes = await serveStaticShellFallback(
    context,
    buildLocalizedShellPath("u", locale)
  );
  const url = new URL(context.request.url);
  const username = extractDynamicSegment(url.pathname, Boolean(locale));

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
    const image = `https://bald.dog/api/og?type=milestone&title=${encodeURIComponent(`@${profile.username}`)}&subtitle=${encodeURIComponent(`${points} PTS - ${total1cc} 1CC`)}&metric=${encodeURIComponent(`${total1cc} 1CC`)}&tag=${encodeURIComponent("BALD.DOG/U/" + profile.username.toUpperCase())}`;
    const bioSnippet = profile.bio?.trim()
      ? ` — ${profile.bio.trim().slice(0, 110)}`
      : "";
    const encodedUsername = encodeURIComponent(profile.username);
    const canonicalUrl = locale
      ? `https://bald.dog/${locale}/u/${encodedUsername}/`
      : `https://bald.dog/u/${encodedUsername}/`;
    const isEnglish = locale === "en";
    const formattedPoints = points.toLocaleString(isEnglish ? "en-US" : "es-ES");

    const html = await shellRes.text();
    const enriched = injectOpenGraphMeta(html, {
      ogType: "profile",
      title: isEnglish
        ? `@${profile.username} — Arcade Profile (${formattedPoints} pts) | bald.dog ARCADE`
        : `@${profile.username} — Perfil Arcade (${formattedPoints} pts) | bald.dog ARCADE`,
      description: isEnglish
        ? `Public profile of @${profile.username} on bald.dog ARCADE: ${formattedPoints} global points and ${total1cc} verified 1CC records${bioSnippet}.`
        : `Perfil público de @${profile.username} en bald.dog ARCADE: ${formattedPoints} puntos globales y ${total1cc} récords 1CC verificados${bioSnippet}.`,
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
