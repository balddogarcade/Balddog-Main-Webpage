const VALID_REF_USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

/**
 * Appends `?ref=<username>` to a share URL (preserving existing query params and hash)
 * when the username is valid and no `ref` param is already present.
 */
export function buildShareUrlWithRef(rawUrl: string, username?: string | null): string {
  const cleanUser = username?.trim();
  if (!cleanUser || !VALID_REF_USERNAME_RE.test(cleanUser)) {
    return rawUrl;
  }

  try {
    const isAbsolute = /^https?:\/\//i.test(rawUrl);
    const base = isAbsolute ? undefined : "https://bald.dog";
    const parsed = new URL(rawUrl, base);
    if (!parsed.searchParams.has("ref")) {
      parsed.searchParams.set("ref", cleanUser.toLowerCase());
    }
    return isAbsolute
      ? parsed.toString()
      : `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return rawUrl;
  }
}
