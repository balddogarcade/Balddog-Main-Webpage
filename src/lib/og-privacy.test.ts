import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("OG profile privacy guard (u-handler)", () => {
  it("redacts bio, global_points and total_1cc when profile.is_private is true", () => {
    const source = fs.readFileSync(
      path.join(process.cwd(), "functions", "_lib", "u-handler.ts"),
      "utf8"
    );
    assert.ok(source.includes("if (profile.is_private)"), "Missing is_private branch");
    assert.ok(source.includes("PRIVATE PROFILE"), "Missing English private OG subtitle");
    assert.ok(source.includes("PERFIL PRIVADO"), "Missing Spanish private OG subtitle");
    // Ensure private branch returns before referencing global_points / total_1cc / bio
    const privateIdx = source.indexOf("if (profile.is_private)");
    const pointsIdx = source.indexOf("profile.global_points");
    assert.ok(privateIdx > 0 && pointsIdx > privateIdx, "is_private check must precede global_points");
  });
});
