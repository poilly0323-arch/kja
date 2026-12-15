#!/usr/bin/env python3
"""make_icons.py — 요양법 노트 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/yoyang-law && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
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


def draw_art(d, S, scale=1.0, dx=0.0, dy=0.0):
    def p(x, y):
        return ((x / 100.0 * scale + dx) * S, (y / 100.0 * scale + dy) * S)

    def box(x0, y0, x1, y1):
        a = p(x0, y0)
        b = p(x1, y1)
        return [a[0], a[1], b[0], b[1]]

    # 귀
    d.polygon([p(32, 44), p(26, 27), p(44, 35)], fill=(255, 217, 198), outline=(240, 191, 168))
    d.polygon([p(68, 44), p(74, 27), p(56, 35)], fill=(255, 217, 198), outline=(240, 191, 168))
    # 얼굴
    d.ellipse(box(26, 30, 74, 78), fill=(255, 231, 216), outline=(240, 201, 180), width=max(1, int(S * 0.012)))
    # 눈
    d.ellipse(box(40, 48, 46, 56), fill=(74, 55, 48))
    d.ellipse(box(54, 48, 60, 56), fill=(74, 55, 48))
    d.ellipse(box(41.5, 49, 44, 52), fill=(255, 255, 255))
    d.ellipse(box(55.5, 49, 58, 52), fill=(255, 255, 255))
    # 볼
    d.ellipse(box(30, 57, 40, 63), fill=(255, 190, 205))
    d.ellipse(box(60, 57, 70, 63), fill=(255, 190, 205))
    # 입
    d.arc(box(45, 55, 55, 65), start=15, end=165, fill=(226, 121, 143), width=max(1, int(S * 0.014)))
    # 법전
    d.rounded_rectangle(box(34, 74, 66, 88), radius=S * 0.045, fill=(143, 183, 232), outline=(111, 155, 208), width=max(1, int(S * 0.012)))
    d.line([p(38, 78), p(62, 78)], fill=(234, 242, 255), width=max(1, int(S * 0.012)))
    d.line([p(38, 82), p(62, 82)], fill=(234, 242, 255), width=max(1, int(S * 0.012)))
    # 별
    d.ellipse(box(69, 39, 75, 45), fill=(255, 211, 110), outline=(230, 179, 79))


def make(size, path, maskable=False):
    bg = gradient(size, (255, 243, 227), (255, 230, 239))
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
