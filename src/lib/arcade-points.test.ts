import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildOneCcMintKey,
  emptyBalance,
  formatArcadePoints,
  getLedgerEntryLabel,
  previewOneCcApForRank,
  summarizeLedgerTrace,
} from "./arcade-points.ts";

describe("arcade-points helpers", () => {
  it("formats AP values cleanly across locales", () => {
    assert.equal(formatArcadePoints(1250, "en"), "1,250 AP");
    assert.equal(formatArcadePoints(0, "es"), "0 AP");
  });

  it("maps known ledger entry types to es/en labels", () => {
    assert.equal(getLedgerEntryLabel("mint_1cc", "es"), "Recompensa 1CC verificada");
    assert.equal(getLedgerEntryLabel("bounty_payout", "en"), "Bounty claimed (95%)");
    assert.equal(getLedgerEntryLabel("custom_type", "es"), "custom_type");
  });

  it("builds deterministic idempotency keys and rank previews", () => {
    assert.equal(buildOneCcMintKey("g1", "s9"), "1cc:g1:s9");
    assert.equal(previewOneCcApForRank(1), 100);
    assert.equal(previewOneCcApForRank(2), 65);
    assert.equal(previewOneCcApForRank(12), 25);
  });

  it("returns zeroed genesis balance for new users", () => {
    const bal = emptyBalance("u-1");
    assert.equal(bal.available_balance, 0);
    assert.equal(bal.lifetime_earned, 0);
    assert.equal(bal.lifetime_burned, 0);
    assert.equal(bal.escrow_locked, 0);
  });

  it("summarizes balanced and unbalanced double-entry ledger traces", () => {
    assert.deepEqual(
      summarizeLedgerTrace([{ delta: -100 }, { delta: 95 }, { delta: 5 }]),
      { legsCount: 3, netDelta: 0, isBalanced: true }
    );
    assert.deepEqual(
      summarizeLedgerTrace([{ delta: 100 }, { delta: -50 }]),
      { legsCount: 2, netDelta: 50, isBalanced: false }
    );
    assert.deepEqual(summarizeLedgerTrace([]), { legsCount: 0, netDelta: 0, isBalanced: false });
  });
});
