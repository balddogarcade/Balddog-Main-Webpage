const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export interface DefaultProfilePayload {
  id: string;
  username: string;
  avatar_seed: string;
  is_anonymous: boolean;
}

/**
 * Builds the initial `profiles` row payload for a newly authenticated user
 * when no profile row exists yet (e.g. first OAuth login).
 */
export function buildDefaultProfilePayload(
  userId: string,
  rawUsername?: unknown
): DefaultProfilePayload {
  const shortId = userId.replace(/-/g, "").slice(0, 8);
  const candidate =
    typeof rawUsername === "string" ? rawUsername.trim() : "";
  const username = USERNAME_REGEX.test(candidate)
    ? candidate
    : `player_${shortId}`;

  return {
    id: userId,
    username,
    avatar_seed: `av_${shortId}`,
    is_anonymous: false,
  };
}
