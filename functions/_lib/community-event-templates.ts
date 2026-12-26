export type CommunityEventType =
  | "bounty_created"
  | "bounty_settled"
  | "clan_created"
  | "clan_tier_up"
  | "milestone_rank"
  | "milestone_streak"
  | "content_reported";

export const COMMUNITY_EVENT_COLORS: Record<CommunityEventType, number> = {
  bounty_created: 0xff2a85,
  bounty_settled: 0x10b981,
  clan_created: 0x06b6d4,
  clan_tier_up: 0xff8a00,
  milestone_rank: 0xff8a00,
  milestone_streak: 0xf59e0b,
  content_reported: 0xef4444,
};

const EVENT_PREFIX: Record<CommunityEventType, string> = {
  bounty_created: "🎯 Bounty",
  bounty_settled: "🏆 Bounty Claimed",
  clan_created: "🤖 New Clan",
  clan_tier_up: "🤖 Mecha Upgrade",
  milestone_rank: "📈 Rank Up",
  milestone_streak: "🔥 Streak Milestone",
  content_reported: "⛔ Moderation Report",
};

/**
 * Strips Discord mass/user/role mentions and control chars from untrusted event text.
 */
export function sanitizeDiscordText(raw: unknown, maxLen: number): string {
  const s = typeof raw === "string" ? raw : "";
  return s
    .replace(/@everyone/gi, "everyone")
    .replace(/@here/gi, "here")
    .replace(/<@[!&]?\d+>/g, "[mention]")
    .replace(/<#\d+>/g, "[channel]")
    .replace(/\r/g, "")
    .trim()
    .slice(0, maxLen);
}

export function sanitizeBaldDogUrl(raw: unknown): string {
  if (typeof raw !== "string") return "https://bald.dog/en/";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://bald.dog/")) {
    return "https://bald.dog/en/";
  }
  return trimmed.slice(0, 300);
}

export function buildCommunityEventEmbed(params: {
  eventType: CommunityEventType;
  rawTitle?: unknown;
  rawDescription?: unknown;
  rawUrl?: unknown;
}) {
  const cleanedTitle = sanitizeDiscordText(params.rawTitle, 160);
  const title = cleanedTitle || EVENT_PREFIX[params.eventType];
  const description = sanitizeDiscordText(params.rawDescription, 700);
  const url = sanitizeBaldDogUrl(params.rawUrl);

  return {
    title,
    description,
    url,
    color: COMMUNITY_EVENT_COLORS[params.eventType],
    footer: {
      text: "bald.dog ARCADE · Verified Event",
    },
  };
}
