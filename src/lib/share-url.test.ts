import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { buildShareUrlWithRef } from "./share-url.ts";

describe("buildShareUrlWithRef", () => {
  it("appends lowercase ?ref=username to absolute URLs", () => {
    assert.equal(
      buildShareUrlWithRef("https://bald.dog/es/games/mslug/", "Neo_Player"),
      "https://bald.dog/es/games/mslug/?ref=neo_player"
    );
  });

  it("preserves existing query params and hash fragments", () => {
    assert.equal(
      buildShareUrlWithRef("https://bald.dog/es/rankings/global/?page=2#top", "cjbaezilla"),
      "https://bald.dog/es/rankings/global/?page=2&ref=cjbaezilla#top"
    );
  });

  it("does not overwrite an existing ref param", () => {
    assert.equal(
      buildShareUrlWithRef("https://bald.dog/es/?ref=original", "other"),
      "https://bald.dog/es/?ref=original"
    );
  });

  it("leaves URL untouched for empty or invalid usernames", () => {
    assert.equal(buildShareUrlWithRef("https://bald.dog/es/", null), "https://bald.dog/es/");
    assert.equal(buildShareUrlWithRef("https://bald.dog/es/", "a b!"), "https://bald.dog/es/");
    assert.equal(buildShareUrlWithRef("https://bald.dog/es/", "ab"), "https://bald.dog/es/");
  });
});
