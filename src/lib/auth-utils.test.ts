import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isValidUsername, sanitizeRedirectPath } from "./auth-utils.ts";

describe("auth-utils", () => {
  it("validates username format", () => {
    assert.equal(isValidUsername("cjbaezilla_99"), true);
    assert.equal(isValidUsername("ab"), false);
    assert.equal(isValidUsername("user name"), false);
    assert.equal(isValidUsername("user@mail"), false);
    assert.equal(isValidUsername("a".repeat(21)), false);
  });

  it("sanitizes redirect paths against open redirects", () => {
    assert.equal(sanitizeRedirectPath("/profile"), "/profile");
    assert.equal(sanitizeRedirectPath("/games/mslug3?play=1"), "/games/mslug3?play=1");
    assert.equal(sanitizeRedirectPath("https://evil.com"), "/");
    assert.equal(sanitizeRedirectPath("//evil.com"), "/");
    assert.equal(sanitizeRedirectPath("/\\evil.com"), "/");
    assert.equal(sanitizeRedirectPath(null), "/");
  });
});
