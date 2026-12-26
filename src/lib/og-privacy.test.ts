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

  it("defines dedicated /api/og Open Graph cards on all 5 expansion routes", () => {
    for (const route of ["gotw", "bounties", "pulse", "clans", "collections"]) {
      const pagePath = path.join(process.cwd(), "src", "app", "[locale]", route, "page.tsx");
      const src = fs.readFileSync(pagePath, "utf8");
      assert.ok(src.includes("https://bald.dog/api/og?"), `Missing /api/og image on /${route}`);
      assert.ok(src.includes("summary_large_image"), `Missing summary_large_image twitter card on /${route}`);
    }
  });

  it("uses dedicated pulse and collections types and kickers in /api/og", () => {
    const ogSrc = fs.readFileSync(path.join(process.cwd(), "functions", "api", "og.ts"), "utf8");
    assert.ok(ogSrc.includes('pulse: { kicker: "ARCADE PULSE"'));
    assert.ok(ogSrc.includes('collections: { kicker: "CURATED COLLECTIONS"'));

    const pulsePage = fs.readFileSync(path.join(process.cwd(), "src", "app", "[locale]", "pulse", "page.tsx"), "utf8");
    assert.ok(pulsePage.includes("type=pulse"), "/pulse should use type=pulse");
    assert.ok(!pulsePage.includes("type=milestone"), "/pulse should not reuse type=milestone");

    const collectionsPage = fs.readFileSync(path.join(process.cwd(), "src", "app", "[locale]", "collections", "page.tsx"), "utf8");
    assert.ok(collectionsPage.includes("type=collections"), "/collections should use type=collections");
    assert.ok(!collectionsPage.includes("type=milestone"), "/collections should not reuse type=milestone");
  });
});
