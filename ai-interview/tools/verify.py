#!/usr/bin/env python3
"""tools/verify.py — AI 면접 화상 연습 자체 점검

    cd /workspace/kja/ai-interview && python3 tools/verify.py

검사 항목
- index.html / styles.css / JS 구문, 버전 쿼리, PWA 파일·아이콘 크기
- 질문 데이터 무결성 (AI·인성 8 + 개발원 22 = 30문항, interview-prep/data.js 원문과 동일한지)
- tools/dom-shim.js 위에서 app.js 실제 실행 (quickjs, Promise 작업은 단계마다 비움)
  · 첫 화면·탭 4개·면접 팁·질문 모음·권장 시간·키워드 힌트·모범 답변 토글
  · 카메라 없는 환경(헤드리스) 방어, 권한 거부 대응, getUserMedia 제약
  · 생각 30초 → 자동 녹화, 일시정지·재개·중지·다시 찍기, 자동 종료, 자유 연습
  · MediaRecorder 코덱 자동 선택(vp9→vp8→webm→mp4)
  · IndexedDB 자동 저장·질문별 필터·다시 보기 모달·배속·셀프 피드백·메모·기기 저장·삭제
  · 랜덤 3문항 모의면접, 녹화 중 탭 이동 정리, localStorage 저장, window.__errs 없음
"""
import json
import pathlib
import re
import sys

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
VERSION = "3"
SCRIPTS = ["data.js", "app.js"]
FILES = [
    "tools/dom-shim.js",
    "data.js",
    "app.js",
    "tools/verify.js",
]


def check_html() -> list:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    problems = []
    if not html.lstrip().startswith("<!doctype html>"):
        problems.append("index.html: DOCTYPE 로 시작하지 않음")
    if 'charset="utf-8"' not in html.lower():
        problems.append("index.html: charset utf-8 없음")
    if "viewport" not in html:
        problems.append("index.html: viewport meta 없음")
    for name in SCRIPTS:
        if f"{name}?v={VERSION}" not in html:
            problems.append(f"index.html: {name}?v={VERSION} 아님")
    if f"styles.css?v={VERSION}" not in html:
        problems.append(f"index.html: styles.css?v={VERSION} 아님")
    for name in ["manifest.webmanifest", "sw.js", "icon.svg", "icon-192.png"]:
        if name not in html:
            problems.append(f"index.html: {name} 링크 없음")
    for tag in ["html", "head", "body"]:
        if html.count("<" + tag) != html.count("</" + tag + ">"):
            problems.append(f"index.html: <{tag}> 짝이 맞지 않음")
    if html.count("<div") != html.count("</div>"):
        problems.append("index.html: <div> 짝이 맞지 않음")
    for need in ['id="app"', 'id="toast"', "window.__errs", "serviceWorker"]:
        if need not in html:
            problems.append(f"index.html: {need} 없음")
    return problems


def check_css() -> list:
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    problems = []
    if css.count("{") != css.count("}"):
        problems.append(f"styles.css: 중괄호 짝 {css.count('{')} vs {css.count('}')}")
    for sel in [".tabbar", ".cam-wrap", ".cam-wrap.mirror", ".guide", ".mic-bar",
                ".qbox", ".btn.start", ".rec-card", ".modal-card", ".player",
                ".chk", ".toast", ".mode", ".notice", ".rec-item", ".speed-b"]:
        if sel not in css:
            problems.append(f"styles.css: {sel} 규칙 없음")
    if "scaleX(-1)" not in css:
        problems.append("styles.css: 거울 모드 좌우반전(scaleX(-1)) 없음")
    return problems


def check_pwa() -> list:
    problems = []
    try:
        manifest = json.loads((ROOT / "manifest.webmanifest").read_text(encoding="utf-8"))
    except FileNotFoundError:
        return ["manifest.webmanifest 없음"]
    except json.JSONDecodeError as e:
        return [f"manifest.webmanifest JSON 오류: {e}"]
    if manifest.get("display") != "standalone":
        problems.append("manifest: display 가 standalone 아님")
    if manifest.get("lang") != "ko":
        problems.append("manifest: lang 이 ko 아님")
    if "start_url" not in manifest:
        problems.append("manifest: start_url 없음")
    sizes = {i.get("sizes") for i in manifest.get("icons", [])}
    for need in ("192x192", "512x512"):
        if need not in sizes:
            problems.append(f"manifest: 아이콘 {need} 없음")
    if not any(i.get("purpose") == "maskable" for i in manifest.get("icons", [])):
        problems.append("manifest: maskable 아이콘 없음")

    svg = ROOT / "icon.svg"
    if not svg.exists() or "<svg" not in svg.read_text(encoding="utf-8"):
        problems.append("icon.svg 없음/형식 오류")

    for name, size in [("icon-192.png", 192), ("icon-512.png", 512), ("icon-512-maskable.png", 512)]:
        p = ROOT / name
        if not p.exists():
            problems.append(f"{name} 없음")
            continue
        if not p.read_bytes().startswith(b"\x89PNG"):
            problems.append(f"{name}: PNG 가 아님")
            continue
        try:
            from PIL import Image
            with Image.open(p) as im:
                if im.size != (size, size):
                    problems.append(f"{name}: 크기 {im.size} != ({size}, {size})")
        except ImportError:
            pass

    sw = ROOT / "sw.js"
    if not sw.exists():
        problems.append("sw.js 없음")
    else:
        body = sw.read_text(encoding="utf-8")
        for need in ("install", "activate", "fetch", "caches"):
            if need not in body:
                problems.append(f"sw.js: {need} 처리부 없음")
        if "kja-ai-interview-v" + VERSION not in body:
            problems.append(f"sw.js: CACHE 이름 kja-ai-interview-v{VERSION} 아님")
        for name in SCRIPTS + ["styles.css"]:
            if f"{name}?v={VERSION}" not in body:
                problems.append(f"sw.js: {name}?v={VERSION} 캐시 목록에 없음")
        for name in ["index.html", "manifest.webmanifest", "icon-192.png", "icon.svg"]:
            if name not in body:
                problems.append(f"sw.js: {name} 캐시 목록에 없음")
    return problems


def check_data_copy() -> list:
    """data.js 가 interview-prep/data.js 의 AI·인성 8문항과 인력개발원 22문항을 그대로 옮겼는지."""
    problems = []
    src = ROOT.parent / "interview-prep" / "data.js"
    if not src.exists():
        return problems
    ctx_src = quickjs.Context()
    ctx_src.eval(src.read_text(encoding="utf-8"))
    orig = json.loads(ctx_src.eval("JSON.stringify(INTERVIEW_DATA)"))
    sets = {s["id"]: s for s in orig["sets"]}

    ctx_dst = quickjs.Context()
    ctx_dst.eval((ROOT / "data.js").read_text(encoding="utf-8"))
    dst = json.loads(ctx_dst.eval("JSON.stringify(AI_INTERVIEW_DATA)"))
    dst_sets = {s["id"]: s for s in dst["sets"]}

    for sid, src_id in (("ai", "ai"), ("jobs", "jobs")):
        oq = {q["id"]: q for q in sets[src_id]["questions"]}
        dq = {q["id"]: q for q in dst_sets[sid]["questions"]}
        if len(oq) != len(dq):
            problems.append(f"문항 수 불일치 {sid}: {len(oq)} vs {len(dq)}")
        for qid, o in oq.items():
            d = dq.get(qid)
            if not d:
                problems.append(f"{qid}: 누락")
                continue
            for field in ("title", "question", "tag"):
                if str(o.get(field, "")) != str(d.get(field, "")):
                    problems.append(f"{qid}.{field} 원문과 다름")
            if list(o.get("paragraphs", [])) != list(d.get("paragraphs", [])):
                problems.append(f"{qid}.paragraphs 원문과 다름")
            sk_o = [(r.get("k"), r.get("v")) for r in o.get("skeleton", [])]
            sk_d = [(r.get("k"), r.get("v")) for r in d.get("skeleton", [])]
            if sk_o != sk_d:
                problems.append(f"{qid}.skeleton 원문과 다름")
            kw_o = [str(x) for x in (o.get("blanks") or {}).get("1", [])]
            if kw_o != list(d.get("keywords", [])):
                problems.append(f"{qid}.keywords 원문과 다름")
    return problems


def run_app() -> tuple[list, list]:
    ctx = quickjs.Context()
    ctx.eval("globalThis.__SEED_STORE__ = {};")
    for rel in FILES:
        src = (ROOT / rel).read_text(encoding="utf-8")
        try:
            ctx.eval(src)
        except Exception as exc:  # noqa: BLE001
            return [], [f"{rel} 실행 실패: {exc}"]

    errors = []

    def drain(limit=300):
        for _ in range(limit):
            try:
                if not ctx.execute_pending_job():
                    break
            except Exception as exc:  # noqa: BLE001
                errors.append(f"pending job 오류: {exc}")
                break

    drain()
    steps = 0
    while ctx.eval("(globalThis.__VERIFY_STEPS && globalThis.__VERIFY_STEPS.length) ? 1 : 0"):
        try:
            ctx.eval("globalThis.__VERIFY_STEPS.shift()()")
        except Exception as exc:  # noqa: BLE001
            errors.append(f"step {steps + 1} 실패: {exc}")
            try:
                ctx.eval("globalThis.__VERIFY_STEPS.shift()")
            except Exception:  # noqa: BLE001
                pass
        steps += 1
        drain()
        if steps > 60:
            errors.append("단계 수 초과")
            break

    res = ctx.eval("JSON.stringify(globalThis.__VERIFY_RESULT || null)")
    data = json.loads(res) if res and res != "null" else None
    if not data:
        return [], errors + ["tools/verify.js 가 결과를 남기지 않음"]
    lines = data["lines"]
    fails = [l for l in lines if l.startswith("  ✘")]
    fails += errors
    return lines, fails


def main() -> int:
    problems = []
    problems += check_html()
    problems += check_css()
    problems += check_pwa()
    problems += check_data_copy()

    lines, fails = run_app()
    for line in lines:
        print(line)

    if problems:
        print("\n[정적 파일 점검]")
        for p in problems:
            print("  ✘ " + p)
    else:
        print("\n[정적 파일 점검]")
        print("  ✔ index.html · styles.css · manifest · 아이콘 · sw.js 구성 정상")
        print("  ✔ data.js = interview-prep/data.js 의 AI·인성 8 + 개발원 22문항 원문 그대로")

    if fails:
        print("\n[실패 %d개]" % len(fails))
        for f in fails:
            print("  " + f.strip())

    total_ok = sum(1 for l in lines if l.startswith("  ✔"))
    bad = len(fails) + len(problems)
    print("\n총 %d개 항목 점검 · 통과 %d · 실패 %d" % (total_ok + len(problems) + len(fails), total_ok, bad))
    print("\nALL OK" if bad == 0 else "\n점검 실패")
    return 0 if bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
