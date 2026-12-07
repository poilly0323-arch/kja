#!/usr/bin/env python3
"""make_icons.py — 「해는 낮은 곳부터 데운다」 앱 아이콘(192/512/maskable)을 그립니다.

    cd /workspace/kja/saju-webtoon-jeongseok && python3 tools/make_icons.py

PIL 만으로 그리므로 다른 라이브러리가 필요 없습니다. icon.svg 와 같은 그림입니다.
"""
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


def hill(img, y_left, y_right, sag, fill, bottom=S):
    """좌우 두 점을 잇는 완만한 언덕 하나를 채웁니다."""
    d = ImageDraw.Draw(img)
    pts = []
    steps = 64
    for i in range(steps + 1):
        t = i / steps
        x = t * S
        y = y_left + (y_right - y_left) * t - sag * (1 - (2 * t - 1) ** 2) ** 0.5
        pts.append((x, y))
    pts += [(S, bottom), (0, bottom)]
    d.polygon(pts, fill=fill)


def pine(d, cx, base, w, h, fill):
    d.polygon([(cx, base - h), (cx - w, base), (cx + w, base)], fill=fill)


def draw_icon(size, maskable=False):
    img = gradient(S, (255, 249, 238), (237, 242, 226))
    d = ImageDraw.Draw(img)

    cx, cy, r = 512, 376, 192

    # 햇빛 번짐
    for k in range(9, 0, -1):
        rr = r + k * 26
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=lerp((255, 244, 221), (255, 249, 238), k / 9.5))

    # 해
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(240, 186, 116))
    d.ellipse([cx - 116, cy - 128, cx - 48, cy - 60], fill=(255, 243, 216))
    d.ellipse([cx - 62, cy - 138, cx - 22, cy - 98], fill=(255, 243, 216))

    # 丙 — 한낮의 해
    try:
        font = ImageFont.truetype(SERIF, 184)
        box = d.textbbox((0, 0), "丙", font=font)
        tw, th = box[2] - box[0], box[3] - box[1]
        d.text((cx - tw / 2 - box[0], cy - th / 2 - box[1] + 4), "丙", font=font, fill=(255, 250, 240))
    except Exception as exc:  # 글꼴이 없으면 해만 남깁니다
        print("글꼴을 찾지 못해 丙 자를 건너뜁니다:", exc)

    # 언덕 두 겹
    hill(img, 632, 596, 44, (207, 217, 189))
    hill(img, 704, 680, 36, (138, 163, 119))

    # 소나무 네 그루
    pine(d, 168, 744, 40, 92, (76, 102, 68))
    pine(d, 224, 760, 52, 120, (76, 102, 68))
    pine(d, 744, 760, 44, 100, (76, 102, 68))
    pine(d, 808, 776, 32, 76, (76, 102, 68))

    # 볕 반짝임
    for x, y, w in ((488, 876, 92), (584, 904, 80), (668, 864, 104)):
        d.rounded_rectangle([x, y, x + w, y + 24], radius=12, fill=(246, 231, 200))

    if maskable:
        img = img.resize((int(S * 0.82), int(S * 0.82)), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S), (255, 249, 238))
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
