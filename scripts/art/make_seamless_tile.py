#!/usr/bin/env python3
"""Convert a raw ground texture image into a truly seamless, non-mirrored 192x192 JPEG tile
plus a 384x384 2x2 tiled preview PNG for visual inspection.

Uses two-pass toroidal offset cross-fading (X wrap seam then Y wrap seam) with a wide
cosine feather band and zero mirror/kaleidoscope flipping.
"""
import math
import os
import sys
import gi

gi.require_version("GdkPixbuf", "2.0")
from gi.repository import GdkPixbuf, GLib


def avg_rgb(buf, w, h):
    n = w * h
    sr = sg = sb = 0
    for i in range(0, n * 3, 3):
        sr += buf[i]
        sg += buf[i + 1]
        sb += buf[i + 2]
    return sr / n, sg / n, sb / n


def wrap_blend_axis(buf, size, axis, band_ratio=0.32):
    """Make `buf` seamless along `axis` ('x' or 'y') by rolling half-period and
    blending the seam band with a smooth cosine ramp."""
    half = size // 2
    out = bytearray(size * size * 3)
    band = max(8, int(size * band_ratio))
    for y in range(size):
        for x in range(size):
            o = (y * size + x) * 3
            if axis == "x":
                # Rolled image puts the original seam right at x=half
                rx = (x + half) % size
                so = (y * size + rx) * 3
                dist = abs(x - half)
            else:
                ry = (y + half) % size
                so = (ry * size + x) * 3
                dist = abs(y - half)
            # In center near seam (dist < band), weight toward original smooth interior `buf[o]`.
            # Outside band, keep rolled `buf[so]` so outer edges match smoothly!
            if dist >= band:
                out[o : o + 3] = buf[so : so + 3]
            else:
                t = dist / band  # 0 at seam -> 1 at outer edge of band
                w_orig = 0.5 * (1.0 + math.cos(t * math.pi))  # 1 at seam -> 0 at edge
                w_roll = 1.0 - w_orig
                for c in range(3):
                    out[o + c] = int(max(0, min(255, round(buf[o + c] * w_orig + buf[so + c] * w_roll))))
    return out


def make_seamless(src, dst_jpg, preview_png, size=192, target_rgb=None, color_match=0.45):
    pb = GdkPixbuf.Pixbuf.new_from_file(src)
    w, h = pb.get_width(), pb.get_height()
    side = min(w, h)
    inset = int(side * 0.04)
    crop_side = side - inset * 2
    ox = (w - crop_side) // 2
    oy = (h - crop_side) // 2
    sub = pb.new_subpixbuf(ox, oy, crop_side, crop_side)
    scaled = sub.scale_simple(size, size, GdkPixbuf.InterpType.HYPER)

    rs = scaled.get_rowstride()
    ch = scaled.get_n_channels()
    px = scaled.get_pixels()
    buf = bytearray(size * size * 3)
    for y in range(size):
        row = px[y * rs : y * rs + size * ch]
        for x in range(size):
            o = (y * size + x) * 3
            buf[o] = row[x * ch]
            buf[o + 1] = row[x * ch + 1]
            buf[o + 2] = row[x * ch + 2]

    # Two-pass toroidal seam removal (X then Y)
    buf = wrap_blend_axis(buf, size, "x", band_ratio=0.34)
    buf = wrap_blend_axis(buf, size, "y", band_ratio=0.34)

    if target_rgb is not None:
        cr, cg, cb = avg_rgb(buf, size, size)
        tr, tg, tb = target_rgb
        dr = (tr - cr) * color_match
        dg = (tg - cg) * color_match
        db = (tb - cb) * color_match
        for i in range(0, size * size * 3, 3):
            buf[i] = int(max(0, min(255, round(buf[i] + dr))))
            buf[i + 1] = int(max(0, min(255, round(buf[i + 1] + dg))))
            buf[i + 2] = int(max(0, min(255, round(buf[i + 2] + db))))

    os.makedirs(os.path.dirname(dst_jpg), exist_ok=True)
    out_pb = GdkPixbuf.Pixbuf.new_from_bytes(
        GLib.Bytes.new(bytes(buf)),
        GdkPixbuf.Colorspace.RGB,
        False,
        8,
        size,
        size,
        size * 3,
    )
    out_pb.savev(dst_jpg, "jpeg", ["quality"], ["88"])

    # 2x2 tiled preview
    pw = size * 2
    prev = bytearray(pw * pw * 3)
    for y in range(pw):
        sy = y % size
        for x in range(pw):
            sx = x % size
            so = (sy * size + sx) * 3
            do = (y * pw + x) * 3
            prev[do : do + 3] = buf[so : so + 3]
    os.makedirs(os.path.dirname(preview_png), exist_ok=True)
    prev_pb = GdkPixbuf.Pixbuf.new_from_bytes(
        GLib.Bytes.new(bytes(prev)),
        GdkPixbuf.Colorspace.RGB,
        False,
        8,
        pw,
        pw,
        pw * 3,
    )
    prev_pb.savev(preview_png, "png", [], [])
    fr, fg, fb = avg_rgb(buf, size, size)
    print(f"TILE {os.path.basename(dst_jpg)}: {size}x{size} ({os.path.getsize(dst_jpg)} bytes) avg=({fr:.0f},{fg:.0f},{fb:.0f})")


if __name__ == "__main__":
    src = sys.argv[1]
    dst = sys.argv[2]
    prev = sys.argv[3]
    target = tuple(float(v) for v in sys.argv[4].split(",")) if len(sys.argv) > 4 else None
    make_seamless(src, dst, prev, size=192, target_rgb=target)
