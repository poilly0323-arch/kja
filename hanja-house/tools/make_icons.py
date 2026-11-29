#!/usr/bin/env python3
"""make_icons.py — 우리 집 한자 친구들 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/hanja-house && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFilter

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


def heart(d, cx, cy, r, fill, outline=None, width=3):
    pts = []
    # 두 개의 원 + 아래 삼각형을 합쳐 하트를 만듭니다
    d.ellipse([cx - r, cy - r * 0.85, cx, cy + r * 0.35], fill=fill)
    d.ellipse([cx, cy - r * 0.85, cx + r, cy + r * 0.35], fill=fill)
    d.polygon([(cx - r * 0.98, cy - r * 0.05), (cx + r * 0.98, cy - r * 0.05), (cx, cy + r * 1.15)], fill=fill)


def star(d, cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        ang = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + math.cos(ang) * rr, cy + math.sin(ang) * rr))
    d.polygon(pts, fill=fill)


def draw_cute_house(size, maskable=False):
    S = 1024  # 크게 그린 뒤 축소해 매끄럽게
    img = gradient(S, (255, 246, 251), (255, 240, 226))
    d = ImageDraw.Draw(img)

    # 배경 몽글 구름
    for (cx, cy, rx, ry, alpha) in [(250, 250, 170, 90, 150), (800, 210, 140, 74, 130), (760, 830, 180, 90, 110)]:
        layer = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255, alpha))
        img = Image.alpha_composite(img.convert('RGBA'), layer).convert('RGB')
        d = ImageDraw.Draw(img)

    # 집 몸통
    body = [300, 500, 724, 830]
    d.rounded_rectangle(body, radius=54, fill=(255, 253, 248), outline=(236, 214, 196), width=14)
    # 지붕
    d.polygon([(250, 520), (512, 258), (774, 520)], fill=(255, 174, 198), outline=(238, 138, 168))
    d.polygon([(300, 520), (512, 300), (724, 520)], fill=(255, 196, 214))
    # 굴뚝
    d.rounded_rectangle([636, 318, 700, 430], radius=16, fill=(255, 232, 214), outline=(232, 201, 168), width=10)
    for (cx, cy, r) in [(668, 286, 26), (700, 246, 32), (660, 214, 24)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255))

    # 문 (하트 손잡이)
    d.rounded_rectangle([446, 638, 578, 826], radius=46, fill=(216, 168, 110), outline=(181, 135, 79), width=12)
    d.ellipse([540, 720, 562, 742], fill=(255, 240, 184))

    # 창문 두 개 — 눈처럼
    for x in (352, 592):
        d.rounded_rectangle([x, 576, x + 84, 660], radius=20, fill=(207, 233, 255), outline=(185, 164, 240), width=10)
        d.ellipse([x + 20, 596, x + 44, 626], fill=(70, 50, 41))
        d.ellipse([x + 48, 596, x + 72, 626], fill=(70, 50, 41))
        d.ellipse([x + 25, 600, x + 33, 608], fill=(255, 255, 255))
        d.ellipse([x + 53, 600, x + 61, 608], fill=(255, 255, 255))
        # 볼터치
        d.ellipse([x + 6, 632, x + 30, 648], fill=(255, 190, 205))

    # 하트 (지붕 위)
    heart(d, 512, 402, 46, (255, 138, 168))

    # 잔디 · 꽃
    d.ellipse([120, 840, 904, 960], fill=(191, 227, 176))
    for (cx, cy, col) in [(220, 880, (255, 179, 200)), (800, 892, (255, 224, 138)), (300, 930, (201, 182, 238)), (720, 936, (255, 179, 200))]:
        d.line([(cx, cy + 26), (cx, cy + 60)], fill=(111, 174, 107), width=10)
        star(d, cx, cy, 22, col)

    # 반짝이
    star(d, 196, 386, 30, (255, 232, 160))
    star(d, 836, 470, 24, (255, 232, 160))
    star(d, 150, 610, 18, (255, 255, 255))

    if maskable:
        # maskable 은 가장자리가 잘려도 안전하도록 가운데로 모읍니다
        img = img.resize((int(S * 0.82), int(S * 0.82)), Image.LANCZOS)
        canvas = Image.new('RGB', (S, S), (255, 246, 251))
        canvas.paste(img, ((S - img.width) // 2, (S - img.height) // 2))
        img = canvas
        return img.resize((size, size), Image.LANCZOS)

    img = img.resize((size, size), Image.LANCZOS).convert('RGBA')
    img.putalpha(rounded_mask(size, int(size * 0.22)))
    return img


def main():
    draw_cute_house(192).save(ROOT / 'icon-192.png')
    draw_cute_house(512).save(ROOT / 'icon-512.png')
    draw_cute_house(512, maskable=True).save(ROOT / 'icon-512-maskable.png')
    print('아이콘 3장을 만들었어요: icon-192.png · icon-512.png · icon-512-maskable.png')


if __name__ == '__main__':
    main()
