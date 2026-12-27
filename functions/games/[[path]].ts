import type { PagesContext } from "../_lib/env";
import {
  buildLocalizedShellPath,
  resolveAcceptLanguageLocale,
} from "../_lib/locale";
import { serveStaticShellFallback } from "../_lib/spa-fallback";

export async function onRequest(context: PagesContext): Promise<Response> {
  const locale = resolveAcceptLanguageLocale(
    context.request.headers.get("Accept-Language")
  );
  return serveStaticShellFallback(
    context,
    buildLocalizedShellPath("games", locale)
  );
}
