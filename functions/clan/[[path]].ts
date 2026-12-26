import type { PagesContext } from "../_lib/env";
import { handleClanRequest } from "../_lib/clan-handler";

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleClanRequest(context);
}
