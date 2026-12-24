import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  BUG_REPORT_LIMITS,
  buildBugReportThreadName,
  extractGameSlugFromPath,
  isValidBugCategory,
  sanitizeHeaderSnippet,
  validateBugReportInput,
} from "./bug-report.ts";

describe("bug-report helpers", () => {
  it("validates supported categories", () => {
    assert.equal(isValidBugCategory("game_rom"), true);
    assert.equal(isValidBugCategory("leaderboard"), true);
    assert.equal(isValidBugCategory("web_ui"), true);
    assert.equal(isValidBugCategory("netplay"), true);
    assert.equal(isValidBugCategory("other"), true);
    assert.equal(isValidBugCategory("unknown"), false);
    assert.equal(isValidBugCategory(""), false);
  });

  it("skips submissions when honeypot is filled", () => {
    const result = validateBugReportInput({
      category: "web_ui",
      description: "Valid description text",
      honeypot: "http://spam.example",
    });
    assert.deepEqual(result, { ok: true, skipped: true, reason: "honeypot" });
  });

  it("rejects short or overly long descriptions", () => {
    assert.deepEqual(
      validateBugReportInput({ category: "other", description: "corto" }),
      { ok: false, error: "description_too_short" }
    );
    assert.deepEqual(
      validateBugReportInput({
        category: "other",
        description: "a".repeat(BUG_REPORT_LIMITS.descriptionMax + 1),
      }),
      { ok: false, error: "description_too_long" }
    );
  });

  it("rejects non-http(s) page URLs", () => {
    assert.deepEqual(
      validateBugReportInput({
        category: "web_ui",
        description: "A valid bug description here",
        pageUrl: "javascript:alert(1)",
      }),
      { ok: false, error: "invalid_page_url" }
    );
  });

  it("accepts and trims valid input", () => {
    const result = validateBugReportInput({
      category: "game_rom",
      title: "  Pantalla negra  ",
      game: "  mslugx ",
      description: "  Al iniciar el nivel 1 se congela la pantalla.  ",
      pageUrl: "https://bald.dog/games/mslugx/",
      locale: "es",
      viewport: "1440x900",
      captchaToken: " tok_123 ",
    });
    assert.equal(result.ok, true);
    if (result.ok && !result.skipped) {
      assert.equal(result.data.category, "game_rom");
      assert.equal(result.data.title, "Pantalla negra");
      assert.equal(result.data.game, "mslugx");
      assert.equal(result.data.pageUrl, "https://bald.dog/games/mslugx/");
      assert.equal(result.data.captchaToken, "tok_123");
    }
  });

  it("builds Discord forum thread names within 100 chars", () => {
    const short = buildBugReportThreadName({
      category: "game_rom",
      title: "Sin audio",
      game: "mslugx",
      description: "No se escucha la música",
    });
    assert.equal(short, "[Juego / ROM] mslugx — Sin audio");

    const long = buildBugReportThreadName({
      category: "leaderboard",
      game: "metal-slug-super-vehicle-001",
      description: "x".repeat(200),
    });
    assert.ok(long.length <= BUG_REPORT_LIMITS.threadNameMax);
    assert.ok(long.endsWith("…"));
  });

  it("extracts game slugs from localized and default routes", () => {
    assert.equal(extractGameSlugFromPath("/games/mslugx/"), "mslugx");
    assert.equal(extractGameSlugFromPath("/en/games/dino"), "dino");
    assert.equal(extractGameSlugFromPath("/games/_/"), null);
    assert.equal(extractGameSlugFromPath("/rankings/"), null);
  });

  it("sanitizes header snippets", () => {
    assert.equal(sanitizeHeaderSnippet("  Mozilla/5.0\n\tChrome  ", 40), "Mozilla/5.0 Chrome");
    assert.equal(sanitizeHeaderSnippet("   "), null);
    const truncated = sanitizeHeaderSnippet("a".repeat(20), 10);
    assert.equal(truncated?.length, 10);
    assert.ok(truncated?.endsWith("…"));
  });
});
