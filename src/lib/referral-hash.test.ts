import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  deriveServerVisitorHash,
  isValidReferrerUsername,
  sanitizeReferralPath,
} from "../../functions/_lib/referral-hash.ts";

describe("referral-hash helpers", () => {
  it("validates referrer usernames strictly", () => {
    assert.equal(isValidReferrerUsername("cjbaezilla"), true);
    assert.equal(isValidReferrerUsername("ab"), false);
    assert.equal(isValidReferrerUsername("bad user!"), false);
    assert.equal(isValidReferrerUsername(null), false);
  });

  it("sanitizes relative target paths", () => {
    assert.equal(sanitizeReferralPath("/es/games/mslug/"), "/es/games/mslug/");
    assert.equal(sanitizeReferralPath("//evil.com"), "/");
    assert.equal(sanitizeReferralPath("https://evil.com"), "/");
    assert.equal(sanitizeReferralPath(""), "/");
  });

  it("produces deterministic SHA-256 hashes that rotate by UTC day", async () => {
    const h1 = await deriveServerVisitorHash("1.2.3.4", "UA/1.0", "2026-12-26", "salt");
    const h2 = await deriveServerVisitorHash("1.2.3.4", "UA/1.0", "2026-12-26", "salt");
    const h3 = await deriveServerVisitorHash("1.2.3.4", "UA/1.0", "2026-12-27", "salt");
    assert.equal(h1.length, 64);
    assert.equal(h1, h2);
    assert.notEqual(h1, h3);
  });
});
