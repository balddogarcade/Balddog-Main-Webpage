import type { PagesContext } from "../../_lib/env";
import { handleClanRequest } from "../../_lib/clan-handler";
import { resolveSupportedLocale } from "../../_lib/locale";

export async function onRequest(context: PagesContext): Promise<Response> {
  const locale = resolveSupportedLocale(String(context.params.locale ?? "")) ?? "es";
  return handleClanRequest(context, locale);
}
