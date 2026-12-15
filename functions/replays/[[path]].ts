import type { PagesContext } from "../_lib/env";
import { serveStaticShellFallback } from "../_lib/spa-fallback";

const USERNAME_GAME_ID_PATTERN =
  /^(.+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function injectReplayMeta(
  html: string,
  meta: { title: string; description: string; image: string; url: string }
): string {
  const safeTitle = escapeHtmlAttr(meta.title);
  const safeDesc = escapeHtmlAttr(meta.description);
  const safeImage = escapeHtmlAttr(meta.image);
  const safeUrl = escapeHtmlAttr(meta.url);

  const ogBlock = [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${safeTitle}" />`,
    `<meta property="og:description" content="${safeDesc}" />`,
    `<meta property="og:image" content="${safeImage}" />`,
    `<meta property="og:url" content="${safeUrl}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${safeTitle}" />`,
    `<meta name="twitter:description" content="${safeDesc}" />`,
    `<meta name="twitter:image" content="${safeImage}" />`,
  ].join("");

  return html
    .replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`)
    .replace(/<meta name="description" content="[^"]*"\s*\/?>/i, `<meta name="description" content="${safeDesc}" />`)
    .replace("</head>", `${ogBlock}</head>`);
}

export async function onRequest(context: PagesContext): Promise<Response> {
  const shellRes = await serveStaticShellFallback(context, "/replays/_/");
  const url = new URL(context.request.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const replayId = segments[1] ? decodeURIComponent(segments[1]) : "";
  const match = replayId && replayId !== "_" ? replayId.match(USERNAME_GAME_ID_PATTERN) : null;

  if (!match) {
    return shellRes;
  }

  const supabaseUrl = (
    context.env.SUPABASE_URL ||
    context.env.NEXT_PUBLIC_SUPABASE_URL ||
    ""
  ).replace(/\/+$/, "");
  const anonKey =
    context.env.SUPABASE_ANON_KEY ||
    context.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";

  if (!supabaseUrl || !anonKey) {
    return shellRes;
  }

  try {
    const [, username, gameId] = match;
    const gameRes = await fetch(
      `${supabaseUrl}/rest/v1/games?id=eq.${encodeURIComponent(gameId)}&select=title,system,cover_url,url_image_title&limit=1`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      }
    );

    if (!gameRes.ok) {
      return shellRes;
    }

    const rows = (await gameRes.json()) as Array<{
      title?: string;
      system?: string;
      cover_url?: string | null;
      url_image_title?: string | null;
    }>;
    const game = rows[0];
    if (!game?.title) {
      return shellRes;
    }

    const html = await shellRes.text();
    const image =
      game.cover_url ||
      game.url_image_title ||
      "https://bald.dog/images/brand-logo-arcade.webp";
    const enriched = injectReplayMeta(html, {
      title: `Repetición 1CC de @${username} en ${game.title} | bald.dog ARCADE`,
      description: `Mira la repetición verificada de @${username} jugando ${game.title}${game.system ? ` (${game.system})` : ""} directamente en tu navegador.`,
      image,
      url: url.toString(),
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
