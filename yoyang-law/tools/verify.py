#!/usr/bin/env python3
"""yoyang-law 자체 점검 — Node 없이 quickjs로 앱 전체를 검사합니다.

    cd /workspace/kja/yoyang-law && python3 tools/verify.py

검사 항목
- index.html / styles.css / JS 문법, 버전 쿼리, PWA 파일·아이콘
- 「노인장기요양보험법」 94조·13장 본문, 2024~2026 개정 조문·숫자 표본
- 암기카드 84장, OX 70문항, 모의고사 2회분 40문항의 무결성
- 홈·조문(빈칸·검색)·카드(뒤집기·필터)·OX(정답/오답)·모의고사(만점/과락/60점) 화면과 채점
- localStorage 저장·복원
"""
import pathlib
import re
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "law_data.js",
    "cards_data.js",
    "quiz_data.js",
    "characters.js",
    "app.js",
    "tools/verify.js",
]
VERSION = "2"
SCRIPTS = ["law_data.js", "cards_data.js", "quiz_data.js", "characters.js", "app.js"]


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
    for name in ["manifest.webmanifest", "sw.js", "icon.svg", "icon-192.png"]:
        if name not in html:
            problems.append(f"index.html: {name} 링크 없음")
    for tag in ["html", "head", "body", "main"]:
        if html.count("<" + tag) != html.count("</" + tag + ">"):
            problems.append(f"index.html: <{tag}> 짝이 맞지 않음")
    for need in ['id="view"', 'id="hud-slot"', 'id="tab-slot"', "window.__errs"]:
        if need not in html:
            problems.append(f"index.html: {need} 없음")
    return problems


def check_css() -> list:
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    problems = []
    if css.count("{") != css.count("}"):
        problems.append(f"styles.css: 중괄호 짝 {css.count('{')} vs {css.count('}')}")
    for sel in [".hud", ".tabbar", ".panel", ".art", ".flash", ".opt", ".bk", ".timer"]:
        if sel + " " not in css and sel + "{" not in css and sel + "," not in css:
            problems.append(f"styles.css: {sel} 규칙 없음")
    return problems


def check_pwa() -> list:
    problems = []
    man = (ROOT / "manifest.webmanifest").read_text(encoding="utf-8")
    for need in ["icon-192.png", "icon-512.png", "icon-512-maskable.png", "standalone", "start_url"]:
        if need not in man:
            problems.append(f"manifest: {need} 없음")
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    if f"yoyanglaw-v{VERSION}" not in sw:
        problems.append(f"sw.js: CACHE 이름 yoyanglaw-v{VERSION} 아님")
    for name in SCRIPTS:
        if f"{name}?v={VERSION}" not in sw:
            problems.append(f"sw.js: {name}?v={VERSION} 캐시 목록에 없음")
    for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("icon-512-maskable.png", 512)]:
        p = ROOT / name
        if not p.exists():
            problems.append(f"{name} 없음")
            continue
        from PIL import Image
        with Image.open(p) as im:
            if im.size != (size, size):
                problems.append(f"{name}: 크기 {im.size} != ({size}, {size})")
    return problems


def run_app() -> tuple:
    ctx = quickjs.Context()
    for name in FILES:
        src = (ROOT / name).read_text(encoding="utf-8")
        try:
            ctx.eval(src)
        except Exception as exc:  # noqa: BLE001
            return [], [f"{name} 실행 실패: {exc}"]
    res = ctx.eval("JSON.stringify(globalThis.__VERIFY_RESULT || null)")
    import json
    data = json.loads(res) if res and res != "null" else None
    if not data:
        return [], ["tools/verify.js 가 결과를 남기지 않음"]
    fails = [l for l in data["lines"] if l.startswith("FAIL")]
    return data["lines"], fails


def main() -> int:
    problems = []
    problems += check_html()
    problems += check_css()
    problems += check_pwa()

    lines, fails = run_app()
    for l in lines:
        print(l)

    if problems:
        print("\n[구조 점검]")
        for p in problems:
            print("FAIL " + p)
    if fails:
        print("\n실패 %d개" % len(fails))
    bad = len(problems) + len(fails)
    print("\n총 %d개 점검 · 실패 %d개" % (len(lines) + len(problems), bad))
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
