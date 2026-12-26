#!/usr/bin/env python3
"""make_icons.py — 「별빛처럼, 아흔까지」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon-2019 && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 1024
# 丁 을 그릴 수 있는 글꼴을 앞에서부터 찾아 씁니다.
SERIF_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf",
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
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


def radial_glow(size, cx, cy, r, inner, outer):
    """원 바깥은 transparent 인 RGBA 이미지."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    for y in range(max(0, int(cy - r)), min(size, int(cy + r) + 1)):
        for x in range(max(0, int(cx - r)), min(size, int(cx + r) + 1)):
            dist = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
            if dist <= r:
                t = dist / r
                c = lerp(inner, outer, t)
                px[x, y] = (c[0], c[1], c[2], 255)
    return img


def leaf_layer(size, cx, cy, rx, ry, angle, color):
    """타원 하나를 회전해 돌려주는 RGBA 조각."""
    m = Image.new("L", (size, size), 0)
    ImageDraw.Draw(m).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
    m = m.rotate(angle, center=(cx, cy), resample=Image.BICUBIC)
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    layer.paste(Image.new("RGB", (size, size), color), (0, 0), m)
    return layer


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 253, 246), (246, 234, 211)).convert("RGBA")
    d = ImageDraw.Draw(img)

    cx, cy = 512, 428

    # 따뜻한 번짐 (해살)
    img.alpha_composite(radial_glow(S, cx, cy, 476, (255, 226, 160), (255, 210, 122)))
    d = ImageDraw.Draw(img)

    # 밤하늘 원
    night = radial_glow(S, cx, cy - 8, 304, (90, 90, 146), (34, 38, 74))
    img.paste(night, (0, 0), night)
    d = ImageDraw.Draw(img)

    # 별
    for (x, y, r) in ((380, 284, 9), (652, 244, 8), (704, 388, 7), (328, 428, 7), (592, 336, 6)):
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 246, 220, 235))

    # 네 갈래 별빛
    d.polygon([(512, 200), (548, 344), (692, 384), (548, 424), (512, 568), (476, 424),
               (332, 384), (476, 344)], fill=(255, 227, 161, 40))

    # 丁 — 등불
    font = korean_font(236)
    if font is None:
        print("글꼴을 찾지 못해 丁 자를 건너뜁니다")
    else:
        box = d.textbbox((0, 0), "丁", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx - tw / 2 - box[0], cy - th / 2 - box[1] + 4), "丁", font=font, fill=(255, 251, 238, 255), stroke_width=10, stroke_fill=(255, 251, 238, 255))

    # 새싹 — 卯木
    d.line([(512, 784), (508, 740), (480, 668)], fill=(95, 143, 95, 255), width=18, joint="curve")
    img.alpha_composite(leaf_layer(S, 444, 648, 56, 28, 32, (122, 168, 104)))
    img.alpha_composite(leaf_layer(S, 560, 684, 50, 26, -26, (122, 168, 104)))
    d = ImageDraw.Draw(img)

    # 흙 둔덕
    d.ellipse([512 - 244, 832 - 40, 512 + 244, 832 + 40], fill=(201, 160, 90, 180))
    d.ellipse([512 - 156, 872 - 22, 512 + 156, 872 + 22], fill=(154, 116, 56, 120))

    if maskable:
        art = img.resize((int(S * 0.80), int(S * 0.80)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 253, 246))
        canvas.paste(art, ((S - art.width) // 2, (S - art.height) // 2), art)
        return canvas.resize((size, size), Image.LANCZOS)

    out = img.resize((size, size), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * 0.22), fill=255)
    out.putalpha(mask)
    return out


def main():
    (ROOT / "tools").mkdir(exist_ok=True)
    draw_icon(192).save(ROOT / "icon-192.png")
    draw_icon(512).save(ROOT / "icon-512.png")
    draw_icon(512, maskable=True).save(ROOT / "icon-512-maskable.png")
    print("아이콘 3장을 만들었어요: icon-192.png · icon-512.png · icon-512-maskable.png")


if __name__ == "__main__":
    main()
