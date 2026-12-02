#!/usr/bin/env python3
"""Rebuild the Alice hero sheet from the reference walk GIFs.

Sheet layout: 4 rows (down, right, up, left) x 9 columns. Column 0 is the
idle pose, columns 1-8 are the walk frames. The down (row 0) and up (row 2)
walk cycles come from the GIFs in assets/src; the side rows and the down
idle are kept from the current sheet.

The GIF colours are snapped to the existing sheet palette so the boutique
outfit recolouring in art.js (heroSheetFor) keeps working.

Usage: python scripts/build-hero-sheet.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEET = ROOT / "assets" / "alice-hero.png"
DOWN_GIF = ROOT / "assets" / "src" / "alice-walk-down.gif"
UP_GIF = ROOT / "assets" / "src" / "alice-walk-up.gif"

ROWS = 4
FEET_Y = 124      # exclusive bottom of the feet inside a 128px cell
UP_IDLE = 3       # back-view frame with the feet closest together

# The reference GIFs use their own leggings palette. Snap it to the two
# colours art.js recolours for the boutique, otherwise those frames stay
# black when the player changes trousers.
LEGGINGS = {
    (0x14, 0x13, 0x1d): (0x14, 0x14, 0x1d),
    (0x1a, 0x19, 0x25): (0x14, 0x14, 0x1d),
    (0x1f, 0x1f, 0x2d): (0x14, 0x14, 0x1d),
    (0x27, 0x29, 0x36): (0x27, 0x2c, 0x32),
    (0x32, 0x36, 0x41): (0x27, 0x2c, 0x32),
}


def load_sheet():
    return Image.open(SHEET).convert("RGBA")


def sheet_palette(sheet):
    seen = set()
    palette = []
    for px in sheet.getdata():
        if px[3] and px[:3] not in seen:
            seen.add(px[:3])
            palette.append(px[:3])
    return palette


def nearest_colour(colour, palette):
    r, g, b = colour
    best = palette[0]
    best_dist = 1 << 60
    for other in palette:
        dr = r - other[0]
        dg = g - other[1]
        db = b - other[2]
        dist = 2 * dr * dr + 4 * dg * dg + 3 * db * db
        if dist < best_dist:
            best_dist = dist
            best = other
    return best


def quantize(image, palette, cache):
    out = image.copy()
    pixels = out.load()
    for y in range(out.height):
        for x in range(out.width):
            px = pixels[x, y]
            if not px[3]:
                continue
            colour = px[:3]
            mapped = LEGGINGS.get(colour)
            if mapped is None:
                mapped = cache.get(colour)
                if mapped is None:
                    mapped = nearest_colour(colour, palette)
                    cache[colour] = mapped
            pixels[x, y] = (mapped[0], mapped[1], mapped[2], 255)
    return out


def load_gif(path, palette, cache):
    image = Image.open(path)
    frames = []
    for index in range(image.n_frames):
        image.seek(index)
        frames.append(quantize(image.convert("RGBA"), palette, cache))
    return frames


def stride_offset(frames, cell):
    boxes = [frame.split()[3].getbbox() for frame in frames]
    mean_center_x = sum((box[0] + box[2]) / 2 for box in boxes) / len(boxes)
    max_bottom = max(box[3] for box in boxes)
    dx = round(cell / 2 - mean_center_x)
    dy = FEET_Y - max_bottom
    return dx, dy


def place_frames(sheet, frames, row, cell, idle_index=None):
    dx, dy = stride_offset(frames, cell)
    for index, frame in enumerate(frames):
        pose = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
        pose.paste(frame, (dx, dy), frame)
        sheet.paste(pose, ((index + 1) * cell, row * cell))
        if index == idle_index:
            sheet.paste(pose, (0, row * cell))


def main():
    sheet = load_sheet()
    cell = sheet.height // ROWS
    palette = sheet_palette(sheet)
    cache = {}

    down = load_gif(DOWN_GIF, palette, cache)
    up = load_gif(UP_GIF, palette, cache)

    place_frames(sheet, down, 0, cell)
    place_frames(sheet, up, 2, cell, idle_index=UP_IDLE)

    sheet.save(SHEET)
    print(f"wrote {SHEET.relative_to(ROOT)} ({sheet.width}x{sheet.height})")


if __name__ == "__main__":
    main()
