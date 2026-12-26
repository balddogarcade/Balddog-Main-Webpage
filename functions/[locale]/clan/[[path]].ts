import type { PagesContext } from "../../_lib/env";
import { buildLocalizedShellPath, resolveSupportedLocale } from "../../_lib/locale";
import { serveStaticShellFallback } from "../../_lib/spa-fallback";

export async function onRequest(context: PagesContext): Promise<Response> {
  const locale = resolveSupportedLocale(String(context.params.locale ?? ""));
  return serveStaticShellFallback(context, buildLocalizedShellPath("clan", locale));
}
