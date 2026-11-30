/* period.js — 생리 주기 계산 (DOM 없이 동작)
   jinah의 기록 6건을 기본값으로 두고, 주기 통계·다음 생리·가임기·PMS를 계산합니다. */
(function (G) {
  'use strict';

  var DEFAULTS = [
    { start: '2026-05-26', end: '2026-06-02' },
    { start: '2026-07-20', end: '2026-07-26' },
    { start: '2026-08-14', end: '2026-08-21' },
    { start: '2026-09-09', end: '2026-09-16' },
    { start: '2026-10-06', end: '2026-10-13' },
    { start: '2026-11-07', end: '2026-11-14' }
  ];

  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function parseISO(s) {
    var p = String(s).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function iso(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function addDays(s, n) {
    var d = parseISO(s);
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
  }
  function diffDays(a, b) {
    var A = parseISO(a), B = parseISO(b);
    return Math.round((Date.UTC(B.getFullYear(), B.getMonth(), B.getDate()) -
      Date.UTC(A.getFullYear(), A.getMonth(), A.getDate())) / 86400000);
  }
  function between(isoStr, a, b) { return diffDays(a, isoStr) >= 0 && diffDays(isoStr, b) >= 0; }
  function mean(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function median(a) {
    if (!a.length) return 0;
    var b = a.slice().sort(function (x, y) { return x - y; }), m = Math.floor(b.length / 2);
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  }

  function normalize(records) {
    var out = [];
    (records || []).forEach(function (r) {
      if (!r || !r.start) return;
      var s = String(r.start).slice(0, 10);
      var e = String(r.end || r.start).slice(0, 10);
      if (diffDays(s, e) < 0) { var t = s; s = e; e = t; }
      out.push({ start: s, end: e });
    });
    out.sort(function (a, b) { return a.start < b.start ? -1 : (a.start > b.start ? 1 : 0); });
    return out;
  }

  /* 기록 → 주기 통계 + 다음 생리/가임기 */
  function analyze(records, todayISO) {
    var list = normalize(records);
    var today = todayISO || iso(new Date());
    var res = {
      records: list, today: today, count: list.length,
      cycles: [], periodLens: [], regularCycles: [], outliers: [],
      avgCycle: 28, medianCycle: 28, minCycle: 25, maxCycle: 32,
      avgPeriod: 5, lastStart: null, lastEnd: null,
      nextStart: null, nextEnd: null, rangeStart: null, rangeEnd: null,
      cycleDay: 0, dDay: 0, status: 'empty'
    };
    if (!list.length) return res;

    var i;
    for (i = 0; i < list.length; i++) {
      res.periodLens.push(diffDays(list[i].start, list[i].end) + 1);
      if (i > 0) res.cycles.push(diffDays(list[i - 1].start, list[i].start));
    }
    res.cycles.forEach(function (c) {
      if (c >= 21 && c <= 45) res.regularCycles.push(c); else res.outliers.push(c);
    });
    var base = res.regularCycles.length ? res.regularCycles : res.cycles.slice(-4);
    res.avgCycle = Math.round(mean(base) * 10) / 10;
    res.medianCycle = median(base);
    res.minCycle = base.length ? Math.min.apply(null, base) : res.avgCycle;
    res.maxCycle = base.length ? Math.max.apply(null, base) : res.avgCycle;
    res.avgPeriod = Math.round(mean(res.periodLens.slice(-6)));

    res.lastStart = list[list.length - 1].start;
    res.lastEnd = list[list.length - 1].end;

    var step = Math.round(res.avgCycle);
    res.nextStart = addDays(res.lastStart, step);
    res.nextEnd = addDays(res.nextStart, res.avgPeriod - 1);
    res.rangeStart = addDays(res.lastStart, Math.round(res.minCycle));
    res.rangeEnd = addDays(res.lastStart, Math.round(res.maxCycle));

    /* 다음 생리 다음의 생리 → 그 14일 전이 배란 예정일 */
    var afterNext = addDays(res.nextStart, step);
    res.ovulation = addDays(afterNext, -14);
    res.fertileStart = addDays(res.ovulation, -5);
    res.fertileEnd = addDays(res.ovulation, 2);

    /* 이번 주기 기준 배란/가임기 (이미 지났는지 보여주기 위해) */
    res.curOvulation = addDays(res.nextStart, -14);
    res.curFertileStart = addDays(res.curOvulation, -5);
    res.curFertileEnd = addDays(res.curOvulation, 2);

    res.cycleDay = diffDays(res.lastStart, today) + 1;
    res.dDay = diffDays(today, res.nextStart);
    res.pmsStart = addDays(res.nextStart, -7);

    /* 오늘 상태 */
    var inPeriod = false;
    for (i = 0; i < list.length; i++) {
      if (between(today, list[i].start, list[i].end)) { inPeriod = true; res.periodOf = list[i]; }
    }
    if (inPeriod) res.status = 'period';
    else if (between(today, res.curFertileStart, res.curFertileEnd)) res.status = 'fertile';
    else if (today === res.curOvulation) res.status = 'ovulation';
    else if (res.dDay < 0) res.status = 'late';
    else if (diffDays(res.pmsStart, today) >= 0) res.status = 'pms';
    else if (diffDays(today, res.curOvulation) > 0) res.status = 'follicular';
    else res.status = 'luteal';

    res.statusText = {
      period: '생리 중', fertile: '가임기', ovulation: '배란 예정일',
      pms: 'PMS 기간', follicular: '생리 후 회복기', luteal: '황체기', late: '예정일 지남', empty: '기록 없음'
    }[res.status];
    return res;
  }

  /* 달력 격자 — 일요일 시작, 6주 */
  function monthGrid(year, month, rep) {
    var first = new Date(year, month - 1, 1);
    var startPad = first.getDay();
    var daysInMonth = new Date(year, month, 0).getDate();
    var cells = [];
    var i, dIso;
    for (i = 0; i < startPad; i++) cells.push(null);
    for (i = 1; i <= daysInMonth; i++) {
      dIso = year + '-' + pad2(month) + '-' + pad2(i);
      cells.push({ day: i, iso: dIso, tags: tagsFor(dIso, rep) });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    while (cells.length < 42) cells.push(null);
    var weeks = [];
    for (i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
    return weeks;
  }

  function tagsFor(dIso, rep) {
    var tags = [];
    if (!rep || !rep.records.length) return tags;
    var i;
    for (i = 0; i < rep.records.length; i++) {
      if (between(dIso, rep.records[i].start, rep.records[i].end)) tags.push('period');
    }
    if (rep.nextStart && between(dIso, rep.nextStart, rep.nextEnd)) tags.push('predicted');
    if (dIso === rep.ovulation) tags.push('ovulation');
    else if (rep.fertileStart && between(dIso, rep.fertileStart, rep.fertileEnd)) tags.push('fertile');
    if (rep.pmsStart && dIso === rep.pmsStart) tags.push('pms');
    if (dIso === rep.today) tags.push('today');
    return tags;
  }

  /* 화면에 쓸 날짜 표기: 12월 5일 (토) */
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function pretty(s, withYear) {
    var d = parseISO(s);
    return (withYear ? d.getFullYear() + '년 ' : '') + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WD[d.getDay()] + ')';
  }
  function short(s) { var d = parseISO(s); return (d.getMonth() + 1) + '/' + d.getDate(); }

  G.Period = {
    DEFAULTS: DEFAULTS, analyze: analyze, monthGrid: monthGrid, tagsFor: tagsFor,
    addDays: addDays, diffDays: diffDays, iso: iso, parseISO: parseISO,
    pretty: pretty, short: short, normalize: normalize, WD: WD
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
