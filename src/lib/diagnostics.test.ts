import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  addBreadcrumb,
  clearBreadcrumbs,
  formatNonFatalMessage,
  getBreadcrumbs,
} from "./diagnostics-utils.ts";

describe("diagnostics helpers", () => {
  beforeEach(() => {
    clearBreadcrumbs();
  });

  it("keeps at most 50 breadcrumbs in ring buffer order", () => {
    for (let i = 0; i < 60; i++) {
      addBreadcrumb("test", `step-${i}`);
    }
    const list = getBreadcrumbs();
    assert.equal(list.length, 50);
    assert.equal(list[0]?.message, "step-10");
    assert.equal(list[49]?.message, "step-59");
  });

  it("formatNonFatalMessage redacts sensitive values", () => {
    const msg = formatNonFatalMessage(new Error("Auth error for test@bald.dog"));
    assert.equal(msg.includes("test@bald.dog"), false);
    assert.equal(msg.includes("[redacted]"), true);
  });
});
