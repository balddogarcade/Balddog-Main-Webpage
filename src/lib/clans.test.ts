import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  detectClanTierUpgrade,
  formatClanTag,
  generateRandomMechaSeed,
  getMechaAvatarUrl,
  getMechaTier,
  isValidClanTag,
  sanitizeMechaSeed,
} from "./clans.ts";

describe("clans helpers", () => {
  it("builds DiceBear voxel-bot avatar URLs safely", () => {
    const url = getMechaAvatarUrl("rx-99 calvo", 80);
    assert.ok(url.startsWith("https://api.dicebear.com/11.x/voxel-bot/svg?seed="));
    assert.ok(url.includes("size=80"));
  });

  it("maps accumulated power to MK-I..MK-V chassis tiers", () => {
    assert.equal(getMechaTier(0).code, "MK-I");
    assert.equal(getMechaTier(5000).code, "MK-II");
    assert.equal(getMechaTier(20000).code, "MK-III");
    assert.equal(getMechaTier(50000).code, "MK-IV");
    assert.equal(getMechaTier(150000).code, "MK-V");
  });

  it("validates unique 2-4 uppercase alphanumeric clan tags", () => {
    assert.equal(isValidClanTag("bdog"), true);
    assert.equal(isValidClanTag("K1"), true);
    assert.equal(isValidClanTag("A"), false);
    assert.equal(isValidClanTag("TOOLONG"), false);
    assert.equal(isValidClanTag("BD-1"), false);
    assert.equal(formatClanTag("bdog"), "[BDOG]");
  });

  it("detects Mecha tier upgrades only when crossing upward", () => {
    assert.equal(detectClanTierUpgrade(100, 4999), null);
    assert.equal(detectClanTierUpgrade(4999, 5000)?.code, "MK-II");
    assert.equal(detectClanTierUpgrade(19500, 20500)?.code, "MK-III");
    assert.equal(detectClanTierUpgrade(20000, 19000), null);
    assert.equal(detectClanTierUpgrade(149000, 150000)?.code, "MK-V");
  });

  it("sanitizes and generates Voxel-Bot seeds safely", () => {
    assert.equal(sanitizeMechaSeed(" rx-99! calvo "), "rx-99calvo");
    assert.match(generateRandomMechaSeed(), /^mecha-[a-z0-9]{4,8}$/);
  });
});
