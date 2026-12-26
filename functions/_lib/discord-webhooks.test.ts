import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildDiscordWebhookPayload,
  DISCORD_EMBED_COLORS,
  resolveDiscordWebhookUrl,
  sendDiscordWebhook,
} from "./discord-webhooks.ts";

describe("discord-webhooks", () => {
  it("always sets allowed_mentions.parse to [] and applies channel color", () => {
    const payload = buildDiscordWebhookPayload("bounties", {
      embeds: [
        {
          title: "X".repeat(300),
          description: "Y".repeat(10),
          fields: [{ name: "Pozo", value: "250 AP", inline: true }],
        },
      ],
    });
    assert.deepEqual(payload.allowed_mentions, { parse: [] });
    assert.equal(payload.embeds?.[0].color, DISCORD_EMBED_COLORS.bounties);
    assert.equal(payload.embeds?.[0].title.length, 256);
    assert.equal(payload.embeds?.[0].footer?.text, "bald.dog ARCADE");
  });

  it("validates Discord webhook URL prefix strictly", () => {
    assert.equal(
      resolveDiscordWebhookUrl(
        { DISCORD_GOTW_WEBHOOK_URL: "https://example.com/hook" },
        "gotw"
      ),
      null
    );
    assert.equal(
      resolveDiscordWebhookUrl(
        { DISCORD_GOTW_WEBHOOK_URL: "https://discord.com/api/webhooks/123/abc" },
        "gotw"
      ),
      "https://discord.com/api/webhooks/123/abc"
    );
  });

  it("skips sending when secret is missing and posts JSON when configured", async () => {
    const skipped = await sendDiscordWebhook({}, "guilds", { content: "hi" });
    assert.equal(skipped.skipped, true);
    assert.equal(skipped.ok, false);

    let capturedUrl = "";
    let capturedBody = "";
    const fakeFetch: typeof fetch = async (url, init) => {
      capturedUrl = String(url);
      capturedBody = String(init?.body ?? "");
      return new Response(null, { status: 204 });
    };

    const result = await sendDiscordWebhook(
      { DISCORD_MILESTONES_WEBHOOK_URL: "https://discord.com/api/webhooks/999/tok" },
      "milestones",
      { content: "New milestone!" },
      fakeFetch
    );
    assert.equal(result.ok, true);
    assert.equal(result.status, 204);
    assert.equal(capturedUrl, "https://discord.com/api/webhooks/999/tok");
    const parsed = JSON.parse(capturedBody);
    assert.deepEqual(parsed.allowed_mentions, { parse: [] });
  });
});
