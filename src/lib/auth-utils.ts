export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

/**
 * Validates that a username matches the backend contract (3-20 alphanumeric/underscore chars).
 */
export function isValidUsername(username: string): boolean {
  return USERNAME_REGEX.test(username.trim());
}

/**
 * Ensures post-auth redirect targets are safe internal relative paths.
 */
export function sanitizeRedirectPath(nextPath: string | null | undefined): string {
  if (!nextPath) return "/";
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/";
  }
  return trimmed;
}
