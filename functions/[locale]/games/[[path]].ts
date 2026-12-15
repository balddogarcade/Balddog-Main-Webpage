import type { PagesContext } from "../../_lib/env";
import {
  buildLocalizedShellPath,
  resolveSupportedLocale,
} from "../../_lib/locale";
import { serveStaticShellFallback } from "../../_lib/spa-fallback";

export async function onRequest(context: PagesContext): Promise<Response> {
  const locale = resolveSupportedLocale(context.params.locale);
  if (!locale) {
    return context.next();
  }
  return serveStaticShellFallback(
    context,
    buildLocalizedShellPath("games", locale)
  );
}
