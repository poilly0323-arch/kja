/* fortune.js — 날짜로 계산하는 오늘·이번 주·이번 달 운세 (DOM 없이 동작) */
(function (G) {
  'use strict';

  var S = G.Saju, C = G.Content;

  function parseISO(s) {
    var p = String(s).split('-');
    return { y: +p[0], m: +p[1], d: +p[2] };
  }
  function isoOf(dt) {
    return dt.getFullYear() + '-' + S.pad2(dt.getMonth() + 1) + '-' + S.pad2(dt.getDate());
  }
  function pick(arr, seed, off) {
    var i = ((seed + (off || 0)) % arr.length + arr.length) % arr.length;
    return arr[i];
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* 그날의 일진과 내 일주(丙寅)의 관계로 시간대 점수 */
  function bestHours(natalBranch, todayBranch) {
    var rows = [];
    for (var h = 0; h < 12; h++) {
      var br = S.BRANCH[h];
      var sc = S.relationScore(S.branchRelation(natalBranch, br)) +
        0.8 * S.relationScore(S.branchRelation(todayBranch, br));
      rows.push({ h: h, score: sc, info: S.hourName(h) });
    }
    var sorted = rows.slice().sort(function (a, b) { return b.score - a.score; });
    var good = [sorted[0]];
    for (var i = 1; i < sorted.length && good.length < 2; i++) {
      if (Math.abs(sorted[i].h - good[0].h) !== 1) good.push(sorted[i]);
    }
    var worst = sorted[sorted.length - 1];
    return { good: good, worst: worst, all: rows };
  }

  function daily(natal, isoStr) {
    var p = parseISO(isoStr);
    var jd = S.jdn(p.y, p.m, p.d);
    var dayP = S.dayPillar(p.y, p.m, p.d);
    var tg = S.tenGod(natal.day.stemIdx, dayP.stemIdx);
    var group = S.tenGodGroup(tg);
    var rel = S.branchRelation(natal.day.branch, dayP.branch);
    var relInfo = C.REL[rel] || C.REL['무관'];
    var t = C.TG[tg];
    var score = clamp(t.score + S.relationScore(rel) * 0.7, 1, 5);
    var hrs = bestHours(natal.day.branch, dayP.branch);

    var mainCat = ['recognition', 'mood', 'temptation'][jd % 3];
    var main = pick(C.DUCK[mainCat], jd, 1);
    var ground = pick(C.DUCK.ground, jd, 3);

    return {
      iso: isoStr, dayPillar: dayP, tenGod: tg, group: group,
      rel: rel, relInfo: relInfo, score: Math.round(score * 2) / 2,
      theme: t, hours: hrs,
      goodHours: hrs.good.map(function (g) { return { text: g.info.name + ' (' + g.info.range + ')', score: g.score }; }),
      careHour: { text: hrs.worst.info.name + ' (' + hrs.worst.info.range + ')', score: hrs.worst.score },
      duck: { category: mainCat, card: main, ground: ground, hint: C.GROUP_HINT[group] },
      shorts: {
        mood: pick(C.SHORT.mood, jd, 1),
        recognition: pick(C.SHORT.recognition, jd, 2),
        temptation: pick(C.SHORT.temptation, jd, 0)
      },
      seed: jd
    };
  }

  function weekStart(isoStr) {
    var p = parseISO(isoStr);
    var dt = new Date(p.y, p.m - 1, p.d);
    var shift = (dt.getDay() + 6) % 7; /* 월요일 시작 */
    return new Date(p.y, p.m - 1, p.d - shift);
  }

  function weekly(natal, isoStr) {
    var start = weekStart(isoStr);
    var days = [], total = 0, groups = { '비겁': 0, '식상': 0, '재성': 0, '관성': 0, '인성': 0 };
    for (var i = 0; i < 7; i++) {
      var dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var dIso = isoOf(dt);
      var d = daily(natal, dIso);
      d.label = ['월', '화', '수', '목', '금', '토', '일'][i];
      days.push(d);
      total += d.score;
      groups[d.group] += 1;
    }
    var topGroup = '인성', best = -1;
    for (var g in groups) { if (groups[g] > best) { best = groups[g]; topGroup = g; } }
    var th = C.WEEK[topGroup];
    var seed = days[0].seed;
    var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
    return {
      start: isoOf(start), end: isoOf(end),
      days: days, avg: Math.round((total / 7) * 10) / 10, group: topGroup,
      title: th.title, body: th.body,
      lines: [
        { label: '일', text: pick(C.WEEK_LINES['일'], seed, 1) },
        { label: '사람', text: pick(C.WEEK_LINES['사람'], seed, 2) },
        { label: '몸', text: pick(C.WEEK_LINES['몸'], seed, 3) }
      ],
      rangeText: (start.getMonth() + 1) + '/' + start.getDate() + ' ~ ' + (end.getMonth() + 1) + '/' + end.getDate()
    };
  }

  function monthly(natal, isoStr) {
    var p = parseISO(isoStr);
    var ps = S.pillarsAt(p.y, p.m, p.d, 12, 0);
    var mp = ps.month;
    var tg = S.tenGod(natal.day.stemIdx, mp.stemIdx);
    var group = S.tenGodGroup(tg);
    var rel = S.branchRelation(natal.day.branch, mp.branch);
    var th = C.MONTH[group];
    var relInfo = C.REL[rel] || C.REL['무관'];
    return {
      pillar: mp, pillarText: mp.text, pillarKr: mp.stemKr + mp.branchKr + '월',
      term: ps.term, tenGod: tg, group: group, rel: rel,
      title: th.title, body: th.body, task: th.task, bodyCare: th.body2,
      relationLine: relInfo.line,
      monthLabel: (p.m) + '월'
    };
  }

  G.Fortune = {
    daily: daily, weekly: weekly, monthly: monthly,
    parseISO: parseISO, isoOf: isoOf, weekStart: weekStart
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
