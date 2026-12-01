#!/usr/bin/env python3
"""make_icons.py — 컴활 하우스 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/comhwal-house && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다.
"""
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent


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
    img = gradient(S, (255, 247, 238), (238, 250, 243))
    d = ImageDraw.Draw(img)

    # 배경 구름 · 해
    for (cx, cy, rx, ry, alpha) in [(250, 210, 170, 74, 120), (800, 180, 130, 62, 110)]:
        layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        ImageDraw.Draw(layer).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(255, 255, 255, alpha))
        img = Image.alpha_composite(img.convert("RGBA"), layer).convert("RGB")
        d = ImageDraw.Draw(img)
    d.ellipse([770, 70, 880, 180], fill=(255, 243, 196))

    # 잔디
    d.ellipse([80, 800, 944, 1000], fill=(217, 240, 210))

    # 공부 카드(스프레드시트)
    card = [246, 380, 778, 790]
    d.rounded_rectangle(card, radius=52, fill=(255, 253, 248), outline=(233, 215, 195), width=18)
    d.rounded_rectangle([246, 380, 778, 486], radius=46, fill=(191, 228, 247))
    d.rectangle([246, 440, 778, 486], fill=(191, 228, 247))
    for x in (378, 512, 646):
        d.line([(x, 486), (x, 790)], fill=(207, 230, 247), width=14)
    for y in (585, 688):
        d.line([(246, y), (778, y)], fill=(207, 230, 247), width=14)

    # 오리 얼굴
    d.ellipse([352, 250, 672, 570], fill=(255, 233, 133), outline=(237, 207, 88), width=18)
    # 머리 깃
    d.polygon([(430, 300), (392, 214), (466, 246), (452, 306)], fill=(255, 233, 133), outline=(237, 207, 88))
    d.line([(430, 300), (392, 214), (466, 246), (452, 306), (430, 300)], fill=(237, 207, 88), width=12)
    # 눈
    d.ellipse([436, 356, 486, 420], fill=(74, 58, 51))
    d.ellipse([538, 356, 588, 420], fill=(74, 58, 51))
    d.ellipse([448, 366, 470, 388], fill=(255, 255, 255))
    d.ellipse([550, 366, 572, 388], fill=(255, 255, 255))
    # 볼
    d.ellipse([380, 424, 428, 456], fill=(255, 176, 190))
    d.ellipse([596, 424, 644, 456], fill=(255, 176, 190))
    # 부리
    d.polygon([(462, 452), (562, 452), (512, 530)], fill=(247, 166, 54), outline=(224, 143, 31))
    d.line([(462, 452), (562, 452), (512, 530), (462, 452)], fill=(224, 143, 31), width=10)

    # 연필
    pencil = [(720, 460), (790, 700)]
    d.line([(756, 452), (818, 668)], fill=(255, 207, 107), width=52)
    d.line([(756, 452), (818, 668)], fill=(223, 165, 60), width=10)
    d.polygon([(800, 648), (838, 742), (776, 700)], fill=(246, 217, 176), outline=(223, 165, 60))
    d.polygon([(806, 682), (838, 742), (790, 712)], fill=(91, 74, 68))
    d.rectangle([722, 420, 790, 462], fill=(255, 157, 180))

    # 반짝이
    star(d, 190, 360, 34, (255, 224, 138))
    star(d, 850, 330, 26, (255, 224, 138))

    if maskable:
        img = img.resize((int(S * 0.82), int(S * 0.82)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 247, 238))
        canvas.paste(img, ((S - img.width) // 2, (S - img.height) // 2))
        img = canvas
        return img.resize((size, size), Image.LANCZOS)

    img = img.resize((size, size), Image.LANCZOS).convert("RGBA")
    img.putalpha(rounded_mask(size, int(size * 0.22)))
    return img


def main():
    draw_icon(192).save(ROOT / "icon-192.png")
    draw_icon(512).save(ROOT / "icon-512.png")
    draw_icon(512, maskable=True).save(ROOT / "icon-512-maskable.png")
    print("아이콘 3장을 만들었어요: icon-192.png · icon-512.png · icon-512-maskable.png")


if __name__ == "__main__":
    main()
