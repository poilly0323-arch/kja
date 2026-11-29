#!/usr/bin/env python3
"""앱 아이콘 PNG 만들기 (192 · 512 · 512 maskable)

    python3 tools/make_icons.py

깊은 바다색 바탕에 금색 테두리, 흰 돛과 금색 선체, 붉은 깃발을 그립니다.
"""
import pathlib
from PIL import Image, ImageDraw

HERE = pathlib.Path(__file__).resolve().parent.parent

NAVY_TOP = (26, 74, 108)
NAVY_BOT = (6, 20, 32)
GOLD = (242, 193, 78)
GOLD_DARK = (184, 137, 47)
CREAM = (248, 234, 201)
HULL = (138, 90, 47)
RED = (192, 57, 43)


def gradient(size, top, bottom):
    img = Image.new("RGB", (1, size), top)
    px = img.load()
    for y in range(size):
        t = y / max(1, size - 1)
        px[0, y] = (
            round(top[0] + (bottom[0] - top[0]) * t),
            round(top[1] + (bottom[1] - top[1]) * t),
            round(top[2] + (bottom[2] - top[2]) * t),
        )
    return img.resize((size, size))


def draw_icon(size, padding_ratio=0.0):
    """padding_ratio 만큼 가장자리 여백을 두어 maskable 로도 쓸 수 있게."""
    SS = 4
    S = size * SS
    bg = gradient(S, NAVY_TOP, NAVY_BOT).convert("RGBA")
    pad = int(S * padding_ratio)
    inner = S - pad * 2

    # 원 안쪽만 보이도록 마스크를 쓴 그림판
    layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)

    # 바다 물결 (원 밖으로 나간 부분은 마스크로 잘림)
    d.ellipse(
        [pad + inner * 0.02, pad + inner * 0.66, pad + inner * 0.98, pad + inner * 1.08],
        fill=(22, 76, 108, 255),
    )
    d.ellipse(
        [pad - inner * 0.08, pad + inner * 0.76, pad + inner * 0.78, pad + inner * 1.16],
        fill=(14, 54, 80, 255),
    )

    # 돛대
    d.rectangle(
        [pad + inner * 0.47, pad + inner * 0.17, pad + inner * 0.51, pad + inner * 0.68],
        fill=HULL,
    )
    # 돛 (네모난 돛)
    d.polygon(
        [
            (pad + inner * 0.51, pad + inner * 0.19),
            (pad + inner * 0.82, pad + inner * 0.33),
            (pad + inner * 0.80, pad + inner * 0.59),
            (pad + inner * 0.51, pad + inner * 0.61),
        ],
        fill=CREAM,
    )
    d.polygon(
        [
            (pad + inner * 0.51, pad + inner * 0.21),
            (pad + inner * 0.68, pad + inner * 0.35),
            (pad + inner * 0.51, pad + inner * 0.57),
        ],
        fill=(230, 217, 188),
    )
    # 깃발
    d.polygon(
        [
            (pad + inner * 0.47, pad + inner * 0.17),
            (pad + inner * 0.31, pad + inner * 0.21),
            (pad + inner * 0.47, pad + inner * 0.28),
        ],
        fill=RED,
    )
    # 선체
    d.polygon(
        [
            (pad + inner * 0.27, pad + inner * 0.63),
            (pad + inner * 0.73, pad + inner * 0.63),
            (pad + inner * 0.65, pad + inner * 0.77),
            (pad + inner * 0.35, pad + inner * 0.77),
        ],
        fill=HULL,
    )
    d.rectangle(
        [pad + inner * 0.27, pad + inner * 0.622, pad + inner * 0.73, pad + inner * 0.652],
        fill=GOLD_DARK,
    )
    # 창문
    for cx in (0.41, 0.59):
        d.ellipse(
            [
                pad + inner * cx - inner * 0.022,
                pad + inner * 0.682,
                pad + inner * cx + inner * 0.022,
                pad + inner * 0.726,
            ],
            fill=GOLD,
        )

    # 원형 마스크로 자르고 배경에 얹기
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).ellipse([pad, pad, pad + inner, pad + inner], fill=255)
    bg.paste(layer, (0, 0), mask)

    # 금색 테두리
    dd = ImageDraw.Draw(bg)
    dd.ellipse(
        [pad, pad, pad + inner, pad + inner],
        outline=GOLD,
        width=max(2, int(inner * 0.022)),
    )

    return bg.resize((size, size), Image.LANCZOS)


def main():
    draw_icon(192).save(HERE / "icon-192.png")
    draw_icon(512).save(HERE / "icon-512.png")
    draw_icon(512, padding_ratio=0.12).save(HERE / "icon-512-maskable.png")
    print("아이콘 생성 완료: icon-192.png · icon-512.png · icon-512-maskable.png")


if __name__ == "__main__":
    main()
