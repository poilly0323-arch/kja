#!/usr/bin/env python3
"""make_icons.py — '진아님 케어' 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/jina-care && python3 tools/make_icons.py

PIL 만으로 그립니다. 아이보리 바탕에 세이지 잎과 로즈 점 — icon.svg와 같은 느낌.
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / (size - 1)))
    return img


def rounded_mask(size, radius):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size, size], radius=radius, fill=255)
    return m


def leaf_points(cx, cy, length, width, angle_deg, curl=0.0):
    """잎 하나의 외곽 점 목록 (두 개의 2차 곡선 근사)."""
    pts_left, pts_right = [], []
    steps = 28
    a = math.radians(angle_deg)
    for i in range(steps + 1):
        t = i / steps
        # 잎 길이 방향으로 이동, 폭은 sin 곡선
        along = length * t
        w = width * math.sin(math.pi * t) ** 0.85
        # 중심선 살짝 휘기
        bend = curl * (t ** 2)
        bx = math.cos(a) * along - math.sin(a) * bend
        by = math.sin(a) * along + math.cos(a) * bend
        nx, ny = -math.sin(a), math.cos(a)
        pts_left.append((cx + bx + nx * w, cy + by + ny * w))
        pts_right.append((cx + bx - nx * w, cy + by - ny * w))
    return pts_left + pts_right[::-1]


def main():
    base = gradient(S, (251, 247, 240), (231, 238, 222)).convert('RGBA')
    d = ImageDraw.Draw(base)

    # 부드러운 원 (달빛 같은 바탕)
    d.ellipse([S * 0.19, S * 0.21, S * 0.81, S * 0.83], fill=(255, 253, 249, 220))

    # 줄기
    d.line([(S * 0.5, S * 0.74), (S * 0.5, S * 0.42)], fill=(93, 127, 95, 255), width=int(S * 0.028))

    # 잎 두 장
    d.polygon(leaf_points(S * 0.5, S * 0.545, S * 0.235, S * 0.072, -150, 18), fill=(111, 143, 111, 255))
    d.polygon(leaf_points(S * 0.5, S * 0.6, S * 0.215, S * 0.064, -32, -14), fill=(157, 186, 143, 255))

    # 로즈 점 (해)
    d.ellipse([S * 0.5 - S * 0.072, S * 0.245 - S * 0.072, S * 0.5 + S * 0.072, S * 0.245 + S * 0.072],
              fill=(192, 125, 136, 255))
    d.ellipse([S * 0.5 - S * 0.036, S * 0.245 - S * 0.036, S * 0.5 + S * 0.036, S * 0.245 + S * 0.036],
              fill=(248, 233, 234, 255))

    # 아주 옅은 광
    glow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([S * 0.26, S * 0.28, S * 0.74, S * 0.76], fill=(255, 255, 255, 40))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.05))
    base = Image.alpha_composite(base, glow)

    # 라운드 아이콘
    icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    icon.paste(base, (0, 0), rounded_mask(S, int(S * 0.22)))

    icon.resize((192, 192), Image.LANCZOS).save(ROOT / 'icon-192.png')
    icon.resize((512, 512), Image.LANCZOS).save(ROOT / 'icon-512.png')

    # 마스커블: 안전 영역(80%) 안에 내용을 줄여 배치
    mask_bg = gradient(S, (251, 247, 240), (231, 238, 222)).convert('RGBA')
    inner = icon.resize((int(S * 0.78), int(S * 0.78)), Image.LANCZOS)
    off = (S - inner.width) // 2
    mask_bg.alpha_composite(inner, (off, off))
    mask_bg.resize((512, 512), Image.LANCZOS).save(ROOT / 'icon-512-maskable.png')
    print('icons written')


if __name__ == '__main__':
    main()
