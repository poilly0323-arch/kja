#!/usr/bin/env python3
"""hanja-pokemon 자체 점검 — Node 없이 quickjs로 앱 전체를 검사합니다.

    cd /workspace/kja/hanja-pokemon && python3 tools/verify.py

검사 항목
- 오리지널 몬스터 8종 × 3단계 진화 SVG, 캡슐볼·배지 6종·관장 6명·캠프 6단계
- 8급~3급 120자 데이터(훈/음/획수/대표 단어) + 상형 그림 120장 + 붓 획순 120자
- 트레이너 등급 승급 · 캠프 테마 · 장식 배치 · 파트너 간식/쓰다듬기/진화(2·3단계)
- 포획 배틀(HP·캡슐볼 흔들림·하트·첫 포획) 과 오답 복습
- 체육관 배틀 6단계 (급수 포획마다 해금 · 배지 · 3초 만남 · 재도전)
- 상점·미션·하루 30분 제한·여러 트레이너(최대 8명)
- 모든 화면 렌더 + 마크업 짜임새 + JS 오류 0
- 획수는 Unicode Unihan kTotalStrokes 값과 대조
"""
import json
import pathlib
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "hanja_data.js",
    "hanja_strokes.js",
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

RUNNER_STROKES = """
JSON.stringify(Object.keys(HANJA_STROKES).map(function (c) {
  var d = HANJA_STROKES[c];
  return [c, d.n, d.p.length, d.note || '', d.p.map(function (x) { return [String(x[0] || '').length, String(x[1] || '').slice(0, 1)]; })];
}))
"""

# 급수 획수(h.st)와 그림 획 수가 다른 글자 — 艸/辶/廴/骨 셈법 차이
STROKE_CONVENTION_DIFF = {'花': 7, '草': 9, '苦': 8, '道': 12, '過': 12, '近': 7, '建': 8, '骨': 9, '權': 22}

VERSION = "3"


def check_strokes(ctx) -> list:
    rows = json.loads(ctx.eval(RUNNER_STROKES))
    problems = []
    seen = set()
    for ch, n, plen, note, paths in rows:
        seen.add(ch)
        if not n or not plen:
            problems.append(f"{ch}: 획 데이터 없음")
            continue
        if n != plen:
            problems.append(f"{ch}: n={n} ≠ 획 수 {plen}")
        for outline_len, med_head in paths:
            if med_head != 'M':
                problems.append(f"{ch}: 중심선이 M 으로 시작하지 않음")
            if outline_len and outline_len < 8:
                problems.append(f"{ch}: 외곽선이 너무 짧음")
        expect = STROKE_CONVENTION_DIFF.get(ch)
        if expect is not None:
            if n != expect:
                problems.append(f"{ch}: 그림 획 {n} ≠ 예상 {expect}(셈법 차이)")
            if str(UNIHAN_STROKES.get(ch)) not in note:
                problems.append(f"{ch}: 획수 차이 안내(note)에 급수 획수가 없음")
        elif n != UNIHAN_STROKES.get(ch):
            problems.append(f"{ch}: 그림 획 {n} ≠ Unihan {UNIHAN_STROKES.get(ch)}")
    missing = [c for c in UNIHAN_STROKES if c not in seen]
    if missing:
        problems.append("획 데이터 없는 한자: " + "".join(missing))
    return problems


def check_index_html(root: pathlib.Path) -> list:
    html = (root / "index.html").read_text(encoding="utf-8")
    problems = []
    for name in ["styles.css", "hanja_data.js", "hanja_strokes.js", "hanja_pics.js",
                 "characters.js", "shop.js", "app.js"]:
        if f"{name}?v={VERSION}" not in html:
            problems.append(f"index.html: {name}?v={VERSION} 아님")
    for name in ["manifest.webmanifest", "sw.js", "icon.svg"]:
        if name not in html:
            problems.append(f"index.html: {name} 링크 없음")
    if "한자몬" not in html:
        problems.append("index.html: 한자몬 제목 없음")
    return problems


def check_files(root: pathlib.Path) -> list:
    problems = []
    for name in ["index.html", "styles.css", "app.js", "characters.js", "shop.js",
                 "manifest.webmanifest", "sw.js", "icon.svg",
                 "icon-192.png", "icon-512.png", "icon-512-maskable.png",
                 "hanja_data.js", "hanja_pics.js", "hanja_strokes.js"]:
        if not (root / name).exists():
            problems.append(f"파일 없음: {name}")
    try:
        from PIL import Image
        for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("icon-512-maskable.png", 512)]:
            p = root / name
            if p.exists():
                im = Image.open(p)
                if im.size != (size, size):
                    problems.append(f"{name}: {im.size} ≠ {size}×{size}")
    except Exception as exc:  # PIL 이 없으면 크기 검사만 건너뜁니다
        problems.append(f"(아이콘 크기 검사 건너뜀: {exc})")
    manifest = json.loads((root / "manifest.webmanifest").read_text(encoding="utf-8"))
    if not manifest.get("icons"):
        problems.append("manifest: icons 없음")
    if manifest.get("display") != "standalone":
        problems.append("manifest: display standalone 아님")
    if manifest.get("start_url") != "/kja/hanja-pokemon/":
        problems.append("manifest: start_url 이 /kja/hanja-pokemon/ 아님")
    if manifest.get("scope") != "/kja/hanja-pokemon/":
        problems.append("manifest: scope 가 /kja/hanja-pokemon/ 아님")
    sw = (root / "sw.js").read_text(encoding="utf-8")
    if "hanjamon-" not in sw:
        problems.append("sw.js: hanjamon- 캐시 이름 없음")
    if "./app.js?v=3" not in sw:
        problems.append("sw.js: app.js 버전 캐시 없음")
    return problems


def main() -> int:
    ctx = quickjs.Context()
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))

    report = ctx.get("__report")
    report = report if isinstance(report, str) else "(보고 없음)"
    print(report)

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

    stroke_problems = check_strokes(ctx)
    html_problems = check_index_html(ROOT)
    file_problems = check_files(ROOT)
    print(f"붓 획순 데이터: 120자 · 문제 {len(stroke_problems)}건")
    for b in stroke_problems:
        print("  ✗", b)
    print(f"index.html 버전: 문제 {len(html_problems)}건")
    for b in html_problems:
        print("  ✗", b)
    print(f"PWA 파일 · 아이콘 · manifest: 문제 {len(file_problems)}건")
    for b in file_problems:
        print("  ✗", b)

    ok = ("RESULT OK" in report and not bad_stroke and not bad_read
          and not stroke_problems and not html_problems and not file_problems)
    print()
    print("✅ 전부 통과" if ok else "❌ 점검이 실패했어요")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
