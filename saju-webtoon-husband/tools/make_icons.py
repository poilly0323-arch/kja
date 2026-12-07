#!/usr/bin/env python3
"""make_icons.py — 「큰 강처럼, 아흔까지」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon-husband && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import math
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024
SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf"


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


def wave(img, base, amp, period, phase, fill, bottom=None):
    """사인 곡선을 따라 물결 한 겹을 채웁니다."""
    d = ImageDraw.Draw(img)
    pts = []
    for x in range(0, S + 8, 8):
        y = base + amp * math.sin((x / period) * 2 * math.pi + phase)
        pts.append((x, y))
    pts += [(S, pts[-1][1]), (S, bottom if bottom else S), (0, bottom if bottom else S), (0, pts[0][1])]
    d.polygon(pts, fill=fill)


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 249, 239), (238, 241, 232))
    d = ImageDraw.Draw(img)

    cx, cy, r = 512, 392, 164

    # 햇빛 번짐
    d.ellipse([cx - r - 46, cy - r - 46, cx + r + 46, cy + r + 46], fill=(255, 233, 199))

    # 해
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(240, 186, 116))
    d.ellipse([cx - 96, cy - 108, cx - 40, cy - 52], fill=(255, 243, 216))
    d.ellipse([cx - 52, cy - 116, cx - 18, cy - 82], fill=(255, 243, 216))

    # 壬 — 큰물
    try:
        font = ImageFont.truetype(SERIF, 196)
        box = d.textbbox((0, 0), "壬", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx - tw / 2 - box[0], cy - th / 2 - box[1] + 6), "壬", font=font, fill=(255, 250, 240))
    except Exception as exc:  # 글꼴이 없으면 물결만 남깁니다
        print("글꼴을 찾지 못해 壬 자를 건너뜁니다:", exc)

    # 물결 세 겹
    wave(img, 646, 18, 760, 0.2, (203, 226, 232), bottom=706)
    wave(img, 706, 22, 620, 2.1, (143, 180, 196))
    wave(img, 784, 26, 820, 1.4, (77, 127, 147))

    # 물빛 반짝임
    for x, y, w in ((300, 812, 46), (600, 872, 40), (420, 940, 52)):
        d.rounded_rectangle([x, y, x + w, y + 12], radius=6, fill=(234, 246, 248))

    if maskable:
        img = img.resize((int(S * 0.82), int(S * 0.82)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 249, 239))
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
