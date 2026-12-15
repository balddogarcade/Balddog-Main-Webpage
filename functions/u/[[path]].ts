import type { PagesContext } from "../_lib/env";
import { handleProfileRequest } from "../_lib/u-handler";

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleProfileRequest(context);
}
