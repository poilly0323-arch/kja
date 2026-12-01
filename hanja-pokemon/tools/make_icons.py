#!/usr/bin/env python3
"""make_icons.py — 한자몬 트레이너 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/hanja-pokemon && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다.
"""
import pathlib
from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / max(1, size - 1)))
    return img


def rounded_mask(size, radius):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def star(d, cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    d.polygon(pts, fill=fill)


def draw_icon(size, maskable=False):
    S = 1024
    img = gradient(S, (255, 236, 208), (255, 205, 196))
    d = ImageDraw.Draw(img)

    for (cx, cy, rx, ry, alpha) in [(250, 240, 170, 90, 150), (800, 210, 150, 78, 130), (770, 850, 180, 90, 110)]:
        layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255, alpha))
        img = Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')
        d = ImageDraw.Draw(img)

    d.ellipse([170, 820, 854, 900], fill=(214, 168, 150))

    cx, cy, r = 512, 512, 322
    # 캡슐 몸통 — 오른쪽 크림, 왼쪽은 빨강
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 253, 246), outline=(47, 42, 68), width=16)
    d.pieslice([cx - r, cy - r, cx + r, cy + r], 90, 270, fill=(232, 70, 63))
    # 가운데 금색 띠
    d.rectangle([cx - 46, cy - r + 6, cx + 46, cy + r - 6], fill=(247, 185, 62))
    # 띠의 지그재그 장식
    zig = []
    for i in range(9):
        yy = cy - r + 20 + i * 78
        zig.append((cx - 46 if i % 2 == 0 else cx - 28, yy))
    d.line(zig, fill=(214, 148, 23), width=8, joint='curve')
    # 띠 하이라이트
    d.line([(cx + 8, cy - r + 30), (cx + 8, cy + r - 30)], fill=(255, 224, 138), width=14)
    # 가운데 엠블럼
    d.ellipse([cx - 104, cy - 104, cx + 104, cy + 104], fill=(255, 253, 246), outline=(214, 148, 23), width=18)
    star(d, cx, cy, 66, (232, 70, 63))
    d.ellipse([cx - 84, cy - 92, cx - 44, cy - 52], fill=(255, 255, 255))

    star(d, 196, 372, 30, (255, 240, 168))
    star(d, 838, 440, 24, (255, 240, 168))
    for (x, y, rr) in [(150, 620, 16), (880, 700, 20), (760, 260, 12), (260, 760, 14)]:
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=(255, 255, 255))

    if maskable:
        img2 = img.resize((int(S * 0.8), int(S * 0.8)), Image.LANCZOS)
        canvas = Image.new('RGB', (S, S), (255, 236, 208))
        canvas.paste(img2, ((S - img2.width) // 2, (S - img2.height) // 2))
        return canvas.resize((size, size), Image.LANCZOS)

    img = img.resize((size, size), Image.LANCZOS).convert('RGBA')
    img.putalpha(rounded_mask(size, int(size * 0.22)))
    return img


def main():
    draw_icon(192).save(ROOT / 'icon-192.png')
    draw_icon(512).save(ROOT / 'icon-512.png')
    draw_icon(512, maskable=True).save(ROOT / 'icon-512-maskable.png')
    print('아이콘 3장을 만들었어요: icon-192.png · icon-512.png · icon-512-maskable.png')


if __name__ == '__main__':
    main()
