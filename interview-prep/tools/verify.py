#!/usr/bin/env python3
"""tools/verify.py — 면접 암기 노트 자체 점검 (quickjs)

사용법:
    python3 tools/verify.py

data.js + app.js 를 작은 DOM 흉내(dom-shim.js) 위에서 실제로 돌린 뒤,
tools/verify.js 의 항목을 모두 확인합니다. 종료 코드 0 이면 통과.
"""
import json
import pathlib
import re
import sys

try:
    import quickjs
except ImportError:  # pragma: no cover
    print("quickjs 가 필요합니다:  pip install quickjs")
    sys.exit(2)

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "data.js",
    "app.js",
    "tools/verify.js",
]


def run() -> tuple[bool, str]:
    ctx = quickjs.Context()
    # 저장소 시드 없이 깨끗한 상태에서 시작
    ctx.eval("globalThis.__SEED_STORE__ = {};")
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))
    report = ctx.get("__report")
    if isinstance(report, str):
        return ("RESULT OK" in report), report
    return False, "(no report)"


def check_files() -> list[str]:
    """정적 파일 점검 (PWA 구성)"""
    problems = []
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'id="app"' not in index:
        problems.append("index.html 에 #app 이 없습니다")
    for need in ("data.js", "app.js", "manifest.webmanifest"):
        if need not in index:
            problems.append(f"index.html 에서 {need} 를 불러오지 않습니다")
    manifest_path = ROOT / "manifest.webmanifest"
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        sizes = {i.get("sizes") for i in manifest.get("icons", [])}
        for need in ("192x192", "512x512"):
            if need not in sizes:
                problems.append(f"manifest 아이콘에 {need} 가 없습니다")
        if manifest.get("display") != "standalone":
            problems.append("manifest display 가 standalone 이 아닙니다")
        if manifest.get("lang") != "ko":
            problems.append("manifest lang 이 ko 가 아닙니다")
    except FileNotFoundError:
        problems.append("manifest.webmanifest 가 없습니다")
    except json.JSONDecodeError as e:
        problems.append(f"manifest.webmanifest JSON 오류: {e}")

    for png in ("icon-192.png", "icon-512.png", "icon-512-maskable.png"):
        p = ROOT / png
        if not p.exists():
            problems.append(f"{png} 가 없습니다")
        elif not p.read_bytes().startswith(b"\x89PNG"):
            problems.append(f"{png} 가 PNG 가 아닙니다")

    sw = ROOT / "sw.js"
    if not sw.exists():
        problems.append("sw.js 가 없습니다")
    else:
        body = sw.read_text(encoding="utf-8")
        for need in ("install", "activate", "fetch", "caches"):
            if need not in body:
                problems.append(f"sw.js 에 {need} 처리부가 없습니다")
    return problems


def main() -> int:
    passed, report = run()
    print(report)

    print("\n[파일 점검]")
    problems = check_files()
    if problems:
        for p in problems:
            print("  ✘ " + p)
    else:
        print("  ✔ index.html · manifest · 아이콘 · sw.js 구성 정상")

    ok = passed and not problems
    print("\nALL OK" if ok else "\n점검 실패")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
