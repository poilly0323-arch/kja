/* saju.js — 간지·사주 계산 (DOM 없이 동작)
   - 태양 황경으로 24절기를 계산해 월주를 정합니다.
   - 일진은 율리우스일 기반 60갑자 순환으로 계산합니다.
   - verify.py가 quickjs로 이 파일만 불러 사주를 대조합니다. */
(function (G) {
  'use strict';

  var STEM = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var BRANCH = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var STEM_KR = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var BRANCH_KR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var ELEM = ['목', '화', '토', '금', '수'];
  var ELEM_HANJA = ['木', '火', '土', '金', '水'];
  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];        /* 목 목 화 화 토 토 금 금 수 수 */
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4]; /* 자 축 인 묘 진 사 오 미 신 유 술 해 */
  var ZODIAC = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];

  /* 지장간 — 여기, 중기, 정기 순서 */
  var HIDDEN = {
    '子': ['壬', '癸'], '丑': ['癸', '辛', '己'], '寅': ['戊', '丙', '甲'], '卯': ['甲', '乙'],
    '辰': ['乙', '癸', '戊'], '巳': ['戊', '庚', '丙'], '午': ['丙', '己', '丁'], '未': ['丁', '乙', '己'],
    '申': ['戊', '壬', '庚'], '酉': ['庚', '辛'], '戌': ['辛', '丁', '戊'], '亥': ['戊', '甲', '壬']
  };

  /* 24절기 중 節(달을 가르는 절기) 12개 — 입춘부터 寅月 */
  var TERM_LON = [315, 345, 15, 45, 75, 105, 135, 165, 195, 225, 255, 285];
  var TERM_NAME = ['입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설', '소한'];
  var TERM_OFFSET = [34, 64, 94, 125, 156, 187, 219, 250, 280, 310, 340, 4]; /* 1월 1일 = 0 기준 대략값 */

  function mod(a, b) { return ((a % b) + b) % b; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  /* 그레고리력 → 율리우스일(정오 기준) */
  function jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) -
      Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }

  /* 태양 겉보기 황경(도) — Meeus 저정밀식, 오차 약 0.01도 */
  function sunLon(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * Math.PI / 180;
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
      (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
    var om = (125.04 - 1934.136 * T) * Math.PI / 180;
    var lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om);
    return mod(lam, 360);
  }

  function lonDiff(jd, lon) {
    var d = mod(sunLon(jd) - lon, 360);
    return d > 180 ? d - 360 : d;
  }

  /* 지정한 해의 k번째 절기 시각(율리우스일, UT 기준) */
  function termJD(year, k) {
    var lo = jdn(year, 1, 1) + TERM_OFFSET[k] - 6;
    var hi = lo + 12;
    for (var i = 0; i < 48; i++) {
      var mid = (lo + hi) / 2;
      if (lonDiff(mid, TERM_LON[k]) < 0) { lo = mid; } else { hi = mid; }
    }
    return (lo + hi) / 2;
  }

  /* 한국 표준시(KST, UTC+9) 기준 날짜·시각 → 율리우스일 */
  function momentJD(y, m, d, h, mi) {
    return jdn(y, m, d) - 0.5 + ((h || 0) + (mi || 0) / 60 - 9) / 24;
  }

  /* 오늘의 일진(60갑자 인덱스) — 1949-10-01 甲子日 기준 */
  function dayIndex(y, m, d) { return mod(jdn(y, m, d) + 49, 60); }

  function pillarsAt(y, m, d, h, mi, opts) {
    h = (h == null ? 12 : h); mi = mi || 0;
    var correct = (opts && opts.correctMin) || 0;   /* 진태양시 보정(분) */
    var jdM = momentJD(y, m, d, h + mi / 60 - correct / 60, 0);

    /* 월주: 가장 최근에 지난 節 */
    var best = null;
    for (var yy = y - 1; yy <= y + 1; yy++) {
      for (var k = 0; k < 12; k++) {
        var t = termJD(yy, k);
        if (t <= jdM && (!best || t > best.t)) { best = { t: t, k: k, yy: yy }; }
      }
    }
    var monthBranchIdx = mod(2 + best.k, 12);
    var sajuYear = (best.k === 11) ? best.yy - 1 : best.yy;
    var yIdx = mod(sajuYear - 1984, 60);
    var monthStemIdx = mod((yIdx % 10) * 2 + 2 + best.k, 10);

    /* 일주 */
    var dIdx = dayIndex(y, m, d);

    /* 시주: 子時 천간 = (일간 % 5) * 2, 09:00~10:59 = 巳時 */
    var hAdj = h + mi / 60 - correct / 60;
    if (hAdj < 0) hAdj += 24;
    var hourBranchIdx = Math.floor(mod(hAdj + 1, 24) / 2);
    var hourStemIdx = mod((dIdx % 10 % 5) * 2 + hourBranchIdx, 10);

    return {
      year: pair(yIdx % 10, yIdx % 12),
      month: pair(monthStemIdx, monthBranchIdx),
      day: pair(dIdx % 10, dIdx % 12),
      hour: pair(hourStemIdx, hourBranchIdx),
      term: { name: TERM_NAME[best.k], year: best.yy, jd: best.t },
      corrected: correct
    };
  }

  function pair(s, b) {
    return {
      stem: STEM[s], branch: BRANCH[b],
      stemIdx: s, branchIdx: b,
      stemKr: STEM_KR[s], branchKr: BRANCH_KR[b],
      stemElem: STEM_ELEM[s], branchElem: BRANCH_ELEM[b],
      text: STEM[s] + BRANCH[b],
      han: STEM[s] + BRANCH[b],
      hidden: (HIDDEN[BRANCH[b]] || [])
    };
  }

  /* 십신 — 일간(d) 기준 다른 천간(o) */
  var GEN = [1, 2, 3, 4, 0];  /* 목생화 화생토 토생금 금생수 수생목 */
  var CTRL = [2, 3, 4, 0, 1]; /* 목극토 화극금 토극수 금극목 수극화 */
  function tenGod(d, o) {
    var de = STEM_ELEM[d], oe = STEM_ELEM[o];
    var same = (d % 2) === (o % 2);
    if (de === oe) return same ? '비견' : '겁재';
    if (GEN[de] === oe) return same ? '식신' : '상관';
    if (GEN[oe] === de) return same ? '편인' : '정인';
    if (CTRL[de] === oe) return same ? '편재' : '정재';
    return same ? '편관' : '정관';
  }
  function tenGodGroup(name) {
    if (name === '비견' || name === '겁재') return '비겁';
    if (name === '식신' || name === '상관') return '식상';
    if (name === '편재' || name === '정재') return '재성';
    if (name === '편관' || name === '정관') return '관성';
    return '인성';
  }

  /* 지지 관계 */
  var YUKHAP = [['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未']];
  var CHUNG = [['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥']];
  var HYEONG = [['寅', '巳'], ['巳', '申'], ['申', '寅'], ['丑', '戌'], ['戌', '未'], ['未', '丑'], ['子', '卯'], ['卯', '子']];
  var PA = [['子', '酉'], ['丑', '辰'], ['寅', '亥'], ['卯', '午'], ['巳', '申'], ['未', '戌']];
  var HAE = [['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌']];
  var SAMHAP = [
    ['寅', '午', '戌'], ['申', '子', '辰'], ['亥', '卯', '未'], ['巳', '酉', '丑']
  ];

  function hasPair(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i][0] === a && list[i][1] === b) || (list[i][0] === b && list[i][1] === a)) return true;
    }
    return false;
  }
  function inTriple(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].indexOf(a) >= 0 && list[i].indexOf(b) >= 0) return true;
    }
    return false;
  }
  function branchRelation(a, b) {
    if (a === b) return 'same';
    if (hasPair(YUKHAP, a, b)) return '육합';
    if (inTriple(SAMHAP, a, b)) return '삼합';
    if (hasPair(CHUNG, a, b)) return '충';
    if (hasPair(HYEONG, a, b)) return '형';
    if (hasPair(HAE, a, b)) return '해';
    if (hasPair(PA, a, b)) return '파';
    return '무관';
  }
  function relationScore(rel) {
    if (rel === '육합') return 2;
    if (rel === '삼합') return 1.5;
    if (rel === 'same') return 0.8;
    if (rel === '파') return -0.4;
    if (rel === '해') return -0.6;
    if (rel === '형') return -1.1;
    if (rel === '충') return -2;
    return 0;
  }

  /* 오행 분포 — 천간 4자 + 지지 정기(마지막 지장간) */
  function elements(ps) {
    var c = [0, 0, 0, 0, 0];
    var list = [ps.year, ps.month, ps.day, ps.hour];
    for (var i = 0; i < list.length; i++) {
      c[STEM_ELEM[list[i].stemIdx]] += 1;
      var hid = list[i].hidden;
      if (hid.length) c[STEM_ELEM[STEM.indexOf(hid[hid.length - 1])]] += 1;
    }
    return c;
  }

  /* 일진·시진을 화면에 쓰는 이름으로 */
  function dayPillar(y, m, d) {
    var idx = dayIndex(y, m, d);
    return pair(idx % 10, idx % 12);
  }
  function hourName(branchIdx) {
    var names = ['자시', '축시', '인시', '묘시', '진시', '사시', '오시', '미시', '신시', '유시', '술시', '해시'];
    var start = mod(branchIdx * 2 - 1, 24);
    var end = mod(start + 2, 24);
    return { name: names[branchIdx], range: pad2(start) + '~' + pad2(end) + '시', start: start };
  }

  function fmt(d) {
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate());
  }

  G.Saju = {
    STEM: STEM, BRANCH: BRANCH, STEM_KR: STEM_KR, BRANCH_KR: BRANCH_KR,
    ELEM: ELEM, ELEM_HANJA: ELEM_HANJA, ZODIAC: ZODIAC, HIDDEN: HIDDEN,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM,
    TERM_NAME: TERM_NAME, TERM_OFFSET: TERM_OFFSET,
    jdn: jdn, mindex: dayIndex, dayIndex: dayIndex,
    sunLon: sunLon, termJD: termJD, momentJD: momentJD,
    pillarsAt: pillarsAt, dayPillar: dayPillar, hourName: hourName,
    tenGod: tenGod, tenGodGroup: tenGodGroup, branchRelation: branchRelation,
    relationScore: relationScore, elements: elements, fmt: fmt, pad2: pad2
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
