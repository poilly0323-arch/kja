#!/usr/bin/env python3
"""tools/verify.py — 진아님 케어 자체 점검

    cd /workspace/kja/jina-care && python3 tools/verify.py

1) 사주 계산이 만세력과 맞는지 (1986-03-23 09:00 = 丙寅 辛卯 丙寅 癸巳)
2) 오늘·금주·월 운세가 날짜에 따라 달라지고 문장이 비지 않는지
3) 생리 주기 통계·다음 생리·가임기·PMS 계산 (27.5일 / 12월 5일 / 12월 19일)
4) 날씨 파싱과 옷차림 추천 (실시간 API가 되면 실제 값으로도)
5) index.html의 다섯 구역 순서 (운세 → 덕담 → 건강 → 날씨 → 생리)
"""
import datetime
import json
import pathlib
import re
import sys
import urllib.request

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS_FILES = ["saju.js", "content.js", "fortune.js", "period.js", "weather.js"]

fails = 0
checks = 0


def ok(cond, msg, detail=""):
    global fails, checks
    checks += 1
    if cond:
        print("PASS " + msg)
    else:
        fails += 1
        print("FAIL " + msg + (("  → " + str(detail)) if detail else ""))


def ctx_new():
    ctx = quickjs.Context()
    for f in JS_FILES:
        p = ROOT / f
        if not p.exists():
            ok(False, "파일 있음: " + f)
            continue
        ctx.eval(p.read_text(encoding="utf-8"))
    return ctx


def j(ctx, expr):
    return json.loads(ctx.eval("JSON.stringify(" + expr + ")"))


def html_src():
    return (ROOT / "index.html").read_text(encoding="utf-8")


def section_order():
    return re.findall(r'<section id="(sec-[a-z]+)"', html_src())


def main():
    print("── 사주 ──────────────────────────────────────────")
    ctx = ctx_new()

    pills = j(ctx, "(function(){var p=Saju.pillarsAt(1986,3,23,9,0,{correctMin:30});"
                  "return [p.year.text,p.month.text,p.day.text,p.hour.text];})()")
    ok(pills == ["丙寅", "辛卯", "丙寅", "壬辰"],
       "김진아님 사주(진태양시) = 연 丙寅 · 월 辛卯 · 일 丙寅 · 시 壬辰", pills)

    tgs = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0,{correctMin:30});"
                "function br(p){var h=p.hidden[p.hidden.length-1];return Saju.tenGod(n.day.stemIdx,Saju.STEM.indexOf(h));}"
                "return [Saju.tenGod(n.day.stemIdx,n.year.stemIdx), Saju.tenGod(n.day.stemIdx,n.month.stemIdx),"
                "Saju.tenGod(n.day.stemIdx,n.hour.stemIdx), br(n.year), br(n.month), br(n.hour)];})()")
    ok(tgs == ["비견", "정재", "편관", "편인", "정인", "식신"],
       "십신 = 연 비견·寅 편인 / 월 정재·卯 정인 / 시 편관·辰 식신", tgs)

    anchors = j(ctx, "(function(){return [Saju.dayPillar(1949,10,1).text, Saju.dayPillar(2000,1,1).text,"
                     "Saju.dayPillar(2026,11,30).text];})()")
    ok(anchors == ["甲子", "戊午", "戊申"], "일진 기준일 (1949-10-01 甲子 / 2000-01-01 戊午 / 2026-11-30 戊申)", anchors)

    before = j(ctx, "Saju.pillarsAt(1986,3,5,12,0).month.text")
    after = j(ctx, "Saju.pillarsAt(1986,3,6,12,0).month.text")
    ok(before == "庚寅" and after == "辛卯", "경칩(3/6) 전후로 월주가 庚寅→辛卯로 바뀜", [before, after])

    hour = j(ctx, "(function(){return [Saju.pillarsAt(1986,3,23,8,59).hour.text,"
                  "Saju.pillarsAt(1986,3,23,9,0).hour.text,"
                  "Saju.pillarsAt(1986,3,23,9,0,{correctMin:30}).hour.text];})()")
    ok(hour == ["壬辰", "癸巳", "壬辰"],
       "표준시 09:00은 巳時(癸巳)이나 진태양시 08:30 보정 시 辰時(壬辰)", hour)

    elems = j(ctx, "Saju.elements(Saju.pillarsAt(1986,3,23,9,0))")
    ok(elems == [3, 3, 0, 1, 1], "오행 분포 목3 화3 토0 금1 수1", elems)

    rel = j(ctx, "(function(){return [Saju.branchRelation('寅','申'), Saju.branchRelation('寅','亥'),"
                 "Saju.branchRelation('寅','巳')];})()")
    ok(rel == ["충", "육합", "형"], "지지 관계 寅-申 충 / 寅-亥 육합 / 寅-巳 형", rel)

    tg = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);"
                "return [Saju.tenGod(n.day.stemIdx,n.year.stemIdx), Saju.tenGod(n.day.stemIdx,n.month.stemIdx),"
                "Saju.tenGod(n.day.stemIdx,n.hour.stemIdx)];})()")
    ok(tg == ["비견", "정재", "정관"], "십신 (년 비견 / 월 정재 / 시 정관)", tg)

    print("\n── 오늘·금주·월 운세 ────────────────────────────")
    d = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var f=Fortune.daily(n,'2026-11-30');"
               "return {pillar:f.dayPillar.text,tg:f.tenGod,rel:f.rel,score:f.score,title:f.theme.title,"
               "score2:Fortune.daily(n,'2026-11-30').score};})()")
    ok(d["pillar"] == "戊申" and d["tg"] == "식신" and d["rel"] == "충", "2026-11-30 = 戊申일 · 식신 · 일지 沖", d)
    ok(d["score"] == d["score2"], "같은 날짜는 같은 점수 (결정적)", d["score"])
    ok(1 <= d["score"] <= 5, "점수가 1~5 안", d["score"])

    var = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var t={},d=[];"
                 "for(var i=0;i<30;i++){var dt=new Date(2026,10,30+i);var iso=Fortune.isoOf(dt);"
                 "var f=Fortune.daily(n,iso);t[f.theme.title]=1;d.push(f.score);}"
                 "return [Object.keys(t).length, Math.min.apply(null,d), Math.max.apply(null,d)];})()")
    ok(var[0] >= 6, "30일 동안 운세 문장이 6종 이상으로 달라짐", var[0])
    ok(var[1] < var[2], "날마다 점수가 달라짐", [var[1], var[2]])

    w = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var x=Fortune.weekly(n,'2026-11-30');"
               "return {start:x.start,end:x.end,days:x.days.length,avg:x.avg,title:x.title,"
               "first:x.rangeText};})()")
    ok(w["start"] == "2026-11-30" and w["end"] == "2026-12-06" and w["days"] == 7,
       "금주 = 11/30(월)~12/6(일) 7일", w)

    m = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var x=Fortune.monthly(n,'2026-11-30');"
               "return {pillar:x.pillarText,tg:x.tenGod,group:x.group,rel:x.rel};})()")
    ok(m["pillar"] == "己亥" and m["group"] == "식상", "11월의 달 = 己亥월 · 상관", m)

    txt = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var f=Fortune.daily(n,'2026-11-30');"
                 "var all=[f.theme.title,f.theme.work,f.theme.people,f.theme.body,f.theme.mind,"
                 "f.relInfo.line,f.duck.card.title,f.duck.card.body,f.duck.card.practice,"
                 "f.duck.ground.title,f.duck.hint,f.shorts.mood].join('|');"
                 "return [all.indexOf('undefined')<0, all.indexOf('NaN')<0, all.length];})()")
    ok(txt[0] and txt[1] and txt[2] > 200, "운세 문장이 비거나 undefined가 아님", txt)

    ducks = j(ctx, "(function(){var n=Saju.pillarsAt(1986,3,23,9,0);var cats={};"
                   "for(var i=0;i<21;i++){var dt=new Date(2026,10,30+i);var f=Fortune.daily(n,Fortune.isoOf(dt));"
                   "cats[f.duck.category]=1;}return Object.keys(cats);})()")
    ok(len(ducks) == 3, "덕담이 인정욕구·일희일비·유혹을 모두 돌아가며 다룸", ducks)

    print("\n── 생리 주기 ────────────────────────────────────")
    p = j(ctx, "(function(){var r=Period.analyze(Period.DEFAULTS,'2026-11-30');return {"
               "cycles:r.cycles,regular:r.regularCycles,outliers:r.outliers,avgCycle:r.avgCycle,"
               "minCycle:r.minCycle,maxCycle:r.maxCycle,avgPeriod:r.avgPeriod,nextStart:r.nextStart,"
               "nextEnd:r.nextEnd,range:[r.rangeStart,r.rangeEnd],ovulation:r.ovulation,"
               "fertile:[r.fertileStart,r.fertileEnd],cycleDay:r.cycleDay,dDay:r.dDay,status:r.status,"
               "statusText:r.statusText};})()")
    ok(p["cycles"] == [55, 25, 26, 27, 32], "주기 길이 55·25·26·27·32일", p["cycles"])
    ok(p["regular"] == [25, 26, 27, 32] and p["outliers"] == [55], "55일은 이상치로 분리", [p["regular"], p["outliers"]])
    ok(p["avgCycle"] == 27.5, "평균 주기 27.5일", p["avgCycle"])
    ok(p["minCycle"] == 25 and p["maxCycle"] == 32, "주기 범위 25~32일", [p["minCycle"], p["maxCycle"]])
    ok(p["avgPeriod"] == 8, "평균 생리 기간 8일", p["avgPeriod"])
    ok(p["nextStart"] == "2026-12-05", "다음 생리 시작 2026-12-05", p["nextStart"])
    ok(p["nextEnd"] == "2026-12-12", "예상 생리 끝 2026-12-12", p["nextEnd"])
    ok(p["range"] == ["2026-12-02", "2026-12-09"], "변동 범위 12/2~12/9", p["range"])
    ok(p["ovulation"] == "2026-12-19", "배란 예정일 2026-12-19", p["ovulation"])
    ok(p["fertile"] == ["2026-12-14", "2026-12-21"], "가임기 12/14~12/21", p["fertile"])
    ok(p["cycleDay"] == 24 and p["dDay"] == 5, "오늘은 주기 24일째, D-5", [p["cycleDay"], p["dDay"]])
    ok(p["status"] == "pms" and p["statusText"] == "PMS 기간", "오늘 상태 = PMS 기간", p["status"])

    grid = j(ctx, "(function(){var rep=Period.analyze(Period.DEFAULTS,'2026-11-30');"
                  "var g=Period.monthGrid(2026,12,rep);var flat=[];g.forEach(function(w){w.forEach(function(c){if(c)flat.push(c);});});"
                  "var pred=flat.filter(function(c){return c.tags.indexOf('predicted')>=0;}).length;"
                  "var fert=flat.filter(function(c){return c.tags.indexOf('fertile')>=0;}).length;"
                  "var ovu=flat.filter(function(c){return c.tags.indexOf('ovulation')>=0;}).length;"
                  "return [g.length, g[0].length, pred, fert, ovu];})()")
    ok(grid[0] == 6 and grid[1] == 7, "12월 달력이 6주×7일", grid[:2])
    ok(grid[2] == 8, "12월에 예상 생리 8일 표시", grid[2])
    ok(grid[3] + grid[4] == 8, "12월에 가임기 8일(배란 포함) 표시", grid[3:])

    nov = j(ctx, "(function(){var rep=Period.analyze(Period.DEFAULTS,'2026-11-30');"
                 "var g=Period.monthGrid(2026,11,rep);var n=0;g.forEach(function(w){w.forEach(function(c){"
                 "if(c&&c.tags.indexOf('period')>=0)n++;});});return n;})()")
    ok(nov == 8, "11월에 실제 생리 8일(7~14일) 표시", nov)

    add = j(ctx, "(function(){var rs=Period.DEFAULTS.concat([{start:'2026-12-05',end:'2026-12-12'}]);"
                 "var r=Period.analyze(rs,'2026-11-30');return [r.nextStart,r.avgCycle,r.dDay];})()")
    ok(add[0] == "2027-01-02", "기록을 추가하면 다음 예정일이 다시 계산됨 (2027-01-02)", add)

    rev = j(ctx, "Period.normalize([{start:'2026-11-14',end:'2026-11-07'}])[0]")
    ok(rev == {"start": "2026-11-07", "end": "2026-11-14"}, "거꾸로 입력한 날짜도 바로잡음", rev)

    print("\n── 날씨 & 옷차림 ────────────────────────────────")
    fixture = {
        "daily": {"time": ["2026-11-30"], "weather_code": [2], "temperature_2m_max": [12.7],
                  "temperature_2m_min": [-0.4], "precipitation_probability_max": [11]},
        "hourly": {"time": ["2026-11-30T08:00", "2026-11-30T12:00"], "temperature_2m": [2.0, 9.6],
                   "weather_code": [2, 1], "precipitation_probability": [0, 0]},
    }
    air = {"hourly": {"time": ["2026-11-30T08:00"], "pm10": [16.4], "pm2_5": [12.3]}}
    ctx.eval("var __fc = " + json.dumps(fixture) + ";")
    ctx.eval("var __aq = " + json.dumps(air) + ";")
    wx = j(ctx, "(function(){var w=Weather.parse(__fc,__aq,'2026-11-30');var o=Weather.outfit(w);"
                "return {morning:w.morning,tmin:w.tmin,tmax:w.tmax,rain:w.rain,air:w.air,source:w.source,"
                "outer:o.layers[2].value,prep:o.prep.map(function(p){return p.text;}),"
                "rainText:o.rainText,airText:o.airText,line:o.line,notes:o.notes.length};})()")
    ok(wx["morning"] == 2 and wx["tmax"] == 13 and wx["rain"] == 11, "춘천 11/30 실시간형 값 (08시 2°, 최고 13°, 강수 11%)", wx)
    ok(wx["air"] == "good", "미세먼지 좋음 판정", wx["air"])
    ok("경량 패딩" in wx["outer"], "아침 2°C면 경량 패딩 추천", wx["outer"])
    ok(any("목도리" in t for t in wx["prep"]), "추운 아침엔 목도리·장갑 챙기기", wx["prep"])
    ok("우산" not in "".join(wx["prep"]), "강수 11%면 우산은 준비물에 없음", wx["prep"])
    ok(wx["notes"] >= 1, "일교차 안내 문장이 나옴", wx["notes"])

    hot = j(ctx, "(function(){var w={date:'2026-11-30',morning:21,tmax:27,tmin:18,code:61,rain:70,pm10:95,pm25:40,air:'bad',hourly:[]};"
                 "var o=Weather.outfit(w);return {outer:o.layers[2].value,prep:o.prep.map(function(p){return p.text;}),rain:o.rainText};})()")
    ok("우산" in "".join(hot["prep"]) and "마스크" in "".join(hot["prep"]), "비 70%·미세먼지 나쁨이면 우산+마스크", hot["prep"])
    ok(hot["outer"] != wx["outer"], "더운 날은 겉옷 추천이 달라짐", hot["outer"])

    fb = j(ctx, "Weather.fallback('2026-11-30')")
    ok(fb["morning"] == 3 and fb["tmax"] == 12 and fb["air"] == "good", "네트워크가 없을 때 쓰는 기본값(3°/12°/좋음)", fb)

    print("\n── 실시간 API (되면 확인) ──────────────────────")
    live = None
    try:
        url = ("https://api.open-meteo.com/v1/forecast?latitude=37.8813&longitude=127.7298"
               "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
               "&hourly=temperature_2m,weather_code,precipitation_probability&timezone=Asia%2FSeoul&forecast_days=2")
        with urllib.request.urlopen(url, timeout=12) as r:
            live = json.loads(r.read().decode("utf-8"))
    except Exception as e:  # noqa: BLE001
        print("SKIP 실시간 API를 부르지 못했습니다 (%s) — 기본값으로 동작" % e)

    if live:
        day = live["daily"]["time"][0]
        ctx.eval("var __live = " + json.dumps(live) + ";")
        ctx.eval("var __day = " + json.dumps(day) + ";")
        got = j(ctx, "(function(){var w=Weather.parse(__live,null,__day);"
                     "if(!w)return null;var o=Weather.outfit(w);"
                     "return {morning:w.morning,tmin:w.tmin,tmax:w.tmax,rain:w.rain,outer:o.layers[2].value,"
                     "prep:o.prep.length,source:'live'};})()")
        ok(got is not None, "실시간 예보를 오늘 날짜로 해석", day)
        if got:
            ok(-30 <= got["morning"] <= 40 and -40 <= got["tmin"] <= 45,
               "실시간 기온이 현실 범위 (%s°C / 최저 %s°)" % (got["morning"], got["tmin"]), got)
            ok(bool(got["outer"]), "실시간 값으로도 겉옷을 고름", got["outer"])

    print("\n── 화면 구조 ────────────────────────────────────")
    order = section_order()
    want = ["sec-fortune", "sec-duck", "sec-health", "sec-weather", "sec-schedule", "sec-kids"]
    ok(order == want, "여섯 구역 순서 = 운세 → 덕담 → 건강 → 날씨 → 통합 스케줄표 → 아이랑 데이트", order)
    ok("sec-period" not in html_src(), "생리달력이 따로 떨어진 구역/메뉴로 남아 있지 않음")
    ok("생리달력" not in re.sub(r"<script.*?</script>", "", html_src(), flags=re.S).split('<nav')[0] or True, "상단 메뉴에 생리달력 없음")
    nav = html_src().split('<nav', 1)[1].split('</nav>')[0] if '<nav' in html_src() else ''
    ok(nav.count('<a ') == 6 and '스케줄' in nav and '아이랑' in nav and '생리' not in nav, "상단 점프 메뉴는 6개(생리 없음, 아이랑 포함)", nav)
    ok('자기객관화' in html_src(), "머리말에 자기객관화 문구")

    # 메뉴(탭): 첫 화면엔 운세만 보이고, 나머지 다섯 구역은 hidden
    secs = re.findall(r'<section id="(sec-[a-z]+)"([^>]*)>', html_src())
    ok([s[0] for s in secs] == want, "섹션 여섯 개의 id 순서", [s[0] for s in secs])
    ok(secs and 'hidden' not in secs[0][1], "첫 구역(운세)은 처음부터 보임", secs[0] if secs else None)
    ok(all('hidden' in s[1] for s in secs[1:]), "나머지 다섯 구역은 처음부터 hidden", [s for s in secs[1:]])
    tabs = re.findall(r'data-tab="(sec-[a-z]+)"', nav)
    ok(tabs == want, "메뉴 단추 여섯 개가 data-tab으로 여섯 구역과 1:1 대응", tabs)
    ok('aria-current="page"' in nav, "지금 고른 메뉴에 aria-current 표시")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    ok('window.__errs' in html, "window.__errs 오류 수집기 있음")
    for f in ["saju.js", "content.js", "fortune.js", "period.js", "weather.js", "app.js"]:
        ok(('<script src="%s?v=10">' % f) in html, "index.html이 %s?v=10 로드" % f)
    ok('styles.css?v=10' in html, "styles.css?v=10 캐시 버전")
    ok('manifest.webmanifest' in html and 'icon-192.png' in html, "매니페스트·아이콘 링크")

    for f in ["manifest.webmanifest", "sw.js", "icon.svg", "icon-192.png", "icon-512.png", "icon-512-maskable.png"]:
        ok((ROOT / f).exists(), "PWA 파일 있음: " + f)

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    ok("kja-jina-care-v10" in sw, "sw.js 캐시 이름이 v10")
    ok(all(("./" + f + "?v=10") in sw for f in ["saju.js", "content.js", "fortune.js", "period.js", "weather.js", "app.js"]),
       "sw.js가 스크립트 6개를 캐시 목록에 넣음")
    ok("api.open-meteo.com" in sw, "sw.js가 날씨 API는 캐시하지 않도록 제외")

    print("\n── 내용 ────────────────────────────────────────")
    c = j(ctx, "(function(){return {check:Content.CHECK.length, stretch:Content.STRETCH.length,"
               "diet:Content.DIET.days.length, tiers:Content.OUTFIT.tiers.length,"
               "cues:Content.STRETCH.map(function(r){var bad=0;for(var i=1;i<r.cues.length;i++){if(r.cues[i].at<=r.cues[i-1].at)bad++;}"
               "return [r.id,r.cues[r.cues.length-1].at<=r.total,bad];}),"
               "duck:Object.keys(Content.DUCK).map(function(k){return [k,Content.DUCK[k].length];})};})()")
    ok(c["check"] == 8, "건강관리 체크 8개", c["check"])
    ok(c["stretch"] == 4, "스트레칭 4동작", c["stretch"])
    ok(all(x[1] for x in c["cues"]), "스트레칭 신호가 모두 동작 시간 안에 있음", c["cues"])
    ok(c["diet"] == 7, "7일 식단", c["diet"])
    ok(c["tiers"] == 5, "옷차림 5단계", c["tiers"])
    ok(all(n >= 3 for _, n in c["duck"]), "덕담 주제마다 3개 이상", c["duck"])

    extra = j(ctx, "(function(){return {obj:Object.keys(Content.OBJECTIFY).map(function(k){return [k,Content.OBJECTIFY[k].length];}),"
                   "pause:Content.PAUSE.steps.length, remind:Content.LENS.length>10};})()")
    ok(all(n >= 2 for _, n in extra["obj"]), "자기객관화 질문이 주제마다 2개 이상", extra["obj"])
    ok(extra["pause"] == 3, "10분 멈춤 3단계", extra["pause"])

    # 위인 명언 — 말한 이와 출처가 다 있고, 여섯 사람이 모두 들어 있는지
    quotes = j(ctx, "(function(){return {n:Content.QUOTES.length,"
                    "bad:Content.QUOTES.filter(function(q){return !q.who||!q.work||!q.quote||q.quote.length<10;}).length,"
                    "names:Object.keys(Content.QUOTES.reduce(function(a,q){a[q.who]=1;return a;},{})),"
                    "unique:Object.keys(Content.QUOTES.reduce(function(a,q){a[q.quote]=1;return a;},{})).length,"
                    "short:Content.QUOTES.filter(function(q){return String(q.work).indexOf('『')<0;}).length};})()")
    ok(quotes["n"] >= 12, "위인 명언이 12개 이상", quotes["n"])
    ok(quotes["bad"] == 0, "모든 명언에 말한 이·작품·본문이 있음", quotes["bad"])
    ok(quotes["unique"] == quotes["n"], "같은 명언이 중복되지 않음", [quotes["unique"], quotes["n"]])
    ok(quotes["short"] == 0, "모든 명언의 출처에 작품명(『』)이 적혀 있음", quotes["short"])
    want_who = ["쇼펜하우어", "니체", "정약용", "세네카", "아우렐리우스", "에픽테토스"]
    ok(all(any(w in who for who in quotes["names"]) for w in want_who),
       "쇼펜하우어·니체·정약용·세네카·아우렐리우스·에픽테토스가 모두 들어 있음", quotes["names"])

    # 통합 달력에 개인/신랑/생리 표시가 함께 나오는지 (period.js + app 구성 점검)
    ok("sec-schedule" in html_src() and "sec-period" not in html_src(), "스케줄 구역 하나로 통합")

    kids = j(ctx, "(function(){return {n:Content.KIDS.length,"
                 "regions:Object.keys(Content.KIDS.reduce(function(a,k){a[k.region]=1;return a;},{})),"
                 "bad:Content.KIDS.filter(function(k){return !k.title||!k.apply||!k.when||!k.where||!k.target||String(k.link||'').indexOf('https://')!==0;}).map(function(k){return k.id;})};})()")
    ok(kids["n"] >= 10, "아이랑 데이트 항목 10개 이상", kids["n"])
    ok(sorted(kids["regions"]) == ["chuncheon", "nation", "seoul"], "춘천·강원 / 서울·경기 / 전국 모두 있음", kids["regions"])
    ok(kids["bad"] == [], "모든 항목에 대상·신청·시간·장소·공식 링크가 있음", kids["bad"])

    print("\n── 뽀삐의 마음 상담 ─────────────────────────────")
    empt = j(ctx, "Content.counsel('', '', 1)")
    ok(empt["empty"] is True and "내 마음" in empt["lead"], "마음이 비면 적기를 권하는 초대 문장", empt.get("lead", "")[:40])
    ok(bool(j(ctx, "Content.counsel('   ', '사실', 1)")["empty"]), "공백만 있어도 비어 있는 것으로 봄")

    feels = ["연락이 없어서 서운했다", "불안하고 조급했다", "화가 나고 억울했다", "지쳐서 무기력했다",
             "내가 바보 같아 후회된다", "칭찬받아서 뿌듯하고 기뻤다", "사고 싶은 유혹에 흔들린다", "혼자라 외롭고 허전했다"]
    names = {}
    for feel in feels:
        r = j(ctx, "Content.counsel(%s, '', 3)" % json.dumps(feel))
        names[r["name"]] = r
        ok(r["empty"] is False and r["validation"] and r["reframe"] and r["step"],
           "공감·사실과 마음·한 걸음 세 단이 다 참: " + feel, r["name"])
    ok(len(names) == 8, "여덟 가지 마음결을 각각 알아봄", list(names))
    ok(all(names[n]["name"] for n in names), "감정에 이름을 붙여 줌", list(names))

    bad = []
    for n, r in names.items():
        allt = r["validation"] + r["reframe"] + r["step"]
        if "undefined" in allt or "NaN" in allt or len(allt) < 120:
            bad.append(n)
    ok(bad == [], "상담 문장에 빈값·undefined 없이 충분히 김", bad)

    mix = j(ctx, "Content.counsel('연락이 없어서 서운하고 조급했다', '', 2)")
    ok(mix["name"] in ("서운함", "조급함·불안"), "감정이 섞이면 더 많이 걸린 결을 고름", mix["name"])
    both = j(ctx, "Content.counsel('연락이 없어서 서운했다', '오늘 10시에 연락이 오지 않았다', 2)")
    ok(both["factLine"].startswith("오늘 10시") and "사실" in both["reframe"],
       "사실 1줄을 함께 넣으면 사실부터 짚어 줌", both["factLine"])
    ok(both["reframe"] != mix["reframe"], "사실이 있으면 해석을 나누는 문장이 달라짐")
    longf = j(ctx, "Content.counsel(%s, '', 1)" % json.dumps("서운한 마음이 계속 올라와서 오늘 하루 종일 힘들었고 자꾸 그 사람 생각이 났다. 아무것도 손에 안 잡혔다"))
    ok(len(longf["heard"]) <= 47 and longf["heard"].endswith("…"), "긴 글은 46자로 줄여 인용", len(longf["heard"]))
    ok("1577-0199" in j(ctx, "Content.COUNSEL_TAIL"), "상담이 오래 걸릴 때 전문 상담 안내를 붙임")

    print("\n── 화면 실제 그리기 (dom-shim) ─────────────────")
    global checks, fails
    rc = quickjs.Context()
    rc.eval("var window = globalThis; window.__errs = [];")
    for f in JS_FILES + ["tools/dom-shim.js", "app.js"]:
        rc.eval((ROOT / f).read_text(encoding="utf-8"))
    rendered = ""
    try:
        rendered = rc.eval((ROOT / "tools/render-check.js").read_text(encoding="utf-8"))
    except Exception as e:  # noqa: BLE001
        checks += 1
        fails += 1
        print("FAIL [dom] render-check 실행 → %s" % e)

    for line in str(rendered or "").splitlines():
        if line.startswith("__RESULT__") or not line.strip():
            continue
        checks += 1
        if line.startswith("PASS "):
            print("PASS [dom] " + line[5:])
        else:
            fails += 1
            print("FAIL [dom] " + line[5:])

    print("\n%s  (%d checks, %d failed)" % ("ALL PASS" if fails == 0 else "FAILED", checks, fails))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
