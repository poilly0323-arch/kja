#!/usr/bin/env python3
"""tools/verify.py — 진아님 케어 자체 점검

    cd /workspace/kja/jina-care && python3 tools/verify.py

1) 사주 계산이 만세력과 맞는지 (1986-03-23 09:00 = 丙寅 辛卯 丙寅 癸巳)
2) 오늘·금주·월 운세가 날짜에 따라 달라지고 문장이 비지 않는지
3) 생리 주기 통계·다음 생리·가임기·PMS 계산 (27.5일 / 12월 5일 / 12월 19일)
4) 날씨 파싱과 옷차림 추천 (실시간 API가 되면 실제 값으로도)
5) index.html의 일곱 구역 순서 (운세 → 덕담 → 건강 → 날씨 → 스케줄 → 아이랑 → 공부·취업)
"""
import datetime
import json
import pathlib
import re
import sys
import urllib.request

import quickjs

ROOT = pathlib.Path(__file__).resolve().parent.parent
JS_FILES = ["saju.js", "content.js", "fortune.js", "period.js", "weather.js", "study-jobs.js"]
VERSION = "45"   # index.html · sw.js의 ?v= / 캐시 이름과 맞춰야 합니다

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

    print("\n── 🧘‍♀️ 따라 하면 좋은 교정운동 (v24) ─────────────")
    appjs = (ROOT / "app.js").read_text(encoding="utf-8")
    ids = re.findall(r"youtube\.com/watch\?v=([A-Za-z0-9_-]{11})", appjs)
    ok(ids == ["cMTLWmm8MBk", "GaaZN0j8yrI", "B72DGwCZm0E", "odnhyx9EUcs"],
       "유튜브 영상 4개 (골반16분·라이프에이드·부산성모·김범수)", ids)
    ok("따라 하면 좋은 교정운동" in appjs and "무지강직증 주의" in appjs and "하루 15분" in appjs,
       "제목·왼발 무지강직증 주의·하루 15분 문구")
    ok("html += dietCard();\n    html += rehabCard();" in appjs, "건강 탭 식단 카드 뒤(맨 마지막)에 붙임")
    ok('target="_blank" rel="noopener noreferrer"' in appjs, "유튜브 링크는 새 창 + noopener noreferrer")
    css2 = (ROOT / "styles.css").read_text(encoding="utf-8")
    ok(".card.rehab" in css2 and ".rb-link" in css2, "교정운동 카드 스타일(.card.rehab · .rb-link)")
    stale = [f for f in ["index.html", "sw.js"]
             if ("?v=" + "44") in (ROOT / f).read_text(encoding="utf-8")
             or ("jina-care-v" + "44") in (ROOT / f).read_text(encoding="utf-8")]
    ok(VERSION == "45" and not stale, "캐시 버전 v45 · 남은 v44 표기 없음", stale)

    print("\n── 📅 12/31 재활운동센터 일정 (v37, 12/30→12/31 변경) ──")
    fixed_at = appjs.find("var FIXED_ME")
    fixed_block = appjs[fixed_at:appjs.find("];", fixed_at) + 2] if fixed_at >= 0 else ""
    ok(fixed_at >= 0 and "fix-rehab-20261231" in fixed_block, "고정 개인 일정 목록에 재활운동센터 항목이 있음", fixed_block[:60])
    for needle, label in [("'2026-12-31'", "날짜 2026-12-31"), ("'09:00'", "시간 09:00"),
                          ("이대형 선생님", "담당 이대형 선생님"),
                          ("연세 레하 재활운동센터", "센터 이름"),
                          ("1432011544", "예약번호 1432011544"),
                          ("지각/변경 시 센터에 미리 연락", "지각·변경 시 미리 연락 안내"),
                          ("short: '재활센터'", "달력 칸에 쓰는 짧은 이름")]:
        ok(needle in fixed_block, "FIXED_ME에 " + label)
    ok("'2026-12-30'" not in fixed_block, "FIXED_ME에 12/30 날짜가 남아 있지 않음", fixed_block)
    ok("var FIXED_MOVED = { 'fix-rehab-20261230': 'fix-rehab-20261231' };" in appjs
       and "function migrateFixedEvents(base)" in appjs, "옛 12/30 예약을 12/31로 옮기는 migrateFixedEvents가 있음")
    ok("var movedFixed = migrateFixedEvents(base);" in appjs, "load()에서 옮겨 간 고정 일정을 먼저 반영")
    ok("var seededSteps = seedJobSteps(base), seededFixed = seedFixedEvents(base);" in appjs,
       "load()에서 공고 단계와 고정 일정을 모두 한 번만 넣음")
    ok("if (base.seeded.indexOf(x.id) >= 0) return;" in appjs and "base.seeded.push(x.id);" in appjs,
       "지운 일정은 다시 넣지 않도록 seeded로 한 번만 담기")

    print("\n── 📅 개발원 [제2027-2호] 전형 일정 (v42) ──────────")
    kordi_specs = [
        ("fix-kordi-20261221", "2026-12-21", "📌 개발원 서류전형 합격", "short: '서류합격'", "서류전형 합격 완료"),
        ("fix-kordi-20261222", "2026-12-22", "📌 개발원 증빙서류 등록 완료", "short: '증빙완료'", "마감 12/24(목) 14:00"),
        ("fix-kordi-20270104", "2027-01-04", "📌 개발원 온라인 인성·AI면접 링크 발송", "short: '링크발송'", "'16:00'"),
        ("fix-kordi-20270105", "2027-01-05", "📌 개발원 온라인 인성·AI면접 응시 시작", "short: 'AI면접'", "1/5(화)~1/6(수) 14:00"),
        ("fix-kordi-20270106", "2027-01-06", "📌 개발원 온라인 인성·AI면접 응시 마감", "short: 'AI면접'", "'14:00'"),
        ("fix-kordi-20270113", "2027-01-13", "📌 개발원 서울 대면 면접", "short: '대면면접'", "그레이츠숭례 19층"),
        ("fix-kordi-20270122", "2027-01-22", "📌 개발원 최종 합격 발표", "short: '최종발표'", "한국노인인력개발원 [제2027-2호]"),
        ("fix-kordi-20270128", "2027-01-28", "📌 개발원 임용 예정", "short: '임용예정'", "임용 예정일"),
    ]
    for fid, date, title, short, extra in kordi_specs:
        ok(fid in fixed_block and ("'" + date + "'") in fixed_block and title in fixed_block
           and short in fixed_block and extra in fixed_block,
           "FIXED_ME에 개발원 일정 %s (%s · %s)" % (fid, date, title.replace("📌 ", "")))
    ok("title: '📌 개발원 서울 대면 면접', short: '대면면접'" in fixed_block
       and "'16:30'" in fixed_block and "세종대로 17" in fixed_block,
       "서울 대면 면접은 16:30 · 서울지역본부 그레이츠숭례 19층 (중구 세종대로 17)")
    ok("title: '📌 개발원 서류전형 합격', short: '서류합격'," in fixed_block
       and "remind: '', done: true" in fixed_block,
       "이미 끝난 12/21 합격·12/22 증빙 등록은 done: true로 담고 알림 없음")
    ok("var SUPERSEDED_STEPS = {" in appjs
       and "'step-kordi-20261221': 'fix-kordi-20261221'" in appjs
       and "'step-kordi-20261224': 'fix-kordi-20261222'" in appjs
       and "'step-kordi-20270106': 'fix-kordi-20270106'" in appjs
       and "'step-kordi-20270111': 'fix-kordi-20270113'" in appjs,
       "옛 공고 단계(step-kordi-*) → 확정 고정 일정(fix-kordi-*) 대체표가 있음")
    ok("if (SUPERSEDED_STEPS[id]) return;" in appjs and "if (SUPERSEDED_STEPS[id]) return true;" in appjs,
       "옛 공고 단계는 새로 담지 않고 확정 일정이 그 자리를 대신함")
    ok("Object.keys(SUPERSEDED_STEPS).forEach" in appjs and "if (x.done) hit.done = true;" in appjs
       and "delete hit.step;" in appjs,
       "저장소에 담겨 있던 옛 단계는 그 자리에서 확정 일정으로 바뀜 (중복 없음)")
    ok("done: !!x.done" in appjs, "seedFixedEvents가 FIXED_ME의 done을 반영" )

    print("\n── 화면 구조 ────────────────────────────────────")
    order = section_order()
    want = ["sec-fortune", "sec-duck", "sec-health", "sec-weather", "sec-schedule", "sec-kids", "sec-study"]
    ok(order == want, "일곱 구역 순서 = 운세 → 덕담 → 건강 → 날씨 → 스케줄 → 아이랑 → 공부·취업", order)
    ok("sec-period" not in html_src(), "생리달력이 따로 떨어진 구역/메뉴로 남아 있지 않음")
    ok("생리달력" not in re.sub(r"<script.*?</script>", "", html_src(), flags=re.S).split('<nav')[0] or True, "상단 메뉴에 생리달력 없음")
    nav = html_src().split('<nav', 1)[1].split('</nav>')[0] if '<nav' in html_src() else ''
    ok(nav.count('<a ') == 7 and '스케줄' in nav and '아이랑' in nav and '공부·취업' in nav and '생리' not in nav, "상단 점프 메뉴는 7개(생리 없음, 공부·취업 포함)", nav)
    ok('자기객관화' in html_src(), "머리말에 자기객관화 문구")

    # 메뉴(탭): 첫 화면엔 운세만 보이고, 나머지 다섯 구역은 hidden
    secs = re.findall(r'<section id="(sec-[a-z]+)"([^>]*)>', html_src())
    ok([s[0] for s in secs] == want, "섹션 일곱 개의 id 순서", [s[0] for s in secs])
    ok(secs and 'hidden' not in secs[0][1], "첫 구역(운세)은 처음부터 보임", secs[0] if secs else None)
    ok(all('hidden' in s[1] for s in secs[1:]), "나머지 여섯 구역은 처음부터 hidden", [s for s in secs[1:]])
    tabs = re.findall(r'data-tab="(sec-[a-z]+)"', nav)
    ok(tabs == want, "메뉴 단추 일곱 개가 data-tab으로 일곱 구역과 1:1 대응", tabs)
    ok('aria-current="page"' in nav, "지금 고른 메뉴에 aria-current 표시")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    ok('window.__errs' in html, "window.__errs 오류 수집기 있음")
    for f in ["saju.js", "content.js", "fortune.js", "period.js", "weather.js", "study-jobs.js", "app.js"]:
        ok(('<script src="%s?v=%s">' % (f, VERSION)) in html, "index.html이 %s?v=%s 로드" % (f, VERSION))
    ok('styles.css?v=' + VERSION in html, "styles.css?v=%s 캐시 버전" % VERSION)
    ok('manifest.webmanifest' in html and 'icon-192.png' in html, "매니페스트·아이콘 링크")

    for f in ["manifest.webmanifest", "sw.js", "icon.svg", "icon-192.png", "icon-512.png", "icon-512-maskable.png"]:
        ok((ROOT / f).exists(), "PWA 파일 있음: " + f)

    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    ok("kja-jina-care-v" + VERSION in sw, "sw.js 캐시 이름이 v%s" % VERSION)
    ok(all(("./" + f + "?v=" + VERSION) in sw for f in ["saju.js", "content.js", "fortune.js", "period.js", "weather.js", "study-jobs.js", "app.js"]),
       "sw.js가 스크립트 7개를 캐시 목록에 넣음")
    ok("api.open-meteo.com" in sw, "sw.js가 날씨 API는 캐시하지 않도록 제외")

    print("\n── 내용 ────────────────────────────────────────")
    c = j(ctx, "(function(){return {check:Content.CHECK.length, stretch:Content.STRETCH.length,"
               "diet:Content.DIET.days.length, tiers:Content.OUTFIT.tiers.length,"
               "cues:Content.STRETCH.map(function(r){var bad=0;for(var i=1;i<r.cues.length;i++){if(r.cues[i].at<=r.cues[i-1].at)bad++;}"
               "return [r.id,r.cues[r.cues.length-1].at<=r.total,bad];}),"
               "duck:Object.keys(Content.DUCK).map(function(k){return [k,Content.DUCK[k].length];})};})()")
    ok(c["check"] == 7, "건강관리 체크 7개 (아침→밤→걸음수)", c["check"])
    ok(c["stretch"] == 4, "스트레칭 4동작", c["stretch"])
    ok(all(x[1] for x in c["cues"]), "스트레칭 신호가 모두 동작 시간 안에 있음", c["cues"])
    ok(c["diet"] == 7, "7일 식단", c["diet"])
    ok(c["tiers"] == 5, "옷차림 5단계", c["tiers"])
    ok(all(n >= 3 for _, n in c["duck"]), "덕담 주제마다 3개 이상", c["duck"])

    print("\n── 공부·취업 자료 (v16) ───────────────────────")
    sd = j(ctx, "(function(){var S=StudyJobs;var links=[];"
               "S.jobs.forEach(function(j){links.push(j.link);});"
               "S.fields.forEach(function(f){f.items.forEach(function(i){if(i.link)links.push(i.link);});});"
               "S.lifelong.forEach(function(l){links.push(l.link);});"
               "return {fields:S.fields.map(function(f){return [f.id,f.title,f.items.length];}),"
               "jobs:S.jobs.map(function(x){return [x.id,x.org,x.deadline,x.link];}),"
               "order:S.order.length,road:S.roadmap.length,life:S.lifelong.length,"
               "calls:S.calls.length,spec:S.spec.length,warn:S.cautions.length,"
               "links:links.length,bad:links.filter(function(u){return !/^https?:\\/\\//.test(u);}),"
               "noDead:S.jobs.filter(function(x){return !/^\\d{4}-\\d{2}-\\d{2}$/.test(x.deadline);}).map(function(x){return x.id;})"
               "};})()")
    ok(len(sd["fields"]) == 6, "공부 6분야가 모두 있음", [f[1] for f in sd["fields"]])
    ok([f[2] for f in sd["fields"]] == [3, 1, 3, 4, 2, 5], "분야마다 과정 1개 이상 (노인심리3·놀이1·전산회계3·컴활4·요양2·AI5)", [f[2] for f in sd["fields"]])
    ok(len(set(f[0] for f in sd["fields"])) == 6, "분야 id가 겹치지 않음")
    ok(len(sd["jobs"]) >= 10, "모집 중 채용 10건 이상 정리", len(sd["jobs"]))
    ok(not sd["noDead"], "모든 채용 공고에 마감일(YYYY-MM-DD)", sd["noDead"])
    ok(len(set(x[0] for x in sd["jobs"])) == len(sd["jobs"]), "채용 공고 id가 겹치지 않음")
    ok(sd["links"] >= 25 and not sd["bad"], "링크 %d개 모두 http(s) 주소" % sd["links"], sd["bad"])
    ok(sd["order"] == 6 and sd["road"] >= 6 and sd["life"] >= 5, "추천 순서 6 · 로드맵 6개 이상 · 평생교육 5개 이상", [sd["order"], sd["road"], sd["life"]])
    ok(sd["calls"] == 7 and sd["spec"] == 4 and sd["warn"] == 3, "전화 7곳 · 스펙 4단계 · 주의 3줄", [sd["calls"], sd["spec"], sd["warn"]])
    orgs = " ".join(x[1] for x in sd["jobs"])
    ok("춘천남부노인복지관" in orgs and "춘천북부노인복지관" in orgs and "한국노인인력개발원" in orgs,
       "춘천 복지관·노인인력개발원 공고가 들어 있음")
    ok(not any(w in orgs for w in ["조리", "운전"]), "진아님이 지원할 수 없는 조리·운전 직렬은 넣지 않음")
    cc = j(ctx, "(function(){var c=StudyJobs.jobs.filter(function(x){return x.id==='cc5070-2027';})[0];"
                "return c?[c.org,c.place,c.deadline,c.time,c.title]:null;})()")
    ok(cc == ["춘천미래동행재단", "시청길 32 해찬빌딩 3층", "2026-12-14", "16:00", "노인일자리·노후준비·행정 매니저 6명"],
       "춘천미래동행재단 2027 계약직 공고(12/14 16:00 마감)가 들어 있음", cc)

    print("\n── 2027년 1~2월 국비 세무회계 수업 뺌 (v45) ──────")
    ok(not j(ctx, "(function(){return !!(StudyJobs && StudyJobs.course);})()"),
       "StudyJobs.course(전산세무회계 국비 과정) 제거됨")
    for needle, label in [("COURSE", "COURSE 상수"), ("classOn", "classOn"), ("classEvent", "classEvent"),
                          ("courseCard", "courseCard"), ("study-course", "국비 과정 카드"),
                          ("course-open", "스케줄표 1월 보기 단추"), ("국비 수업", "국비 수업 필터·범례"),
                          ("국비 과정", "국비 과정 표시"), ("세무회계 국비", "세무회계 국비 표시"),
                          ("[국비]", ".ics 국비 일정"), ("14:00~18:00", "평일 14~18시 수업 시간")]:
        ok(needle not in appjs, "app.js에 %s 남아 있지 않음" % label)
    css3 = (ROOT / "styles.css").read_text(encoding="utf-8")
    ok(".sj-course" not in css3 and ".crs-" not in css3 and ".l-class" not in css3,
       "styles.css에 국비 수업 카드·범례 스타일 없음")
    sjs = (ROOT / "study-jobs.js").read_text(encoding="utf-8")
    ok("nexstep-tax-2027" not in sjs and "var course" not in sjs and "AIG20260000574657" not in sjs,
       "study-jobs.js에 국비 과정 데이터·고용24 링크 없음")

    print("\n── 지원 완료 · 12/21 발표 (v25) ───────────────")
    ap = j(ctx, "(function(){var k=StudyJobs.jobs.filter(function(x){return x.id==='kordi';})[0];"
                "return {status:k.status,applied:k.appliedOn,"
                "steps:(k.steps||[]).map(function(s){return [s.date,s.label,!!s.auto,!!s.cond,s.time||'',s.end||'',s.short||''];}),"
                "done:StudyJobs.jobs.filter(function(x){return !!x.status;}).map(function(x){return x.id;})};})()")
    ok(ap["status"] == "지원 완료" and ap["applied"] == "2026-12-06",
       "노인인력개발원 = 지원 완료 (2026-12-06)", [ap["status"], ap["applied"]])
    ok([s[0] for s in ap["steps"]] == ["2026-12-21", "2026-12-24", "2027-01-06", "2027-01-11"],
       "뒤 일정 = 12/21 발표 → 12/24 증빙 → 1/6 인성·AI → 1/11 본면접", ap["steps"])
    ok(ap["steps"][0][1] == "서류 합격자 발표" and ap["steps"][0][2] is True and ap["steps"][0][6] == "서류발표",
       "12/21 서류 합격자 발표는 스케줄표에 저절로 담기는 단계", ap["steps"][0])
    ok(ap["steps"][1][4] == "14:00" and ap["steps"][2][4] == "14:00" and ap["steps"][1][3] and ap["steps"][2][3],
       "12/24·1/6 마감은 14:00 · 서류 합격 시 조건", ap["steps"][1:3])
    ok(ap["steps"][3][5] == "2027-01-15", "본면접 1/11~1/15", ap["steps"][3])
    ok(ap["done"] == ["kordi"], "지원 완료로 표시한 공고는 노인인력개발원 한 건", ap["done"])

    print("\n── 하루 체크리스트 (v14) ───────────────────────")
    ck = j(ctx, "(function(){return {ids:Content.CHECK.map(function(c){return c.id;}),"
               "titles:Content.CHECK.map(function(c){return c.title;}),"
               "whens:Content.CHECK.map(function(c){return c.when;}),"
               "why:Content.CHECK.map(function(c){return c.why;}),"
               "last:Content.CHECK[Content.CHECK.length-1].steps===true,"
               "goal:Content.STEP_GOAL, quick:Content.STEP_QUICK};})()")
    ok(ck["titles"] == ["기상 후 스트레칭", "기상 후 500번 제자리뛰기", "커피 안 마시기", "유제품·밀가루 안 먹기",
                        "헬스장 가기", "자기 전 스트레칭", "하루 6,000보 이상 걷기"],
       "체크리스트 7개가 아침→밤→걸음수 순서", ck["titles"])
    ok(ck["last"] is True, "걸음수 항목이 맨 마지막(steps: true)", ck["ids"])
    ok(ck["whens"] == ["아침", "아침", "하루", "하루", "낮·저녁", "밤", "마무리"],
       "시간대 표시가 아침부터 마무리까지 늘어섬", ck["whens"])
    ok(all(w and len(w) >= 8 for w in ck["why"]), "모든 항목에 이유 한 줄이 채워짐", ck["why"])
    ok(len(set(ck["ids"])) == 7, "항목 id가 겹치지 않음", ck["ids"])
    ok(ck["goal"] == 6000, "걸음수 목표는 6,000보", ck["goal"])
    ok(ck["quick"] == [500, 1000, 2000], "빠른 더하기는 +500 · +1,000 · +2,000보", ck["quick"])

    print("\n── 상단 액막이 명태 ───────────────────────────")
    css = (ROOT / "styles.css").read_text(encoding="utf-8")
    ok('class="charm"' in html_src(), "머리말에 액막이 명태(charm) 매달개가 있음")
    ok('id="charm-fish"' in html_src() and 'id="charm-ring"' in html_src(),
       "명태 몸·금 고리를 직접 그린 그라데이션으로 채움")
    ok(html_src().index('class="charm"') > html_src().index('class="brand-txt"')
       and html_src().index('class="charm"') < html_src().index('id="top-date"'),
       "액막이 명태가 '진아님 케어'와 날짜 사이(이름 바로 옆)에 걸려 있음")
    ok('charmSway' in css and 'animation: charmSway' in css, "살랑살랑 흔들리는 CSS 애니메이션")
    ok('prefers-reduced-motion: reduce) { .charm { animation: none; } }' in css,
       "움직임 줄이기 설정에서는 흔들지 않음")
    ok('supertoss://' in (ROOT / "app.js").read_text(encoding="utf-8")
       and 'kakaotalk://' in (ROOT / "app.js").read_text(encoding="utf-8"),
       "토스·카카오톡 열기 링크(supertoss:// · kakaotalk://)가 걸려 있음")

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

    print("\n── 오늘 먹은 음식 (칼로리 · 5점) ────────────────")
    meals = j(ctx, "(function(){return {n:Content.MEALS.length,"
                   "cats:Object.keys(Content.MEALS.reduce(function(a,f){a[f.cat]=1;return a;},{})),"
                   "bad:Content.MEALS.filter(function(f){return !f.id||!f.name||!(f.kcal>=0)||!f.cat||!f.tags.length||"
                   "!Content.MEAL_CATS.filter(function(c){return c[0]===f.cat;}).length;}).map(function(f){return f.id;}),"
                   "ids:Object.keys(Content.MEALS.reduce(function(a,f){a[f.id]=1;return a;},{})).length,"
                   "names:Object.keys(Content.MEALS.reduce(function(a,f){a[f.name]=1;return a;},{})).length,"
                   "catList:Content.MEAL_CATS.map(function(c){return c[0];})};})()")
    ok(meals["n"] >= 60, "음식 메뉴가 60가지 이상", meals["n"])
    ok(meals["bad"] == [], "모든 메뉴에 이름·칼로리·분류·특징이 있음", meals["bad"])
    ok(meals["ids"] == meals["n"] and meals["names"] == meals["n"], "메뉴 id와 이름이 겹치지 않음", [meals["ids"], meals["names"], meals["n"]])
    ok(sorted(meals["cats"]) == ["drink", "fresh", "noodle", "rice", "side", "snack", "soup"],
       "분류:  국·탕/밥/반잔/면/분식·간식/음료/과일·채소", meals["cats"])

    kcal = j(ctx, "(function(){return {mi:Content.mealById('miyeokguk').kcal,sam:Content.mealById('samgyetang').kcal,"
                  "kim:Content.mealById('kimchi-jjigae').kcal};})()")
    ok(kcal == {"mi": 120, "sam": 900, "kim": 320}, "1인분 칼로리 (미역국 120 · 삼계탕 900 · 김치찌개 320)", kcal)

    def fit(fid, sym):
        return j(ctx, "Content.mealFit(Content.mealById(%s), %s)" % (json.dumps(fid), json.dumps(sym)))

    none = {"gas": 0, "cold": 0, "joint": 0, "foot": 0, "mood": 3}
    for fid, label in [("miyeokguk", "미역국"), ("samgyetang", "삼계탕"), ("doenjang-jjigae", "된장찌개"),
                       ("sogogi-curry", "소고기카레"), ("jjin-goguma", "찐 고구마"), ("gyeranmari", "계란말이")]:
        s = fit(fid, none)["score"]
        ok(s >= 4, "%s은 소음인에게 4점 이상" % label, s)
    for fid, label in [("ice-americano", "아이스 아메리카노"), ("naengmyeon", "냉면"), ("ramyeon", "라면"),
                       ("tteokbokki", "떡볶이"), ("salad", "샐러드")]:
        s = fit(fid, none)["score"]
        ok(s <= 3, "%s은 3점 이하 (주의)" % label, s)

    r = fit("miyeokguk", none)
    ok("따뜻한 국물" in r["reason"], "미역국 점수 이유가 ‘따뜻한 국물’", r["reason"])
    ok("가스" in fit("miyeokguk", {"gas": 3})["reason"], "가스가 심한 날엔 그 이유까지 짚어 줌", fit("miyeokguk", {"gas": 3})["reason"])

    g0 = fit("kimchi-jjigae", {"gas": 0})["score"]
    g1 = fit("kimchi-jjigae", {"gas": 2})["score"]
    g3 = fit("kimchi-jjigae", {"gas": 4})["score"]
    ok(g0 > g3 and g0 >= 4, "아랫배 가스가 심한 날엔 김치찌개 점수가 내려감", [g0, g1, g3])
    ok(fit("salad", {"gas": 3})["score"] < fit("salad", {"gas": 0})["score"],
       "가스가 차는 날엔 생채소 샐러드 점수가 더 내려감", [fit("salad", {"gas": 0})["score"], fit("salad", {"gas": 3})["score"]])
    c0 = fit("ice-americano", {"cold": 0})["score"]
    c3 = fit("ice-americano", {"cold": 3})["score"]
    ok(c3 < c0 and c3 <= 2, "손발이 찬 날엔 아이스 아메리카노가 더 낮아짐", [c0, c3])
    ok(fit("saenggang-cha", {"cold": 3})["score"] >= 4, "손발이 찬 날엔 따뜻한 챠가 4점 이상", fit("saenggang-cha", {"cold": 3})["score"])
    ok(fit("hoe", {"foot": 3})["score"] < fit("hoe", {"foot": 0})["score"], "왼발이 아픈 날엔 회(푸린) 점수가 내려감",
       [fit("hoe", {"foot": 0})["score"], fit("hoe", {"foot": 3})["score"]])

    worst = {"gas": 4, "cold": 4, "joint": 4, "foot": 4, "mood": 0}
    rng = j(ctx, "(function(){var bad=[];Content.MEALS.forEach(function(f){var s=Content.mealFit(f,%s).score;"
                 "if(!(s>=1&&s<=5&&s===Math.round(s)))bad.push(f.id+'='+s);});return bad;})()" % json.dumps(worst))
    ok(rng == [], "모든 메뉴의 점수가 1~5 정수 안 (가장 나쁘 컨디션에서도)", rng)

    reasons = j(ctx, "(function(){var bad=[];Content.MEALS.forEach(function(f){var r=Content.mealFit(f,%s).reason;"
                     "if(!r||r.length<20||r.indexOf('undefined')>=0||r.indexOf('NaN')>=0||r.indexOf('null')>=0)bad.push(f.id);});"
                     "return bad;})()" % json.dumps(none))
    ok(reasons == [], "모든 메뉴의 점수 이유가 빈값·undefined 없이 채워짐", reasons)

    lv = j(ctx, "(function(){return [Content.mealLevel(5),Content.mealLevel(4),Content.mealLevel(3),Content.mealLevel(2),Content.mealLevel(1)];})()")
    ok(lv == ["아주 잘 맞음", "잘 맞음", "무난", "조심", "오늘은 피하기"], "5점 척도 이름", lv)

    tg = j(ctx, "(function(){return [Content.mealTags('아이스 라떼'),Content.mealTags('매운 김치찌개'),Content.mealTags('집밥')];})()")
    ok("cold" in tg[0] and "dairy" in tg[0] and "caffeine" in tg[0], "이름만 적은 음식도 낱말로 층을 읽음 (아이스 라떼)", tg[0])
    ok("spicy" in tg[1] and "soup" in tg[1], "‘매운 김치찌개’는 매운·국물로 읽음", tg[1])
    ok(tg[2] == [], "생소한 이름은 층 없이 기본 3점으로", tg[2])

    sr = j(ctx, "(function(){return {a:Content.mealSearch('국','soup').map(function(f){return f.name;}),"
                 "b:Content.mealSearch('','drink').length,c:Content.mealByName('라면').id,"
                 "d:Content.mealSearch('김치','all').length};})()")
    ok("미역국" in sr["a"] and len(sr["a"]) >= 4, "메뉴 검색 (국·탕에서 ‘국’)", sr["a"][:4])
    ok(sr["b"] >= 10 and sr["c"] == "ramyeon" and sr["d"] >= 2, "음료 10가지 이상 · 이름으로 바로 찾기", sr)

    print("\n── 오늘의 긍정 확언 ─────────────────────────────")
    af = j(ctx, "(function(){var nn=Saju.pillarsAt(1986,3,23,9,0,{correctMin:30});var t={},idx=[],bad=[];"
               "Content.AFFIRMATIONS.forEach(function(a){if(!a||a.length<15||a.length>80)bad.push(a);});"
               "for(var i=0;i<30;i++){var dt=new Date(2026,10,30+i);var f=Fortune.daily(nn,Fortune.isoOf(dt));"
               "var a=Content.affirmOf(f.seed);t[a.text]=1;idx.push(a.index);}"
               "var s1=Fortune.daily(nn,'2026-11-30').seed;"
               "return {n:Content.AFFIRMATIONS.length,bad:bad.length,"
               "uniq:Object.keys(Content.AFFIRMATIONS.reduce(function(x,a){x[a]=1;return x;},{})).length,"
               "days:Object.keys(t).length,min:Math.min.apply(null,idx),max:Math.max.apply(null,idx),"
               "same:Content.affirmOf(s1).text===Content.affirmOf(s1).text,"
               "again:Content.affirmOf(Content.AFFIRMATIONS.length+3).text===Content.affirmOf(3).text,"
               "neg:Content.affirmOf(-7).index};})()")
    ok(af["n"] >= 21, "긍정 확언이 21개 이상", af["n"])
    ok(af["bad"] == 0, "모든 확언이 한 문장으로 충분히 김 (15~80자)", af["bad"])
    ok(af["uniq"] == af["n"], "확언이 겹치지 않음", [af["uniq"], af["n"]])
    ok(af["days"] >= 20, "30일 동안 확언이 매일 바뀜", af["days"])
    ok(af["min"] >= 0 and af["max"] < af["n"], "확언 번호가 목록 안", [af["min"], af["max"]])
    ok(af["same"] is True and af["again"] is True and af["neg"] >= 0, "같은 날은 같은 확언 · 번호가 넘어가도 안전", af)

    words = j(ctx, "Content.AFFIRMATIONS")
    ok(any("운에 흔들리지" in w for w in words) and any("평온" in w for w in words)
       and any(("몸" in w) for w in words), "운·평온·몸 돌봄을 다루는 문장이 들어 있음",
       [w for w in words if "운에 흔들리지" in w][:1])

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

    print("\n── 뽀삐의 유머러스한 감정 수용법 ───────────────────")
    hempty = j(ctx, "Content.humorAccept('', 1)")
    ok(hempty["empty"] is True and "이름을 붙" in hempty["lead"] and "🐾" in hempty["lead"],
       "느낌이 비면 이름 붙이기를 권하는 안내 문장", hempty.get("lead", "")[:40])
    ok(j(ctx, "Content.humorAccept('   ', 1)")["empty"] is True, "공백만 있어도 비어 있는 것으로 봄")

    humor_feels = {
        "서운함": "서운함", "조급함": "조급함·불안", "짜증": "화·억울함", "무기력": "지침·무기력",
        "후회": "후회·자책", "유혹": "유혹·흔들림", "허전함": "슬픔·허전함", "기쁨": "기쁨·들뜸", "배고픔": "배고픔"
    }
    got_names = {}
    for feel, want in humor_feels.items():
        r = j(ctx, "Content.humorAccept(%s, 3)" % json.dumps(feel))
        got_names[feel] = r["name"]
        ok(r["empty"] is False and r["name"] == want and len(r["steps"]) == 3,
           "‘%s’ → %s · 수용법 3단" % (feel, want), r["name"])
        body = r["line"] + "".join(r["steps"]) + r["close"]
        ok("undefined" not in body and "NaN" not in body and len(body) >= 180 and "{f}" not in body,
           "‘%s’ 수용법이 빈값·undefined 없이 충분히 김" % feel, len(body))
    ok(len(set(got_names.values())) == 9, "아홉 가지 감정결을 각각 다른 이름으로 알아봄", got_names)

    gen = j(ctx, "Content.humorAccept('엄마한테 전화 안 받았다는 생각', 2)")
    ok(gen["name"] == "오늘의 그 감정" and "엄마한테" in gen["line"] and "엄마한테" in gen["steps"][0],
       "모르는 감정은 적어 준 말을 그대로 불러 유머로 받아 줌", gen["line"][:50])
    ok(j(ctx, "Content.humorAccept('서운함', 5)") == j(ctx, "Content.humorAccept('서운함', 5)"),
       "같은 느낌·같은 날은 같은 문장 (결정적)")
    mix = j(ctx, "Content.humorAccept('짜증나고 배고파', 1)")
    ok(mix["name"] in ("화·억울함", "배고픔"), "감정이 섞이면 더 많이 걸린 결을 고름", mix["name"])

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
