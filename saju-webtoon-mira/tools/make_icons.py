#!/usr/bin/env python3
"""make_icons.py — 「이슬비처럼, 아흔까지」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon-mira && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024
# 癸 를 그릴 수 있는 글꼴을 앞에서부터 찾아 씁니다.
SERIF_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf",
    "/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf",
    "/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf",
    "/usr/share/fonts/truetype/unifont/unifont.ttf",
]


def korean_font(size):
    for path in SERIF_CANDIDATES:
        try:
            font = ImageFont.truetype(path, size)
            font.getmask("癸")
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


def rounded_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m


def drop_mask(size, cx, tip_y, bottom_y, half_w):
    """위가 뾰족하고 아래가 둥근 물방울 모양의 마스크."""
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    r = half_w
    cy = bottom_y - r
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
    # 원의 위쪽 호에 정확히 닿는 삼각형을 더해 물방울 꼭짓점을 만듭니다.
    base_y = cy - r * 0.78
    half_base = (max(0.0, r * r - (cy - base_y) ** 2)) ** 0.5
    d.polygon([(cx, tip_y), (cx - half_base, base_y), (cx + half_base, base_y)], fill=255)
    return m


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 253, 246), (234, 243, 239))
    d = ImageDraw.Draw(img)

    cx = 512
    tip, bottom, half = 170, 646, 190
    cy = bottom - half  # 물방울 가운데

    # 물빛 번짐 (해살)
    for k in range(9, 0, -1):
        rr = 300 + k * 22
        d.ellipse([cx - rr, int(cy - rr * 0.92), cx + rr, int(cy + rr * 0.92)],
                  fill=lerp((255, 248, 228), (250, 250, 243), k / 9.5))

    # 물방울
    shade = Image.new("RGB", (S, S), (111, 165, 166))
    dd = ImageDraw.Draw(shade)
    for y in range(int(tip), int(bottom) + 1):
        t = (y - tip) / max(1, bottom - tip)
        dd.line([(0, y), (S, y)], fill=lerp((169, 207, 201), (61, 115, 120), t))
    mask = drop_mask(S, cx, tip, bottom, half)
    img.paste(shade, (0, 0), mask)

    # 하이라이트
    hi = Image.new("L", (S, S), 0)
    ImageDraw.Draw(hi).ellipse([cx - half + 54, cy + 34, cx - half + 108, cy + 132], fill=110)
    img.paste(Image.new("RGB", (S, S), (238, 249, 246)), (0, 0), hi)

    # 癸 — 이슬비
    font = korean_font(210)
    if font is None:  # 글꼴이 없으면 물방울만 남깁니다
        print("글꼴을 찾지 못해 癸 자를 건너뜁니다")
    else:
        box = d.textbbox((0, 0), "癸", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx - tw / 2 - box[0], cy - th / 2 - box[1] + 6), "癸", font=font, fill=(248, 253, 251))

    # 물결 두 줄
    for y, rx, op in ((700, 168, 118), (742, 118, 86)):
        layer = Image.new("L", (S, S), 0)
        ImageDraw.Draw(layer).ellipse([cx - rx, y - 20, cx + rx, y + 20], fill=op)
        img.paste(Image.new("RGB", (S, S), (157, 193, 189)), (0, 0), layer)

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
