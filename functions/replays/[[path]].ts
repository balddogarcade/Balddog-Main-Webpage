import type { PagesContext } from "../_lib/env";
import { handleReplayRequest } from "../_lib/replays-handler";

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleReplayRequest(context);
}
