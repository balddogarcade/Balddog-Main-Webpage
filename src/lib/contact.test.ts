import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  CONTACT_EMAIL,
  CONTACT_LIMITS,
  buildContactThreadName,
  isAllowedContactOrigin,
  isValidContactEmail,
  isValidContactTopic,
  sanitizeContactSnippet,
  validateContactInput,
} from "./contact.ts";

describe("contact helpers", () => {
  it("exposes hola@bald.dog as the official contact email", () => {
    assert.equal(CONTACT_EMAIL, "hola@bald.dog");
  });

  it("validates supported contact topics", () => {
    assert.equal(isValidContactTopic("general"), true);
    assert.equal(isValidContactTopic("support"), true);
    assert.equal(isValidContactTopic("partnership"), true);
    assert.equal(isValidContactTopic("press"), true);
    assert.equal(isValidContactTopic("legal"), true);
    assert.equal(isValidContactTopic("other"), true);
    assert.equal(isValidContactTopic("spam"), false);
    assert.equal(isValidContactTopic(""), false);
  });

  it("validates email addresses strictly", () => {
    assert.equal(isValidContactEmail("player@bald.dog"), true);
    assert.equal(isValidContactEmail("  user@example.com  "), true);
    assert.equal(isValidContactEmail("not-an-email"), false);
    assert.equal(isValidContactEmail("a@b"), false);
    assert.equal(isValidContactEmail("a@b.c"), false);
    assert.equal(
      isValidContactEmail(`${"a".repeat(CONTACT_LIMITS.emailMax)}@example.com`),
      false
    );
  });

  it("skips submissions when honeypot is filled or timing is suspiciously fast", () => {
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Bot",
        email: "bot@example.com",
        message: "Valid message body text",
        honeypot: "https://spam.example",
      }),
      { ok: true, skipped: true, reason: "honeypot" }
    );

    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Bot",
        email: "bot@example.com",
        message: "Valid message body text",
        elapsedMs: 250,
      }),
      { ok: true, skipped: true, reason: "too_fast" }
    );
  });

  it("rejects invalid topic, short name, invalid email, bad message length, and unsafe URLs", () => {
    assert.deepEqual(validateContactInput({ topic: "nope" }), {
      ok: false,
      error: "invalid_topic",
    });
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "A",
        email: "ok@example.com",
        message: "Valid message body",
      }),
      { ok: false, error: "name_too_short" }
    );
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Carlos",
        email: "bad-email",
        message: "Valid message body",
      }),
      { ok: false, error: "invalid_email" }
    );
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Carlos",
        email: "ok@example.com",
        message: "short",
      }),
      { ok: false, error: "message_too_short" }
    );
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Carlos",
        email: "ok@example.com",
        message: "a".repeat(CONTACT_LIMITS.messageMax + 1),
      }),
      { ok: false, error: "message_too_long" }
    );
    assert.deepEqual(
      validateContactInput({
        topic: "general",
        name: "Carlos",
        email: "ok@example.com",
        message: "Valid message body here",
        pageUrl: "javascript:alert(1)",
      }),
      { ok: false, error: "invalid_page_url" }
    );
  });

  it("accepts and normalizes valid contact input", () => {
    const result = validateContactInput({
      topic: "partnership",
      name: "  Carlos   Baeza ",
      email: "  PLAYER@EXAMPLE.COM ",
      subject: "  Alianza arcade  ",
      message: "  Hola, me gustaría colaborar con el proyecto.  ",
      pageUrl: "https://bald.dog/es/",
      locale: "es",
      viewport: "1440x900",
      captchaToken: " tok_abc ",
      elapsedMs: 5000,
    });
    assert.equal(result.ok, true);
    if (result.ok && !result.skipped) {
      assert.equal(result.data.topic, "partnership");
      assert.equal(result.data.name, "Carlos Baeza");
      assert.equal(result.data.email, "player@example.com");
      assert.equal(result.data.subject, "Alianza arcade");
      assert.equal(result.data.pageUrl, "https://bald.dog/es/");
      assert.equal(result.data.captchaToken, "tok_abc");
    }
  });

  it("checks allowed origins safely", () => {
    assert.equal(isAllowedContactOrigin("https://bald.dog"), true);
    assert.equal(isAllowedContactOrigin("https://www.bald.dog"), true);
    assert.equal(
      isAllowedContactOrigin("https://abc123.balddog-main-webpage.pages.dev"),
      true
    );
    assert.equal(isAllowedContactOrigin("http://localhost:3000"), true);
    assert.equal(isAllowedContactOrigin("https://evil.example"), false);
    assert.equal(isAllowedContactOrigin("not-a-url"), false);
    assert.equal(isAllowedContactOrigin(null), true);
  });

  it("builds Discord forum thread names within 100 chars", () => {
    const short = buildContactThreadName({
      topic: "general",
      name: "Carlos",
      subject: "Consulta sobre torneo",
      message: "Mensaje de prueba",
    });
    assert.equal(short, "[Consulta general] Carlos — Consulta sobre torneo");

    const long = buildContactThreadName({
      topic: "press",
      name: "Revista Retro Gaming Internacional",
      message: "x".repeat(200),
    });
    assert.ok(long.length <= CONTACT_LIMITS.threadNameMax);
    assert.ok(long.endsWith("…"));
  });

  it("sanitizes header snippets cleanly", () => {
    assert.equal(
      sanitizeContactSnippet("  Mozilla/5.0\n\tChrome  ", 40),
      "Mozilla/5.0 Chrome"
    );
    assert.equal(sanitizeContactSnippet("   "), null);
    const truncated = sanitizeContactSnippet("a".repeat(20), 10);
    assert.equal(truncated?.length, 10);
    assert.ok(truncated?.endsWith("…"));
  });
});
