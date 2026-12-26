import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractReferralParam } from "./referrals.ts";

describe("referrals helpers", () => {
  it("extracts and normalizes valid ?ref= usernames", () => {
    assert.equal(extractReferralParam("?ref=CJbaezilla"), "cjbaezilla");
    assert.equal(extractReferralParam("foo=1&ref=neo_99"), "neo_99");
  });

  it("rejects empty or invalid ?ref= values", () => {
    assert.equal(extractReferralParam(""), null);
    assert.equal(extractReferralParam("?ref=ab"), null);
    assert.equal(extractReferralParam("?ref=<script>"), null);
    assert.equal(extractReferralParam("?other=123"), null);
  });
});
