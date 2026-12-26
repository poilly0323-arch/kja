#!/usr/bin/env python3
"""tools/verify.py — 「별빛처럼, 아흔까지」 자체 점검

    cd /workspace/kja/saju-webtoon-2019 && python3 tools/verify.py

검사 항목
- stories.js 문법과 9화 데이터(10대~90대 · 대운 · 연도 · 태그 · 재물운 · 이름)
- 사주를 생년월일로 처음부터 다시 계산해 대본과 대조
  (연주 戊戌 · 월주 乙丑 · 일주 丁卯 · 시주 丁未 · 여성 역행 · 대운수 8 · 2027년 시작)
- 절기(소한·입춘)와 60갑자를 태양 황경으로 계산 (외부 라이브러리 없이)
- 진태양시 보정(-30분, 15:00 → 14:30)이 시지를 未時로 만드는지
- 9장 컷 이미지: 파일 존재 · 800×1200 PNG · 용량 · 서로 다른 그림
- index.html: 제목·메타·명식 카드(네 기둥)·대운 목록·화 점프 바·버전
- manifest · sw.js 캐시 이름 · 아이콘 크기
- app.js / sw.js / stories.js 문법 (실행하지 않고 컴파일만)
"""
import hashlib
import json
import math
import pathlib
import re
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
CACHE = "kja-saju-webtoon-2019-v2"
TITLE = "별빛처럼, 아흔까지"
NAME = "한지우"
AGES = ["10대", "20대", "30대", "40대", "50대", "60대", "70대", "80대", "90대"]
TAGS = ["지금"] + ["사주가 그린 앞날"] * 8
READING = "무술 · 을축 · 정묘 · 정미"
CJK = re.compile(r"[\u4e00-\u9fff]")
JARGON = ["편인", "편관", "정관", "정인", "상관", "식신", "편재", "정재", "겁재", "비견", "식상",
          "금고", "진태양시", "대운", "대운수", "역행", "원국", "삼합", "반합", "암합",
          "록지", "녹지", "역마", "천간", "일지", "월지", "시지", "연지", "합국", "오행",
          "명식", "십성"]

STEMS = "甲乙丙丁戊己庚辛壬癸"
BRANCHES = "子丑寅卯辰巳午未申酉戌亥"

BIRTH = datetime(2019, 1, 30, 15, 0)         # 양력, 한국 표준시
SOLAR_OFFSET = timedelta(minutes=-30)        # 진태양시 보정 (동경 135도 기준)
TRUE_SOLAR = BIRTH + SOLAR_OFFSET            # 14:30 → 未時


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
    branch = int(((dt.hour + 1) // 2) % 12)          # 23:00~00:59 子 … 13:00~14:59 未
    start = {0: 0, 5: 0, 1: 2, 6: 2, 2: 4, 7: 4, 3: 6, 8: 6, 4: 8, 9: 8}[day_stem_i]
    return STEMS[(start + branch) % 10] + BRANCHES[branch]


# ── 사주·대운 계산 ────────────────────────────────────────
def saju_table() -> dict:
    sohan = _kst(find_term(285, datetime(2019, 1, 1), datetime(2019, 1, 15)))     # 小寒
    ipchun = _kst(find_term(315, datetime(2019, 1, 25), datetime(2019, 2, 12)))   # 立春

    if not (sohan < BIRTH < ipchun):
        raise ValueError("생일이 소한~입춘 사이(丑월)가 아님")

    year = ganzhi_of((BIRTH.year - 1 - 4) % 60)                         # 입춘 전 → 戊戌
    month_base = next(i for i in range(60) if ganzhi_of(i) == "甲寅")     # 戊년 寅월 = 甲寅
    month = ganzhi_of(month_base + 11)                                   # 丑월 = 乙丑
    d_i = day_index(BIRTH)
    day = ganzhi_of(d_i)
    hour = hour_pillar(TRUE_SOLAR, d_i % 10)

    # 여성 + 양간(戊) → 역행: 생일에서 지난 절기(소한)까지
    days = (BIRTH - sohan).total_seconds() / 86400
    number = int(days / 3)                                              # 24.60 ÷ 3 = 8.20 → 8
    start_year = BIRTH.year + number                                     # 2027

    k = next(i for i in range(60) if ganzhi_of(i) == month)
    rows = []
    for i, age in enumerate(AGES):
        k = (k - 1) % 60                                                 # 역행
        age0 = number + i * 10                                           # 만 8세부터
        y0 = BIRTH.year + age0                                           # 2027
        rows.append({"age": age, "ganji": ganzhi_of(k),
                     "range": f"{age0}~{age0 + 9}세", "years": f"{y0}–{y0 + 9}"})

    return {"year": year, "month": month, "day": day, "hour": hour,
            "days": days, "number": number, "start_year": start_year,
            "sohan": sohan, "ipchun": ipchun, "daeun": rows}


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


def check_html(table: dict, saju: dict) -> list:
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
        problems.append(f"index.html: {NAME} 이름 없음")
    if "2019. 1. 30." not in html or "양력" not in html:
        problems.append("index.html: 생년월일 표기(양력) 없음")
    if "해에 맞춰 보정한 14:30" not in html:
        problems.append("index.html: 해에 맞춰 보정한 14:30 표기 없음")
    ganji_text = " · ".join([table["year"], table["month"], table["day"], table["hour"]])
    if ganji_text not in html:
        problems.append(f"index.html: 사주 명식 문구 '{ganji_text}' 없음")
    if "시주" not in html or "未" not in html:
        problems.append("index.html: 시주 未 표시 없음")
    if "丁火" not in html:
        problems.append("index.html: 일간 丁火 표시 없음")
    if READING not in html:
        problems.append(f"index.html: 여덟 글자 한글 읽기 '{READING}' 없음")
    if "따뜻한 촛불" not in html:
        problems.append("index.html: '따뜻한 촛불' 뜻풀이 없음")
    for p in saju["pillars"]:
        for key in ("ganGloss", "jiGloss"):
            if p.get(key) not in html:
                problems.append(f"index.html: {p['label']} {key} 뜻풀이 '{p.get(key)}' 없음")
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
    for row, drow in zip(table["daeun"], saju["daeun"]):
        if drow.get("flow") not in html:
            problems.append(f"index.html: {row['age']} 흐름 이름 '{drow.get('flow')}' 없음")
    if saju["daeun"][0]["range"] not in html or f"{table['start_year']}년" not in html:
        problems.append("index.html: 열 해 시작 나이·연도 표기 없음")
    if "열 해마다" not in html:
        problems.append("index.html: '열 해마다' 안내 문구 없음")
    for banned in ("대운수", "역행"):
        if banned in html:
            problems.append(f"index.html: 어려운 용어 '{banned}' 가 남아 있음")
    # 평생 재물운 요약
    if 'id="wealth"' not in html:
        problems.append("index.html: 평생 재물운 카드(#wealth) 없음")
    if "평생 재물운" not in html:
        problems.append("index.html: '평생 재물운' 표제 없음")
    if "운은 계절을 열어" not in html or "수확은 스스로" not in html:
        problems.append("index.html: ‘운은 계절을 열 뿐 수확은 스스로’ 문구 없음")

    # 표지·여덟 글자 표(한자 허용) 뒤의 '읽는 글'에는 한자·어려운 용어가 없어야 합니다.
    cut = html.find("<!-- ── 평생 재물운 ── -->")
    if cut < 0:
        problems.append("index.html: 평생 재물운 영역 위치를 찾지 못함")
    else:
        readable = html[cut:]
        han = CJK.findall(readable)
        if han:
            problems.append("index.html: 재물운·흐름·맺음말에 한자가 남음 (" + "".join(sorted(set(han)))[:12] + ")")
        for word in JARGON:
            if word in readable:
                problems.append(f"index.html: 재물운·흐름·맺음말에 어려운 용어 '{word}' 가 남음")
    chart_start = html.find('<section class="block" id="saju">')
    if 0 <= chart_start < cut:
        chart_text = html[chart_start:cut]
        for word in JARGON:
            if word in chart_text:
                problems.append(f"index.html: 여덟 글자 표에 어려운 용어 '{word}' 가 남음")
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
    if NAME not in manifest.get("name", "") + manifest.get("description", ""):
        problems.append(f"manifest: {NAME} 이름 없음")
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


def visible_texts(ep: dict) -> list:
    """화면에 그대로 보이는 글(한자·어려운 용어가 없어야 하는 글)을 모읍니다."""
    texts = [ep.get("dec", ""), ep.get("title", ""), ep.get("age", ""), ep.get("flow", ""),
             ep.get("range", ""), ep.get("years", ""), ep.get("tag", ""), ep.get("narration", ""),
             ep.get("quote", ""), ep.get("close", ""), ep.get("alt", "")]
    texts += ep.get("story", [])
    for b in ep.get("bubbles", []):
        texts += [b.get("who", ""), b.get("text", "")]
    say = ep.get("say") or {}
    texts += [say.get("who", ""), say.get("text", "")]
    w = ep.get("wealth") or {}
    texts += [w.get("head", ""), w.get("body", "")]
    for pt in ep.get("points", []):
        texts += list(pt)
    return [t for t in texts if t]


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
    print(f"절기: 소한 {table['sohan']:%Y-%m-%d %H:%M} · 입춘 {table['ipchun']:%Y-%m-%d %H:%M}")
    print(f"대운 계산: 생일~소한 {table['days']:.2f}일 ÷ 3 = {table['days'] / 3:.2f} → "
          f"대운수 {table['number']} · {table['start_year']}년 시작")
    print(f"명식: {table['year']} {table['month']} {table['day']} {table['hour']}")
    print(f"이야기: {len(stories)}화")

    if saju["ilgan"] != "丁火":
        problems.append("SAJU.ilgan 이 丁火 가 아님")
    if "2019" not in saju["born"] or "1. 30" not in saju["born"]:
        problems.append("SAJU.born 이 2019. 1. 30 이 아님")
    if saju["name"] != NAME:
        problems.append(f"SAJU.name 이 {NAME} 이 아님")
    if saju.get("hour") != "未時":
        problems.append("SAJU.hour 가 未時가 아님")
    got_pillars = [p["gan"] + p["ji"] for p in saju["pillars"]]
    expect_pillars = [table["year"], table["month"], table["day"], table["hour"]]
    if got_pillars != expect_pillars:
        problems.append(f"명식 {got_pillars} ≠ {expect_pillars}")
    if len(saju["pillars"]) != 4:
        problems.append("명식이 네 기둥이 아님")
    for p in saju["pillars"]:
        for key, han in (("ganGloss", p.get("gan", "")), ("jiGloss", p.get("ji", ""))):
            g = p.get(key, "")
            if not g:
                problems.append(f"명식 {p.get('label')}: {key} 한글 뜻풀이 없음")
                continue
            if f"({han})" not in g:
                problems.append(f"명식 {p.get('label')}: {key} '{g}' 에 ({han}) 한글 읽기 없음")
            if "·" not in g or not CJK.sub("", g).strip(" ·()"):
                problems.append(f"명식 {p.get('label')}: {key} '{g}' 에 쉬운 뜻풀이 없음")
            for word in JARGON:
                if word in g:
                    problems.append(f"명식 {p.get('label')}: {key} 뜻풀이에 어려운 용어 '{word}'")

    if table["number"] != 8:
        problems.append(f"대운수 {table['number']} ≠ 8")
    if table["hour"] != "丁未":
        problems.append(f"시주 {table['hour']} ≠ 丁未")

    for i, row in enumerate(table["daeun"]):
        got = saju["daeun"][i] if i < len(saju["daeun"]) else {}
        for key in ("age", "ganji", "range", "years"):
            if got.get(key) != row[key]:
                problems.append(f"SAJU.daeun[{i}].{key}: {got.get(key)} ≠ {row[key]}")

    flows = [row.get("flow", "") for row in saju["daeun"]]
    if any(not f for f in flows):
        problems.append("SAJU.daeun: flow(쉬운 흐름 이름)가 비어 있음")
    if len(set(flows)) != len(flows):
        problems.append("SAJU.daeun: flow 이름이 겹침")
    for i, f in enumerate(flows):
        if CJK.search(f) or any(w in f for w in JARGON):
            problems.append(f"SAJU.daeun[{i}].flow: 쉬운 우리말이 아님 ({f})")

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
        for key in ("range", "years"):
            if ep.get(key) != row[key]:
                problems.append(f"ep{n}: {key} {ep.get(key)} ≠ {row[key]}")
        if ep.get("flow") != saju["daeun"][i].get("flow"):
            problems.append(f"ep{n}: flow {ep.get('flow')} ≠ {saju['daeun'][i].get('flow')}")
        if ep.get("ganji"):
            problems.append(f"ep{n}: 화면에 한자가 보이는 ganji 가 남아 있음")
        if ep.get("tag") != TAGS[i]:
            problems.append(f"ep{n}: tag {ep.get('tag')} ≠ {TAGS[i]}")
        if bool(ep.get("now")) != (i == 0):
            problems.append(f"ep{n}: now 표시가 틀림")
        if len(ep.get("points", [])) != 3:
            problems.append(f"ep{n}: 사주 한 컷이 3개가 아님")
        wealth = ep.get("wealth") or {}
        if not wealth.get("head") or not wealth.get("body"):
            problems.append(f"ep{n}: 재물운(wealth) 비어 있음")
        else:
            if "재물운" not in wealth["head"]:
                problems.append(f"ep{n}: 재물운 제목에 '재물운' 없음")
            if len(wealth["head"]) > 30:
                problems.append(f"ep{n}: 재물운 제목이 너무 김 ({len(wealth['head'])}자)")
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
        joined = ep.get("narration", "") + " " + " ".join(ep.get("story", [])) + " " + ep.get("close", "")
        if "지우" not in joined:
            problems.append(f"ep{n}: 본문에 주인공 이름 '지우' 없음")
        for bub in ep.get("bubbles", []):
            if bub.get("pos") not in ("tl", "tr", "bl", "br"):
                problems.append(f"ep{n}: 말풍선 위치 {bub.get('pos')}")
        for pt in ep.get("points", []):
            if len(pt[0]) > 18:
                problems.append(f"ep{n}: 한눈에 보기 제목이 너무 김 ({len(pt[0])}자) — {pt[0]}")
        for t in visible_texts(ep):
            han = CJK.findall(t)
            if han:
                problems.append(f"ep{n}: 한자가 남음 {' '.join(sorted(set(han)))} — {t[:26]}")
            for word in JARGON:
                if word in t:
                    problems.append(f"ep{n}: 어려운 용어 '{word}' 가 남음 — {t[:26]}")

    titles = [ep.get("title") for ep in stories]
    if len(set(titles)) != len(titles):
        problems.append("화 제목이 겹침")

    problems += check_images(stories)
    problems += check_html(table, saju)
    problems += check_pwa()
    problems += check_scripts()

    print("\n[대운 표]")
    for i, row in enumerate(table["daeun"]):
        mark = " ← 지금" if i == 0 else ""
        print(f"  {row['age']} {row['ganji']} {row['range']} {row['years']}{mark}")

    print("\n[이야기]")
    for ep in stories:
        print(f"  {ep['dec']} {ep['age']} · {ep['flow']} · {ep['title']} [{ep['tag']}]")

    if problems:
        print(f"\n문제 {len(problems)}건")
        for p in problems:
            print("  ✗", p)
        print("\n❌ 점검이 실패했어요")
        return 1

    print("\n✅ 전부 통과 — 사주·열 해 흐름·쉬운 우리말(한자·용어 없음)·9화·이미지·PWA·문법")
    return 0


if __name__ == "__main__":
    sys.exit(main())
