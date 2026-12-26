#!/usr/bin/env python3
"""make_icons.py — 「한낮의 촛불처럼, 아흔까지」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon-dongwoo && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024
# 丁 을 그릴 수 있는 글꼴을 앞에서부터 찾아 씁니다.
SERIF_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf",
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf",
    "/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf",
    "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf",
    "/usr/share/fonts/truetype/unifont/unifont.ttf",
]


def korean_font(size):
    for path in SERIF_CANDIDATES:
        try:
            font = ImageFont.truetype(path, size)
            font.getmask("丁")
            return font
        except Exception:
            continue
    return None


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def gradient(size, top, bottom):
    img = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(top, bottom, y / max(1, size - 1)))
    return img


def gradient3(size, stops):
    """stops: [(위치 0~1, rgb), ...] 세 개 이상 색을 이어 칠합니다."""
    img = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / max(1, size - 1)
        for i in range(len(stops) - 1):
            t0, c0 = stops[i]
            t1, c1 = stops[i + 1]
            if t0 <= t <= t1:
                d.line([(0, y), (size, y)], fill=lerp(c0, c1, (t - t0) / max(1e-6, t1 - t0)))
                break
    return img


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def flame_mask(size, cx, tip_y, bottom_y, half_w):
    """위가 뾰족하고 아래가 둥근 불꽃 모양의 마스크."""
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    r = half_w
    cy = bottom_y - r
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    base_y = cy - r * 0.78
    half_base = (max(0.0, r * r - (cy - base_y) ** 2)) ** 0.5
    d.polygon([(cx, tip_y), (cx - half_base, base_y), (cx + half_base, base_y)], fill=255)
    return m


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 253, 246), (251, 231, 205))
    d = ImageDraw.Draw(img)

    cx = 512
    tip, bottom, half = 150, 640, 200
    cy = bottom - half  # 불꽃 가운데

    # 불빛 번짐
    for k in range(9, 0, -1):
        rr = 320 + k * 22
        d.ellipse([cx - rr, int(cy - rr * 0.92), cx + rr, int(cy + rr * 0.92)],
                  fill=lerp((255, 226, 163), (253, 244, 230), k / 9.5))

    # 작은 별가루
    for sx, sy, sr in ((250, 150, 14), (790, 230, 12), (740, 90, 9), (300, 70, 9)):
        d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(242, 187, 98))

    # 불꽃
    shade = gradient3(S, [(0.0, (255, 213, 131)), (0.45, (242, 147, 63)), (1.0, (168, 67, 28))])
    mask = flame_mask(S, cx, tip, bottom, half)
    img.paste(shade, (0, 0), mask)

    # 하이라이트
    hi = Image.new("L", (S, S), 0)
    ImageDraw.Draw(hi).ellipse([cx - half + 58, cy + 38, cx - half + 112, cy + 142], fill=110)
    img.paste(Image.new("RGB", (S, S), (255, 243, 214)), (0, 0), hi)

    # 丁 — 한낮의 촛불
    font = korean_font(230)
    if font is None:  # 글꼴이 없으면 불꽃만 남깁니다
        print("글꼴을 찾지 못해 丁 자를 건너뜁니다")
    else:
        box = d.textbbox((0, 0), "丁", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx - tw / 2 - box[0], cy - th / 2 - box[1] + 8), "丁", font=font, fill=(255, 250, 240))

    # 불빛이 떨어지는 자리 두 줄
    for y, rx, op in ((704, 172, 118), (746, 120, 86)):
        layer = Image.new("L", (S, S), 0)
        ImageDraw.Draw(layer).ellipse([cx - rx, y - 20, cx + rx, y + 20], fill=op)
        img.paste(Image.new("RGB", (S, S), (243, 196, 138)), (0, 0), layer)

    if maskable:
        art = img.resize((int(S * 0.80), int(S * 0.80)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 253, 246))
        canvas.paste(art, ((S - art.width) // 2, (S - art.height) // 2))
        return canvas.resize((size, size), Image.LANCZOS)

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
