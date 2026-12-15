import type { PagesContext } from "../_lib/env";
import {
  getSupabasePublicConfig,
  injectOpenGraphMeta,
} from "../_lib/og-meta";
import { serveStaticShellFallback } from "../_lib/spa-fallback";

const USERNAME_GAME_ID_PATTERN =
  /^(.+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export async function onRequest(context: PagesContext): Promise<Response> {
  const shellRes = await serveStaticShellFallback(context, "/replays/_/");
  const url = new URL(context.request.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const replayId = segments[1] ? decodeURIComponent(segments[1]) : "";
  const match =
    replayId && replayId !== "_" ? replayId.match(USERNAME_GAME_ID_PATTERN) : null;

  if (!match) {
    return shellRes;
  }

  const config = getSupabasePublicConfig(context.env);
  if (!config) {
    return shellRes;
  }

  try {
    const [, username, gameId] = match;
    const gameRes = await fetch(
      `${config.supabaseUrl}/rest/v1/games?id=eq.${encodeURIComponent(gameId)}&select=title,system,cover_url,url_image_title&limit=1`,
      {
        headers: {
          apikey: config.anonKey,
          Authorization: `Bearer ${config.anonKey}`,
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
    const enriched = injectOpenGraphMeta(html, {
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
