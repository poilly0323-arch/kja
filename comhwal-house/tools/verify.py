#!/usr/bin/env python3
"""comhwal-house 자체 점검 — Node 없이 quickjs로 앱 전체를 검사합니다.

    cd /workspace/kja/comhwal-house && python3 tools/verify.py

검사 항목
- HTML/CSS/JS 문법(로드·괄호 짝), index.html 버전 쿼리, PWA 파일·아이콘
- 2급·1급 과목/단원(14스테이지), 실전 4지선다 109문항, 정답·해설 무결성
- 단원별 암기 카드, 핵심 도감(함수·단축키·SQL·용어·액세스)
- 암기 카드 → 단원 문제 → 통과/해금, 오답노트 수집·해결
- 모의고사 과목별 40점 과락·평균 60점 합격 판정, 합격 3초 만남
- 상점·반려동물·집 업그레이드·미션, 저장/복원
"""
import json
import pathlib
import re
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "comhwal_data.js",
    "comhwal_cards.js",
    "characters.js",
    "shop.js",
    "app.js",
    "tools/verify.js",
]
VERSION = "3"
SCRIPTS = ["comhwal_data.js", "comhwal_cards.js", "characters.js", "shop.js", "app.js"]


def check_html() -> list:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    problems = []
    if not html.lstrip().startswith("<!DOCTYPE html>"):
        problems.append("index.html: DOCTYPE 로 시작하지 않음")
    for name in SCRIPTS:
        if f"{name}?v={VERSION}" not in html:
            problems.append(f"index.html: {name}?v={VERSION} 아님")
    if f"styles.css?v={VERSION}" not in html:
        problems.append(f"index.html: styles.css?v={VERSION} 아님")
    for name in ["manifest.webmanifest", "sw.js", "icon.svg"]:
        if name not in html:
            problems.append(f"index.html: {name} 링크 없음")
    for tag in ["html", "head", "body", "main"]:
        if html.count("<" + tag) != html.count("</" + tag + ">"):
            problems.append(f"index.html: <{tag}> 짝이 맞지 않음")
    if "id=\"view\"" not in html or "id=\"hud-slot\"" not in html:
        problems.append("index.html: view/hud 슬롯 없음")
    return problems


def check_css() -> list:
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    problems = []
    if css.count("{") != css.count("}"):
        problems.append(f"styles.css: 중괄호 짝 {css.count('{')} vs {css.count('}')}")
    if css.count("(") != css.count(")"):
        problems.append("styles.css: 괄호 짝이 맞지 않음")
    if "@media" not in css:
        problems.append("styles.css: 반응형 @media 없음")
    # 주석 밖에 중괄호가 남거나 세미콜론이 빠진 흔한 실수
    stripped = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    depth = 0
    for ch in stripped:
        if ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth < 0:
                problems.append("styles.css: 닫는 중괄호가 더 많음")
                break
    if depth != 0:
        problems.append("styles.css: 중괄호가 닫히지 않음")
    return problems


def check_files() -> list:
    problems = []
    for name in ["index.html", "styles.css", "app.js", "characters.js", "shop.js",
                 "comhwal_data.js", "comhwal_cards.js", "manifest.webmanifest", "sw.js",
                 "icon.svg", "icon-192.png", "icon-512.png", "icon-512-maskable.png"]:
        if not (ROOT / name).exists():
            problems.append(f"파일 없음: {name}")
    try:
        from PIL import Image
        for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("icon-512-maskable.png", 512)]:
            path = ROOT / name
            if path.exists() and Image.open(path).size != (size, size):
                problems.append(f"{name}: 크기가 {size}×{size} 아님")
    except Exception as exc:  # PIL 이 없으면 크기 검사만 건너뜁니다
        problems.append(f"(아이콘 크기 검사 건너뜀: {exc})")
    manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    if manifest.get("display") != "standalone":
        problems.append("manifest: display standalone 아님")
    if len(manifest.get("icons", [])) < 4:
        problems.append("manifest: 아이콘 4종 미만")
    if not manifest.get("lang"):
        problems.append("manifest: lang 없음")
    return problems


def check_sw() -> list:
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    problems = []
    cache = re.search(r"CACHE\s*=\s*'([^']+)'", sw)
    if not cache:
        problems.append("sw.js: CACHE 이름 없음")
    elif "comhwalhouse-" not in cache.group(1):
        problems.append("sw.js: 캐시 이름 규칙 다름")
    for name in ["index.html", "styles.css", "comhwal_data.js", "comhwal_cards.js",
                 "characters.js", "shop.js", "app.js", "manifest.webmanifest", "icon.svg"]:
        if name not in sw:
            problems.append(f"sw.js: 캐시 목록에 {name} 없음")
    if "caches.delete" not in sw:
        problems.append("sw.js: 이전 캐시 정리 없음")
    return problems


def main() -> int:
    ctx = quickjs.Context()
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))

    report = ctx.get("__report")
    report = report if isinstance(report, str) else "(보고 없음)"
    print(report)

    # 데이터 요약을 파이썬에서도 다시 확인합니다
    summary = json.loads(ctx.eval("""
JSON.stringify({
  units: COMHWAL.UNITS.length,
  q: COMHWAL.QUESTIONS.length,
  q2: COMHWAL.questionsForGrade('g2').length,
  q1: COMHWAL.questionsForGrade('g1').length,
  cards: COMHWAL.UNITS.reduce(function (n, u) { return n + COMHWAL_CARDS.cardCount(u.key); }, 0),
  dex: COMHWAL_CARDS.DEX.length,
  ids: COMHWAL.QUESTIONS.map(function (q) { return q.id; }),
  shortExp: COMHWAL.QUESTIONS.filter(function (q) { return !q.e || q.e.length < 10; }).map(function (q) { return q.id; }),
  badAnswer: COMHWAL.QUESTIONS.filter(function (q) { return !(q.a >= 0 && q.a <= 3); }).map(function (q) { return q.id; }),
  noChoices: COMHWAL.QUESTIONS.filter(function (q) { return !q.c || q.c.length !== 4; }).map(function (q) { return q.id; }),
  thinUnits: COMHWAL.UNITS.filter(function (u) { return COMHWAL.unitQuestions(u.key).length < 5; }).map(function (u) { return u.key; })
})
"""))

    problems = []
    if summary["units"] < 10:
        problems.append(f"단원 {summary['units']}개 — 10개 이상 필요")
    if summary["q"] < 100:
        problems.append(f"문제 {summary['q']}문항 — 100문항 이상 필요")
    if summary["q2"] < 40:
        problems.append(f"2급 문제 {summary['q2']}문항 — 40문항 이상 필요")
    if summary["q1"] < 60:
        problems.append(f"1급 문제 {summary['q1']}문항 — 60문항 이상 필요")
    if len(set(summary["ids"])) != len(summary["ids"]):
        problems.append("문제 id 중복")
    if summary["shortExp"]:
        problems.append("해설이 짧은 문제: " + ", ".join(summary["shortExp"]))
    if summary["badAnswer"]:
        problems.append("정답 번호 오류: " + ", ".join(summary["badAnswer"]))
    if summary["noChoices"]:
        problems.append("보기 4개 아님: " + ", ".join(summary["noChoices"]))
    if summary["thinUnits"]:
        problems.append("문제 5개 미만 단원: " + ", ".join(summary["thinUnits"]))
    if summary["cards"] < 50:
        problems.append(f"암기 카드 {summary['cards']}장 — 50장 이상 필요")
    if summary["dex"] < 60:
        problems.append(f"도감 {summary['dex']}항목 — 60항목 이상 필요")

    html_problems = check_html()
    css_problems = check_css()
    file_problems = check_files()
    sw_problems = check_sw()

    print()
    print(f"데이터: 단원 {summary['units']} · 문제 {summary['q']}문항(2급 {summary['q2']} / 1급 {summary['q1']}) · 카드 {summary['cards']}장 · 도감 {summary['dex']}항목 · 문제 {len(problems)}건")
    for p in problems:
        print("  ✗", p)
    print(f"index.html: 문제 {len(html_problems)}건")
    for p in html_problems:
        print("  ✗", p)
    print(f"styles.css: 문제 {len(css_problems)}건")
    for p in css_problems:
        print("  ✗", p)
    print(f"PWA 파일·아이콘: 문제 {len(file_problems)}건")
    for p in file_problems:
        print("  ✗", p)
    print(f"sw.js 캐시: 문제 {len(sw_problems)}건")
    for p in sw_problems:
        print("  ✗", p)

    all_ok = ("RESULT OK" in report and not problems and not html_problems
              and not css_problems and not file_problems and not sw_problems)
    print()
    print("✅ 전부 통과" if all_ok else "❌ 점검이 실패했어요")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(main())
