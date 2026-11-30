import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeIsSupporterActive, signFlowParams } from "./flow.ts";

describe("Flow HMAC-SHA256 signing", () => {
  it("sorts keys alphabetically and produces deterministic hex signature", () => {
    const sig1 = signFlowParams(
      { b: "2", a: "1", s: "ignored" },
      "test_secret"
    );
    const sig2 = signFlowParams(
      { a: "1", b: "2" },
      "test_secret"
    );
    assert.equal(sig1, sig2);
    assert.equal(sig1.length, 64);
  });
});

describe("computeIsSupporterActive", () => {
  it("returns true for active non-canceled subscription", () => {
    assert.equal(
      computeIsSupporterActive({
        status: 1,
        cancel_at_period_end: false,
        period_end: null,
      }),
      true
    );
  });

  it("returns true for canceled subscription before period_end", () => {
    const future = new Date(Date.now() + 86400_000).toISOString();
    assert.equal(
      computeIsSupporterActive({
        status: 1,
        cancel_at_period_end: true,
        period_end: future,
      }),
      true
    );
  });

  it("returns false for canceled subscription after period_end", () => {
    const past = new Date(Date.now() - 86400_000).toISOString();
    assert.equal(
      computeIsSupporterActive({
        status: 1,
        cancel_at_period_end: true,
        period_end: past,
      }),
      false
    );
  });

  it("returns false when status is not 1", () => {
    assert.equal(
      computeIsSupporterActive({
        status: 4,
        cancel_at_period_end: false,
        period_end: null,
      }),
      false
    );
  });
});
