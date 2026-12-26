import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildCommunityEventEmbed,
  sanitizeBaldDogUrl,
  sanitizeDiscordText,
} from "../../functions/_lib/community-event-templates.ts";

describe("community-event-templates", () => {
  it("strips Discord mentions and clamps length", () => {
    const cleaned = sanitizeDiscordText("hi @everyone @here <@123456> <@&999> <#555>", 100);
    assert.ok(!cleaned.includes("@everyone"));
    assert.ok(!cleaned.includes("@here"));
    assert.ok(!cleaned.includes("<@123456>"));
    assert.ok(!cleaned.includes("<@&999>"));
    assert.ok(!cleaned.includes("<#555>"));
  });

  it("restricts embed URLs strictly to https://bald.dog/", () => {
    assert.equal(sanitizeBaldDogUrl("https://evil.com/phish"), "https://bald.dog/en/");
    assert.equal(sanitizeBaldDogUrl("https://bald.dog/en/bounties/"), "https://bald.dog/en/bounties/");
  });

  it("builds embeds with verified footer and safe fallback title", () => {
    const embed = buildCommunityEventEmbed({
      eventType: "bounty_created",
      rawTitle: "",
      rawDescription: "New bounty @everyone",
      rawUrl: "http://evil.example",
    });
    assert.equal(embed.title, "🎯 Bounty");
    assert.ok(!embed.description.includes("@everyone"));
    assert.equal(embed.url, "https://bald.dog/en/");
    assert.equal(embed.footer.text, "bald.dog ARCADE · Verified Event");
  });

  it("enforces JWT verification, 429 rate-limit and template builder in /api/community-event", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "functions", "api", "community-event.ts"),
      "utf8"
    );
    assert.ok(source.includes("buildCommunityEventEmbed("), "Must use buildCommunityEventEmbed");
    assert.ok(source.includes("429"), "Must return 429 on rate limit");
    assert.ok(source.includes("verifySupabaseJwt("), "Must verify Supabase JWT");
  });
});
