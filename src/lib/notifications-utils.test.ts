import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  localizeNotificationHref,
  markNotificationReadById,
} from "./notifications-utils.ts";

describe("localizeNotificationHref", () => {
  it("strips legacy locale prefixes and maps to active locale", () => {
    assert.equal(localizeNotificationHref("/es/games/mslug/", "en"), "/en/games/mslug/");
    assert.equal(localizeNotificationHref("/en/profile/?tab=points", "es"), "/es/profile/?tab=points");
  });

  it("remaps legacy rankings tab URLs to dedicated pages", () => {
    assert.equal(localizeNotificationHref("/es/rankings/?tab=bounties", "en"), "/en/bounties/");
    assert.equal(localizeNotificationHref("/rankings/?tab=gotw", "es"), "/es/gotw/");
  });

  it("handles empty values and preserves external URLs", () => {
    assert.equal(localizeNotificationHref(null, "es"), "/es/");
    assert.equal(localizeNotificationHref("https://bald.dog/en/gotw/", "es"), "https://bald.dog/en/gotw/");
  });

  it("marks a single unread notification read without mutating others", () => {
    const items = [
      { id: "n1", read_at: null },
      { id: "n2", read_at: "2026-01-01T00:00:00Z" },
      { id: "n3", read_at: null },
    ];
    const next = markNotificationReadById(items, "n1", "2026-12-26T12:00:00Z");
    assert.equal(next[0]?.read_at, "2026-12-26T12:00:00Z");
    assert.equal(next[1]?.read_at, "2026-01-01T00:00:00Z");
    assert.equal(next[2]?.read_at, null);
  });
});
