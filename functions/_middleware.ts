import type { PagesContext } from "./_lib/env";
import {
  isEnglishPathname,
  resolveLegacyRedirectPath,
} from "./_lib/locale";

declare const HTMLRewriter:
  | {
      new (): {
        on(
          selector: string,
          handlers: {
            element(el: { setAttribute(name: string, value: string): void }): void;
          }
        ): { transform(response: Response): Response };
      };
    }
  | undefined;

export async function onRequest(context: PagesContext): Promise<Response> {
  const { request } = context;
  const url = new URL(request.url);

  if (request.method === "GET" || request.method === "HEAD") {
    const redirectPath = resolveLegacyRedirectPath(
      url.pathname,
      request.headers.get("Accept-Language")
    );
    if (redirectPath) {
      const target = new URL(`${redirectPath}${url.search}`, url.origin);
      return new Response(null, {
        status: 302,
        headers: {
          Location: target.toString(),
          Vary: "Accept-Language",
        },
      });
    }
  }

  const response = await context.next();

  if (
    !isEnglishPathname(url.pathname) ||
    typeof HTMLRewriter === "undefined"
  ) {
    return response;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/html")) {
    return response;
  }

  return new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", "en");
      },
    })
    .transform(response);
}
