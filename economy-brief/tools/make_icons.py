#!/usr/bin/env python3
"""make_icons.py — '아침 경제 브리핑' 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/economy-brief && python3 tools/make_icons.py

PIL 만으로 그립니다. 짙은 남색 바탕에 금색 상승 그래프 — 아침에 오르는 차트.
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024  # 크게 그린 뒤 줄여서 매끄럽게


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / max(1, size - 1)))
    return img


def glow(img, center, radius, color, strength=120):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    steps = 26
    for i in range(steps, 0, -1):
        t = i / steps
        r = radius * t
        alpha = int(strength * (1 - t) ** 1.8)
        d.ellipse([center[0] - r, center[1] - r, center[0] + r, center[1] + r],
                  fill=(color[0], color[1], color[2], alpha))
    layer = layer.filter(ImageFilter.GaussianBlur(radius * 0.06))
    return Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')


def draw_icon(size, maskable=False):
    img = gradient(S, (26, 45, 77), (9, 17, 33))

    # 아침 햇살 느낌의 옅은 금빛 번짐
    img = glow(img, (int(S * 0.80), int(S * 0.20)), int(S * 0.46), (200, 163, 90), 120)
    img = glow(img, (int(S * 0.16), int(S * 0.86)), int(S * 0.34), (42, 96, 130), 70)

    # 아주 옅은 격자
    layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    step = S // 9
    for i in range(1, 9):
        a = 16 if i % 3 else 26
        d.line([(0, i * step), (S, i * step)], fill=(255, 255, 255, a), width=2)
        d.line([(i * step, 0), (i * step, S)], fill=(255, 255, 255, a), width=2)
    img = Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')
    d = ImageDraw.Draw(img)

    pad = 0.30 if maskable else 0.16          # maskable 은 가운데 60% 안전영역
    left, right = S * pad, S * (1 - pad)
    top, bottom = S * (pad + 0.02), S * (1 - pad - 0.02)
    w, h = right - left, bottom - top

    def pt(x, y):
        """x,y 는 0~1 비율 (그래프 좌표)"""
        return (left + w * x, bottom - h * y)

    # 그래프 아래 옅은 면
    pts = [pt(0.00, 0.10), pt(0.20, 0.24), pt(0.38, 0.19), pt(0.56, 0.44), pt(0.74, 0.52), pt(1.00, 0.86)]
    area = pts + [pt(1.00, -0.02), pt(0.00, -0.02)]
    shade = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(shade).polygon(area, fill=(200, 163, 90, 46))
    img = Image.alpha_composite(img.convert('RGBA'), shade).convert('RGB')
    d = ImageDraw.Draw(img)

    # 금색 상승선
    d.line(pts, fill=(214, 178, 106), width=int(S * 0.030), joint='curve')

    # 꼭짓점 점
    r = S * 0.020
    for (x, y) in pts:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 244, 218))

    # 해 (아침) — 그래프가 닿는 지점 위에 떠 있는 해
    sx, sy = pt(0.86, 1.06)
    sr = S * (0.052 if maskable else 0.055)
    # 해 주변 광선
    for i in range(8):
        ang = i * math.pi / 4
        x1, y1 = sx + math.cos(ang) * sr * 1.35, sy + math.sin(ang) * sr * 1.35
        x2, y2 = sx + math.cos(ang) * sr * 1.85, sy + math.sin(ang) * sr * 1.85
        d.line([(x1, y1), (x2, y2)], fill=(255, 226, 160), width=int(S * 0.012))
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(255, 233, 173))

    img = img.resize((size, size), Image.LANCZOS)
    return img


def main():
    icon512 = draw_icon(512, maskable=False)
    icon192 = draw_icon(192, maskable=False)
    maskable = draw_icon(512, maskable=True)

    icon512.save(ROOT / 'icon-512.png', 'PNG', optimize=True)
    icon192.save(ROOT / 'icon-192.png', 'PNG', optimize=True)
    maskable.save(ROOT / 'icon-512-maskable.png', 'PNG', optimize=True)
    print('saved icon-192.png, icon-512.png, icon-512-maskable.png')


if __name__ == '__main__':
    main()
