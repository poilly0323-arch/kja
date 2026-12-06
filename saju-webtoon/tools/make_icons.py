#!/usr/bin/env python3
"""make_icons.py — 「태양처럼, 아흔까지」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import math
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / max(1, size - 1)))
    return img


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 248, 236), (247, 230, 205))
    d = ImageDraw.Draw(img)

    cx, cy, r = 512, 438, 184

    # 햇살
    for i in range(8):
        ang = math.pi / 4 * i
        x1 = cx + math.cos(ang) * (r + 58)
        y1 = cy + math.sin(ang) * (r + 58)
        x2 = cx + math.cos(ang) * (r + 118)
        y2 = cy + math.sin(ang) * (r + 118)
        d.line([(x1, y1), (x2, y2)], fill=(224, 162, 99), width=22)

    # 해
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(240, 186, 116))

    # 펼친 책
    top, bottom = 712, 904
    left = [(cx, top), (cx - 228, top - 4), (cx - 228, bottom - 44), (cx, bottom)]
    right = [(cx, top), (cx + 228, top - 4), (cx + 228, bottom - 44), (cx, bottom)]
    d.polygon(left, fill=(255, 253, 248), outline=(185, 138, 82))
    d.polygon(right, fill=(255, 253, 248), outline=(185, 138, 82))
    d.line([(cx, top), (cx, bottom)], fill=(185, 138, 82), width=18)

    # 책장 결
    for dx in (44, 92, 140):
        d.line([(cx - dx - 24, top + 40), (cx - 52, top + 60)], fill=(230, 199, 156), width=14)
        d.line([(cx - dx - 24, top + 96), (cx - 52, top + 114)], fill=(230, 199, 156), width=14)
        d.line([(cx + dx + 24, top + 40), (cx + 52, top + 60)], fill=(230, 199, 156), width=14)
        d.line([(cx + dx + 24, top + 96), (cx + 52, top + 114)], fill=(230, 199, 156), width=14)

    # 작은 반짝이
    d.ellipse([796 - 18, 280 - 18, 796 + 18, 280 + 18], fill=(231, 184, 119))
    d.ellipse([236 - 12, 300 - 12, 236 + 12, 300 + 12], fill=(231, 184, 119))

    if maskable:
        img = img.resize((int(S * 0.82), int(S * 0.82)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 248, 236))
        canvas.paste(img, ((S - img.width) // 2, (S - img.height) // 2))
        img = canvas
        return img.resize((size, size), Image.LANCZOS)

    img = img.resize((size, size), Image.LANCZOS).convert("RGBA")
    img.putalpha(rounded_mask(size, int(size * 0.22)))
    return img


def main():
    (ROOT / "tools").mkdir(exist_ok=True)
    draw_icon(192).save(ROOT / "icon-192.png")
    draw_icon(512).save(ROOT / "icon-512.png")
    draw_icon(512, maskable=True).save(ROOT / "icon-512-maskable.png")
    print("아이콘 3장을 만들었어요: icon-192.png · icon-512.png · icon-512-maskable.png")


if __name__ == "__main__":
    main()
