import type { PagesContext } from "../_lib/env";
import { serveStaticShellFallback } from "../_lib/spa-fallback";

export async function onRequest(context: PagesContext): Promise<Response> {
  return serveStaticShellFallback(context, "/es/clan/_/index.html");
}
