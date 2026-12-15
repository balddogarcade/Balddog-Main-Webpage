import type { PagesContext } from "../../_lib/env";
import { resolveSupportedLocale } from "../../_lib/locale";
import { handleProfileRequest } from "../../_lib/u-handler";

export async function onRequest(context: PagesContext): Promise<Response> {
  const locale = resolveSupportedLocale(context.params.locale);
  if (!locale) {
    return context.next();
  }
  return handleProfileRequest(context, locale);
}
