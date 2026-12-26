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

const EVENT_COLOR_MAP: Record<CommunityEventType, number> = {
  bounty_created: 0xff2a85,
  bounty_settled: 0x10b981,
  clan_created: 0x06b6d4,
  clan_tier_up: 0xff8a00,
  milestone_rank: 0xff8a00,
  milestone_streak: 0xf59e0b,
  content_reported: 0xef4444,
};

async function verifySupabaseJwt(
  env: PagesContext["env"],
  bearerToken: string
): Promise<boolean> {
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey || !bearerToken) return false;
  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        apikey: anonKey,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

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
  const token = authHeader.slice(7).trim();
  const isValid = await verifySupabaseJwt(context.env, token);
  if (!isValid) {
    return jsonResponse({ error: "Invalid session token" }, 401);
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
        color: EVENT_COLOR_MAP[eventType],
      },
    ],
  });

  return jsonResponse({ ok: result.ok, skipped: result.skipped ?? false }, result.ok || result.skipped ? 200 : 502);
}
