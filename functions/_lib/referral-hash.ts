const REF_USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

export function isValidReferrerUsername(raw: unknown): boolean {
  if (typeof raw !== "string") return false;
  return REF_USERNAME_RE.test(raw.trim());
}

export function sanitizeReferralPath(raw: unknown): string {
  if (typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/";
  return trimmed.slice(0, 200);
}

/**
 * Derives a deterministic privacy-preserving SHA-256 visitor hash on the server
 * scoped to (IP, User-Agent, UTC day, server salt).
 */
export async function deriveServerVisitorHash(
  ip: string,
  userAgent: string,
  utcDay: string,
  salt: string
): Promise<string> {
  const input = `${ip.trim()}|${userAgent.trim().slice(0, 256)}|${utcDay}|${salt}`;
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
