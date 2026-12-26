import type { PagesEnv } from "./env";

export type DiscordWebhookChannel =
  | "gotw"
  | "bounties"
  | "guilds"
  | "milestones"
  | "moderation";

export const DISCORD_WEBHOOK_ENV_KEYS: Record<
  DiscordWebhookChannel,
  keyof PagesEnv
> = {
  gotw: "DISCORD_GOTW_WEBHOOK_URL",
  bounties: "DISCORD_BOUNTIES_WEBHOOK_URL",
  guilds: "DISCORD_GUILDS_WEBHOOK_URL",
  milestones: "DISCORD_MILESTONES_WEBHOOK_URL",
  moderation: "DISCORD_MODERATION_WEBHOOK_URL",
};

export const DISCORD_EMBED_COLORS: Record<DiscordWebhookChannel, number> = {
  gotw: 0xff8a00, // arcade-amber
  bounties: 0xff2a85, // arcade-magenta
  guilds: 0x06b6d4, // arcade-cyan
  milestones: 0xfafafa, // pure-white
  moderation: 0xef4444, // destructive red
};

export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordEmbed {
  title: string;
  description?: string;
  url?: string;
  color?: number;
  fields?: DiscordEmbedField[];
  footer?: { text: string };
  thumbnail?: { url: string };
  timestamp?: string;
}

export interface DiscordWebhookPayload {
  content?: string;
  username?: string;
  embeds?: DiscordEmbed[];
  allowed_mentions: { parse: [] };
}

function truncate(value: string, max: number): string {
  return value.length <= max ? value : `${value.slice(0, max - 1)}…`;
}

export function buildDiscordWebhookPayload(
  channel: DiscordWebhookChannel,
  input: {
    content?: string;
    username?: string;
    embeds?: DiscordEmbed[];
  }
): DiscordWebhookPayload {
  const sanitizedEmbeds = input.embeds?.slice(0, 10).map((embed) => ({
    ...embed,
    title: truncate(embed.title, 256),
    description: embed.description ? truncate(embed.description, 4096) : undefined,
    color: embed.color ?? DISCORD_EMBED_COLORS[channel],
    fields: embed.fields?.slice(0, 25).map((field) => ({
      name: truncate(field.name, 256),
      value: truncate(field.value, 1024),
      inline: field.inline,
    })),
    footer: embed.footer
      ? { text: truncate(embed.footer.text, 2048) }
      : { text: "bald.dog ARCADE" },
    timestamp: embed.timestamp ?? new Date().toISOString(),
  }));

  return {
    content: input.content ? truncate(input.content, 2000) : undefined,
    username: input.username ? truncate(input.username, 80) : "bald.dog ARCADE",
    embeds: sanitizedEmbeds,
    allowed_mentions: { parse: [] },
  };
}

export function resolveDiscordWebhookUrl(
  env: PagesEnv,
  channel: DiscordWebhookChannel
): string | null {
  const key = DISCORD_WEBHOOK_ENV_KEYS[channel];
  const raw = env[key];
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("https://discord.com/api/webhooks/")) {
    return null;
  }
  return trimmed;
}

export async function sendDiscordWebhook(
  env: PagesEnv,
  channel: DiscordWebhookChannel,
  input: {
    content?: string;
    username?: string;
    embeds?: DiscordEmbed[];
  },
  fetchImpl: typeof fetch = fetch
): Promise<{ ok: boolean; status?: number; skipped?: boolean }> {
  const url = resolveDiscordWebhookUrl(env, channel);
  if (!url) {
    return { ok: false, skipped: true };
  }

  const payload = buildDiscordWebhookPayload(channel, input);
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  return { ok: res.ok, status: res.status };
}
