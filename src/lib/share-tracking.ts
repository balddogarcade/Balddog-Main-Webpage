import { trackMissionEvent } from "@/lib/mission-events";
import { buildShareUrlWithRef } from "@/lib/share-url";

/**
 * Copies the `?ref=`-tagged share URL to clipboard and fires `share_link` mission tracking
 * when a signed-in user performs the share action.
 */
export async function copyShareUrlWithTracking(
  rawUrl: string,
  username: string | null | undefined,
  source: string
): Promise<string> {
  const finalUrl = buildShareUrlWithRef(rawUrl, username);
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(finalUrl);
    } catch {
      // Clipboard may be blocked in insecure or unfocused contexts
    }
  }
  if (username) {
    trackMissionEvent("share_link", { source });
  }
  return finalUrl;
}
