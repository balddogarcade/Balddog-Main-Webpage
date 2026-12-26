const PENDING_REF_KEY = "balddog_pending_ref_v1";
const VISITOR_HASH_KEY = "balddog_visitor_hash_v1";

/**
 * Extracts and normalizes a `?ref=<username>` query parameter.
 * Returns null if missing or malformed.
 */
export function extractReferralParam(search: string): string | null {
  if (!search) return null;
  try {
    const params = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
    const raw = params.get("ref")?.trim().toLowerCase() ?? "";
    if (!/^[a-z0-9_.-]{3,32}$/.test(raw)) return null;
    return raw;
  } catch {
    return null;
  }
}

export function getOrCreateVisitorHash(): string {
  if (typeof window === "undefined") return "ssr-visitor-00";
  try {
    const existing = window.localStorage.getItem(VISITOR_HASH_KEY);
    if (existing && existing.length >= 12) return existing;
    const bytes = new Uint8Array(12);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    const generated = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(VISITOR_HASH_KEY, generated);
    return generated;
  } catch {
    return `anon-${Date.now().toString(36)}`;
  }
}

export function persistPendingReferrer(username: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PENDING_REF_KEY, username.trim().toLowerCase());
  } catch {
    // Ignore storage errors
  }
}

export function consumePendingReferrer(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(PENDING_REF_KEY);
    if (!value) return null;
    window.localStorage.removeItem(PENDING_REF_KEY);
    return extractReferralParam(`?ref=${encodeURIComponent(value)}`);
  } catch {
    return null;
  }
}

export function peekPendingReferrer(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(PENDING_REF_KEY);
    if (!value) return null;
    return extractReferralParam(`?ref=${encodeURIComponent(value)}`);
  } catch {
    return null;
  }
}
