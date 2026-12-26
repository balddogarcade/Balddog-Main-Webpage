import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { localizeNotificationHref } from "./notifications-utils.ts";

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
});
