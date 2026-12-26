import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("avatar lazy-loading guards", () => {
  it("keeps loading=lazy and decoding=async on DiceBearAvatar", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "dicebear-avatar.tsx"),
      "utf8"
    );
    assert.ok(src.includes('loading="lazy"'), "Missing loading=lazy on DiceBearAvatar");
    assert.ok(src.includes('decoding="async"'), "Missing decoding=async on DiceBearAvatar");
  });

  it("keeps loading=lazy and decoding=async on MechaAvatar", () => {
    const src = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "clans", "mecha-avatar.tsx"),
      "utf8"
    );
    assert.ok(src.includes('loading="lazy"'), "Missing loading=lazy on MechaAvatar");
    assert.ok(src.includes('decoding="async"'), "Missing decoding=async on MechaAvatar");
  });
});
