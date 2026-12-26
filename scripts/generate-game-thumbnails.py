#!/usr/bin/env python3
"""Generate lightweight 400px WebP thumbnails (`flyer-thumb.webp`) for every
`public/images/games/<slug>/flyer.webp` while keeping the full-resolution
`flyer.webp` untouched for game detail pages.
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GAMES_DIR = ROOT / "public" / "images" / "games"
MAX_WIDTH = 400
QUALITY = 78

def main() -> None:
    if not GAMES_DIR.exists():
        print(f"Directory not found: {GAMES_DIR}")
        return

    flyers = sorted(GAMES_DIR.glob("*/flyer.webp"))
    created = 0
    total_orig = 0
    total_thumb = 0

    for flyer in flyers:
        thumb = flyer.with_name("flyer-thumb.webp")
        total_orig += flyer.stat().st_size
        with Image.open(flyer) as im:
            w, h = im.size
            if w > MAX_WIDTH:
                new_h = max(1, round(h * (MAX_WIDTH / w)))
                resized = im.resize((MAX_WIDTH, new_h), Image.Resampling.LANCZOS)
            else:
                resized = im.copy()
            resized.save(thumb, "WEBP", quality=QUALITY, method=6)
        total_thumb += thumb.stat().st_size
        created += 1

    orig_mb = total_orig / (1024 * 1024)
    thumb_mb = total_thumb / (1024 * 1024)
    pct = (1 - (total_thumb / total_orig)) * 100 if total_orig else 0
    print(f"Generated {created} thumbnails: {orig_mb:.2f} MB -> {thumb_mb:.2f} MB ({pct:.1f}% smaller)")

if __name__ == "__main__":
    main()
