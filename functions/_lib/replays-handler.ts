import type { PagesContext } from "./env";
import {
  buildLocalizedShellPath,
  extractDynamicSegment,
  type SupportedLocale,
} from "./locale";
import { getSupabasePublicConfig, injectOpenGraphMeta } from "./og-meta";
import { serveStaticShellFallback } from "./spa-fallback";

const USERNAME_GAME_ID_PATTERN =
  /^(.+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export async function handleReplayRequest(
  context: PagesContext,
  locale?: SupportedLocale
): Promise<Response> {
  const shellRes = await serveStaticShellFallback(
    context,
    buildLocalizedShellPath("replays", locale)
  );
  const url = new URL(context.request.url);
  const replayId = extractDynamicSegment(url.pathname, Boolean(locale));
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
    const systemSuffix = game.system ? ` (${game.system})` : "";
    const image = `https://bald.dog/api/og?type=record&title=${encodeURIComponent(game.title)}&subtitle=${encodeURIComponent(`@${username}${systemSuffix}`)}&metric=${encodeURIComponent("VERIFIED 1CC")}&tag=${encodeURIComponent("BALD.DOG/REPLAYS")}`;
    const isEnglish = locale === "en";
    const enriched = injectOpenGraphMeta(html, {
      title: isEnglish
        ? `1CC Replay by @${username} in ${game.title} | bald.dog ARCADE`
        : `Repetición 1CC de @${username} en ${game.title} | bald.dog ARCADE`,
      description: isEnglish
        ? `Watch @${username}'s verified replay playing ${game.title}${systemSuffix} directly in your browser.`
        : `Mira la repetición verificada de @${username} jugando ${game.title}${systemSuffix} directamente en tu navegador.`,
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
