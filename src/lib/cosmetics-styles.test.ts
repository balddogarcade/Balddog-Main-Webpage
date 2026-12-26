import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractThemeAccentColor,
  resolveAvatarFrameClasses,
  resolveBannerVisual,
} from "./cosmetics-styles.ts";

describe("cosmetics-styles helpers", () => {
  it("extracts hex color from --profile-accent tokens", () => {
    assert.equal(extractThemeAccentColor("--profile-accent:#FF8A00"), "#FF8A00");
    assert.equal(extractThemeAccentColor("#06B6D4"), "#06B6D4");
    assert.equal(extractThemeAccentColor(null), undefined);
    assert.equal(extractThemeAccentColor("invalid"), undefined);
  });

  it("maps known avatar frames to arcade ring classes", () => {
    assert.ok(resolveAvatarFrameClasses("frame-arcade-gold").includes("ring-arcade-amber"));
    assert.ok(resolveAvatarFrameClasses("frame-crt-phosphor").includes("ring-arcade-cyan"));
    assert.ok(resolveAvatarFrameClasses("unknown").includes("ring-pure-white"));
  });

  it("resolves visual banner overlays for seeded banners", () => {
    assert.ok(resolveBannerVisual("banner-crt-scanline")?.backgroundImage.includes("repeating-linear-gradient"));
    assert.ok(resolveBannerVisual("banner-neogeo-grid")?.accentBorderClass.includes("amber"));
    assert.equal(resolveBannerVisual("nonexistent"), null);
  });
});
