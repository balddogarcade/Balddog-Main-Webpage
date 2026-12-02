import type { PagesContext } from "./env";

export async function serveStaticShellFallback(
  context: PagesContext,
  shellPath: string
): Promise<Response> {
  const res = await context.next();
  if (res.status !== 404 || !context.env.ASSETS) {
    return res;
  }
  const target = new URL(shellPath, context.request.url);
  return context.env.ASSETS.fetch(target);
}
