#!/usr/bin/env python3
"""앱 아이콘 PNG 만들기 — 홈 화면/앱 설치에 쓰는 192·512 아이콘을 그립니다.

    python3 tools/make_icons.py

- roblox-math4: icon.svg 와 같은 모습(파란 바탕 + 캐릭터 + 노란 블록)
- 512 아이콘은 가장자리 여백을 넉넉히 두어 maskable 로도 쓸 수 있게 합니다.
"""
import pathlib
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent.parent


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new('RGB', (size, size), top)
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / max(1, size - 1)))
    return img


def rounded_mask(size, radius):
    m = Image.new('L', (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def draw_math_icon(size, pad=0.0):
    """pad: 0~0.2 사이 여백 비율 (maskable 대비)"""
    S = size
    inner = int(S * (1 - pad * 2))
    off = (S - inner) // 2

    bg = gradient(inner, (90, 169, 255), (47, 111, 237))
    base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    base.paste(bg, (off, off), rounded_mask(inner, int(inner * 0.23)))
    d = ImageDraw.Draw(base)

    def r(v):
        return off + int(v / 96 * inner)

    def box(x, y, w, h):
        return [r(x), r(y), r(x + w), r(y + h)]

    lw = max(2, int(inner * 0.031))
    # 머리(얼굴)
    d.rounded_rectangle(box(26, 20, 44, 40), radius=int(inner * 0.08), fill=(247, 201, 156), outline=(13, 27, 46), width=lw)
    # 머리카락
    d.rounded_rectangle(box(20, 14, 56, 14), radius=int(inner * 0.07), fill=(36, 26, 21))
    # 눈
    er = int(inner * 0.047)
    for cx in (40, 56):
        d.ellipse([r(cx) - er, r(38) - er, r(cx) + er, r(38) + er], fill=(22, 35, 58))
    # 입 (웃는 선)
    d.arc([r(38), r(41), r(58), r(55)], start=20, end=160, fill=(22, 35, 58), width=max(2, int(inner * 0.035)))
    # 노란 블록
    d.rounded_rectangle(box(34, 62, 28, 20), radius=int(inner * 0.05), fill=(255, 217, 59), outline=(13, 27, 46), width=lw)
    return base


def draw_couple_icon(size, pad=0.0):
    S = size
    inner = int(S * (1 - pad * 2))
    off = (S - inner) // 2
    base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    bg = Image.new('RGB', (inner, inner), (255, 241, 230))
    base.paste(bg, (off, off), rounded_mask(inner, int(inner * 0.23)))
    d = ImageDraw.Draw(base)

    def r(v):
        return off + int(v / 100 * inner)

    def box(x, y, w, h):
        return [r(x), r(y), r(x + w), r(y + h)]

    lw = max(2, int(inner * 0.028))
    cream = (255, 253, 248)
    line = (231, 217, 201)
    ink = (91, 74, 66)
    # 귀
    for cx in (38, 62):
        d.ellipse(box(cx - 9, 21, 18, 18), fill=cream, outline=line, width=lw)
    # 얼굴
    d.ellipse(box(24, 28, 52, 52), fill=cream, outline=line, width=lw)
    # 눈
    er = int(inner * 0.031)
    for cx in (42, 58):
        d.ellipse([r(cx) - er, r(52) - er, r(cx) + er, r(52) + er], fill=ink)
    # 입
    d.arc(box(42, 57, 16, 12), start=15, end=165, fill=ink, width=max(2, int(inner * 0.028)))
    # 하트 (작게, 오른쪽 위)
    d.polygon([(r(78), r(30)), (r(86), r(22)), (r(94), r(30)), (r(86), r(42))], fill=(255, 143, 171))
    d.ellipse(box(76, 20, 10, 10), fill=(255, 143, 171))
    d.ellipse(box(84, 20, 10, 10), fill=(255, 143, 171))
    return base


def save(img, path):
    img.save(path, 'PNG', optimize=True)
    print('wrote', path, img.size)


def main():
    for size in (192, 512):
        save(draw_math_icon(size), HERE / f'icon-{size}.png')
    save(draw_math_icon(512, pad=0.09), HERE / 'icon-512-maskable.png')

    root = HERE.parent
    for size in (192, 512):
        save(draw_couple_icon(size), root / f'icon-{size}.png')
    save(draw_couple_icon(512, pad=0.09), root / 'icon-512-maskable.png')


if __name__ == '__main__':
    main()
