#!/usr/bin/env python3
"""hanja-pirate 자체 점검 — Node 없이 quickjs로 앱 전체를 검사합니다.

    cd /workspace/kja/hanja-pirate && python3 tools/verify.py

검사 항목
- 13명 만화풍 캐릭터 SVG (마크업 짜임새 · 서로 다름 · 카이도/빅맘)
- 8급~3급 120자 데이터(훈/음/획수/대표 단어) + 상형 그림 120장 + 4지선다 생성
- 상점 27종(해적선 업그레이드 5척) 레이어가 13명 모두에게 그려지는지
- 구매·착용·미션·해금·저장, 깜빡이 공부라인, 테스트 항해
- 모든 화면 렌더 + 마크업 짜임새
- 획수는 Unicode Unihan kTotalStrokes 값과 대조
"""
import json
import pathlib
import re
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "hanja_data.js",
    "hanja_pics.js",
    "characters.js",
    "shop.js",
    "app.js",
    "tools/verify.js",
]

# Unicode Unihan kTotalStrokes (한국 한자 획수와 같은 기준)
UNIHAN_STROKES = {
    '日': 4, '月': 4, '火': 4, '水': 4, '木': 4, '金': 8, '土': 3, '人': 2, '大': 3, '中': 4,
    '小': 3, '上': 3, '下': 3, '山': 3, '川': 3, '門': 8, '學': 16, '校': 10, '生': 5, '年': 6,
    '江': 6, '海': 10, '東': 8, '西': 6, '南': 9, '北': 5, '春': 9, '夏': 10, '秋': 9, '冬': 5,
    '花': 8, '草': 10, '石': 5, '田': 5, '米': 6, '力': 2, '手': 4, '足': 7, '目': 5, '耳': 6,
    '價': 15, '間': 12, '感': 13, '強': 11, '開': 12, '京': 8, '界': 9, '高': 10, '工': 3, '光': 6,
    '求': 7, '氣': 10, '記': 10, '男': 7, '女': 3, '農': 13, '答': 12, '堂': 11, '道': 13, '圖': 14,
    '加': 5, '各': 6, '角': 7, '改': 7, '客': 9, '車': 7, '建': 9, '決': 7, '計': 9, '穀': 15,
    '公': 4, '共': 6, '果': 8, '敎': 11, '究': 7, '君': 7, '近': 8, '基': 11, '給': 12, '級': 9,
    '假': 11, '監': 14, '個': 10, '件': 6, '儉': 15, '鏡': 19, '季': 8, '古': 5, '曲': 6, '困': 7,
    '骨': 10, '空': 8, '過': 13, '官': 8, '觀': 25, '規': 11, '根': 10, '今': 4, '急': 9, '軍': 9,
    '家': 10, '歌': 14, '驚': 23, '競': 20, '戒': 7, '苦': 9, '考': 6, '哭': 10, '廣': 15, '構': 14,
    '驅': 21, '權': 21, '貴': 12, '極': 12, '勤': 13, '企': 6, '緊': 14, '吉': 6, '念': 8, '怒': 9,
}

RUNNER_STRIPES = """
JSON.stringify(HANJA_GRADES.map(g => g.hanja.map(h => [h.c, h.st, h.w.map(w => [w[0], w[1]])])))
"""


def main() -> int:
    ctx = quickjs.Context()
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))

    report = ctx.get("__report")
    report = report if isinstance(report, str) else "(보고 없음)"
    print(report)

    # ---- 획수 · 단어 읽기 대조 ---------------------------------------------
    data = json.loads(ctx.eval(RUNNER_STRIPES))
    bad_stroke = []
    bad_read = []
    total = 0
    for grade in data:
        for ch, st, words in grade:
            total += 1
            expect = UNIHAN_STROKES.get(ch)
            if expect is None:
                bad_stroke.append(f"{ch}: 기준값 없음")
            elif expect != st:
                bad_stroke.append(f"{ch}: 데이터 {st}획 ≠ Unihan {expect}획")
            for hanja, reading in words:
                if len(reading) != len(hanja):
                    bad_read.append(f"{hanja}({reading}): 글자 수 {len(hanja)} vs 읽기 {len(reading)}")

    print()
    print(f"획수 대조: {total}자 · 불일치 {len(bad_stroke)}건")
    for b in bad_stroke:
        print("  ✗", b)
    print(f"대표 단어 읽기 글자 수 대조: 불일치 {len(bad_read)}건")
    for b in bad_read:
        print("  ✗", b)

    ok = "RESULT OK" in report and not bad_stroke and not bad_read
    print()
    print("✅ 전부 통과" if ok else "❌ 점검이 실패했어요")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
