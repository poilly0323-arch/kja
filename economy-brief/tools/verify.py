#!/usr/bin/env python3
"""tools/verify.py — 아침 경제 브리핑 자체 점검

    cd /workspace/kja/economy-brief
    python3 tools/verify.py            # 오프라인 점검
    python3 tools/verify.py --online   # 기사 링크가 실제로 열리는지까지 확인

briefing_data.js + app.js 를 작은 DOM 흉내(dom-shim.js) 위에서 실제로 돌린 뒤,
tools/verify.js 의 항목과 정적 파일(PWA 구성)을 확인합니다. 종료 코드 0 이면 통과.
"""
import datetime
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request

try:
    import quickjs
except ImportError:  # pragma: no cover
    print("quickjs 가 필요합니다:  pip install quickjs")
    sys.exit(2)

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILES = [
    "tools/dom-shim.js",
    "briefing_data.js",
    "portfolio_data.js",
    "app.js",
    "tools/verify.js",
]


def run() -> tuple[bool, str]:
    ctx = quickjs.Context()
    ctx.eval("globalThis.__SEED_STORE__ = {};")
    for rel in FILES:
        ctx.eval((ROOT / rel).read_text(encoding="utf-8"))
    report = ctx.get("__report")
    if isinstance(report, str):
        return ("RESULT OK" in report), report
    return False, "(no report)"


PORTFOLIO: dict = {}


def load_data() -> dict:
    ctx = quickjs.Context()
    ctx.eval("var window = globalThis;")
    ctx.eval((ROOT / "briefing_data.js").read_text(encoding="utf-8"))
    ctx.eval((ROOT / "portfolio_data.js").read_text(encoding="utf-8"))
    global PORTFOLIO
    PORTFOLIO = json.loads(ctx.eval("JSON.stringify({ portfolio: window.PORTFOLIO_DATA })"))
    return json.loads(ctx.eval("JSON.stringify(window.BRIEFING_DATA)"))


def collect_urls(data: dict) -> list[tuple[str, str]]:
    """(어디서 왔는지, URL) 목록"""
    out: list[tuple[str, str]] = []
    for it in data.get("issues", []):
        out.append((f"이슈 {it.get('rank')}", it.get("primary", {}).get("url", "")))
        for s in it.get("sources", []):
            out.append((f"이슈 {it.get('rank')} 보조", s.get("url", "")))
    for s in data.get("outlook", {}).get("sources", []):
        out.append(("예상 흐름", s.get("url", "")))
    for st in data.get("strategies", []):
        for s in st.get("sources", []):
            out.append((f"전략 {st.get('name')}", s.get("url", "")))
    pf = data.get("portfolio") or PORTFOLIO.get("portfolio", {})
    for h in pf.get("holdings", []):
        for l in (h.get("trendAnalysis", {}) or {}).get("links", []):
            out.append((f"종목 {h.get('name')}", l.get("url", "")))
    return out


def check_portfolio(pf: dict) -> list[str]:
    """포트폴리오 숫자가 서로 맞는지 — 종목 카드·자산 비중·계좌 비중·요약."""
    problems: list[str] = []
    hs = pf.get("holdings") or []
    s = pf.get("summary") or {}
    if not hs:
        return ["포트폴리오 보유 종목이 없습니다"]

    value = sum(h.get("value", 0) for h in hs)
    pnl = sum(h.get("pnl", 0) for h in hs)
    if value != s.get("value"):
        problems.append(f"보유 평가금액 합 {value:,} 이 요약 {s.get('value', 0):,} 과 다릅니다")
    if pnl != s.get("pnl"):
        problems.append(f"보유 손익 합 {pnl:,} 이 요약 {s.get('pnl', 0):,} 과 다릅니다")
    if s.get("lineCount") != len(hs):
        problems.append(f"lineCount {s.get('lineCount')} 가 보유 줄 {len(hs)} 과 다릅니다")
    if s.get("count") != len({h.get("name") for h in hs}):
        problems.append(f"count {s.get('count')} 가 종목 수 {len({h.get('name') for h in hs})} 와 다릅니다")

    total = s.get("value") or 0
    alloc = pf.get("allocation") or []
    by_asset: dict[str, int] = {}
    for h in hs:
        by_asset[h.get("asset")] = by_asset.get(h.get("asset"), 0) + h.get("value", 0)
    for a in alloc:
        if a.get("value") != by_asset.get(a.get("id")):
            problems.append(f"자산 비중 {a.get('label')} 금액 {a.get('value'):,} 이 카드 합 {by_asset.get(a.get('id'), 0):,} 과 다릅니다")
        elif total and abs(a.get("pct", 0) - a["value"] / total * 100) >= 0.1:
            problems.append(f"자산 비중 {a.get('label')} {a.get('pct')}% 가 금액 비율과 다릅니다")
    if abs(sum(a.get("pct", 0) for a in alloc) - 100) >= 0.2:
        problems.append("자산 비중 합이 100% 가 아닙니다")

    accounts = pf.get("accounts") or []
    ids = {a.get("id") for a in accounts}
    used = {h.get("account") for h in hs}
    if used - ids:
        problems.append(f"계좌 비중에 없는 계좌의 종목이 있습니다: {', '.join(sorted(used - ids))}")
    if sum(a.get("value", 0) for a in accounts) != total:
        problems.append(f"계좌별 금액 합이 총 평가금액 {total:,} 과 다릅니다")
    for a in accounts:
        if total and abs(a.get("pct", 0) - a["value"] / total * 100) >= 0.1:
            problems.append(f"계좌 비중 {a.get('label')} {a.get('pct')}% 가 금액 비율과 다릅니다")

    for h in hs:
        t = h.get("trendAnalysis") or {}
        if not (t.get("trend") and t.get("news") and t.get("strategy")):
            problems.append(f"{h.get('name')} 에 추세·뉴스·대응 전략이 빠졌습니다")
        links = [l for l in (t.get("links") or []) if str(l.get("url", "")).startswith("https://")]
        if len(links) < 2:
            problems.append(f"{h.get('name')} 의 https 뉴스 링크가 2개 미만입니다")
    return problems


def check_files() -> list[str]:
    problems: list[str] = []

    index = (ROOT / "index.html").read_text(encoding="utf-8")
    if 'id="app"' not in index:
        problems.append("index.html 에 #app 이 없습니다")
    for need in ("briefing_data.js", "portfolio_data.js", "app.js", "manifest.webmanifest", "styles.css"):
        if need not in index:
            problems.append(f"index.html 에서 {need} 를 불러오지 않습니다")
    for m in re.finditer(r'(?:src|href)="(https?://[^"]+)"', index):
        problems.append(f"index.html 이 외부 자원을 불러옵니다: {m.group(1)}")

    manifest_path = ROOT / "manifest.webmanifest"
    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        sizes = {i.get("sizes") for i in manifest.get("icons", [])}
        for need in ("192x192", "512x512"):
            if need not in sizes:
                problems.append(f"manifest 아이콘에 {need} 가 없습니다")
        if not any(i.get("purpose") == "maskable" for i in manifest.get("icons", [])):
            problems.append("manifest 에 maskable 아이콘이 없습니다")
        if manifest.get("display") != "standalone":
            problems.append("manifest display 가 standalone 이 아닙니다")
        if manifest.get("lang") != "ko":
            problems.append("manifest lang 이 ko 가 아닙니다")
        if manifest.get("start_url") not in ("./", "./index.html"):
            problems.append("manifest start_url 이 ./ 또는 ./index.html 이 아닙니다")
        if manifest.get("scope") != "./":
            problems.append("manifest scope 가 ./ 가 아닙니다")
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
        for need in ("install", "activate", "fetch", "caches", "briefing_data.js"):
            if need not in body:
                problems.append(f"sw.js 에 {need} 처리부가 없습니다")
    return problems


def check_urls_online(urls: list[tuple[str, str]]) -> list[str]:
    """실제로 열리는지 확인. 403 은 봇 차단일 수 있어 경고만 합니다."""
    notes: list[str] = []
    seen = set()
    for where, url in urls:
        if not url.startswith("https://") or url in seen:
            continue
        seen.add(url)
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36"},
            method="GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                code = res.status
        except urllib.error.HTTPError as e:
            code = e.code
        except Exception as e:  # noqa: BROAD
            notes.append(f"  · {where}: 연결 실패 ({type(e).__name__}) {url}")
            continue
        if code == 200:
            print(f"  ✔ {where}: 200 {url}")
        elif code == 403:
            print(f"  △ {where}: 403 (브라우저에서는 열리는 경우가 많음) {url}")
        else:
            notes.append(f"  ✘ {where}: HTTP {code} {url}")
    return notes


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

    data = load_data()
    pf = data.get("portfolio") or PORTFOLIO.get("portfolio", {})
    print("\n[포트폴리오 점검]")
    pf_problems = check_portfolio(pf)
    if pf_problems:
        for p in pf_problems:
            print("  ✘ " + p)
        problems.extend(pf_problems)
    else:
        hs = pf.get("holdings") or []
        print(f"  ✔ 종목 {pf.get('summary', {}).get('count')}개 / 보유 줄 {len(hs)}개 · 자산 비율·계좌 비율·합계 일치")

    urls = collect_urls(data)
    bad = [u for _, u in urls if not u.startswith("https://")]
    print("\n[링크 점검]")
    if bad:
        print(f"  ✘ https 가 아닌 링크 {len(bad)}개")
        problems.extend(bad)
    else:
        uniq = len({u for _, u in urls})
        print(f"  ✔ 기사·출처 링크 {uniq}개 모두 https")

    try:
        d = datetime.date.fromisoformat(data.get("forDate", ""))
        today = datetime.date.today()
        mark = "오늘" if d == today else f"오늘({today})과 다름"
        print(f"  · 브리핑 날짜 {d} ({mark})")
    except ValueError:
        problems.append("forDate 가 날짜 형식이 아닙니다")

    if "--online" in sys.argv:
        print("\n[온라인 점검]")
        problems.extend(check_urls_online(urls))

    ok = passed and not problems
    print("\nALL OK" if ok else "\n점검 실패")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
