/**
 * Pure visual resolvers for non-pay-to-win profile cosmetics.
 * Avoids dynamic Tailwind class concatenation and fixes `--profile-accent` parsing.
 */

export const DEFAULT_PROFILE_ACCENT = "#FF8A00";

export function extractThemeAccentColor(cssToken?: string | null): string | undefined {
  if (!cssToken) return undefined;
  const trimmed = cssToken.trim();
  const match = trimmed.match(/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/);
  if (match) return `#${match[1]}`;
  return undefined;
}

export function resolveProfileAccent(cssToken?: string | null): string {
  return extractThemeAccentColor(cssToken) ?? DEFAULT_PROFILE_ACCENT;
}

export function buildProfileAccentBorderStyle(): { borderColor: string } {
  return { borderColor: `color-mix(in srgb, var(--profile-accent, ${DEFAULT_PROFILE_ACCENT}) 55%, transparent)` };
}

export function buildProfileAccentTintStyle(): { backgroundColor: string } {
  return { backgroundColor: `color-mix(in srgb, var(--profile-accent, ${DEFAULT_PROFILE_ACCENT}) 14%, transparent)` };
}

export function resolveAvatarFrameClasses(
  cosmeticId?: string | null,
  cssToken?: string | null
): string {
  switch (cosmeticId) {
    case "frame-crt-phosphor":
      return "ring-2 ring-arcade-cyan shadow-[0_0_24px_rgba(6,182,212,0.45)]";
    case "frame-arcade-gold":
      return "ring-2 ring-arcade-amber shadow-[0_0_28px_rgba(255,138,0,0.5)]";
    case "frame-cyber-magenta":
      return "ring-2 ring-arcade-magenta shadow-[0_0_24px_rgba(255,42,133,0.45)]";
    case "frame-neogeo-mvs":
      return "ring-2 ring-red-500 shadow-[0_0_24px_rgba(239,68,68,0.45)]";
    case "frame-candy-cab":
      return "ring-2 ring-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.45)]";
    default:
      if (cssToken?.includes("cyan")) return "ring-2 ring-arcade-cyan";
      if (cssToken?.includes("amber")) return "ring-2 ring-arcade-amber";
      if (cssToken?.includes("magenta")) return "ring-2 ring-arcade-magenta";
      return "ring-1 ring-inset ring-pure-white/20";
  }
}

export interface BannerVisualStyle {
  overlayClass: string;
  accentBorderClass: string;
  backgroundImage: string;
}

export function resolveBannerVisual(cosmeticId?: string | null): BannerVisualStyle | null {
  switch (cosmeticId) {
    case "banner-crt-scanline":
      return {
        overlayClass: "bg-gradient-to-r from-obsidian/90 via-cyan-950/50 to-obsidian/90",
        accentBorderClass: "border-b-arcade-cyan/60",
        backgroundImage:
          "repeating-linear-gradient(0deg, rgba(6,182,212,0.14) 0px, rgba(6,182,212,0.14) 1px, transparent 1px, transparent 4px)",
      };
    case "banner-neogeo-grid":
      return {
        overlayClass: "bg-gradient-to-r from-obsidian/85 via-amber-950/45 to-obsidian/85",
        accentBorderClass: "border-b-arcade-amber/60",
        backgroundImage:
          "linear-gradient(rgba(255,138,0,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,138,0,0.16) 1px, transparent 1px)",
      };
    case "banner-cyber-cabinet":
      return {
        overlayClass: "bg-gradient-to-r from-obsidian/85 via-fuchsia-950/50 to-cyan-950/50",
        accentBorderClass: "border-b-arcade-magenta/60",
        backgroundImage:
          "linear-gradient(135deg, rgba(255,42,133,0.18) 0%, transparent 45%, rgba(6,182,212,0.18) 100%)",
      };
    case "banner-gold-champion":
      return {
        overlayClass: "bg-gradient-to-r from-obsidian/80 via-amber-900/55 to-obsidian/80",
        accentBorderClass: "border-b-arcade-amber",
        backgroundImage:
          "radial-gradient(circle at 50% 0%, rgba(255,138,0,0.35), transparent 70%)",
      };
    default:
      return null;
  }
}
