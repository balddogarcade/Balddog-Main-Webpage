import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_PROFILE_ACCENT,
  buildProfileAccentBorderStyle,
  buildProfileAccentTintStyle,
  extractThemeAccentColor,
  resolveAvatarFrameClasses,
  resolveBannerVisual,
  resolveProfileAccent,
} from "./cosmetics-styles.ts";

describe("cosmetics-styles helpers", () => {
  it("extracts hex color from --profile-accent tokens", () => {
    assert.equal(extractThemeAccentColor("--profile-accent:#FF8A00"), "#FF8A00");
    assert.equal(extractThemeAccentColor("#06B6D4"), "#06B6D4");
    assert.equal(extractThemeAccentColor(null), undefined);
    assert.equal(extractThemeAccentColor("invalid"), undefined);
  });

  it("resolves safe profile accent fallback and CSS var styles", () => {
    assert.equal(resolveProfileAccent("--profile-accent:#06B6D4"), "#06B6D4");
    assert.equal(resolveProfileAccent(null), DEFAULT_PROFILE_ACCENT);
    assert.ok(buildProfileAccentBorderStyle().borderColor.includes("var(--profile-accent"));
    assert.ok(buildProfileAccentTintStyle().backgroundColor.includes("var(--profile-accent"));
  });

  it("maps known avatar frames to arcade ring classes", () => {
    assert.ok(resolveAvatarFrameClasses("frame-arcade-gold").includes("ring-arcade-amber"));
    assert.ok(resolveAvatarFrameClasses("frame-crt-phosphor").includes("ring-arcade-cyan"));
    assert.ok(resolveAvatarFrameClasses("frame-neogeo-mvs").includes("ring-red-500"));
    assert.ok(resolveAvatarFrameClasses("frame-candy-cab").includes("ring-emerald-400"));
    assert.ok(resolveAvatarFrameClasses("unknown").includes("ring-pure-white"));
  });

  it("resolves visual banner overlays for seeded banners", () => {
    assert.ok(resolveBannerVisual("banner-crt-scanline")?.backgroundImage.includes("repeating-linear-gradient"));
    assert.ok(resolveBannerVisual("banner-neogeo-grid")?.accentBorderClass.includes("amber"));
    assert.equal(resolveBannerVisual("nonexistent"), null);
  });

  it("wires live cosmetics header rendering in MyProfileView and review pre-fill in GameReviewsSection", () => {
    const profileSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "profile", "my-profile-view.tsx"),
      "utf8"
    );
    assert.ok(profileSrc.includes("loadEquippedCosmetics"));
    assert.ok(profileSrc.includes("onCosmeticChanged"));
    assert.ok(profileSrc.includes("resolveAvatarFrameClasses"));
    assert.ok(profileSrc.includes("resolveBannerVisual"));

    const reviewsSrc = fs.readFileSync(
      path.join(process.cwd(), "src", "components", "reviews", "game-reviews-section.tsx"),
      "utf8"
    );
    assert.ok(reviewsSrc.includes("myExistingReview"));
    assert.ok(reviewsSrc.includes("Edit my review"));
  });
});
