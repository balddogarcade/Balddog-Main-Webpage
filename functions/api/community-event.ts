import { jsonResponse, type PagesContext } from "../_lib/env";
import { getSupabasePublicConfig } from "../_lib/og-meta";
import {
  sendDiscordWebhook,
  type DiscordWebhookChannel,
} from "../_lib/discord-webhooks";
import {
  buildCommunityEventEmbed,
  type CommunityEventType,
} from "../_lib/community-event-templates";

const EVENT_CHANNEL_MAP: Record<CommunityEventType, DiscordWebhookChannel> = {
  bounty_created: "bounties",
  bounty_settled: "bounties",
  clan_created: "guilds",
  clan_tier_up: "guilds",
  milestone_rank: "milestones",
  milestone_streak: "milestones",
  content_reported: "moderation",
};

const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_EVENTS = 6;
const userEventHits = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (userEventHits.get(userId) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_EVENTS) {
    userEventHits.set(userId, recent);
    return true;
  }
  recent.push(now);
  userEventHits.set(userId, recent);
  return false;
}

async function verifySupabaseJwt(
  env: PagesContext["env"],
  bearerToken: string
): Promise<{ status: "ok"; userId: string } | { status: "invalid" | "unconfigured" }> {
  const config = getSupabasePublicConfig(env);
  if (!config) return { status: "unconfigured" };
  if (!bearerToken) return { status: "invalid" };
  try {
    const res = await fetch(`${config.supabaseUrl}/auth/v1/user`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${bearerToken}`,
        apikey: config.anonKey,
      },
    });
    if (!res.ok) return { status: "invalid" };
    const user = (await res.json()) as { id?: string };
    if (!user?.id) return { status: "invalid" };
    return { status: "ok", userId: user.id };
  } catch {
    return { status: "invalid" };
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
  const auth = await verifySupabaseJwt(context.env, token);
  if (auth.status === "unconfigured") {
    return jsonResponse({ error: "Supabase auth verification not configured" }, 500);
  }
  if (auth.status !== "ok") {
    return jsonResponse({ error: "Invalid session token" }, 401);
  }

  if (isRateLimited(auth.userId)) {
    return jsonResponse({ error: "Too many community events. Please wait a few minutes." }, 429);
  }

  const channel = EVENT_CHANNEL_MAP[eventType];
  const embed = buildCommunityEventEmbed({
    eventType,
    rawTitle: body.title,
    rawDescription: body.description,
    rawUrl: body.url,
  });

  const result = await sendDiscordWebhook(context.env, channel, {
    embeds: [embed],
  });

  return jsonResponse({ ok: result.ok, skipped: result.skipped ?? false }, result.ok || result.skipped ? 200 : 502);
}
