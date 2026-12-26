#!/usr/bin/env python3
"""Compose the official 1200x630 Open Graph card (`public/images/og-default.png`)
from the repository's existing official artwork (`hero_web_bg.webp`,
`brand-logo-arcade.webp`, and `logo-neogeo.webp`).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps

ROOT = Path(__file__).resolve().parent.parent
IMAGES = ROOT / "public" / "images"
W, H = 1200, 630

def main() -> None:
    bg = Image.open(IMAGES / "hero_web_bg.webp").convert("RGBA")
    bg = ImageOps.fit(bg, (W, H), method=Image.Resampling.LANCZOS, centering=(0.55, 0.5))

    # Left-side dark gradient scrim for crisp logo readability
    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    for x in range(W):
        ratio = max(0.0, 1.0 - (x / (W * 0.85)))
        alpha = int(215 * (ratio ** 1.35))
        draw.line([(x, 0), (x, H)], fill=(5, 5, 6, alpha))
    # Subtle bottom bar & magenta accent line
    draw.rectangle([0, H - 10, W, H], fill=(225, 29, 72, 235))
    draw.rectangle([0, 0, W, 4], fill=(245, 158, 11, 200))

    canvas = Image.alpha_composite(bg, overlay)

    # Composite brand badge + wordmark on the left
    logo_path = IMAGES / "logo-neogeo.webp"
    if logo_path.exists():
        wordmark = Image.open(logo_path).convert("RGBA")
        wm_w = 560
        wm_h = max(1, round(wordmark.height * (wm_w / wordmark.width)))
        wordmark = wordmark.resize((wm_w, wm_h), Image.Resampling.LANCZOS)
        canvas.alpha_composite(wordmark, (64, 240))

    out_path = IMAGES / "og-default.png"
    rgb = canvas.convert("RGB")
    quantized = rgb.quantize(
        colors=256,
        method=Image.Quantize.FASTOCTREE,
        dither=Image.Dither.FLOYDSTEINBERG,
    )
    quantized.save(out_path, "PNG", optimize=True)
    print(f"Created {out_path} ({W}x{H}, {out_path.stat().st_size} bytes)")

if __name__ == "__main__":
    main()
