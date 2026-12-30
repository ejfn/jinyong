#!/usr/bin/env python3
import collections
import math
import os
import struct
import sys
import zlib
import gi

gi.require_version("GdkPixbuf", "2.0")
from gi.repository import GdkPixbuf


def load_rgba(path):
    pb = GdkPixbuf.Pixbuf.new_from_file(path)
    if not pb.get_has_alpha():
        pb = pb.add_alpha(False, 0, 0, 0)
    return pb


def write_rgba_png(path, width, height, rgba_bytes):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    stride = width * 4
    for y in range(height):
        raw.append(0)
        raw.extend(rgba_bytes[y * stride : (y + 1) * stride])

    def chunk(tag, data):
        return (
            struct.pack(">I", len(data))
            + tag
            + data
            + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=9)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def process_portrait(src, dst, size=128):
    pb = GdkPixbuf.Pixbuf.new_from_file(src)
    w, h = pb.get_width(), pb.get_height()
    side = min(w, h)
    ox = (w - side) // 2
    oy = (h - side) // 2
    sub = pb.new_subpixbuf(ox, oy, side, side)
    scaled = sub.scale_simple(size, size, GdkPixbuf.InterpType.HYPER)
    if scaled.get_has_alpha():
        # Flatten onto dark brown if alpha existed
        flat = GdkPixbuf.Pixbuf.new(GdkPixbuf.Colorspace.RGB, False, 8, size, size)
        flat.fill(0x1C1814FF)
        scaled.composite(
            flat, 0, 0, size, size, 0, 0, 1.0, 1.0, GdkPixbuf.InterpType.NEAREST, 255
        )
        scaled = flat
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    scaled.savev(dst, "jpeg", ["quality"], ["88"])
    print(f"PORTRAIT {os.path.basename(dst)}: {size}x{size} ({os.path.getsize(dst)} bytes)")


def remove_magenta_bg_and_crop(src, dst, target_h=None, max_dim=None):
    pb = load_rgba(src)
    w, h = pb.get_width(), pb.get_height()
    rs = pb.get_rowstride()
    src_px = pb.get_pixels()
    buf = bytearray(w * h * 4)
    for y in range(h):
        buf[y * w * 4 : (y + 1) * w * 4] = src_px[y * rs : y * rs + w * 4]

    # Sample background color from 4 corners
    corners = [(2, 2), (w - 3, 2), (2, h - 3), (w - 3, h - 3)]
    br = sum(buf[(cy * w + cx) * 4] for cx, cy in corners) / 4.0
    bg = sum(buf[(cy * w + cx) * 4 + 1] for cx, cy in corners) / 4.0
    bb = sum(buf[(cy * w + cx) * 4 + 2] for cx, cy in corners) / 4.0

    def is_bg(idx):
        r, g, b, a = buf[idx], buf[idx + 1], buf[idx + 2], buf[idx + 3]
        if a < 16:
            return True
        dist = math.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2)
        magenta_like = r > g + 45 and b > g + 45 and g < 155
        return (magenta_like and dist < 135) or dist < 68

    bg_mask = bytearray(w * h)
    q = collections.deque()

    for x in range(w):
        for y in (0, h - 1):
            p = y * w + x
            if not bg_mask[p] and is_bg(p * 4):
                bg_mask[p] = 1
                q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            p = y * w + x
            if not bg_mask[p] and is_bg(p * 4):
                bg_mask[p] = 1
                q.append((x, y))

    while q:
        x, y = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h:
                np = ny * w + nx
                if not bg_mask[np] and is_bg(np * 4):
                    bg_mask[np] = 1
                    q.append((nx, ny))

    # Clear flood-filled background AND any trapped interior holes that are unmistakably pure magenta
    # (handles JPEG-darkened tiny pockets between arms/hips/hair without touching muted purple robes).
    for p in range(w * h):
        i = p * 4
        if bg_mask[p]:
            buf[i + 3] = 0
            continue
        r, g, b, a = buf[i], buf[i + 1], buf[i + 2], buf[i + 3]
        if a > 0 and r > g + 55 and b > g + 55 and g < 75:
            dist = math.sqrt((r - br) ** 2 + (g - bg) ** 2 + (b - bb) ** 2)
            if dist < 175 or (r > g + 75 and b > g + 75 and g < 60):
                bg_mask[p] = 1
                buf[i + 3] = 0

    # Clear tiny isolated magenta anti-alias pixels next to newly cleared interior holes
    for _pass in range(2):
        to_clear = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                p = y * w + x
                if bg_mask[p]:
                    continue
                if not (bg_mask[p - 1] or bg_mask[p + 1] or bg_mask[p - w] or bg_mask[p + w]):
                    continue
                i = p * 4
                r, g, b, a = buf[i], buf[i + 1], buf[i + 2], buf[i + 3]
                if a > 0 and r > g + 40 and b > g + 40 and g < 70:
                    to_clear.append(p)
        for p in to_clear:
            bg_mask[p] = 1
            buf[p * 4 + 3] = 0

    # Gentle despill & feather along boundary (within 2px of cleared background)
    for _pass in range(2):
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                p = y * w + x
                if bg_mask[p]:
                    continue
                adj_bg = (
                    bg_mask[p - 1]
                    or bg_mask[p + 1]
                    or bg_mask[p - w]
                    or bg_mask[p + w]
                )
                if not adj_bg:
                    continue
                i = p * 4
                r, g, b, a = buf[i], buf[i + 1], buf[i + 2], buf[i + 3]
                if r > g + 16 and b > g + 16:
                    mag = min(r - g, b - g)
                    if mag > 95:
                        bg_mask[p] = 1
                        buf[i + 3] = 0
                    else:
                        if _pass == 0:
                            fade = max(0.0, 1.0 - (mag - 16) / 80.0)
                            buf[i + 3] = int(a * fade)
                        # Despill magenta tint back toward neutral/green
                        buf[i] = min(r, max(g + 6, int(r - mag * 0.78)))
                        buf[i + 2] = min(b, max(g + 6, int(b - mag * 0.78)))

    # Tight crop bounding box
    min_x, min_y, max_x, max_y = w, h, -1, -1
    for y in range(h):
        for x in range(w):
            if buf[(y * w + x) * 4 + 3] > 20:
                if x < min_x:
                    min_x = x
                if x > max_x:
                    max_x = x
                if y < min_y:
                    min_y = y
                if y > max_y:
                    max_y = y

    if max_x < min_x or max_y < min_y:
        raise RuntimeError(f"Empty cutout after keying: {src}")

    pad = max(2, int(min(w, h) * 0.004))
    min_x = max(0, min_x - pad)
    min_y = max(0, min_y - pad)
    max_x = min(w - 1, max_x + pad)
    max_y = min(h - 1, max_y + pad)
    cw = max_x - min_x + 1
    ch = max_y - min_y + 1

    # Reconstruct cropped pixbuf for high-quality resize
    cropped = bytearray(cw * ch * 4)
    for y in range(ch):
        src_off = ((min_y + y) * w + min_x) * 4
        cropped[y * cw * 4 : (y + 1) * cw * 4] = buf[src_off : src_off + cw * 4]

    from gi.repository import GLib

    gbytes = GLib.Bytes.new(bytes(cropped))
    cpb = GdkPixbuf.Pixbuf.new_from_bytes(
        gbytes, GdkPixbuf.Colorspace.RGB, True, 8, cw, ch, cw * 4
    )

    if target_h is not None:
        nh = target_h
        nw = max(16, round(cw * nh / ch))
    elif max_dim is not None:
        scale = min(max_dim / cw, max_dim / ch)
        nw = max(16, round(cw * scale))
        nh = max(16, round(ch * scale))
    else:
        nw, nh = cw, ch

    spb = cpb.scale_simple(nw, nh, GdkPixbuf.InterpType.HYPER)
    srs = spb.get_rowstride()
    spx = spb.get_pixels()
    out_rgba = bytearray(nw * nh * 4)
    for y in range(nh):
        out_rgba[y * nw * 4 : (y + 1) * nw * 4] = spx[y * srs : y * srs + nw * 4]

    # Clean tiny faint stray alpha specks from scaling
    for p in range(nw * nh):
        if out_rgba[p * 4 + 3] < 12:
            out_rgba[p * 4 + 3] = 0

    write_rgba_png(dst, nw, nh, out_rgba)
    print(f"CUTOUT {os.path.basename(dst)}: {nw}x{nh} RGBA ({os.path.getsize(dst)} bytes) [bg=({br:.0f},{bg:.0f},{bb:.0f}) crop={cw}x{ch}]")


def split_grid_sheet(src_path, cols, rows, cell_keys, dst_dir, target_h=136):
    """Split a regular cols x rows sprite sheet on #FF00FF magenta into individual RGBA PNGs.

    cell_keys is a flat row-major list of output basenames (without .png); use None or ""
    for empty cells. Each cell is sliced, saved to a temporary PNG, and passed through
    remove_magenta_bg_and_crop (flood-fill bg removal + despill + tight crop + resize).
    """
    import tempfile

    os.makedirs(dst_dir, exist_ok=True)
    pb = load_rgba(src_path)
    sw, sh = pb.get_width(), pb.get_height()
    results = []
    with tempfile.TemporaryDirectory(prefix="jinyong_sheet_") as tmpdir:
        for idx, key in enumerate(cell_keys):
            if not key or idx >= cols * rows:
                continue
            r, c = divmod(idx, cols)
            x0 = round(c * sw / cols)
            x1 = round((c + 1) * sw / cols)
            y0 = round(r * sh / rows)
            y1 = round((r + 1) * sh / rows)
            cw, ch = x1 - x0, y1 - y0
            if cw <= 0 or ch <= 0:
                continue
            sub = pb.new_subpixbuf(x0, y0, cw, ch)
            tmp_cell = os.path.join(tmpdir, f"{key}.png")
            sub.savev(tmp_cell, "png", [], [])
            dst = os.path.join(dst_dir, f"{key}.png")
            remove_magenta_bg_and_crop(tmp_cell, dst, target_h=target_h)
            results.append(dst)
    print(f"SHEET DONE: {len(results)} sprites extracted from {os.path.basename(src_path)} ({cols}x{rows}) -> {dst_dir}")
    return results


if __name__ == "__main__":
    mode = sys.argv[1]
    src = sys.argv[2]
    dst = sys.argv[3]
    if mode == "portrait":
        process_portrait(src, dst, 128)
    elif mode == "char":
        remove_magenta_bg_and_crop(src, dst, target_h=68)
    elif mode == "landmark":
        remove_magenta_bg_and_crop(src, dst, max_dim=160)
    else:
        raise ValueError(mode)
