#!/usr/bin/env python3
"""tools/verify.py — 「이슬비처럼, 아흔까지」 자체 점검

    cd /workspace/kja/saju-webtoon-mira && python3 tools/verify.py

검사 항목
- stories.js 문법과 9화 데이터(10대~90대 · 대운 · 연도 · 태그 · 재물운)
- 사주를 생년월일로 처음부터 다시 계산해 대본과 대조
  (연주 己巳 · 월주 壬申 · 일주 癸丑 · 시주 壬戌 · 여성 순행 · 대운수 5 · 1994년 시작)
- 절기(입춘·입추·백로)와 60갑자를 태양 황경으로 계산 (외부 라이브러리 없이)
- 진태양시 보정(-30분, 20:27 → 19:57)이 시지를 戌時로 만드는지
- 9장 컷 이미지: 파일 존재 · 800×1200 PNG · 용량 · 서로 다른 그림
- index.html: 제목·메타·명식 카드(네 기둥)·대운 목록·화 점프 바·버전
- manifest · sw.js 캐시 이름 · 아이콘 크기
- app.js / sw.js / stories.js 문법 (실행하지 않고 컴파일만)
"""
import hashlib
import json
import math
import pathlib
import sys
from datetime import datetime, timedelta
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
CACHE = "kja-saju-webtoon-mira-v2"
TITLE = "이슬비처럼, 아흔까지"
NAME = "김미라님"
AGES = ["10대", "20대", "30대", "40대", "50대", "60대", "70대", "80대", "90대"]
TAGS = ["살아온 날", "살아온 날", "살아온 날", "지금"] + ["사주가 그린 앞날"] * 5

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"

BIRTH = datetime(1989, 8, 21, 20, 27)        # 양력, 한국 표준시
SOLAR_OFFSET = timedelta(minutes=-30)        # 진태양시 보정 (동경 135도 기준)
TRUE_SOLAR = BIRTH + SOLAR_OFFSET            # 19:57 → 戌時


# ── 절기 계산 (태양 겉보기 황경, Meeus) ───────────────────
def _jd(dt: datetime) -> float:
    return 2440587.5 + (dt - datetime(1970, 1, 1)).total_seconds() / 86400


def _kst(jd: float) -> datetime:
    return datetime(1970, 1, 1) + timedelta(seconds=(jd - 2440587.5) * 86400, hours=9)


def solar_longitude(jd: float) -> float:
    t = (jd - 2451545.0) / 36525.0
    l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t
    m = math.radians((357.52911 + 35999.05029 * t - 0.0001537 * t * t) % 360)
    c = (1.914602 - 0.004817 * t - 0.000014 * t * t) * math.sin(m)
    c += (0.019993 - 0.000101 * t) * math.sin(2 * m) + 0.000289 * math.sin(3 * m)
    omega = 125.04 - 1934.136 * t
    return (l0 + c - 0.00569 - 0.00478 * math.sin(math.radians(omega))) % 360


def find_term(target_deg: float, start: datetime, end: datetime) -> float:
    """태양 황경이 target_deg 가 되는 순간의 JD."""
    def f(j):
        return ((solar_longitude(j) - target_deg + 180) % 360) - 180
    lo, hi = _jd(start), _jd(end)
    if f(lo) * f(hi) > 0:
        raise ValueError(f"절기 {target_deg}° 를 {start}~{end} 에서 찾지 못함")
    for _ in range(90):
        mid = (lo + hi) / 2
        if f(lo) * f(mid) <= 0:
            hi = mid
        else:
            lo = mid
    return (lo + hi) / 2


def ganzhi_of(index: int) -> str:
    return STEMS[index % 10] + BRANCHES[index % 12]


def day_index(dt: datetime) -> int:
    J = math.floor(_jd(dt) + 0.5)
    return (J + 49) % 60


def day_pillar(dt: datetime) -> str:
    return ganzhi_of(day_index(dt))


def hour_pillar(dt: datetime, day_stem_i: int) -> str:
    """오서둔 — 일간에 따라 子時 천간을 정하고, 시지 순서만큼 천간도 함께 올립니다."""
    branch = int(((dt.hour + 1) // 2) % 12)          # 23:00~00:59 子 … 19:00~20:59 戌
    start = {0: 0, 5: 0, 1: 2, 6: 2, 2: 4, 7: 4, 3: 6, 8: 6, 4: 8, 9: 8}[day_stem_i]
    return STEMS[(start + branch) % 10] + BRANCHES[branch]


# ── 사주·대운 계산 ────────────────────────────────────────
def saju_table() -> dict:
    ipchun = _kst(find_term(315, datetime(1989, 2, 1), datetime(1989, 2, 10)))   # 立春
    ipchu = _kst(find_term(135, datetime(1989, 8, 1), datetime(1989, 8, 12)))    # 立秋
    cheoseo = _kst(find_term(150, datetime(1989, 8, 15), datetime(1989, 8, 30)))  # 處暑
    baekro = _kst(find_term(165, datetime(1989, 9, 1), datetime(1989, 9, 12)))   # 白露

    if not (ipchun < BIRTH):
        raise ValueError("생일이 입춘 이전")
    if not (ipchu < BIRTH < baekro):
        raise ValueError("생일이 입추~백로 사이(申월)가 아님")

    year = ganzhi_of((1989 - 4) % 60)                                   # 己巳
    month_base = next(i for i in range(60) if ganzhi_of(i) == "丙寅")     # 己년 寅월 = 丙寅
    month = ganzhi_of(month_base + 6)                                    # 申월 = 壬申
    d_i = day_index(BIRTH)
    day = ganzhi_of(d_i)
    hour = hour_pillar(TRUE_SOLAR, d_i % 10)

    # 여성 + 음간(己) → 순행: 생일에서 다음 절기(백로)까지
    days = (baekro - BIRTH).total_seconds() / 86400
    number = int(days / 3)                                              # 17.19 ÷ 3 = 5.73 → 5
    start_year = BIRTH.year + number                                     # 1994

    k = next(i for i in range(60) if ganzhi_of(i) == month)
    rows = []
    for i, age in enumerate(AGES):
        k = (k + 1) % 60                                                 # 순행
        age0 = number + 1 + i * 10                                       # 세는나이 6세부터
        y0 = BIRTH.year + age0 - 1
        rows.append({"age": age, "ganji": ganzhi_of(k),
                     "range": f"{age0}~{age0 + 9}세", "years": f"{y0}–{y0 + 9}"})

    return {"year": year, "month": month, "day": day, "hour": hour,
            "days": days, "number": number, "start_year": start_year,
            "ipchun": ipchun, "ipchu": ipchu, "cheoseo": cheoseo, "baekro": baekro,
            "daeun": rows}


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


def check_html(table: dict) -> list:
    problems = []
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    b = Balance()
    b.feed(html)
    problems += b.errors
    if b.stack:
        problems.append("닫히지 않은 태그: " + ", ".join(t for t, _ in b.stack))

    if f"<title>{TITLE}" not in html:
        problems.append("index.html: 제목이 다름")
    if NAME not in html:
        problems.append("index.html: 김미라님 이름 없음")
    if "1989. 8. 21." not in html or "양력" not in html:
        problems.append("index.html: 생년월일 표기(양력) 없음")
    if "진태양시 19:57" not in html:
        problems.append("index.html: 진태양시 보정 표기 없음")
    ganji_text = " · ".join([table["year"], table["month"], table["day"], table["hour"]])
    if ganji_text not in html:
        problems.append(f"index.html: 사주 명식 문구 '{ganji_text}' 없음")
    if "시주" not in html or "戌" not in html:
        problems.append("index.html: 시주 戌 표시 없음")
    if "癸水" not in html:
        problems.append("index.html: 일간 癸水 표시 없음")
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
    for row in table["daeun"]:
        if row["ganji"] not in html:
            problems.append(f"index.html: 대운 {row['ganji']} 표시 없음")
    if f"대운수 {table['number']}" not in html:
        problems.append("index.html: 대운수 표기 없음")
    if "순행" not in html:
        problems.append("index.html: 순행 대운 표기 없음")
    # 평생 재물운 요약
    if 'id="wealth"' not in html:
        problems.append("index.html: 평생 재물운 카드(#wealth) 없음")
    if "평생 재물운" not in html:
        problems.append("index.html: '평생 재물운' 표제 없음")
    for need in ("정재", "편재", "巳", "정관"):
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
    if "김미라" not in manifest.get("name", "") + manifest.get("description", ""):
        problems.append("manifest: 김미라님 이름 없음")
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
    table = saju_table()

    print(f"생시: {BIRTH:%Y-%m-%d %H:%M} → 진태양시 {TRUE_SOLAR:%H:%M}")
    print(f"절기: 입춘 {table['ipchun']:%Y-%m-%d %H:%M} · 입추 {table['ipchu']:%Y-%m-%d %H:%M} · "
          f"처서 {table['cheoseo']:%Y-%m-%d %H:%M} · 백로 {table['baekro']:%Y-%m-%d %H:%M}")
    print(f"대운 계산: 생일~백로 {table['days']:.2f}일 ÷ 3 = {table['days'] / 3:.2f} → "
          f"대운수 {table['number']} · {table['start_year']}년 시작")
    print(f"명식: {table['year']} {table['month']} {table['day']} {table['hour']}")
    print(f"이야기: {len(stories)}화")

    if saju["ilgan"] != "癸水":
        problems.append("SAJU.ilgan 이 癸水 가 아님")
    if "1989" not in saju["born"] or "8. 21" not in saju["born"]:
        problems.append("SAJU.born 이 1989. 8. 21 이 아님")
    if saju["name"] != NAME:
        problems.append(f"SAJU.name 이 {NAME} 이 아님")
    if saju.get("hour") != "戌時":
        problems.append("SAJU.hour 가 戌時가 아님")
    got_pillars = [p["gan"] + p["ji"] for p in saju["pillars"]]
    expect_pillars = [table["year"], table["month"], table["day"], table["hour"]]
    if got_pillars != expect_pillars:
        problems.append(f"명식 {got_pillars} ≠ {expect_pillars}")
    if len(saju["pillars"]) != 4:
        problems.append("명식이 네 기둥이 아님")

    if table["number"] != 5:
        problems.append(f"대운수 {table['number']} ≠ 5")
    if table["hour"] != "壬戌":
        problems.append(f"시주 {table['hour']} ≠ 壬戌")

    for i, row in enumerate(table["daeun"]):
        got = saju["daeun"][i] if i < len(saju["daeun"]) else {}
        for key in ("age", "ganji", "range", "years"):
            if got.get(key) != row[key]:
                problems.append(f"SAJU.daeun[{i}].{key}: {got.get(key)} ≠ {row[key]}")

    if len(stories) != 9:
        problems.append(f"이야기 {len(stories)}화 ≠ 9화")

    for i, ep in enumerate(stories):
        row = table["daeun"][i]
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
            if len(wealth["body"]) > 170:
                problems.append(f"ep{n}: 재물운이 너무 김 ({len(wealth['body'])}자)")
            if len(wealth["body"]) < 40:
                problems.append(f"ep{n}: 재물운이 너무 짧음 ({len(wealth['body'])}자)")
        if len(ep.get("story", [])) < 2:
            problems.append(f"ep{n}: 본문이 2문단 미만")
        if len(ep.get("narration", "")) > 110:
            problems.append(f"ep{n}: 내레이션이 너무 김 ({len(ep['narration'])}자)")
        if not ep.get("img", "").endswith(f"ep{n}.png"):
            problems.append(f"ep{n}: img 경로가 ep{n}.png 가 아님")
        for bub in ep.get("bubbles", []):
            if bub.get("pos") not in ("tl", "tr", "bl", "br"):
                problems.append(f"ep{n}: 말풍선 위치 {bub.get('pos')}")

    titles = [ep.get("title") for ep in stories]
    if len(set(titles)) != len(titles):
        problems.append("화 제목이 겹침")

    problems += check_images(stories)
    problems += check_html(table)
    problems += check_pwa()
    problems += check_scripts()

    print("\n[대운 표]")
    for row in table["daeun"]:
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

    print("\n✅ 전부 통과 — 사주·대운·9화·이미지·PWA·문법")
    return 0


if __name__ == "__main__":
    sys.exit(main())
