#!/usr/bin/env python3
"""tools/verify.py — 「큰 강처럼, 아흔까지」 자체 점검

    cd /workspace/kja/saju-webtoon-husband && python3 tools/verify.py

검사 항목
- stories.js 문법과 9화 데이터(10대~90대 · 대운 · 연도 · 태그)
- 대운을 생년월일로 다시 계산해 대본과 대조 (역행 · 대운수 9 · 1991–2000 …)
- 사주 명식 네 기둥과 일간 壬水
- 9장 컷 이미지: 파일 존재 · 800×1200 PNG · 용량 · 서로 다른 그림
- index.html: 제목·메타·명식 카드·평생 재물운 카드·대운 목록·화 점프 바·버전
- 화별 재물운(wealth) 블록: 대운 글자·길이·‘운은 계절’ 취지 문구
- manifest · sw.js 캐시 이름 · 아이콘 크기
- app.js / sw.js 문법 (실행하지 않고 컴파일만)
"""
import hashlib
import json
import pathlib
import sys
from datetime import datetime
from html.parser import HTMLParser

try:
    import quickjs
except ImportError:  # pragma: no cover
    print("quickjs 가 필요합니다:  pip install quickjs")
    sys.exit(2)

try:
    from PIL import Image
except ImportError:  # pragma: no cover
    Image = None

ROOT = pathlib.Path(__file__).resolve().parent.parent

VERSION = "2"
CACHE = "kja-saju-webtoon-husband-v2"
TITLE = "큰 강처럼, 아흔까지"
AGES = ["10대", "20대", "30대", "40대", "50대", "60대", "70대", "80대", "90대"]
TAGS = ["살아온 날", "살아온 날", "살아온 날", "지금"] + ["사주가 그린 앞날"] * 5

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"


# ── 대운 계산 ──────────────────────────────────────────────
def daeun_table() -> list:
    """1983-07-03 15:00 남성 · 癸亥년(음간) → 월주 戊午 에서 역행."""
    mangjong = datetime(1983, 6, 6, 8, 26)   # 1983년 망종(태양 황경 75°) 무렵
    birth = datetime(1983, 7, 3, 15, 0)
    days = (birth - mangjong).total_seconds() / 86400
    number = int(days / 3)                    # 27.27일 ÷ 3 = 9
    start = 9                                 # 세는나이 9세(1991년)부터

    k = next(i for i in range(60)
             if STEMS[i % 10] + BRANCHES[i % 12] == "戊午")
    out = []
    for i, age in enumerate(AGES):
        k = (k - 1) % 60                      # 역행
        age0 = start + i * 10
        y0 = 1983 + age0 - 1                  # 세는나이 기준 연도
        out.append({
            "age": age,
            "ganji": STEMS[k % 10] + BRANCHES[k % 12],
            "range": f"{age0}~{age0 + 9}세",
            "years": f"{y0}–{y0 + 9}",
        })
    return out, number, days


# ── HTML 짜임새 ────────────────────────────────────────────
class Balance(HTMLParser):
    VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input",
            "link", "meta", "param", "source", "track", "wbr"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.errors = []

    def handle_starttag(self, tag, attrs):
        if tag not in self.VOID:
            self.stack.append((tag, self.getpos()))

    def handle_startendtag(self, tag, attrs):
        pass

    def handle_endtag(self, tag):
        if tag in self.VOID:
            return
        if not self.stack:
            self.errors.append(f"닫는 </{tag}> 가 짝 없이 나옴 {self.getpos()}")
            return
        open_tag, pos = self.stack.pop()
        if open_tag != tag:
            self.errors.append(f"</{tag}> 가 <{open_tag}>({pos}) 를 닫음 {self.getpos()}")


def check_html() -> list:
    problems = []
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    b = Balance()
    b.feed(html)
    problems += b.errors
    if b.stack:
        problems.append("닫히지 않은 태그: " + ", ".join(t for t, _ in b.stack))

    if f"<title>{TITLE}" not in html:
        problems.append("index.html: 제목이 다름")
    if "癸亥 · 戊午 · 壬辰 · 戊申" not in html:
        problems.append("index.html: 사주 명식 문구 없음")
    for need in ("manifest.webmanifest", "icon.svg", "icon-192.png"):
        if need not in html:
            problems.append(f"index.html: {need} 링크 없음")
    for name in ("styles.css", "stories.js", "app.js"):
        if f"{name}?v={VERSION}" not in html:
            problems.append(f"index.html: {name}?v={VERSION} 아님")
    for i in range(1, 10):
        if f'id="ep{i}"' not in html and f'href="#ep{i}"' not in html:
            problems.append(f"index.html: ep{i} 이동 링크 없음")
    if html.count('class="chap"') + html.count('class="chap cover-chip"') < 10:
        problems.append("index.html: 화 점프 칩이 10개 미만")
    for ganji in ("丁巳", "丙辰", "乙卯", "甲寅", "癸丑", "壬子", "辛亥", "庚戌", "己酉"):
        if ganji not in html:
            problems.append(f"index.html: 대운 {ganji} 표시 없음")
    if "강휘상영" not in html:
        problems.append("index.html: 강휘상영 문구 없음")
    # 평생 재물운 요약
    if 'id="wealth"' not in html:
        problems.append("index.html: 평생 재물운 카드(#wealth) 없음")
    if "평생 재물운" not in html:
        problems.append("index.html: '평생 재물운' 표제 없음")
    if 'class="daeun-wealth"' not in html or 'href="#wealth"' not in html:
        problems.append("index.html: 대운 목록의 재물운 바로가기 없음")
    for need in ("정재", "편재", "午", "辰", "申", "丁"):
        if need not in html:
            problems.append(f"index.html: 재물운 요약에 {need} 설명 없음")
    if "운은 계절을 열어" not in html or "수확은 스스로" not in html:
        problems.append("index.html: ‘운은 계절을 열 뿐 수확은 스스로’ 문구 없음")
    return problems


def check_pwa() -> list:
    problems = []
    mpath = ROOT / "manifest.webmanifest"
    try:
        manifest = json.loads(mpath.read_text(encoding="utf-8"))
    except Exception as exc:
        return [f"manifest JSON 오류: {exc}"]
    if TITLE not in manifest.get("name", ""):
        problems.append("manifest: name 불일치")
    if "한승준" not in manifest.get("name", "") + manifest.get("description", ""):
        problems.append("manifest: 한승준님 이름 없음")
    if manifest.get("display") != "standalone":
        problems.append("manifest: display standalone 아님")
    if manifest.get("lang") != "ko":
        problems.append("manifest: lang ko 아님")
    sizes = {i.get("sizes") for i in manifest.get("icons", [])}
    for need in ("192x192", "512x512"):
        if need not in sizes:
            problems.append(f"manifest: 아이콘 {need} 없음")

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    if CACHE not in sw:
        problems.append(f"sw.js: 캐시 이름 {CACHE} 없음")
    for need in ("install", "activate", "fetch", "caches"):
        if need not in sw:
            problems.append(f"sw.js: {need} 처리부 없음")
    for name in ("styles.css", "stories.js", "app.js"):
        if f"./{name}?v={VERSION}" not in sw:
            problems.append(f"sw.js: {name}?v={VERSION} 캐시 없음")

    if Image:
        for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("icon-512-maskable.png", 512)):
            p = ROOT / name
            if not p.exists():
                problems.append(f"아이콘 없음: {name}")
            elif Image.open(p).size != (size, size):
                problems.append(f"{name}: {Image.open(p).size} ≠ {size}×{size}")
    return problems


def check_scripts() -> list:
    """app.js · sw.js 는 실행하지 않고 함수로 감싸 컴파일만 합니다."""
    problems = []
    ctx = quickjs.Context()
    for name in ("app.js", "sw.js"):
        src = (ROOT / name).read_text(encoding="utf-8")
        try:
            ctx.eval("(function(){\n" + src + "\n})")
        except Exception as exc:
            problems.append(f"{name} 문법 오류: {exc}")
    return problems


def check_images(stories: list) -> list:
    problems = []
    hashes = {}
    if not Image:
        return ["PIL 이 없어 이미지 검사를 건너뜁니다"]
    for ep in stories:
        rel = ep["img"]
        p = ROOT / rel
        if not p.exists():
            problems.append(f"{rel}: 파일 없음")
            continue
        im = Image.open(p)
        if im.size != (800, 1200):
            problems.append(f"{rel}: {im.size} ≠ 800×1200")
        if im.format != "PNG":
            problems.append(f"{rel}: PNG 아님 ({im.format})")
        size = p.stat().st_size
        if size > 750 * 1024:
            problems.append(f"{rel}: {size / 1024:.0f}KB — 750KB 초과")
        h = hashlib.sha1(p.read_bytes()).hexdigest()
        if h in hashes:
            problems.append(f"{rel}: {hashes[h]} 와 같은 그림")
        hashes[h] = rel
    return problems


def main() -> int:
    problems = []

    ctx = quickjs.Context()
    try:
        ctx.eval((ROOT / "stories.js").read_text(encoding="utf-8"))
        data = json.loads(ctx.eval("JSON.stringify({saju: SAJU, stories: STORIES})"))
    except Exception as exc:
        print("❌ stories.js 를 읽지 못했습니다:", exc)
        return 1

    saju, stories = data["saju"], data["stories"]
    table, number, days = daeun_table()

    print(f"대운 계산: 망종~생일 {days:.2f}일 ÷ 3 → 대운수 {number}")
    print(f"명식: {' · '.join(p['gan'] + p['ji'] for p in saju['pillars'])} · 일간 {saju['ilgan']}")
    print(f"이야기: {len(stories)}화")

    if saju["ilgan"] != "壬水":
        problems.append("SAJU.ilgan 이 壬水 가 아님")
    if "1983" not in saju["born"] or "15:00" not in saju["born"]:
        problems.append("SAJU.born 이 1983-07-03 15:00 이 아님")
    if saju["name"] != "한승준님":
        problems.append("SAJU.name 이 한승준님 이 아님")
    expect_pillars = ["癸亥", "戊午", "壬辰", "戊申"]
    got_pillars = [p["gan"] + p["ji"] for p in saju["pillars"]]
    if got_pillars != expect_pillars:
        problems.append(f"명식 {got_pillars} ≠ {expect_pillars}")

    if number != 9:
        problems.append(f"대운수 {number} ≠ 9")

    # 대운 표 대조
    for i, row in enumerate(table):
        got = saju["daeun"][i] if i < len(saju["daeun"]) else {}
        for key in ("age", "ganji", "range", "years"):
            if got.get(key) != row[key]:
                problems.append(f"SAJU.daeun[{i}].{key}: {got.get(key)} ≠ {row[key]}")

    if len(stories) != 9:
        problems.append(f"이야기 {len(stories)}화 ≠ 9화")

    for i, ep in enumerate(stories):
        row = table[i]
        n = i + 1
        for key in ("dec", "title", "img", "alt", "narration", "story", "say", "points", "quote", "close"):
            if not ep.get(key):
                problems.append(f"ep{n}: {key} 비어 있음")
        if ep.get("n") != n:
            problems.append(f"ep{n}: n={ep.get('n')}")
        if ep.get("age") != row["age"]:
            problems.append(f"ep{n}: age {ep.get('age')} ≠ {row['age']}")
        for key in ("ganji", "range", "years"):
            if ep.get(key) != row[key]:
                problems.append(f"ep{n}: {key} {ep.get(key)} ≠ {row[key]}")
        if ep.get("tag") != TAGS[i]:
            problems.append(f"ep{n}: tag {ep.get('tag')} ≠ {TAGS[i]}")
        if bool(ep.get("now")) != (i == 3):
            problems.append(f"ep{n}: now 표시가 틀림")
        if len(ep.get("points", [])) != 3:
            problems.append(f"ep{n}: 사주 한 컷이 3개가 아님")
        wealth = ep.get("wealth") or {}
        if not wealth.get("head") or not wealth.get("body"):
            problems.append(f"ep{n}: 재물운(wealth) 비어 있음")
        else:
            if row["ganji"] not in wealth["head"]:
                problems.append(f"ep{n}: 재물운 제목에 {row['ganji']} 대운 없음")
            if len(wealth["body"]) > 180:
                problems.append(f"ep{n}: 재물운이 너무 김 ({len(wealth['body'])}자)")
            if len(wealth["body"]) < 40:
                problems.append(f"ep{n}: 재물운이 너무 짧음 ({len(wealth['body'])}자)")
        if len(ep.get("story", [])) < 2:
            problems.append(f"ep{n}: 본문이 2문단 미만")
        if len(ep.get("narration", "")) > 110:
            problems.append(f"ep{n}: 내레이션이 너무 김 ({len(ep['narration'])}자)")
        for b in ep.get("bubbles", []):
            if b.get("pos") not in ("tl", "tr", "bl", "br"):
                problems.append(f"ep{n}: 말풍선 위치 {b.get('pos')}")

    titles = [ep.get("title") for ep in stories]
    if len(set(titles)) != len(titles):
        problems.append("화 제목이 겹침")

    problems += check_images(stories)
    problems += check_html()
    problems += check_pwa()
    problems += check_scripts()

    print("\n[대운 표]")
    for row in table:
        mark = " ← 지금" if row["age"] == "40대" else ""
        print(f"  {row['age']} {row['ganji']} {row['range']} {row['years']}{mark}")

    print("\n[이야기]")
    for ep in stories:
        print(f"  {ep['dec']} {ep['age']} {ep['ganji']} · {ep['title']} [{ep['tag']}]")

    if problems:
        print(f"\n문제 {len(problems)}건")
        for p in problems:
            print("  ✗", p)
        print("\n❌ 점검이 실패했어요")
        return 1

    print("\n✅ 전부 통과 — 대운·명식·9화·이미지·PWA·문법")
    return 0


if __name__ == "__main__":
    sys.exit(main())
