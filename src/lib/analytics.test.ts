import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  dispatchGtagEvent,
  dispatchGtagUser,
  ensureGtagInitialized,
  isDoNotTrackEnabled,
  resetGtagStateForTests,
  resolveContentGroup,
  sanitizeAnalyticsParams,
  sanitizeDiagnosticString,
  sanitizeTraceAttributes,
} from "./analytics-utils.ts";

describe("analytics helpers", () => {
  it("sanitizeAnalyticsParams strips undefined values", () => {
    const result = sanitizeAnalyticsParams({
      source: "hero",
      label: undefined,
      count: 3,
      external: false,
    });

    assert.deepEqual(result, {
      source: "hero",
      count: 3,
      external: false,
    });
  });

  it("sanitizeAnalyticsParams truncates strings to 100 chars", () => {
    const longString = "a".repeat(150);
    const result = sanitizeAnalyticsParams({ label: longString });

    assert.equal(result?.label, "a".repeat(100));
  });

  it("sanitizeAnalyticsParams returns undefined when all values are undefined", () => {
    const result = sanitizeAnalyticsParams({ a: undefined, b: undefined });
    assert.equal(result, undefined);
  });

  it("sanitizeDiagnosticString redacts emails, bearer tokens, and JWTs", () => {
    const raw =
      "Failed for user@example.com with Bearer secret_token_123 and eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.sig";
    const result = sanitizeDiagnosticString(raw);
    assert.equal(result.includes("user@example.com"), false);
    assert.equal(result.includes("secret_token_123"), false);
    assert.equal(result.includes("eyJ"), false);
  });

  it("sanitizeTraceAttributes cleans keys and truncates values", () => {
    const result = sanitizeTraceAttributes({
      "game-slug": "mslug3",
      empty: undefined,
    });
    assert.deepEqual(result, { game_slug: "mslug3" });
  });

  it("resolveContentGroup maps localized paths cleanly", () => {
    assert.equal(resolveContentGroup("/es/"), "home");
    assert.equal(resolveContentGroup("/en/"), "home");
    assert.equal(resolveContentGroup("/es/games/"), "catalog");
    assert.equal(resolveContentGroup("/en/games/mslug3/"), "game_detail");
    assert.equal(resolveContentGroup("/es/rankings/1cc/"), "rankings");
    assert.equal(resolveContentGroup("/es/rooms/"), "rooms");
    assert.equal(resolveContentGroup("/en/room/abc/"), "rooms");
    assert.equal(resolveContentGroup("/es/profile/"), "profile");
    assert.equal(resolveContentGroup("/es/u/cjbaezilla/"), "profile");
    assert.equal(resolveContentGroup("/es/wiki/intro/"), "wiki");
    assert.equal(resolveContentGroup("/en/replays/123/"), "replay");
  });

  it("ensureGtagInitialized queues dataLayer immediately and injects script once", () => {
    resetGtagStateForTests();
    const appendedScripts: Array<{ async: boolean; src: string }> = [];
    const mockWindow: { dataLayer?: unknown[]; gtag?: unknown } = {};
    const mockDocument = {
      head: {
        appendChild(el: { async: boolean; src: string }) {
          appendedScripts.push(el);
        },
      },
      querySelector(selector: string) {
        if (selector.includes("googletagmanager.com/gtag/js")) {
          return appendedScripts[0] ?? null;
        }
        return null;
      },
      createElement() {
        return { async: false, src: "" };
      },
    };

    const prevWindow = (globalThis as Record<string, unknown>).window;
    const prevDocument = (globalThis as Record<string, unknown>).document;
    (globalThis as Record<string, unknown>).window = mockWindow;
    (globalThis as Record<string, unknown>).document = mockDocument;

    try {
      const gtag1 = ensureGtagInitialized("G-9FEJSY8QNF", {
        immediateScript: true,
      });
      const gtag2 = ensureGtagInitialized("G-9FEJSY8QNF", {
        immediateScript: true,
      });

      assert.ok(gtag1);
      assert.equal(gtag1, gtag2);
      assert.equal(appendedScripts.length, 1);
      assert.equal(
        appendedScripts[0].src,
        "https://www.googletagmanager.com/gtag/js?id=G-9FEJSY8QNF"
      );

      const entries = (mockWindow.dataLayer ?? []).map((args) =>
        Array.from(args as ArrayLike<unknown>)
      );
      assert.equal(entries.length, 2);
      assert.equal(entries[0][0], "js");
      assert.deepEqual(entries[1], [
        "config",
        "G-9FEJSY8QNF",
        { send_page_view: false },
      ]);

      const sent = dispatchGtagEvent("G-9FEJSY8QNF", "page_view", {
        page_path: "/es/",
        content_group: "home",
      });
      assert.equal(sent, true);

      const userSet = dispatchGtagUser("G-9FEJSY8QNF", "user_123", {
        auth_provider: "google",
      });
      assert.equal(userSet, true);

      const allEntries = (mockWindow.dataLayer ?? []).map((args) =>
        Array.from(args as ArrayLike<unknown>)
      );
      assert.deepEqual(allEntries[2], [
        "event",
        "page_view",
        { page_path: "/es/", content_group: "home", send_to: "G-9FEJSY8QNF" },
      ]);
      assert.deepEqual(allEntries[3], [
        "config",
        "G-9FEJSY8QNF",
        { send_page_view: false, user_id: "user_123" },
      ]);
      assert.deepEqual(allEntries[4], [
        "set",
        "user_properties",
        { auth_provider: "google" },
      ]);
    } finally {
      if (prevWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = prevWindow;
      }
      if (prevDocument === undefined) {
        delete (globalThis as Record<string, unknown>).document;
      } else {
        (globalThis as Record<string, unknown>).document = prevDocument;
      }
      resetGtagStateForTests();
    }
  });

  it("isDoNotTrackEnabled returns false when navigator is absent or DNT is unset", () => {
    assert.equal(isDoNotTrackEnabled(), false);
  });
});
