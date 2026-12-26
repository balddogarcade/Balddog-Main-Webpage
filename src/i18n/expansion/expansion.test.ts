import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { expansionEs } from "./es.ts";
import { expansionEn } from "./en.ts";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
      assert.equal(typeof v, "string", `Expected string at ${path}`);
      assert.ok((v as string).trim().length > 0, `Empty string at ${path}`);
    }
  }
  return keys.sort();
}

describe("i18n expansion dictionaries", () => {
  it("es and en expansion dictionaries have identical keys and non-empty strings", () => {
    const esKeys = collectLeafKeys(expansionEs as unknown as Record<string, unknown>);
    const enKeys = collectLeafKeys(expansionEn as unknown as Record<string, unknown>);
    assert.deepEqual(esKeys, enKeys);
    assert.ok(esKeys.length >= 90);
  });
});
