#!/usr/bin/env python3
"""make_icons.py — AI 면접 화상 연습 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/ai-interview && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import pathlib

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
NAVY = (23, 49, 63, 255)
CARD = (255, 253, 248, 255)
MINT = (143, 201, 180, 255)
REC = (226, 96, 76, 255)
PEACH = (231, 156, 110, 255)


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


def draw_art(d, S, scale=1.0, dx=0.0, dy=0.0):
    def p(x, y):
        return ((x / 100.0 * scale + dx) * S, (y / 100.0 * scale + dy) * S)

    def box(x0, y0, x1, y1):
        a = p(x0, y0)
        b = p(x1, y1)
        return [a[0], a[1], b[0], b[1]]

    w = max(1, int(S * 0.024 * scale))
    # 뷰파인더
    d.polygon([p(36, 29), p(42, 19), p(58, 19), p(64, 29)], fill=CARD, outline=NAVY)
    # 카메라 몸체
    d.rounded_rectangle(box(14, 28, 86, 82), radius=S * 0.13 * scale, fill=CARD, outline=NAVY, width=w)
    # 렌즈 = 얼굴
    d.ellipse(box(32, 38, 68, 74), fill=MINT, outline=NAVY, width=w)
    # 눈
    d.ellipse(box(41.2, 50.1, 45.8, 55.9), fill=NAVY)
    d.ellipse(box(54.2, 50.1, 58.8, 55.9), fill=NAVY)
    d.ellipse(box(42.6, 51.0, 44.2, 52.6), fill=CARD)
    d.ellipse(box(55.6, 51.0, 57.2, 52.6), fill=CARD)
    # 웃는 입
    d.arc(box(43, 55, 57, 67), start=20, end=160, fill=NAVY, width=max(1, int(S * 0.02 * scale)))
    # 녹화 표시
    d.ellipse(box(69.8, 32.8, 80.2, 43.2), fill=REC, outline=CARD, width=max(1, int(S * 0.016 * scale)))
    # 반짝임
    d.ellipse(box(21.8, 36.8, 26.2, 41.2), fill=PEACH)


def make(size, path, maskable=False):
    bg = gradient(size, (233, 244, 238), (251, 240, 223))
    if maskable:
        # maskable 은 가운데 80% 안전영역: 배경 꽉 채우고 그림 축소
        img = bg
        d = ImageDraw.Draw(img)
        draw_art(d, size, scale=0.72, dx=0.14, dy=0.14)
    else:
        mask = rounded_mask(size, int(size * 0.22))
        img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        img.paste(bg, (0, 0), mask)
        d = ImageDraw.Draw(img)
        draw_art(d, size)
    img.save(path)
    print("wrote", path, size)


if __name__ == "__main__":
    make(192, ROOT / "icon-192.png")
    make(512, ROOT / "icon-512.png")
    make(512, ROOT / "icon-512-maskable.png", maskable=True)
