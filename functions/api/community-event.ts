import { jsonResponse, type PagesContext } from "../_lib/env";
import {
  sendDiscordWebhook,
  type DiscordWebhookChannel,
} from "../_lib/discord-webhooks";

type CommunityEventType =
  | "bounty_created"
  | "bounty_settled"
  | "clan_created"
  | "clan_tier_up"
  | "milestone_rank"
  | "milestone_streak"
  | "content_reported";

const EVENT_CHANNEL_MAP: Record<CommunityEventType, DiscordWebhookChannel> = {
  bounty_created: "bounties",
  bounty_settled: "bounties",
  clan_created: "guilds",
  clan_tier_up: "guilds",
  milestone_rank: "milestones",
  milestone_streak: "milestones",
  content_reported: "moderation",
};

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let body: {
    type?: CommunityEventType;
    title?: string;
    description?: string;
    url?: string;
  };
  try {
    body = (await context.request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "Invalid JSON body" }, 400);
  }

  const eventType = body.type;
  if (!eventType || !(eventType in EVENT_CHANNEL_MAP)) {
    return jsonResponse({ error: "Unsupported event type" }, 400);
  }

  const authHeader = context.request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return jsonResponse({ error: "Unauthorized" }, 401);
  }

  const channel = EVENT_CHANNEL_MAP[eventType];
  const title = String(body.title || `Arcade Event: ${eventType}`).slice(0, 200);
  const description = String(body.description || "").slice(0, 1000);
  const targetUrl =
    typeof body.url === "string" && body.url.startsWith("https://bald.dog/")
      ? body.url
      : "https://bald.dog/en/";

  const result = await sendDiscordWebhook(context.env, channel, {
    embeds: [
      {
        title,
        description,
        url: targetUrl,
      },
    ],
  });

  return jsonResponse({ ok: result.ok, skipped: result.skipped ?? false }, result.ok || result.skipped ? 200 : 502);
}
