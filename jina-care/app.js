/* app.js — 화면 그리기와 저장(localStorage)
   7개 구역: 오늘의 운세 → 오늘의 덕담 → 오늘의 건강관리 → 오늘의 날씨 & 옷차림 → 통합 스케줄표
            → 아이랑 데이트 → 공부·취업 */
(function () {
  'use strict';

  var S = window.Saju, C = window.Content, F = window.Fortune, P = window.Period, W = window.Weather;
  var SD = window.StudyJobs || { course: null, fields: [], jobs: [], roadmap: [], lifelong: [], order: [], spec: [], cautions: [], calls: [], jobsNote: '' };
  /* 2027년 1~2월 세무회계 국비 수업 — study-jobs.js의 course 수업일을 스케줄표에 그대로 얹습니다
     (저장소에 35건을 밀어 넣지 않고, 신랑 순환 근무처럼 그리는 순간 계산해 보여 줍니다) */
  var COURSE = SD.course || null;
  var classIso = {};
  if (COURSE && COURSE.dates) COURSE.dates.forEach(function (d) { classIso[d] = 1; });
  /* ── 한 번만 스케줄표에 들어가는 개인 일정 ──
     저장소에 이미 일정이 있는 폰에서도 보이도록, 화면을 그릴 때 기본값을 덮지 않고
     load()에서 seeded 기록을 보며 한 번만 넣습니다. 진아님이 지우면 다시 넣지 않습니다. */
  var FIXED_ME = [
    {
      id: 'fix-rehab-20261231', date: '2026-12-31', time: '09:00',
      title: '연세 레하 재활운동센터 · 이대형 선생님', short: '재활센터',
      note: '재활상담 & 운동체험 · 예약번호 1432011544 · 지각/변경 시 센터에 미리 연락', remind: 'prev21'
    },
    /* 한국노인인력개발원 [제2027-2호] 춘천 사무보조원 — 12/21 서류 합격 뒤 안내된 전형 일정
       (12/21 합격·12/22 증빙 등록은 이미 끝나 done: true로 담고, 알림은 걸지 않습니다) */
    {
      id: 'fix-kordi-20261221', date: '2026-12-21', time: '',
      title: '📌 개발원 서류전형 합격', short: '서류합격',
      note: '한국노인인력개발원 [제2027-2호] 춘천 사무보조원 · 서류전형 합격 완료', remind: '', done: true
    },
    {
      id: 'fix-kordi-20261222', date: '2026-12-22', time: '',
      title: '📌 개발원 증빙서류 등록 완료', short: '증빙완료',
      note: '한국노인인력개발원 [제2027-2호] · 마감 12/24(목) 14:00 전에 등록 완료', remind: '', done: true
    },
    {
      id: 'fix-kordi-20270104', date: '2027-01-04', time: '16:00',
      title: '📌 개발원 온라인 인성·AI면접 링크 발송', short: '링크발송',
      note: '한국노인인력개발원 [제2027-2호] · 16:00 이후 메일·문자로 링크 발송 · 응시 1/5(화)~1/6(수) 14:00', remind: '0'
    },
    {
      id: 'fix-kordi-20270105', date: '2027-01-05', time: '',
      title: '📌 개발원 온라인 인성·AI면접 응시 시작', short: 'AI면접',
      note: '한국노인인력개발원 [제2027-2호] · 1/5(화)~1/6(수) 14:00 응시 · 미응시 시 자동 불합격', remind: 'prev21'
    },
    {
      id: 'fix-kordi-20270106', date: '2027-01-06', time: '14:00',
      title: '📌 개발원 온라인 인성·AI면접 응시 마감', short: 'AI면접',
      note: '한국노인인력개발원 [제2027-2호] · 1/5(화)~1/6(수) 응시 · 14:00 마감 · 미응시 시 자동 불합격', remind: 'prev21'
    },
    {
      id: 'fix-kordi-20270113', date: '2027-01-13', time: '16:30',
      title: '📌 개발원 서울 대면 면접', short: '대면면접',
      note: '한국노인인력개발원 [제2027-2호] · 서울지역본부 그레이츠숭례 19층 (중구 세종대로 17)', remind: 'prev21'
    },
    {
      id: 'fix-kordi-20270122', date: '2027-01-22', time: '',
      title: '📌 개발원 최종 합격 발표', short: '최종발표',
      note: '한국노인인력개발원 [제2027-2호] 춘천 사무보조원', remind: 'prev21'
    },
    {
      id: 'fix-kordi-20270128', date: '2027-01-28', time: '',
      title: '📌 개발원 임용 예정', short: '임용예정',
      note: '한국노인인력개발원 [제2027-2호] 춘천 사무보조원 · 임용 예정일', remind: 'prev21'
    }
  ];
  /* 12/30 09:00이던 재활센터 예약이 12/31(목) 09:00 이대형 선생님으로 바뀌었습니다.
     이미 폰에 담겨 있던 예약은 지우고 새로 넣지 않고 그 자리에서 옮깁니다. */
  var FIXED_MOVED = { 'fix-rehab-20261230': 'fix-rehab-20261231' };
  /* study-jobs.js 공고(kordi)의 '합격 뒤 예정' 단계(step-kordi-*)는 공고문 기준이라
     12/21 합격 뒤 안내된 확정 일정과 다릅니다. 그래서 확정된 고정 일정(fix-kordi-*)이 그 자리를 대신합니다.
     이미 폰에 담겨 있던 옛 단계는 migrateFixedEvents()가 그 자리에서 새 고정 일정으로 바꾸고,
     남은 옛 단계는 seedJobSteps()·jobAddSteps()가 다시 담지 않습니다. */
  var SUPERSEDED_STEPS = {
    'step-kordi-20261221': 'fix-kordi-20261221',   /* 서류 합격자 발표 → 서류전형 합격 */
    'step-kordi-20261224': 'fix-kordi-20261222',   /* 증빙 제출 마감 → 증빙서류 등록 완료 */
    'step-kordi-20270106': 'fix-kordi-20270106',   /* 온라인 인성검사·AI면접 마감 → 온라인 인성·AI면접 응시 마감 */
    'step-kordi-20270111': 'fix-kordi-20270113'    /* 서울 본면접 (예정) → 서울 대면 면접 */
  };
  function classOn(iso) { return !!classIso[iso]; }
  function classEvent(iso) {
    return {
      id: 'class-' + iso, date: iso, type: 'class', cls: true,
      title: '🧾 ' + (COURSE.shortName || '국비 수업'), short: '수업',
      time: COURSE.time, note: (COURSE.org || '') + ' · ' + COURSE.time + '~' + COURSE.timeEnd,
      remind: '', done: false
    };
  }
  var KEY = 'jinacare.v1';
  var NATAL = S.pillarsAt(1986, 3, 23, 9, 0, { correctMin: 30 });  /* 한국 표준시 → 진태양시 08:30, 辰時 */
  var TODAY = F.isoOf(new Date());
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var SHIFTS = ['주', '야', '휴', '일'];
  var TABS = ['sec-fortune', 'sec-duck', 'sec-health', 'sec-weather', 'sec-schedule', 'sec-kids', 'sec-study'];
  var REMIND = [['', '알림 없음'], ['0', '정시'], ['10', '10분 전'], ['30', '30분 전'], ['60', '1시간 전'], ['prev21', '전날 21:00']];

  var state = {
    view: 'day', showNatal: false, more: false,
    tab: TABS[0],
    stId: 'neck', form: { start: '', end: '' },
    schedFilter: 'all', selDate: TODAY, scY: null, scM: null, editing: null,
    kidsFilter: 'all',
    studyView: 'jobs',
    quoteIdx: null,
    periodOpen: false,
    form2: { type: 'me', date: TODAY, title: '', shift: '', time: '', note: '', remind: '30' },
    weather: null, weatherState: 'loading',
    meal: { type: defaultMealType(), query: '', pickId: null, customName: '', customKcal: '', portion: 1, photo: null, cat: 'all' }
  };
  var store = null;
  var timer = { id: null, running: false, endAt: 0, total: 0, set: 1 };
  var pauseTimer = null;
  var muscleTimer = null;
  var saveTimer = null;
  var notified = {};

  /* ── 작은 도구 ── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function head(n, title, sub) {
    return '<div class="sec-head"><span class="num">0' + n + '</span><h2>' + esc(title) + '</h2>' +
      (sub ? '<span class="sub">' + esc(sub) + '</span>' : '') + '</div>';
  }
  function md(iso) {
    var p = F.parseISO(iso), dt = new Date(p.y, p.m - 1, p.d);
    return p.m + '.' + p.d + ' (' + WD[dt.getDay()] + ')';
  }
  function isoAdd(iso, n) { return P.addDays(iso, n); }
  function dots(score) {
    var full = Math.floor(score), half = (score - full) >= 0.5, out = '';
    for (var i = 0; i < 5; i++) out += '<i class="' + (i < full ? 'on' : (i === full && half ? 'half' : '')) + '"></i>';
    return '<span class="dots" aria-label="5점 만점에 ' + score + '">' + out + '</span>';
  }
  function scoreLabel(s) { return s >= 4.5 ? '아주 좋음' : s >= 3.5 ? '좋음' : s >= 2.5 ? '무난' : s >= 1.5 ? '주의' : '쉬어가기'; }
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ── 저장 ── */
  function defaults() {
    return {
      v: 3, checks: {}, steps: {}, sym: {}, notes: {}, stretch: {}, obj: {}, pause: {}, meals: {}, quoteCopy: {}, notif: false,
      seeded: [],
      period: { records: P.DEFAULTS.map(function (r) { return { start: r.start, end: r.end }; }) },
      sched: {
        cycle: { on: true, anchor: '2026-12-01', pattern: ['주', '야', '휴', '일'] },
        events: [
          { id: 'sample-1', date: '2026-11-30', type: 'me', title: '서류발표 확인', shift: '', time: '', note: '예시 일정 — 직접 고치거나 지울 수 있어요', remind: '30', done: false, sample: true },
          { id: 'sample-2', date: '2026-12-02', type: 'me', title: '한림대', shift: '', time: '14:02', note: '신랑 12월 달력 메모에서', remind: '60', done: false },
          { id: 'sample-3', date: '2026-12-03', type: 'me', title: '치매안심센터 면접(예정)', shift: '', time: '10:00', note: '예시 일정 — 직접 고치거나 지울 수 있어요', remind: 'prev21', done: false, sample: true },
          { id: 'sample-4', date: '2026-12-18', type: 'me', title: '정수기', shift: '', time: '15:20', note: '신랑 12월 달력 메모에서', remind: '60', done: false }
        ]
      }
    };
  }
  function load() {
    var raw = null;
    try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
    var base = defaults();
    if (raw && typeof raw === 'object') {
      ['checks', 'steps', 'sym', 'notes', 'stretch', 'obj', 'pause', 'meals', 'quoteCopy'].forEach(function (k) { if (raw[k]) base[k] = raw[k]; });
      if (typeof raw.notif === 'boolean') base.notif = raw.notif;
      if (Array.isArray(raw.seeded)) base.seeded = raw.seeded;
      if (raw.period && Array.isArray(raw.period.records) && raw.period.records.length) base.period = raw.period;
      if (raw.sched && Array.isArray(raw.sched.events)) {
        base.sched = { events: raw.sched.events, cycle: raw.sched.cycle || base.sched.cycle };
      }
    }
    /* 지원한 공고의 발표 일정과 고정 개인 일정은 처음 한 번만 스케줄표에 넣습니다 (지우면 다시 넣지 않음) */
    var movedFixed = migrateFixedEvents(base);
    var seededSteps = seedJobSteps(base), seededFixed = seedFixedEvents(base);
    if (movedFixed || seededSteps || seededFixed) { try { localStorage.setItem(KEY, JSON.stringify(base)); } catch (e) { } }
    return base;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch (e) { return false; } }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

  function checksOf(iso) { return store.checks[iso] || []; }
  function stepsOf(iso) { var v = store.steps && store.steps[iso]; return v > 0 ? Math.round(v) : 0; }
  function fmtSteps(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* 오늘 체크는 지금 목록에 있는 7개 중에서만 셉니다 (예전 목록 id는 무시) */
  function knownDone() {
    var list = checksOf(TODAY);
    return C.CHECK.filter(function (c) { return list.indexOf(c.id) >= 0; });
  }
  function symOf(iso) { return store.sym[iso] || { gas: 0, cold: 0, joint: 0, foot: 0, mood: 2 }; }
  function mealsOf(iso) { return (store.meals && store.meals[iso]) || []; }
  function stretchOf(iso) { return store.stretch[iso] || []; }
  function objOf(iso) { return store.obj[iso] || { fact: '', feel: '' }; }
  function pauseOf(iso) { return store.pause[iso] || { steps: [], start: null, done: false, feeling: '' }; }
  function eventsAll() { return (store.sched && store.sched.events) || []; }
  function matchFilter(e) { return state.schedFilter === 'all' || e.type === state.schedFilter; }
  function sortEv(a, b) { return String(a.time || '99:99').localeCompare(String(b.time || '99:99')); }

  /* 신랑 근무: 그날 고정 기록이 있으면 그것, 없으면 4일 순환으로 계산 */
  function husbandOn(iso) {
    var ov = eventsAll().filter(function (e) { return e.type === 'husband' && e.date === iso; })[0];
    if (ov) return { shift: ov.shift || ov.title, override: true, ev: ov };
    var cy = store.sched && store.sched.cycle;
    if (!cy || !cy.on) return null;
    var pat = cy.pattern && cy.pattern.length ? cy.pattern : ['주', '야', '휴', '일'];
    var idx = P.diffDays(cy.anchor || '2026-12-01', iso);
    return { shift: pat[((idx % pat.length) + pat.length) % pat.length], override: false, ev: null };
  }
  function shiftKey(s) { return s === '주' ? 'ju' : s === '야' ? 'ya' : s === '휴' ? 'hyu' : 'il'; }
  function shiftTitle(s) { return s === '휴' ? '휴무' : s + ' 근무'; }
  function syntheticShift(iso) {
    var h = husbandOn(iso);
    if (!h || h.override) return null;
    return {
      id: 'cycle-' + iso, date: iso, type: 'husband', title: shiftTitle(h.shift), shift: h.shift,
      time: '', note: '4일 순환 자동', remind: '', done: false, cycle: true
    };
  }
  function eventsOn(iso) {
    var out = eventsAll().filter(function (e) {
      return e.date === iso && e.type !== 'husband' && matchFilter(e);
    }).slice();
    if (classOn(iso) && matchFilter({ type: 'class' })) out.push(classEvent(iso));
    if (state.schedFilter === 'all' || state.schedFilter === 'husband') {
      var hs = eventsAll().filter(function (e) { return e.date === iso && e.type === 'husband'; });
      if (hs.length) out = out.concat(hs);
      else { var syn = syntheticShift(iso); if (syn) out.push(syn); }
    }
    return out.sort(sortEv);
  }
  function periodRep() { return P.analyze(store.period.records, TODAY); }

  /* ── 상단 ── */
  function renderTop() {
    var p = F.parseISO(TODAY), dt = new Date(p.y, p.m - 1, p.d);
    var dp = S.dayPillar(p.y, p.m, p.d);
    var el = $('#top-date');
    if (el) el.textContent = p.m + '.' + p.d + ' (' + WD[dt.getDay()] + ') · ' + dp.text;
  }

  /* ══ 1. 오늘의 운세 ══════════════════════════════════ */
  function renderFortune() {
    var d = F.daily(NATAL, TODAY);
    var html = head(1, '오늘의 운세', md(TODAY));
    html += affirmCard(d.seed);
    html += '<div class="seg" role="tablist">' +
      [['day', '오늘의 운세'], ['week', '금주 운세'], ['month', '월 운세']].map(function (x) {
        return '<button data-act="view" data-v="' + x[0] + '" aria-pressed="' + (state.view === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div>';
    html += state.view === 'day' ? dayCard(d) : state.view === 'week' ? weekCard() : monthCard();
    html += '<div style="margin-top:10px;display:flex;justify-content:flex-end">' +
      '<button class="btn ghost sm" data-act="toggle-natal">' +
      (state.showNatal ? '내 사주 명식 닫기 ▲' : '🪪 내 사주 명식 보기') + '</button></div>';
    if (state.showNatal) html += natalCard();
    $('#sec-fortune').innerHTML = html;
  }

  /* ✨ 오늘의 긍정 확언 — 날짜 seed로 고르므로 하루마다 자동으로 바뀝니다 */
  function affirmCard(seed) {
    var a = C.affirmOf(seed);
    if (!a.text) return '';
    return '<div class="card affirm" id="affirm-card">' +
      '<div class="af-kicker">✨ 오늘의 긍정 확언</div>' +
      '<p class="af-text">' + esc(a.text) + '</p>' +
      '<p class="af-sub">하루 한 번, 소리 내어 읽어 보세요</p></div>';
  }

  function dayCard(d) {
    var hours = d.goodHours.map(function (g) {
      return '<div class="hour-row"><span class="tag">힘</span><span>' + esc(g.text) + '</span></div>';
    }).join('') + '<div class="hour-row care"><span class="tag">천천히</span><span>' + esc(d.careHour.text) + '</span></div>';
    return '<div class="card">' +
      '<div class="f-top"><span class="chip">' + d.dayPillar.text + '日</span>' +
      '<span class="chip line">' + d.tenGod + ' · ' + scoreLabel(d.score) + '</span>' +
      '<span style="margin-left:auto">' + dots(d.score) + '</span></div>' +
      '<h3>' + esc(d.theme.title) + '</h3>' +
      '<p class="f-key">오늘의 키워드 · ' + esc(d.theme.keyword) + '</p>' +
      '<dl class="kv">' +
      '<dt>일</dt><dd>' + esc(d.theme.work) + '</dd>' +
      '<dt>사람</dt><dd>' + esc(d.theme.people) + '</dd>' +
      '<dt>몸</dt><dd>' + esc(d.theme.body) + '</dd>' +
      '<dt>마음</dt><dd>' + esc(d.theme.mind) + '</dd>' +
      '</dl>' +
      '<div class="hours">' + hours + '</div>' +
      '<p class="lens">🔍 ' + esc(C.LENS) + '</p>' +
      '</div>';
  }

  function weekCard() {
    var w = F.weekly(NATAL, TODAY);
    var strip = w.days.map(function (d) {
      var cls = d.score >= 3.5 ? 'good' : d.score >= 2.5 ? '' : 'care';
      return '<div class="wd ' + cls + '"><span>' + d.label + '</span><b>' + d.dayPillar.text + '</b><i></i></div>';
    }).join('');
    return '<div class="card">' +
      '<div class="f-top"><span class="chip">금주 · ' + esc(w.rangeText) + '</span><span style="margin-left:auto">' + dots(w.avg) + '</span></div>' +
      '<h3>' + esc(w.title) + '</h3>' +
      '<p>' + esc(w.body) + '</p>' +
      '<div class="week-strip">' + strip + '</div>' +
      '<dl class="kv" style="margin-top:12px">' + w.lines.map(function (l) {
        return '<dt>' + l.label + '</dt><dd>' + esc(l.text) + '</dd>';
      }).join('') + '</dl>' +
      '<p class="lens">🔍 ' + esc(C.LENS) + '</p></div>';
  }

  function monthCard() {
    var m = F.monthly(NATAL, TODAY);
    var care = m.relationLine.indexOf('沖') >= 0 || m.relationLine.indexOf('刑') >= 0;
    return '<div class="card">' +
      '<div class="f-top"><span class="chip">' + m.pillarText + '月</span>' +
      '<span class="chip line">' + m.pillarKr + ' · ' + m.tenGod + '</span></div>' +
      '<h3>' + esc(m.title) + '</h3>' +
      '<p>' + esc(m.body) + '</p>' +
      '<div class="f-rel ' + (care ? 'care' : 'good') + '">' + esc(m.relationLine) + '</div>' +
      '<dl class="kv"><dt>과제</dt><dd>' + esc(m.task) + '</dd><dt>몸</dt><dd>' + esc(m.bodyCare) + '</dd></dl>' +
      '<p class="lens">🔍 ' + esc(C.LENS) + '</p></div>';
  }

  function natalCard() {
    var ps = [['년', NATAL.year], ['월', NATAL.month], ['일', NATAL.day], ['시', NATAL.hour]];
    var pil = ps.map(function (x) {
      var label = x[0], p = x[1];
      var stemTG = label === '일' ? '일간' : S.tenGod(NATAL.day.stemIdx, p.stemIdx);
      var hid = p.hidden && p.hidden.length ? p.hidden[p.hidden.length - 1] : null;
      var brTG = hid ? S.tenGod(NATAL.day.stemIdx, S.STEM.indexOf(hid)) : '';
      return '<div class="pil' + (label === '일' ? ' me' : '') + '">' +
        '<div class="lab">' + label + '주</div>' +
        '<span class="stem e' + p.stemElem + '">' + p.stem + '</span>' +
        '<div class="tg">' + stemTG + '</div>' +
        '<span class="branch e' + p.branchElem + '">' + p.branch + '</span>' +
        '<div class="tg2">' + brTG + '</div></div>';
    }).join('');

    var counts = S.elements(NATAL), tot = 0;
    counts.forEach(function (c) { tot += c; });
    var bars = counts.map(function (c, i) {
      return '<div class="bar-row"><span>' + S.ELEM[i] + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + Math.round(c / tot * 100) + '%"></span></span>' +
        '<span class="muted">' + c + '</span></div>';
    }).join('');

    return '<div class="card tight">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
      '<h4>내 사주 명식</h4><span class="tiny muted">1986.3.23 (일) 09:00 · 진태양시 08:30(辰時)</span></div>' +
      '<div class="pillars">' + pil + '</div>' +
      '<p class="small muted">일간은 <b>丙火</b> — 봄 卯月에 태어난 태양입니다. 木(인성)이 강해 생각이 많고 따뜻하며 추진력이 좋습니다. 다만 <b>丙辛 합</b>과 <b>壬水 편관</b>이 함께 있어 인정과 유혹에 마음이 빨리 달아오르기 쉽습니다. <b>壬辰(편관·식신)</b>처럼 한 박자 멈춰 식히고 정리하는 것이 이 사주의 단단함입니다.</p>' +
      '<button class="linkbtn" data-act="more">' + (state.more ? '접기' : '오행·체질·자세 자세히 보기') + '</button>' +
      '<div class="more' + (state.more ? ' open' : '') + '">' +
      '<div class="bars" style="margin-top:8px">' + bars + '</div>' +
      '<dl class="kv" style="margin-top:12px">' +
      '<dt>신체</dt><dd>170cm · 68kg · BMI 23.5 (정상 범위 18.5~24.9 안, 경계선)</dd>' +
      '<dt>체질</dt><dd>B형 · 소음인 — 손발 냉증, 찬 음식에 아랫배가 예민</dd>' +
      '<dt>자세</dt><dd>척추측만증 · 일자목 — 40분마다 1분 스트레칭</dd>' +
      '<dt>발</dt><dd>왼발 무지강직증 · 무지외반증 — 앞볼 넓은 신발</dd>' +
      '<dt>배</dt><dd>가스·왼쪽 아랫배 콕콕 — 온찜질과 익힌 채소</dd>' +
      '<dt>마음</dt><dd>일희일비 · 유혹에 약함 · 인정욕구 — 매일 사실/마음 나눠 적기</dd>' +
      '<dt>삶</dt><dd>운수에 휘둘리지 않고, 나대지 않고, 침묵이 금, 꼼꼼하고 깔끔하게</dd>' +
      '</dl></div></div>';
  }

  /* ══ 2. 오늘의 덕담 & 자기객관화 ═══════════════════
     순서: ① 오늘의 위인 명언 → ② 오늘의 자기객관화 질문(사실·마음·뽀삐의 상담)
           → ③ 오늘의 마음 근육(위인명언 따라 쓰기) → ④ 10분 멈춤 */
  function renderDuck() {
    var d = F.daily(NATAL, TODAY);
    var catName = { recognition: '인정욕구', mood: '일희일비', temptation: '유혹' }[d.duck.category];
    var q = pickOne(C.OBJECTIFY[d.duck.category], d.seed, 2);
    var qq = quotePick(d);

    var html = head(2, '오늘의 덕담', '멘탈 · 자기객관화');

    /* ① 오늘의 위인 명언 */
    html += quoteCard(qq);

    /* ② 오늘의 자기객관화 질문 + 사실 1줄 · 내 마음 1줄 + 뽀삐의 마음 상담 */
    html += '<div class="card obj">' +
      '<div class="duck-kicker">오늘의 자기객관화 질문</div>' +
      '<p class="q">' + esc(q.q) + '</p>' +
      '<p class="small muted" style="margin-top:6px">' + esc(q.why) + '</p>' +
      '<div class="ground-line">🌱 <b>' + esc(d.duck.ground.title) + '</b> ' + esc(d.duck.ground.body) + '</div></div>';

    var o = objOf(TODAY);
    html += '<div class="card">' +
      '<h4>사실 1줄 · 내 마음 1줄</h4>' +
      '<p class="tiny muted" style="margin-bottom:8px">사실은 누가 봐도 같은 것, 마음은 나만 아는 것. 나눠 적으면 한 발 떨어집니다.</p>' +
      '<label class="flab" for="obj-fact">사실</label>' +
      '<textarea id="obj-fact" class="note-area short" placeholder="예: 오늘 10시에 연락이 오지 않았다">' + esc(o.fact || '') + '</textarea>' +
      '<label class="flab" for="obj-feel">내 마음</label>' +
      '<textarea id="obj-feel" class="note-area short" placeholder="예: 서운하고 조급했다. 무시당한 것 같았다">' + esc(o.feel || '') + '</textarea>' +
      '<div class="btnrow"><button class="btn small" data-act="obj-save">오늘 기록 남기기</button>' +
      '<span class="tiny muted">이 기기에만 저장</span></div>' +
      '<div id="poppi-counsel" class="counsel-box">' + counselInner(o.feel, o.fact) + '</div>' +
      '<div class="recent" id="duck-recent">' + recentNotes() + '</div></div>';

    /* ③ 오늘의 마음 근육 — 오늘의 실천 아래에 위인명언 따라 쓰기 빈칸 */
    html += '<div class="card">' +
      '<div class="duck-kicker">오늘의 마음 근육 · ' + catName + '</div>' +
      '<h3>' + esc(d.duck.card.title) + '</h3>' +
      '<p>' + esc(d.duck.card.body) + '</p>' +
      '<div class="practice"><b>오늘의 실천</b>' + esc(d.duck.card.practice) + '</div>' +
      muscleCopyBlock(qq) + '</div>';

    html += '<div class="card tight">' +
      '<p class="small" style="color:var(--ink-2)">' + esc(d.duck.hint) + '</p>' +
      '<div class="shorts">' +
      '<div class="short-row"><b>일희일비</b><span>' + esc(d.shorts.mood) + '</span></div>' +
      '<div class="short-row"><b>유혹</b><span>' + esc(d.shorts.temptation) + '</span></div>' +
      '<div class="short-row"><b>인정욕구</b><span>' + esc(d.shorts.recognition) + '</span></div>' +
      '</div></div>';

    /* ④ 10분 멈춤 — 느낌에 이름 붙이기 아래 뽀삐의 유머러스한 감정 수용법 */
    html += pauseCard();
    $('#sec-duck').innerHTML = html;
  }

  function pickOne(arr, seed, off) {
    var i = ((seed + off) % arr.length + arr.length) % arr.length;
    return arr[i];
  }

  /* ── 뽀삐의 마음 상담 — '내 마음 1줄'을 읽고 상담가처럼 답하기 ── */
  function counselInner(feel, fact) {
    var d = F.daily(NATAL, TODAY);
    var r = C.counsel(feel, fact, d.seed);
    if (r.empty) {
      return '<div class="counsel-head"><span class="paw" aria-hidden="true">🐾</span><b>뽀삐의 마음 상담</b></div>' +
        '<p class="counsel-lead">' + esc(r.lead) + '</p>';
    }
    return '<div class="counsel-head"><span class="paw" aria-hidden="true">🐾</span><b>뽀삐의 마음 상담</b>' +
      '<span class="counsel-tag">' + esc(r.name) + '</span></div>' +
      '<p class="counsel-echo">“' + esc(r.heard) + '”</p>' +
      (r.factLine ? '<p class="counsel-fact">사실 · ' + esc(r.factLine) + '</p>' : '') +
      '<div class="counsel-part"><span class="n">1</span><div><b>먼저, 그 마음은 이상하지 않아요</b><p>' + esc(r.validation) + '</p></div></div>' +
      '<div class="counsel-part"><span class="n">2</span><div><b>사실과 마음 나누기</b><p>' + esc(r.reframe) + '</p></div></div>' +
      '<div class="counsel-part"><span class="n">3</span><div><b>지금의 한 걸음</b><p>' + esc(r.step) + '</p></div></div>' +
      '<p class="counsel-tail">' + esc(C.COUNSEL_TAIL) + '</p>';
  }

  /* 적는 중에도 입력칸 초점이 플리지 않도록 이 상자만 다시 그림 */
  function paintCounsel() {
    var box = $('#poppi-counsel');
    if (!box) return;
    var feelEl = $('#obj-feel'), factEl = $('#obj-fact');
    box.innerHTML = counselInner(feelEl ? feelEl.value : '', factEl ? factEl.value : '');
  }
  function counselSoon() {
    clearTimeout(counselSoon._t);
    counselSoon._t = setTimeout(paintCounsel, 350);
  }

  /* 오늘의 위인 명언 — 원전과 대조해 확인한 문장만
     명언 카드와 '따라 쓰기' 빈칸이 같은 문장을 쓰도록 한 번만 골라 둡니다. */
  function quotePick(d) {
    var list = (C.QUOTES || []);
    if (!list.length) return null;
    if (state.quoteIdx == null) state.quoteIdx = ((d.seed || 0) % list.length + list.length) % list.length;
    var i = ((state.quoteIdx % list.length) + list.length) % list.length;
    return { i: i, n: list.length, q: list[i] };
  }

  function quoteCard(pick) {
    if (!pick) return '';
    var q = pick.q;
    return '<div class="card quote-card">' +
      '<div class="q-top"><span class="q-kicker">오늘의 위인 명언</span>' +
      '<button class="q-flip" data-act="quote-next">다른 명언 보기 ↻</button></div>' +
      '<blockquote class="q-text">' + esc(q.quote) + '</blockquote>' +
      '<p class="q-who">— ' + esc(q.who) + ' <span class="q-work">· ' + esc(q.work) + '</span></p>' +
      (q.sub ? '<p class="q-sub">' + esc(q.sub) + '</p>' : '') +
      '<div class="q-meta">' + (q.tag ? '<span class="q-tag">' + esc(q.tag) + '</span>' : '') +
      '<span class="tiny muted">' + (pick.i + 1) + ' / ' + pick.n + '</span></div></div>';
  }

  /* 위인명언 따라 쓰기 — 오늘 명언을 손으로 옮겨 적는 빈칸 (store.quoteCopy[TODAY]) */
  function muscleCopyBlock(pick) {
    var saved = (store.quoteCopy && store.quoteCopy[TODAY]) || '';
    return '<label class="flab" for="muscle-copy">✍️ 오늘의 위인 명언 따라 쓰기</label>' +
      (pick ? '<p class="mc-ref">' + esc(pick.q.quote) +
        ' <span class="muted">— ' + esc(pick.q.who) + '</span></p>' : '') +
      '<textarea id="muscle-copy" class="note-area short" placeholder="위 명언을 그대로 한 번 옮겨 적어 보세요. 손으로 쓰면 마음에 한 번 더 남습니다">' + esc(saved) + '</textarea>' +
      '<div class="btnrow" style="margin-top:6px">' +
      '<button class="btn small ghost" data-act="muscle-copy-save">따라 쓴 줄 저장</button>' +
      '<span class="tiny muted" id="muscle-copy-status">' + (saved ? '저장됨 ✓' : '이 기기에만 저장') + '</span></div>';
  }

  function pauseCard() {
    var p = pauseOf(TODAY);
    var steps = C.PAUSE.steps.map(function (s) {
      var on = (p.steps || []).indexOf(s.id) >= 0;
      var row = '<button class="check' + (on ? ' on' : '') + '" data-act="pause-step" data-id="' + s.id + '">' +
        '<span class="bx">✓</span><span><span class="t">' + esc(s.text) + '</span></span></button>';
      /* 1단계 '지금 느낌에 이름 붙이기' 바로 아래에 적는 칸과 뽀삐의 유머 수용법 */
      return s.id === 'name' ? row + feelBlock(p) : row;
    }).join('');
    var left = pauseLeft(p);
    var label = p.done ? '오늘 10분 채웠습니다' : left > 0 ? fmtSec(left) + ' 남음' : '아직 시작 전';
    return '<div class="card">' +
      '<h4>⏸ 10분 멈춤</h4>' +
      '<p class="tiny muted">' + esc(C.PAUSE.note) + '</p>' +
      '<div class="checklist">' + steps + '</div>' +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn small ghost" data-act="pause-start">' + (left > 0 ? '10분 다시 시작' : '10분 시작') + '</button>' +
      '<span class="pause-time" id="pause-time">' + esc(label) + '</span></div>' +
      '<p class="anchor">' + esc(C.MENTAL_ANCHOR) + '</p></div>';
  }
  /* ── 지금 느낌에 이름 붙이기 + 뽀삐의 유머러스한 감정 수용법 ──
     적는 순간 #pause-humor만 다시 그려서 입력칸 초점을 잃지 않습니다. */
  function feelBlock(p) {
    var feel = (p && p.feeling) || '';
    return '<div class="feel-block">' +
      '<label class="flab" for="pause-feel">지금 느낌, 한 낱말로</label>' +
      '<input type="text" id="pause-feel" class="tin" maxlength="40" autocomplete="off" ' +
      'placeholder="예: 서운함 · 조급함 · 짜증 · 불안 · 무기력 · 배고픔" value="' + esc(feel) + '">' +
      '<div id="pause-humor" class="humor-box">' + humorInner(feel) + '</div></div>';
  }

  function humorInner(feel) {
    var d = F.daily(NATAL, TODAY);
    var r = C.humorAccept(feel, d.seed);
    var top = '<div class="counsel-head"><span class="paw" aria-hidden="true">🐾</span>' +
      '<b>뽀삐의 유머러스한 감정 수용법</b>' +
      (r.empty ? '' : '<span class="counsel-tag">' + esc(r.name) + '</span>') + '</div>';
    if (r.empty) return top + '<p class="counsel-lead">' + esc(r.lead) + '</p>';
    return top +
      '<p class="counsel-echo">“' + esc(r.echo) + '”</p>' +
      '<p class="humor-line">' + esc(r.line) + '</p>' +
      r.steps.map(function (t, i) {
        return '<div class="counsel-part"><span class="n">' + (i + 1) + '</span><div><p>' + esc(t) + '</p></div></div>';
      }).join('') +
      '<p class="counsel-tail">' + esc(r.close) + '</p>';
  }

  function paintHumor() {
    var box = $('#pause-humor');
    if (!box) return;
    var el = $('#pause-feel');
    box.innerHTML = humorInner(el ? el.value : '');
  }
  function humorSoon() {
    clearTimeout(humorSoon._t);
    humorSoon._t = setTimeout(paintHumor, 300);
  }

  /* 위인명언 따라 쓰기 저장 — 적는 중에는 saveSoon, 단추를 누르면 바로 save */
  function saveMuscleCopy(notify) {
    var el = $('#muscle-copy');
    if (!store.quoteCopy) store.quoteCopy = {};
    if (el) store.quoteCopy[TODAY] = el.value;
    else if (store.quoteCopy[TODAY] == null) store.quoteCopy[TODAY] = '';
    var kept = save();
    var st = $('#muscle-copy-status');
    if (st) st.textContent = kept ? '저장됨 ✓' : '저장하지 못했습니다';
    if (notify) {
      toast(kept
        ? (String(store.quoteCopy[TODAY] || '').trim() ? '따라 쓴 줄을 저장했습니다' : '빈칸으로 두고 저장했습니다')
        : '이 브라우저에는 저장하지 못했습니다');
    }
    return kept;
  }

  function pauseLeft(p) {
    if (!p || !p.start || p.done) return 0;
    var left = 600 - Math.floor((Date.now() - p.start) / 1000);
    return left > 0 ? left : 0;
  }
  function fmtSec(n) { var m = Math.floor(n / 60), s = n % 60; return m + ':' + (s < 10 ? '0' : '') + s; }

  function recentNotes() {
    var out = [];
    for (var i = 0; i < 7; i++) {
      var iso = isoAdd(TODAY, -i), o = store.obj[iso];
      if (!o || (!(o.fact || '').trim() && !(o.feel || '').trim())) continue;
      out.push('<div class="recent-row"><span>' + md(iso) + '</span><span>' +
        ((o.fact || '').trim() ? '<b class="rf">사실</b> ' + esc(o.fact) + '<br>' : '') +
        ((o.feel || '').trim() ? '<b class="rf">마음</b> ' + esc(o.feel) : '') + '</span></div>');
    }
    return out.length ? out.join('') : '<p class="tiny muted">아직 기록이 없습니다. 사실 한 줄부터.</p>';
  }

  /* ══ 3. 오늘의 건강관리 ══════════════════════════════════ */
  function renderHealth() {
    var rep = periodRep();
    var html = head(3, '오늘의 건강관리', '소음인 · B형');
    if (rep.status !== 'empty') {
      html += '<div class="alert"><span class="ic">' + (rep.status === 'pms' ? '🩸' : '🌿') + '</span><span>' +
        '<b>' + esc(rep.statusText) + ' · 주기 ' + rep.cycleDay + '일째</b><br>' + esc(C.PMS[rep.status] || '') + '</span></div>';
    }
    html += '<div class="card">' +
      '<div class="progress"><span id="hk-count">' + knownDone().length + '/' + C.CHECK.length + '</span><span class="track"><span class="fill" id="hk-fill" style="width:' +
      (C.CHECK.length ? Math.round(knownDone().length / C.CHECK.length * 100) : 0) + '%"></span></span><span class="tiny">오늘</span></div>' +
      '<div class="checklist" id="hk-checks">' + checksHtml() + '</div></div>';
    html += '<div class="card"><h4>오늘의 몸 기록</h4>' +
      '<p class="tiny muted" style="margin-bottom:10px">0은 없음, 4는 심함. 매일 다르게 남겨 주세요.</p>' +
      '<div id="hk-sym">' + symHtml() + '</div>' +
      '<div class="trend" id="hk-trend">' + trendHtml() + '</div></div>';
    html += stretchCard();
    html += mealCard();
    html += dietCard();
    html += rehabCard();
    $('#sec-health').innerHTML = html;
    paintTimer();
    paintChecks();
  }

  function checkRowHtml(c, on) {
    return '<button class="check' + (on ? ' on' : '') + '" data-act="check" data-id="' + c.id + '">' +
      '<span class="bx">✓</span><span><span class="t"><span class="ic">' + c.icon + '</span>' +
      (c.when ? '<span class="when">' + esc(c.when) + '</span>' : '') + esc(c.title) + '</span>' +
      '<span class="w">' + esc(c.why) + '</span></span></button>';
  }

  /* 걸음수는 맨 마지막 항목 안에서 기록합니다. 6,000보를 넘으면 그 항목이 저절로 체크됩니다. */
  function stepsPanelHtml() {
    var n = stepsOf(TODAY), goal = C.STEP_GOAL, pct = Math.round(n / goal * 100), over = n >= goal;
    return '<div class="steps-panel' + (over ? ' done' : '') + '" id="hk-steps-panel">' +
      '<div class="steps-top"><span class="steps-num"><b id="hk-steps-now">' + fmtSteps(n) + '</b> / ' + fmtSteps(goal) + '보</span>' +
      '<span class="steps-pct" id="hk-steps-pct">' + pct + '%' + (over ? ' 달성!' : '') + '</span></div>' +
      '<div class="steps-track"><span class="steps-fill" id="hk-steps-fill" style="width:' + Math.min(100, pct) + '%"></span></div>' +
      '<p class="steps-hint" id="hk-steps-badge">' +
        (over ? '🎉 6,000보 달성! 오늘 걸음수까지 채웠습니다' : fmtSteps(goal - n) + '보 남았습니다') + '</p>' +
      '<div class="steps-row">' +
        '<input type="number" id="step-input" class="tin step-input" inputmode="numeric" min="0" max="200000" step="1" ' +
        'value="' + n + '" aria-label="오늘 걸음수">' +
        '<button class="btn small" data-act="step-save">기록</button>' +
      '</div>' +
      '<div class="steps-quick">' + C.STEP_QUICK.map(function (q) {
        return '<button class="btn xs ghost" data-act="step-add" data-v="' + q + '">+' + fmtSteps(q) + '보</button>';
      }).join('') + '</div>' +
      '<div class="steps-apps">' +
        '<a class="app-btn toss" href="supertoss://">🏦 토스 만보기 열기</a>' +
        '<a class="app-btn kakao" href="kakaotalk://">💬 카카오톡 열기</a>' +
      '</div>' +
      '<p class="tiny muted">웹앱에서는 폰 걸음수 자동 연동·앱 내 자동 포인트 수령이 안 되어, 토스·카카오톡을 바로 열어 포인트를 받으실 수 있게 단추를 달았어요.</p>' +
      '<p class="tiny muted">토스는 앱에서 ‘만보기’를, 카카오톡은 걸음수 혜택 화면을 열어 확인해 주세요. 앱이 안 열리면 ' +
        '<a class="tiny-link" href="https://toss.im" target="_blank" rel="noopener">toss.im</a>에서 열 수 있어요.</p>' +
      '</div>';
  }

  function checksHtml() {
    var done = checksOf(TODAY);
    return C.CHECK.map(function (c) {
      var row = checkRowHtml(c, done.indexOf(c.id) >= 0);
      return c.steps ? '<div class="check-wrap" data-steps="1">' + row + stepsPanelHtml() + '</div>' : row;
    }).join('');
  }
  function paintChecks() {
    var n = knownDone().length, total = C.CHECK.length;
    var el = $('#hk-count'); if (el) el.textContent = n + '/' + total;
    var f = $('#hk-fill'); if (f) f.style.width = (total ? Math.round(n / total * 100) : 0) + '%';
  }

  /* 걸음수 칸만 다시 칠합니다 (입력 중에 초점을 잃지 않도록 통째로 그리지 않습니다) */
  function paintSteps() {
    var n = stepsOf(TODAY), goal = C.STEP_GOAL, pct = Math.round(n / goal * 100), over = n >= goal;
    var set = function (sel, txt) { var el = $(sel); if (el) el.textContent = txt; };
    set('#hk-steps-now', fmtSteps(n));
    set('#hk-steps-pct', pct + '%' + (over ? ' 달성!' : ''));
    set('#hk-steps-badge', over ? '🎉 6,000보 달성! 오늘 걸음수까지 채웠습니다' : fmtSteps(goal - n) + '보 남았습니다');
    var f = $('#hk-steps-fill'); if (f) f.style.width = Math.min(100, pct) + '%';
    var panel = $('#hk-steps-panel'); if (panel && panel.classList) panel.classList.toggle('done', over);
    var inp = $('#step-input');
    if (inp && (!document.activeElement || document.activeElement !== inp)) inp.value = String(n);
  }

  /* 걸음수를 바꾸면 그 항목 체크도 같은 방향으로 맞춥니다 */
  function applySteps(n, opts) {
    opts = opts || {};
    n = Math.round(+n || 0);
    if (n < 0) n = 0;
    if (n > 200000) n = 200000;
    store.steps[TODAY] = n;
    var list = checksOf(TODAY).slice(), i = list.indexOf('steps');
    if (n >= C.STEP_GOAL) { if (i < 0) list.push('steps'); }
    else if (i >= 0) list.splice(i, 1);
    store.checks[TODAY] = list;
    if (opts.rerender) save(); else saveSoon();
    if (opts.rerender) { var box = $('#hk-checks'); if (box) box.innerHTML = checksHtml(); }
    else paintSteps();
    paintChecks();
    if (opts.notify) {
      toast(n >= C.STEP_GOAL
        ? '6,000보 달성! 오늘 걸음수 항목도 함께 체크했습니다 🎉'
        : '오늘 걸음수 ' + fmtSteps(n) + '보로 기록했습니다');
    }
    return n;
  }

  function symHtml() {
    var v = symOf(TODAY);
    var rows = C.SYMPTOMS.map(function (s) {
      var val = v[s.id] || 0;
      return '<div class="sym-row">' +
        '<div class="sym-head"><b>' + esc(s.label) + '</b><span id="sv-' + s.id + '">' + val + ' · ' + (val === 0 ? s.low : val >= 4 ? s.high : '중간') + '</span></div>' +
        '<input type="range" min="0" max="4" step="1" value="' + val + '" data-sym="' + s.id + '" aria-label="' + esc(s.label) + '"></div>';
    }).join('');
    var moods = C.MOODS.map(function (m, i) {
      return '<button class="' + ((v.mood || 0) === i + 1 ? 'on' : '') + '" data-act="mood" data-v="' + (i + 1) + '">' + m + '</button>';
    }).join('');
    return rows + '<div class="tiny muted" style="margin-top:6px">오늘의 기분</div><div class="moods">' + moods + '</div>';
  }

  function trendHtml() {
    var days = [];
    for (var i = 6; i >= 0; i--) days.push(isoAdd(TODAY, -i));
    var rows = C.SYMPTOMS.map(function (s) {
      var cells = days.map(function (iso) {
        var v = store.sym[iso] ? (store.sym[iso][s.id] || 0) : 0;
        var cls = v >= 4 ? 'l4' : v === 3 ? 'l3' : v === 2 ? 'l2' : v === 1 ? 'l1' : '';
        return '<i class="' + cls + '"></i>';
      }).join('');
      return '<div class="trend-row"><span class="lab">' + esc(s.label) + '</span><span class="trend-cells">' + cells + '</span></div>';
    }).join('');
    var labs = days.map(function (iso) { return '<span>' + F.parseISO(iso).d + '</span>'; }).join('');
    return rows + '<div class="trend-days">' + labs + '</div>';
  }
  function paintTrend() { var el = $('#hk-trend'); if (el) el.innerHTML = trendHtml(); }

  function stretchCard() {
    var doneIds = stretchOf(TODAY);
    var chips = C.STRETCH.map(function (r) {
      return '<button class="' + (state.stId === r.id ? 'on' : '') + '" data-act="st-pick" data-id="' + r.id + '">' + r.icon + ' ' + esc(r.title) + '</button>';
    }).join('');
    var done = doneIds.length ? '오늘 완료: ' + doneIds.map(function (id) {
      var r = C.STRETCH.filter(function (x) { return x.id === id; })[0];
      return r ? r.title : id;
    }).join(', ') : '오늘 아직 채운 동작이 없습니다. 1분부터.';
    return '<div class="card"><h4>1분 스트레칭 타이머</h4><div class="st-chips">' + chips + '</div>' +
      '<div class="st-main">' +
      '<div class="ring-wrap"><svg class="ring" viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="bgc" cx="60" cy="60" r="52"></circle>' +
      '<circle class="arc" id="st-arc" cx="60" cy="60" r="52"></circle></svg>' +
      '<div class="ring-txt"><b id="st-remain">30</b><span>초</span></div></div>' +
      '<div class="st-side"><div class="st-name" id="st-name"></div><div class="st-cue" id="st-cue"></div>' +
      '<div class="st-meta" id="st-meta"></div>' +
      '<div class="btnrow"><button class="btn small" data-act="st-start" id="st-btn">시작</button>' +
      '<button class="btn small ghost" data-act="st-stop">멈춤</button></div></div></div>' +
      '<ul class="st-steps" id="st-steps"></ul>' +
      '<div class="st-done">' + esc(done) + '</div></div>';
  }

  function dietCard() {
    var p = F.parseISO(TODAY);
    var dayIdx = Math.floor(S.jdn(p.y, p.m, p.d)) % 7;
    if (dayIdx < 0) dayIdx += 7;
    var meal = C.DIET.days[dayIdx], tip = C.DIET.tips[dayIdx % C.DIET.tips.length];
    return '<div class="card"><h4>소음인 · 장 편안한 식단</h4>' +
      '<p class="tiny muted">따뜻하고 익힌 것. 찬 것·유제품·밀가루가 가스의 흔한 원인입니다.</p>' +
      '<div class="food-chips">' + C.DIET.good.map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('') + '</div>' +
      '<div class="food-chips limit">' + C.DIET.limit.map(function (g) { return '<span>' + esc(g) + '</span>'; }).join('') + '</div>' +
      '<div class="meal"><b>아침</b><span>' + esc(meal.b) + '</span></div>' +
      '<div class="meal"><b>점심</b><span>' + esc(meal.l) + '</span></div>' +
      '<div class="meal"><b>저녁</b><span>' + esc(meal.d) + '</span></div>' +
      '<div class="meal"><b>간식</b><span>' + esc(meal.s) + '</span></div>' +
      '<div class="practice" style="margin-top:10px"><b>오늘의 팁</b>' + esc(tip) + '</div></div>';
  }

  /* ── 🧘‍♀️ 따라 하면 좋은 교정운동 ────────────────────────
     발(무지외반·강직증) → 골반(전방경사·전만) → 척추(측만) → 목(거북목)
     순서로 하루 15분. 유튜브는 새 창에서 열립니다. */
  var REHAB_STEPS = [
    {
      n: 1, title: '발 아치 & 발가락', min: '3분',
      items: [
        '발가락 5개 펴고 벌리기 (5초 × 10회)',
        '수건 쥐어당기기',
        '마사지볼로 발바닥 근막 풀기'
      ],
      warn: '⚠️ 왼발 무지강직증 주의: 엄지 관절을 억지로 꺾어 올리거나 통증이 오는 동작은 피하기.'
    },
    {
      n: 2, title: '골반 전방경사 & 척추전만·측만', min: '8분', flow: true,
      items: [
        '장요근·앞허벅지 늘리기',
        '브릿지 (허리 꺾지 말고 아랫배 힘주고 엉덩이만)',
        '캣카우',
        '버드독'
      ]
    },
    {
      n: 3, title: '거북목 & 굽은 등', min: '4분', flow: true,
      items: [
        '가슴·목 앞쪽 이완',
        '턱 당기기 (5초 × 5회)',
        '벽에 등·뒤통수 대고 흉추 펴기'
      ]
    }
  ];
  var REHAB_LINKS = [
    { title: '골반 전방경사·척추전만·측만 교정 (16분 따라하기)',
      by: '모스틱 자세연구소 · 삐뚤어진 골반과 척추를 함께',
      url: 'https://www.youtube.com/watch?v=cMTLWmm8MBk' },
    { title: '골반 전방경사 원리 & 코어·브릿지 정석',
      by: '라이프에이드 · 오리궁둥이 교정 원리와 운동법',
      url: 'https://www.youtube.com/watch?v=GaaZN0j8yrI' },
    { title: '거북목·굽은등 교정 운동',
      by: '부산성모병원 TV · 물리치료사와 함께',
      url: 'https://www.youtube.com/watch?v=B72DGwCZm0E' },
    { title: '무지외반증 풋코어 발가락 운동',
      by: '김범수 정형외과 전문의 · 왼발 강직 부위는 안 아픈 범위만',
      url: 'https://www.youtube.com/watch?v=odnhyx9EUcs' }
  ];

  function rehabCard() {
    var steps = REHAB_STEPS.map(function (s) {
      return '<div class="rb-step"><span class="rb-n">' + s.n + '</span><div class="rb-body">' +
        '<h5>' + s.n + '단계 · ' + esc(s.title) + '<span class="rb-min">' + esc(s.min) + '</span></h5>' +
        (s.flow
          ? '<p class="rb-flow">' + s.items.map(esc).join(' <span class="ar">→</span> ') + '</p>'
          : '<ul>' + s.items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>') +
        (s.warn ? '<p class="rb-warn">' + esc(s.warn) + '</p>' : '') +
        '</div></div>';
    }).join('');
    var links = REHAB_LINKS.map(function (l) {
      return '<a class="rb-link" data-rehab-link="1" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' +
        '<span class="rb-play" aria-hidden="true">▶</span>' +
        '<span class="rb-link-txt"><b>' + esc(l.title) + '</b><i>' + esc(l.by) + '</i></span></a>';
    }).join('');
    return '<div class="card rehab" id="rehab-card">' +
      '<h4>🧘‍♀️ 따라 하면 좋은 교정운동</h4>' +
      '<p class="rb-sum">발(무지외반·강직증) → 골반(전방경사·전만) → 척추(측만) → 목(거북목) 순서 · 하루 15분</p>' +
      '<div class="rb-steps">' + steps + '</div>' +
      '<div class="rb-links">' + links + '</div>' +
      '<p class="tiny muted rb-foot">통증이 오는 동작은 바로 멈추고, 왼발 엄지는 아프지 않은 범위까지만 해 주세요. 유튜브는 새 창에서 열립니다.</p>' +
      '</div>';
  }

  /* ── 🍽️ 오늘 먹은 음식 기록 ────────────────────────────
     사진은 첨부·미리보기용이고(픽셀 판별 없음), 메뉴를 고르면 칼로리와
     소음인 체질·오늘 컨디션 5점을 바로 계산해 저장합니다. */
  var MEAL_TYPES = [['breakfast', '아침'], ['lunch', '점심'], ['dinner', '저녁'], ['snack', '간식']];
  var MEAL_PORTIONS = [0.5, 1, 1.5];

  function defaultMealType() {
    var h = new Date().getHours();
    return h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 21 ? 'dinner' : 'snack';
  }
  function mealTypeName(k) {
    var r = MEAL_TYPES.filter(function (t) { return t[0] === k; })[0];
    return r ? r[1] : '한 끼';
  }
  function hhmm() {
    var d = new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function mealNote() {
    return '사진을 첨부하고 메뉴를 고르면 칼로리와 체질·컨디션 5점 점수를 바로 계산해 드려요. ' +
      '(사진만으로 자동 판별이 필요하면 뽀삐 채팅에 사진을 보내 주세요)';
  }

  function pickFood() {
    var m = state.meal;
    if (!m.pickId) return null;
    if (m.pickId === 'custom') {
      var nm = String(m.customName || m.query || '').trim() || '직접 넣은 음식';
      var kc = +m.customKcal;
      if (!(kc > 0)) kc = 300;
      return { id: 'custom', name: nm, kcal: kc, cat: 'custom', tags: C.mealTags(nm), custom: true };
    }
    return C.mealById(m.pickId);
  }
  function mealFitNow() {
    var f = pickFood();
    return f ? C.mealFit(f, symOf(TODAY)) : null;
  }
  function mealSum() {
    var list = mealsOf(TODAY), kcal = 0, sc = 0;
    list.forEach(function (e) { kcal += (+e.kcal || 0); sc += (+e.score || 0); });
    return { n: list.length, kcal: kcal, avg: list.length ? Math.round(sc / list.length * 10) / 10 : 0 };
  }
  function mealCondLine() {
    var s = symOf(TODAY);
    return '오늘 컨디션 반영 · 가스 ' + (s.gas || 0) + ' · 냉증 ' + (s.cold || 0) +
      ' · 관절 ' + (s.joint || 0) + ' · 왼발 ' + (s.foot || 0);
  }

  function mealCard() {
    return '<div class="card meal-log" id="meal-card">' + mealInner() + '</div>';
  }
  function mealInner() {
    var m = state.meal;
    return '<div class="sel-head"><h4>🍽️ 오늘 먹은 음식 기록</h4>' +
      '<span class="chip line">체질 · 오늘 컨디션 5점</span></div>' +
      '<p class="tiny muted">' + esc(mealNote()) + '</p>' +
      '<div class="ml-photo">' +
      '<label class="btn small ghost ml-shot" for="ml-file">📷 사진 찍기 / 첨부</label>' +
      '<input type="file" id="ml-file" class="ml-file" accept="image/*" capture="environment">' +
      '<div class="ml-thumb" id="ml-thumb">' + mealThumb() + '</div></div>' +
      '<div class="filters small" style="margin:9px 0 2px">' + MEAL_TYPES.map(function (t) {
        return '<button data-act="meal-type" data-v="' + t[0] + '" class="' + (m.type === t[0] ? 'on' : '') + '">' + t[1] + '</button>';
      }).join('') + '</div>' +
      '<input class="tin" id="ml-q" placeholder="음식 메뉴 검색 (예: 미역국, 김치찌개)" value="' + esc(m.query) + '">' +
      '<div class="filters small ml-cats">' + C.MEAL_CATS.map(function (c) {
        return '<button data-act="meal-cat" data-v="' + c[0] + '" class="' + (m.cat === c[0] ? 'on' : '') + '">' + c[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="ml-results" id="ml-results">' + mealResults() + '</div>' +
      '<div class="ml-pick" id="ml-pick">' + mealPick() + '</div>' +
      '<div class="btnrow"><button class="btn small" data-act="meal-save">＋ 오늘 기록에 담기</button>' +
      '<span class="tiny muted">이 기기에만 저장</span></div>' +
      '<div class="ml-sum" id="ml-sum">' + mealSumHtml() + '</div>' +
      '<div class="ml-list" id="ml-list">' + mealListHtml() + '</div>';
  }

  function mealThumb() {
    var m = state.meal;
    if (!m.photo) return '<span class="tiny muted">사진은 선택이에요. 붙이면 기록에 함께 남습니다.</span>';
    return '<img class="ml-img" src="' + esc(m.photo) + '" alt="첨부한 음식 사진">' +
      '<button class="ml-x" data-act="meal-photo-clear" aria-label="사진 빼기">✕</button>';
  }

  function mealResults() {
    var m = state.meal;
    var list = C.mealSearch(m.query, m.cat).slice(0, 18);
    var chips = list.map(function (f) {
      return '<button class="ml-food' + (m.pickId === f.id ? ' on' : '') + '" data-act="meal-pick" data-id="' + f.id + '">' +
        '<span>' + esc(f.name) + '</span><i>' + f.kcal + '</i></button>';
    }).join('');
    var custom = '<button class="ml-food custom' + (m.pickId === 'custom' ? ' on' : '') + '" data-act="meal-custom">' +
      '<span>‘' + esc(String(m.query || '').trim() || '직접 입력') + '’ 직접 넣기</span><i>kcal 직접</i></button>';
    return (chips || '<p class="tiny muted">맞는 메뉴가 없어요. 직접 넣기로 이름과 칼로리를 적어 주세요.</p>') + custom;
  }

  function mealLiveHtml() {
    var f = pickFood();
    if (!f) return '';
    var fit = C.mealFit(f, symOf(TODAY));
    var portion = state.meal.portion || 1;
    var kcal = Math.round(f.kcal * portion);
    var tone = fit.score >= 4 ? '' : fit.score >= 3 ? 'gold' : 'rose';
    return '<div class="ml-score"><span class="chip ' + tone + '">' + kcal + ' kcal</span>' +
      '<span class="ml-score-num">' + fit.score + '/5</span>' + dots(fit.score) +
      '<span class="ml-score-lab">' + esc(fit.level) + '</span></div>' +
      '<p class="ml-reason">' + esc(fit.reason) + '</p>';
  }

  function mealPick() {
    var m = state.meal, f = pickFood();
    if (!f) {
      return '<p class="tiny muted">메뉴를 고르면 칼로리와 5점 점수가 여기에 나옵니다.</p>' +
        '<p class="tiny muted">' + esc(mealCondLine()) + '</p>';
    }
    var portion = m.portion || 1;
    var inner = '<div class="ml-pick-top"><b>' + esc(f.name) + '</b>' +
      (f.custom ? '<span class="chip line">직접 입력</span>' : '<span class="tiny muted">1인분 ' + f.kcal + ' kcal</span>') + '</div>' +
      '<div class="filters small" style="margin:4px 0 2px">' + MEAL_PORTIONS.map(function (p) {
        return '<button data-act="meal-portion" data-v="' + p + '" class="' + (portion === p ? 'on' : '') + '">' +
          (p === 1 ? '1인분' : p + 'x') + '</button>';
      }).join('') + '</div>' +
      '<div id="ml-live">' + mealLiveHtml() + '</div>' +
      '<p class="tiny muted">' + esc(mealCondLine()) + '</p>';
    if (f.custom) {
      inner += '<div class="ml-custom"><label class="tiny muted" for="ml-kcal">1인분 칼로리 (모르면 비워 두세요 · 300kcal로 계산)</label>' +
        '<input class="tin" id="ml-kcal" type="number" min="0" step="10" inputmode="numeric" placeholder="300" value="' + esc(m.customKcal) + '"></div>';
    }
    return inner;
  }

  function mealSumHtml() {
    var s = mealSum();
    if (!s.n) return '<p class="tiny muted">오늘 기록이 아직 없습니다. 위에서 메뉴를 골라 담아 보세요.</p>';
    return '<div class="ml-sum-row"><span>오늘 <b>' + s.n + '끼</b></span>' +
      '<span>총 <b>' + s.kcal + ' kcal</b></span>' +
      '<span>평균 궁합 ' + dots(s.avg) + ' <b>' + s.avg + '/5</b></span></div>';
  }

  function mealListHtml() {
    var list = mealsOf(TODAY).slice().sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
    if (!list.length) return '';
    return '<div class="tiny muted" style="margin:10px 0 2px">오늘 기록</div>' + list.map(function (e) {
      return '<div class="ml-entry">' +
        (e.photo ? '<img class="ml-eimg" src="' + esc(e.photo) + '" alt="">' : '<span class="ml-eico">🍽️</span>') +
        '<div class="ml-ebody"><div class="ml-etop"><b>' + esc(e.name) + '</b>' +
        '<span class="chip line">' + esc(mealTypeName(e.mealType)) + '</span>' +
        '<span class="tiny muted">' + esc(e.time) + '</span></div>' +
        '<div class="ml-ekcal">' + (e.portion && e.portion !== 1 ? e.portion + 'x · ' : '') + (+e.kcal || 0) +
        ' kcal · ' + dots(+e.score) + ' <b>' + (+e.score || 0) + '/5</b></div>' +
        '<p class="ml-ereason">' + esc(e.reason) + '</p></div>' +
        '<button class="ml-x" data-act="meal-del" data-id="' + esc(e.id) + '" aria-label="기록 지우기">✕</button></div>';
    }).join('');
  }

  function paintMealBox() {
    var box = $('#meal-card');
    if (box) box.innerHTML = mealInner();
  }
  function paintMealResults() { var el = $('#ml-results'); if (el) el.innerHTML = mealResults(); }
  function paintMealPick() { var el = $('#ml-pick'); if (el) el.innerHTML = mealPick(); }
  function paintMealLive() { var el = $('#ml-live'); if (el) el.innerHTML = mealLiveHtml(); }

  function onMealType(v) { state.meal.type = v; paintMealBox(); }
  function onMealCat(v) { state.meal.cat = v; paintMealBox(); }
  function onMealPortion(p) { state.meal.portion = p; paintMealPick(); }
  function onMealPick(id) { state.meal.pickId = id; paintMealResults(); paintMealPick(); }
  function onMealCustom() {
    var m = state.meal;
    m.pickId = 'custom';
    m.customName = String(m.query || '').trim();
    paintMealResults();
    paintMealPick();
    toast('이름과 칼로리를 확인하고 담아 주세요');
  }
  function onMealQuery(v) {
    var m = state.meal;
    m.query = v;
    var exact = C.mealByName(v);
    if (exact) m.pickId = exact.id;
    else if (m.pickId && m.pickId !== 'custom') m.pickId = null;
    if (m.pickId === 'custom') m.customName = String(v || '').trim();
    paintMealResults();
    paintMealPick();
  }

  /* 사진 — 이름에서 음식 낱말을 찾아 메뉴를 미리 골라 줍니다 (픽셀 판별 아님) */
  function guessFoodFromName(name) {
    var s = String(name || '');
    if (!s) return null;
    for (var i = 0; i < C.MEALS.length; i++) {
      var f = C.MEALS[i];
      if (s.indexOf(f.name.replace(/\s+/g, '')) >= 0 || s.indexOf(f.name) >= 0) return f;
    }
    return null;
  }
  function shrinkImage(img) {
    try {
      var maxW = 480;
      var w = img.width || maxW, h = img.height || maxW;
      var r = Math.min(1, maxW / w);
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * r));
      cv.height = Math.max(1, Math.round(h * r));
      var g = cv.getContext && cv.getContext('2d');
      if (!g) return '';
      g.drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }
  function onMealFile(input) {
    var file = input && input.files && input.files[0];
    if (!file) return;
    var hit = guessFoodFromName(file.name);
    if (hit) {
      state.meal.pickId = hit.id;
      state.meal.query = hit.name;
    }
    var take = function (dataUrl) {
      state.meal.photo = dataUrl || null;
      paintMealBox();
      if (hit) toast('사진 이름에서 ‘' + hit.name + '’을(를) 찾아 점수를 계산했어요');
      else toast('사진을 붙였습니다. 메뉴를 골라 주세요');
    };
    if (typeof FileReader === 'undefined') { take(null); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var raw = String(fr.result || '');
      if (typeof Image === 'undefined') { take(raw); return; }
      var img = new Image();
      img.onload = function () { take(shrinkImage(img) || raw); };
      img.onerror = function () { take(raw); };
      img.src = raw;
    };
    try { fr.readAsDataURL(file); } catch (e) { take(null); }
  }

  function onMealSave() {
    var f = pickFood();
    if (!f) { toast('먹은 음식을 먼저 골라 주세요'); return; }
    var fit = C.mealFit(f, symOf(TODAY));
    var portion = state.meal.portion || 1;
    var entry = {
      id: 'm' + Date.now() + Math.floor(Math.random() * 1000),
      time: hhmm(), mealType: state.meal.type, name: f.name, portion: portion,
      kcal: Math.round(f.kcal * portion), score: fit.score, reason: fit.reason,
      tags: f.tags || [], photo: state.meal.photo || null
    };
    var list = mealsOf(TODAY).slice();
    list.push(entry);
    store.meals[TODAY] = list;
    var kept = save();
    if (!kept && entry.photo) {
      entry.photo = null;
      kept = save();
      toast('사진은 저장 공간이 모자라 빼고, 기록은 담았습니다');
    } else if (!kept) {
      toast('이 브라우저에는 저장하지 못했습니다');
    } else {
      toast(f.name + ' · ' + entry.kcal + 'kcal · ' + fit.score + '/5 담았습니다');
    }
    state.meal = { type: state.meal.type, query: '', pickId: null, customName: '', customKcal: '', portion: 1, photo: null, cat: state.meal.cat };
    paintMealBox();
  }

  function onMealDel(id) {
    if (!confirm('이 음식 기록을 지울까요?')) return;
    store.meals[TODAY] = mealsOf(TODAY).filter(function (e) { return e.id !== id; });
    save();
    paintMealBox();
    toast('기록을 지웠습니다');
  }

  /* ── 스트레칭 타이머 ── */
  function routine() {
    var r = C.STRETCH.filter(function (x) { return x.id === state.stId; });
    return r.length ? r[0] : C.STRETCH[0];
  }
  function cueAt(r, elapsed) {
    var cue = r.cues[0];
    for (var i = 0; i < r.cues.length; i++) if (elapsed >= r.cues[i].at) cue = r.cues[i];
    return cue.text;
  }
  function paintTimer() {
    var r = routine();
    var remain = timer.running ? Math.max(0, (timer.endAt - Date.now()) / 1000) : r.total;
    var rem = $('#st-remain'); if (rem) rem.textContent = Math.ceil(remain);
    var arc = $('#st-arc');
    if (arc) {
      var c2 = 2 * Math.PI * 52;
      arc.style.strokeDasharray = c2;
      arc.style.strokeDashoffset = c2 * (1 - (remain / r.total));
    }
    var nm = $('#st-name'); if (nm) nm.textContent = r.icon + ' ' + r.title;
    var cue = $('#st-cue'); if (cue) cue.textContent = timer.running ? cueAt(r, r.total - remain) : r.cues[0].text;
    var meta = $('#st-meta'); if (meta) meta.textContent = timer.set + '/' + r.sets + '세트 · ' + r.total + '초 · ' + r.target;
    var steps = $('#st-steps');
    if (steps) steps.innerHTML = r.steps.map(function (s, i) { return '<li><b>' + (i + 1) + '</b><span>' + esc(s) + '</span></li>'; }).join('');
    var btn = $('#st-btn'); if (btn) btn.textContent = timer.running ? '진행 중' : (timer.set > 1 ? timer.set + '세트 시작' : '시작');
  }
  function startTimer() {
    if (timer.running) return;
    var r = routine();
    timer.total = r.total;
    timer.endAt = Date.now() + r.total * 1000;
    timer.running = true;
    if (!timer.id) timer.id = setInterval(tick, 200);
    paintTimer();
  }
  function stopTimer() {
    timer.running = false;
    if (timer.id) { clearInterval(timer.id); timer.id = null; }
    paintTimer();
  }
  function tick() {
    if (!timer.running) return;
    paintTimer();
    if (Date.now() >= timer.endAt) finishSet();
  }
  function finishSet() {
    var r = routine();
    stopTimer();
    if (typeof navigator !== 'undefined' && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { } }
    if (timer.set < r.sets) { timer.set += 1; toast('한 세트 완료 · ' + timer.set + '세트째 준비'); }
    else {
      var list = store.stretch[TODAY] || [];
      if (list.indexOf(r.id) < 0) list.push(r.id);
      store.stretch[TODAY] = list;
      save();
      timer.set = 1;
      toast('오늘 ' + r.title + ' 완료');
      var doneEl = $('.st-done');
      if (doneEl) doneEl.textContent = '오늘 완료: ' + list.map(function (id) {
        var x = C.STRETCH.filter(function (y) { return y.id === id; })[0];
        return x ? x.title : id;
      }).join(', ');
    }
    paintTimer();
    renderReminders();
  }

  /* ══ 4. 오늘의 날씨 & 옷차림 ═══════════════════════ */
  function renderWeather() {
    var html = head(4, '오늘의 날씨 & 옷차림', W.PLACE.name);
    if (state.weatherState === 'loading') {
      html += '<div class="card"><p class="muted small">춘천 날씨를 불러오는 중입니다…</p></div>';
      $('#sec-weather').innerHTML = html;
      return;
    }
    var w = state.weather, info = W.codeInfo(w.code), outfit = W.outfit(w), live = w.source === 'live';
    html += '<div class="card">' +
      '<div class="wx-top"><div>' +
      '<div class="wx-now"><b>' + w.morning + '</b><span>°C · 오전 8시</span></div>' +
      '<div class="wx-sky">' + info.text + ' · 최저 ' + w.tmin + '° / 최고 ' + w.tmax + '°</div>' +
      '</div><div class="wx-icon">' + info.icon + '</div></div>' +
      '<div class="wx-meta">' +
      '<span class="chip ' + (w.rain >= 30 ? 'blue' : 'line') + '">☂️ 강수 ' + w.rain + '%</span>' +
      '<span class="chip ' + (w.air === 'bad' ? 'rose' : w.air === 'good' ? '' : 'gold') + '">' + W.airLabel(w.air) + ' · PM10 ' + (w.pm10 == null ? '-' : w.pm10) + '</span>' +
      '<span class="chip line">' + (live ? '실시간 · 오픈메테오' : '기본값') + '</span></div>' +
      '<div class="hourly">' + (w.hourly || []).map(function (h) {
        return '<div><span>' + h.h + '시</span><b>' + h.t + '°</b><span class="ic">' + W.codeInfo(h.code).icon + '</span></div>';
      }).join('') + '</div></div>';

    html += '<div class="card"><h4>오늘의 옷차림</h4>' +
      '<p class="small">' + esc(outfit.line) + '</p>' +
      '<div class="layers">' + outfit.layers.map(function (l) {
        return '<div class="layer"><div class="lab">' + esc(l.label) + '</div><div class="val">' + esc(l.value) + '</div></div>';
      }).join('') + '</div>' +
      outfit.notes.map(function (n) { return '<div class="note-line"><span>👕</span><span>' + esc(n) + '</span></div>'; }).join('') +
      '<div class="note-line"><span>' + outfit.rainIcon + '</span><span>' + esc(outfit.rainText) + '</span></div>' +
      '<div class="note-line"><span>' + outfit.airIcon + '</span><span>' + esc(outfit.airText) + '</span></div>' +
      '<div class="tiny muted" style="margin-top:12px">외출·등교 준비물</div>' +
      '<div class="prep">' + outfit.prep.map(function (p) { return '<span>' + p.icon + ' ' + esc(p.text) + '</span>'; }).join('') + '</div></div>';

    html += '<p class="tiny muted" style="margin:2px 4px 0">춘천시 기준 · Open-Meteo 실시간 예보. 아침 기온으로 한 벌만 추천합니다.</p>';
    $('#sec-weather').innerHTML = html;
  }

  /* ══ 5. 통합 스케줄표 (개인 · 신랑 근무 · 생리) ══════ */
  function relDay(iso) {
    var d = P.diffDays(TODAY, iso);
    if (d === 0) return '오늘';
    if (d === 1) return '내일';
    if (d === -1) return '어제';
    if (d > 1 && d < 7) return d + '일 뒤';
    return '';
  }

  function renderSchedule() {
    if (state.scY == null) { var t = F.parseISO(TODAY); state.scY = t.y; state.scM = t.m; }
    var rep = periodRep();
    var html = head(5, '통합 스케줄표', '일정 · 근무 · 수업 · 생리');
    html += '<div class="filters">' +
      [['all', '전체'], ['me', '👩 개인 일정'], ['class', '🧾 국비 수업'], ['husband', '🧑 신랑 근무'], ['period', '🩸 생리·가임기']].map(function (f) {
        return '<button data-act="sched-filter" data-v="' + f[0] + '" class="' + (state.schedFilter === f[0] ? 'on' : '') + '">' + f[1] + '</button>';
      }).join('') + '</div>';
    html += reminderCard();
    html += cycleBar();
    html += periodBar(rep);
    html += '<div class="card">' + unifiedCalendar(rep) + '</div>';
    html += '<div class="card">' + selPanel(rep) + '</div>';
    html += '<div class="card">' + schedForm() + '</div>';
    html += '<div class="card tight">' + upcomingPanel() + '</div>';
    if (state.periodOpen) html += periodManage(rep);
    $('#sec-schedule').innerHTML = html;
  }

  /* ── 알림 ── */
  function evDateTime(e) {
    var t = e.time || '09:00', hm = String(t).split(':');
    var p = F.parseISO(e.date);
    return new Date(p.y, p.m - 1, p.d, +hm[0] || 0, +hm[1] || 0);
  }
  function alertAt(e) {
    if (!e.remind) return null;
    var dt = evDateTime(e);
    if (e.remind === 'prev21') return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - 1, 21, 0);
    return new Date(dt.getTime() - (+e.remind) * 60000);
  }
  function dueReminders(now) {
    now = now || new Date();
    var out = [];
    eventsAll().forEach(function (e) {
      if (e.type !== 'me' || !e.remind || e.done) return;
      var a = alertAt(e);
      if (!a) return;
      var dt = evDateTime(e);
      if (now >= a && now.getTime() <= dt.getTime() + 60 * 60000) out.push({ e: e, at: a, dt: dt });
    });
    return out.sort(function (x, y) { return x.dt - y.dt; });
  }
  function remText(r) {
    var t = r.e.time || '';
    var when = P.pretty(r.e.date) + (t ? ' ' + t : '');
    var mins = Math.round((r.dt - new Date()) / 60000);
    var lead = mins > 60 ? Math.round(mins / 60) + '시간 뒤' : mins > 0 ? mins + '분 뒤' : '지금';
    return '<b>' + esc(r.e.title) + '</b> · ' + esc(when) + ' <span class="tiny muted">(' + lead + ')</span>';
  }
  function reminderCard() {
    var due = dueReminders();
    var perm = notifState();
    var on = store.notif && perm === 'granted';
    var label = perm === 'unsupported' ? '알림 지원 안 됨'
      : on ? '🔔 브라우저 알림 켜짐' : perm === 'denied' ? '🔕 브라우저에서 차단됨' : '🔔 브라우저 알림 켜기';
    return '<div class="card tight rem-card">' +
      '<div class="sel-head"><h4>🔔 다가오는 개인 일정 알림</h4>' +
      '<button class="linkbtn" data-act="notif-toggle">' + label + '</button></div>' +
      (due.length ? due.slice(0, 3).map(function (r) {
        return '<div class="rem-row">🔔 ' + remText(r) + '</div>';
      }).join('') : '<p class="tiny muted">지금 울릴 알림은 없습니다. 개인 일정을 넣을 때 알림을 고를 수 있어요.</p>') +
      '<div class="btnrow" style="margin-top:8px">' +
      '<button class="btn small ghost" data-act="ics">📥 캘린더에 저장 (.ics)</button>' +
      '<span class="tiny muted">탭이 열려 있을 때 알림이 울립니다</span></div></div>';
  }
  function notifState() {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  }
  function checkReminders() {
    var due = dueReminders();
    due.forEach(function (r) {
      var key = r.e.id + '|' + r.e.date + '|' + r.e.remind;
      if (notified[key]) return;
      notified[key] = 1;
      toast('🔔 ' + r.e.title + ' · ' + (r.e.time || '시간 미정') + ' ' + (P.diffDays(TODAY, r.e.date) === 0 ? '오늘' : P.short(r.e.date)));
      if (store.notif && notifState() === 'granted') {
        try {
          new Notification('진아님 개인 일정', { body: r.e.title + ' · ' + (r.e.time || '') + ' ' + P.pretty(r.e.date), tag: key });
        } catch (e) { }
      }
    });
    renderReminders();
  }
  function renderReminders() {
    var bar = $('#reminder-bar');
    if (!bar) return;
    var due = dueReminders();
    if (!due.length) { bar.hidden = true; bar.innerHTML = ''; return; }
    bar.hidden = false;
    bar.innerHTML = '<div class="rem-bar-inner">🔔 ' + due.slice(0, 2).map(remText).join(' &nbsp;·&nbsp; ') +
      '<a href="#sec-schedule" class="rem-more" data-tab="sec-schedule">일정 보기</a></div>';
  }

  /* ── 신랑 4일 순환 ── */
  function cycleBar() {
    var cy = store.sched.cycle || { on: false, anchor: '2026-12-01', pattern: ['주', '야', '휴', '일'] };
    var h = husbandOn(TODAY);
    var seq = ['주', '야', '휴', '일'].map(function (x) {
      return '<b class="sh lg s-' + shiftKey(x) + '">' + x + '</b>';
    }).join('<span class="arrow">→</span>');
    return '<div class="card tight cycle-card">' +
      '<div class="sel-head"><h4>🔄 신랑 4일 순환</h4>' +
      '<button class="linkbtn" data-act="cycle-toggle">' + (cy.on ? '자동 채우기 끄기' : '자동 채우기 켜기') + '</button></div>' +
      '<div class="cycle-seq">' + seq + '<span class="tiny muted">&nbsp;· 기준 ' + P.short(cy.anchor) + ' 주</span></div>' +
      '<p class="small" style="margin:6px 0 0">' + (cy.on
        ? '오늘은 <b>' + esc(h ? h.shift : '-') + '</b>. 달력의 날짜를 눌러 <b>✎</b>를 누르면 그날만 근무를 덮어쓸 수 있어요.'
        : '자동 채우기가 꺼져 있어 직접 넣은 근무만 보입니다.') + '</p></div>';
  }

  /* ── 생리 요약 바 ── */
  function periodBar(rep) {
    if (rep.status === 'empty') return '';
    var dday = rep.dDay > 0 ? 'D-' + rep.dDay : rep.dDay === 0 ? 'D-DAY' : 'D+' + Math.abs(rep.dDay);
    return '<div class="card tight pbar">' +
      '<div class="pbar-row"><span class="ptag">🩸 다음 생리</span>' +
      '<span><b>' + P.pretty(rep.nextStart) + '</b> · ' + dday + ' · 변동 ' + P.short(rep.rangeStart) + '~' + P.short(rep.rangeEnd) + ' · ' + rep.avgPeriod + '일</span></div>' +
      '<div class="pbar-row"><span class="ptag sage">🌿 가임기</span>' +
      '<span>' + P.short(rep.fertileStart) + '~' + P.short(rep.fertileEnd) + ' · 배란 <b>' + P.short(rep.ovulation) + '</b> · 주기 ' + rep.cycleDay + '일째</span></div>' +
      '<div class="pbar-row"><span class="ptag plain">평균</span>' +
      '<span>' + rep.avgCycle + '일 (범위 ' + rep.minCycle + '~' + rep.maxCycle + '일)</span>' +
      '<button class="linkbtn" data-act="period-toggle">' + (state.periodOpen ? '접기' : '＋ 생리일 추가') + '</button></div>' +
      '</div>';
  }

  function periodManage(rep) {
    var rows = rep.records.slice().reverse().map(function (r, i) {
      var idx = rep.records.length - 1 - i;
      var len = P.diffDays(r.start, r.end) + 1;
      var cyc = idx > 0 ? P.diffDays(rep.records[idx - 1].start, r.start) : null;
      var out = cyc != null && (cyc < 21 || cyc > 45);
      return '<div class="hrow">' +
        '<div class="d"><b>' + F.parseISO(r.start).m + '월 ' + F.parseISO(r.start).d + '일 – ' +
        F.parseISO(r.end).m + '월 ' + F.parseISO(r.end).d + '일</b>' +
        '<span class="len">' + len + '일</span></div>' +
        (cyc != null ? '<span class="cyc' + (out ? ' out' : '') + '">' + cyc + '</span>' : '<span></span>') +
        '<button class="del" data-act="p-del" data-i="' + idx + '" aria-label="기록 삭제">✕</button></div>';
    }).join('');

    return '<div class="card">' +
      '<div class="sel-head"><h4>🩸 생리 기록</h4><span class="tiny muted">주기 21~45일만 평균 반영</span></div>' +
      '<div class="hist">' + rows + '</div>' +
      (rep.outliers.length ? '<p class="tiny muted" style="margin-top:6px">55일처럼 긴 주기는 평균에서 빼고 계산했습니다.</p>' : '') +
      '<div class="form-row">' +
      '<div><label for="p-start">시작일</label><input type="date" id="p-start" value="' + esc(state.form.start) + '" max="' + TODAY + '"></div>' +
      '<div><label for="p-end">마지막 날</label><input type="date" id="p-end" value="' + esc(state.form.end) + '" max="' + TODAY + '"></div></div>' +
      '<div class="btnrow"><button class="btn small rose" data-act="p-add">추가하기</button>' +
      '<button class="btn small ghost" data-act="p-reset">기본 기록으로</button></div></div>';
  }

  /* ── 통합 달력 ── */
  function unifiedCalendar(rep) {
    var y = state.scY, m = state.scM;
    var pad = new Date(y, m - 1, 1).getDay();
    var dim = new Date(y, m, 0).getDate();
    var cells = [], i;
    for (i = 0; i < pad; i++) cells.push(null);
    for (i = 1; i <= dim; i++) {
      var iso = y + '-' + S.pad2(m) + '-' + S.pad2(i);
      var tags = (state.schedFilter === 'all' || state.schedFilter === 'period')
        ? P.tagsFor(iso, rep).filter(function (t) { return t !== 'today' && t !== 'pms'; }) : [];
      var mine = state.schedFilter === 'period' ? [] : eventsAll().filter(function (e) {
        return e.date === iso && e.type === 'me' && matchFilter(e);
      });
      if (classOn(iso) && matchFilter({ type: 'class' })) mine = mine.concat([classEvent(iso)]);
      var hub = (state.schedFilter === 'all' || state.schedFilter === 'husband') ? husbandOn(iso) : null;
      cells.push({ day: i, iso: iso, tags: tags, mine: mine, hub: hub });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    while (cells.length < 35) cells.push(null);

    var dows = ['일', '월', '화', '수', '목', '금', '토'].map(function (d, k) {
      return '<div class="dow' + (k === 0 ? ' sun' : k === 6 ? ' sat' : '') + '">' + d + '</div>';
    }).join('');

    var body = cells.map(function (c) {
      if (!c) return '<div class="day pad"></div>';
      var cls = ['day'];
      if (c.tags.indexOf('period') >= 0) cls.push('period');
      else if (c.tags.indexOf('predicted') >= 0) cls.push('predicted');
      else if (c.tags.indexOf('ovulation') >= 0) cls.push('ovu');
      else if (c.tags.indexOf('fertile') >= 0) cls.push('fertile');
      if (c.iso === TODAY) cls.push('today');
      if (c.iso === state.selDate) cls.push('sel');
      var star = c.tags.indexOf('ovulation') >= 0 ? '<span class="star">★</span>' : '';
      var badge = c.hub ? '<span class="sh s-' + shiftKey(c.hub.shift) + '">' + esc(c.hub.shift) + '</span>' : '';
      var label = '';
      if (c.mine.length) {
        var t0 = String(c.mine[0].short || c.mine[0].title);
        label = '<span class="evt">' + esc(t0.length > 4 ? t0.slice(0, 4) : t0) + (c.mine.length > 1 ? '+' : '') + '</span>';
      }
      return '<button class="' + cls.join(' ') + '" data-act="sched-day" data-iso="' + c.iso + '" aria-label="' + c.iso + '">' +
        star + '<span class="n">' + c.day + '</span>' + label + badge + '</button>';
    }).join('');

    return '<div class="cal-top"><b>' + y + '년 ' + m + '월</b>' +
      '<div class="cal-nav"><button data-act="scal" data-v="-1" aria-label="이전 달">‹</button>' +
      '<button data-act="scal" data-v="1" aria-label="다음 달">›</button></div></div>' +
      '<div class="cal">' + dows + body + '</div>' +
      '<div class="legend">' +
      '<span><i class="l-me"></i>개인</span>' +
      (COURSE ? '<span><i class="l-class"></i>국비 수업</span>' : '') +
      '<span><b class="sh lg s-ju">주</b><b class="sh lg s-ya">야</b><b class="sh lg s-hyu">휴</b><b class="sh lg s-il">일</b>신랑 근무</span>' +
      '<span><i class="l-period"></i>생리</span><span><i class="l-pred"></i>생리 예상</span>' +
      '<span><i class="l-fert"></i>가임기</span><span><i class="l-ovu"></i>배란 ★</span>' +
      '</div>' +
      '<p class="tiny muted" style="margin-top:6px">검은 테두리 오늘 · 회색 테두리 선택한 날</p>';
  }

  function evRow(e) {
    var bits = [];
    if (e.time) bits.push(e.time);
    if (e.note) bits.push(e.note);
    var rem = e.remind ? (REMIND.filter(function (x) { return x[0] === e.remind; })[0] || ['', ''])[1] : '';
    if (e.remind) bits.push('🔔 ' + rem);
    var badge = e.type === 'husband' && e.shift
      ? '<b class="sh s-' + shiftKey(e.shift) + '">' + esc(e.shift) + '</b> ' : '';
    var btns = e.cls ? '<span class="tiny muted crs-tag">국비 과정</span>'
      : '<button data-act="sched-edit" data-id="' + e.id + '" aria-label="고치기">✎</button>' +
        (e.cycle ? '' : '<button data-act="sched-done" data-id="' + e.id + '" aria-label="완료">✓</button>' +
          '<button data-act="sched-del" data-id="' + e.id + '" aria-label="지우기">✕</button>');
    return '<div class="ev-row ' + e.type + (e.done ? ' done' : '') + (e.cycle ? ' cyc' : '') + '">' +
      '<span class="bar"></span>' +
      '<span class="ev-main"><b>' + badge + esc(e.title) + '</b>' +
      '<span class="tiny muted">' + esc(bits.join(' · ')) + '</span>' +
      (e.sample ? '<span class="tiny sample">예시</span>' : '') + '</span>' +
      '<span class="ev-btns">' + btns + '</span></div>';
  }

  function selPanel(rep) {
    var evs = eventsOn(state.selDate);
    var rel = relDay(state.selDate);
    var tags = (state.schedFilter === 'all' || state.schedFilter === 'period')
      ? P.tagsFor(state.selDate, rep).filter(function (t) { return t !== 'today'; }) : [];
    var tagName = { period: '생리 중', predicted: '생리 예상', fertile: '가임기', ovulation: '배란 예정', pms: 'PMS 시작' };
    var tagHtml = tags.map(function (t) {
      return '<span class="chip ' + (t === 'period' || t === 'predicted' ? 'rose' : '') + '">' + (tagName[t] || t) + '</span>';
    }).join('');
    return '<div class="sel-head"><h4>' + P.pretty(state.selDate) + '</h4>' +
      '<span>' + (rel ? '<span class="chip line">' + rel + '</span> ' : '') + tagHtml + '</span></div>' +
      (evs.length ? evs.map(evRow).join('') : '<p class="tiny muted">이 날은 일정이 없습니다. 아래에서 추가해 보세요.</p>');
  }

  function schedForm() {
    var f = state.form2;
    var editing = state.editing ? eventsAll().filter(function (e) { return e.id === state.editing; })[0] : null;
    var shiftChips = f.type === 'husband'
      ? '<div class="filters small" style="margin:8px 0 2px">' + SHIFTS.map(function (s) {
        return '<button data-act="sched-shift" data-v="' + s + '" class="' + (f.shift === s ? 'on' : '') + '">' +
          '<b class="sh s-' + shiftKey(s) + '">' + s + '</b> ' + esc(shiftTitle(s)) + '</button>';
      }).join('') + '</div>' : '';
    var remChips = f.type === 'me'
      ? '<div class="filters small" style="margin:8px 0 2px">' + REMIND.map(function (r) {
        return '<button data-act="sched-remind" data-v="' + r[0] + '" class="' + (f.remind === r[0] ? 'on' : '') + '">' + r[1] + '</button>';
      }).join('') + '</div>' : '';
    return '<div class="sel-head"><h4>' + (editing ? '일정 고치기' : '＋ 일정 추가') + '</h4>' +
      (editing ? '<button class="linkbtn" data-act="sched-cancel">취소</button>' : '') + '</div>' +
      '<div class="filters small" style="margin-bottom:8px">' +
      '<button data-act="sched-type" data-v="me" class="' + (f.type === 'me' ? 'on' : '') + '">👩 개인 일정</button>' +
      '<button data-act="sched-type" data-v="husband" class="' + (f.type === 'husband' ? 'on' : '') + '">🧑 신랑 근무</button></div>' +
      shiftChips +
      '<div class="form-row">' +
      '<div><label for="sc-date">날짜</label><input type="date" id="sc-date" value="' + esc(f.date) + '"></div>' +
      '<div><label for="sc-time">시간 (선택)</label><input type="time" id="sc-time" value="' + esc(f.time) + '"></div></div>' +
      '<input class="tin" id="sc-title" placeholder="일정 이름 (예: 면접, 병원, 야간 근무)" value="' + esc(f.title) + '">' +
      '<input class="tin" id="sc-note" placeholder="메모 (선택)" value="' + esc(f.note) + '">' +
      remChips +
      '<div class="btnrow" style="margin-top:10px">' +
      '<button class="btn small ' + (f.type === 'husband' ? 'blue' : '') + '" data-act="sched-save">' + (editing ? '수정 저장' : '+ 추가하기') + '</button>' +
      '<span class="tiny muted">' + (f.type === 'husband' ? '신랑 근무는 파란색' : '개인 일정은 분홍색') + '</span></div>';
  }

  function upcomingPanel() {
    var limit = isoAdd(TODAY, 30);
    var meList = eventsAll().filter(function (e) {
      return e.type !== 'husband' && e.date >= TODAY && e.date <= limit && matchFilter(e);
    });
    if (COURSE && matchFilter({ type: 'class' })) {
      (COURSE.dates || []).forEach(function (iso) {
        if (iso >= TODAY && iso <= limit) meList.push(classEvent(iso));
      });
    }
    meList = meList.sort(function (a, b) {
      return (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99'));
    }).slice(0, 8);

    var rows = '', lastDate = '';
    meList.forEach(function (e) {
      if (e.date !== lastDate) {
        rows += '<div class="up-day"><b>' + P.short(e.date) + '</b> ' + (relDay(e.date) || '') + '</div>';
        lastDate = e.date;
      }
      rows += evRow(e);
    });
    if (!meList.length) rows = '<p class="tiny muted">앞으로 30일 동안 잡힌 개인 일정이 없습니다.</p>';

    var strip = '';
    if (state.schedFilter === 'all' || state.schedFilter === 'husband') {
      strip = '<div class="hub-strip">' + [0, 1, 2, 3, 4, 5, 6].map(function (d) {
        var iso = isoAdd(TODAY, d);
        var h = husbandOn(iso);
        var wd = ['일', '월', '화', '수', '목', '금', '토'][F.parseISO(iso) ? new Date(F.parseISO(iso).y, F.parseISO(iso).m - 1, F.parseISO(iso).d).getDay() : 0];
        return '<div class="hs' + (iso === TODAY ? ' today' : '') + '"><span>' + F.parseISO(iso).d + '<i>' + wd + '</i></span>' +
          '<b class="sh lg ' + (h ? 's-' + shiftKey(h.shift) : '') + '">' + (h ? esc(h.shift) : '-') + '</b></div>';
      }).join('') + '</div>';
    }

    return '<div class="sel-head"><h4>앞으로 30일</h4><span class="tiny muted">일정 ' + meList.length + '건</span></div>' +
      rows +
      (strip ? '<div class="tiny muted" style="margin-top:12px">신랑 근무 (앞으로 7일)</div>' + strip : '');
  }

  function schedSave() {
    var f = state.form2, title = (f.title || '').trim();
    if (!f.date) { toast('날짜를 골라 주세요'); return; }
    if (!title) { toast('일정 이름을 적어 주세요'); return; }
    if (state.editing) {
      var ev = eventsAll().filter(function (e) { return e.id === state.editing; })[0];
      if (ev) {
        ev.date = f.date; ev.type = f.type; ev.title = title;
        ev.shift = f.shift; ev.time = f.time; ev.note = f.note; ev.remind = f.remind;
      }
      state.editing = null;
      toast('일정을 고쳤습니다');
    } else {
      eventsAll().push({
        id: 'e' + Date.now() + Math.floor(Math.random() * 1000),
        date: f.date, type: f.type, title: title,
        shift: f.shift, time: f.time, note: f.note,
        remind: f.type === 'me' ? f.remind : '', done: false
      });
      toast(f.type === 'husband' ? '신랑 근무를 넣었습니다' : '일정을 넣었습니다');
    }
    save();
    state.form2 = { type: f.type, date: f.date, title: '', shift: '', time: '', note: '', remind: '30' };
    state.selDate = f.date;
    renderSchedule();
    renderReminders();
  }

  /* .ics — 캘린더 앱으로 내보내기 */
  function buildICS() {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    function stamp(d) {
      return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
    }
    var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jina-care//KO', 'CALSCALE:GREGORIAN'];
    var rep = periodRep();
    eventsAll().forEach(function (e, i) {
      var start = evDateTime(e);
      var end = new Date(start.getTime() + (e.type === 'husband' ? 8 : 1) * 3600000);
      lines.push('BEGIN:VEVENT');
      lines.push('UID:jina-care-' + (e.id || i) + '@local');
      lines.push('DTSTAMP:' + stamp(new Date()));
      lines.push('DTSTART:' + stamp(start));
      lines.push('DTEND:' + stamp(end));
      lines.push('SUMMARY:' + (e.type === 'husband' ? '[신랑] ' : '') + e.title);
      if (e.note) lines.push('DESCRIPTION:' + String(e.note).replace(/[\r\n]+/g, ' '));
      lines.push('END:VEVENT');
    });
    if (COURSE && COURSE.dates) {
      COURSE.dates.forEach(function (iso) {
        var s = evDateTime({ date: iso, time: COURSE.time });
        var e2 = evDateTime({ date: iso, time: COURSE.timeEnd });
        lines.push('BEGIN:VEVENT');
        lines.push('UID:jina-care-class-' + iso + '@local');
        lines.push('DTSTAMP:' + stamp(new Date()));
        lines.push('DTSTART:' + stamp(s));
        lines.push('DTEND:' + stamp(e2));
        lines.push('SUMMARY:[국비] ' + COURSE.shortName);
        lines.push('LOCATION:' + COURSE.addr);
        lines.push('DESCRIPTION:' + COURSE.name + ' · ' + COURSE.org);
        lines.push('END:VEVENT');
      });
    }
    if (rep.nextStart) {
      [[rep.nextStart, rep.nextEnd, '생리 예상'], [rep.fertileStart, rep.fertileEnd, '가임기'], [rep.ovulation, rep.ovulation, '배란 예정']].forEach(function (x, i) {
        var s = P.parseISO(x[0]), en = P.parseISO(x[1]);
        lines.push('BEGIN:VEVENT');
        lines.push('UID:jina-care-period-' + i + '@local');
        lines.push('DTSTAMP:' + stamp(new Date()));
        lines.push('DTSTART;VALUE=DATE:' + s.getFullYear() + pad(s.getMonth() + 1) + pad(s.getDate()));
        lines.push('DTEND;VALUE=DATE:' + en.getFullYear() + pad(en.getMonth() + 1) + pad(en.getDate() + 1));
        lines.push('SUMMARY:' + x[2]);
        lines.push('END:VEVENT');
      });
    }
    lines.push('END:VCALENDAR');
    return lines.join('\r\n');
  }
  function downloadICS() {
    try {
      var blob = new Blob([buildICS()], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'jina-care-' + TODAY + '.ics';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
      toast('캘린더 파일을 만들었습니다');
    } catch (e) { toast('이 브라우저에서는 저장이 막혔습니다'); }
  }

  /* ══ 6. 아이랑 데이트 ══════════════════════════════ */
  function renderKids() {
    var html = head(6, '아이랑 데이트', '초등 무료 행사·체험');
    html += '<p class="tiny muted" style="margin:-2px 4px 10px">공식 안내로 확인한 무료 프로그램만 모았습니다. 날짜·접수는 바뀔 수 있으니 링크에서 꼭 확인하세요.</p>';
    html += '<div class="filters">' + C.KIDS_REGIONS.map(function (r) {
      return '<button data-act="kids-filter" data-v="' + r[0] + '" class="' + (state.kidsFilter === r[0] ? 'on' : '') + '">' + r[1] + '</button>';
    }).join('') + '</div>';

    var list = C.KIDS.filter(function (k) { return state.kidsFilter === 'all' || k.region === state.kidsFilter; });
    var regionName = { chuncheon: '춘천·강원', seoul: '서울·경기', nation: '전국' };
    html += list.map(function (k) {
      var d = k.date ? P.pretty(k.date, false) : '';
      return '<article class="kd-card">' +
        '<div class="kd-top"><span class="chip ' + (k.region === 'chuncheon' ? '' : k.region === 'seoul' ? 'blue' : 'gold') + '">' + regionName[k.region] + '</span>' +
        '<span class="chip line">무료</span>' +
        (k.urgent ? '<span class="chip rose">' + esc(k.urgent) + '</span>' : '') +
        (d ? '<span class="kd-when">' + esc(d) + '</span>' : '') + '</div>' +
        '<h4>' + esc(k.title) + '</h4>' +
        '<p class="tiny muted" style="margin:-2px 0 8px">' + esc(k.org) + '</p>' +
        '<dl class="kd-kv">' +
        '<dt>대상</dt><dd>' + esc(k.target) + '</dd>' +
        '<dt>신청</dt><dd>' + esc(k.apply) + '</dd>' +
        '<dt>시간</dt><dd>' + esc(k.when) + '</dd>' +
        '<dt>장소</dt><dd>' + esc(k.where) + '</dd>' +
        '</dl>' +
        (k.note ? '<p class="kd-note">' + esc(k.note) + '</p>' : '') +
        '<div class="kd-actions">' +
        '<a class="btn small ghost" href="' + esc(k.link) + '" target="_blank" rel="noopener noreferrer">공식 안내 ↗</a>' +
        '<button class="btn small" data-act="kd-add" data-id="' + k.id + '">📅 스케줄에 담기</button>' +
        '</div></article>';
    }).join('');

    html += '<p class="tiny muted" style="margin:6px 4px 0">무료 행사는 대개 선착순이라 접수 시작 시각에 맞춰 신청하는 게 좋습니다. 담아 두면 통합 스케줄표에서 알림으로 알려 드립니다.</p>';
    $('#sec-kids').innerHTML = html;
  }

  function kidsAdd(id) {
    var k = C.KIDS.filter(function (x) { return x.id === id; })[0];
    if (!k) return;
    var title = '🎨 ' + k.title;
    var note = k.org + ' · ' + k.link;
    var time = '';
    var m = String(k.when).match(/(\d{1,2}):(\d{2})/);
    if (m) time = ('0' + m[1]).slice(-2) + ':' + m[2];
    if (k.date) {
      eventsAll().push({
        id: 'e' + Date.now() + Math.floor(Math.random() * 1000),
        date: k.date, type: 'me', title: title, shift: '', time: time,
        note: note, remind: 'prev21', done: false
      });
      save();
      state.selDate = k.date;
      var p = F.parseISO(k.date);
      state.scY = p.y; state.scM = p.m;
      renderSchedule(); renderReminders();
      toast('통합 스케줄표에 담았습니다 · ' + P.short(k.date));
    } else {
      state.form2 = { type: 'me', date: state.selDate, title: title, shift: '', time: time, note: note, remind: 'prev21' };
      renderSchedule();
      showTab('sec-schedule');
      toast('스케줄표에 채워 뒀습니다. 날짜를 확인하고 추가를 눌러 주세요');
    }
  }

  /* ══ 7. 공부·취업 ══════════════════════════════════ */
  function studyJobsList() { return (SD.jobs || []).slice(); }

  /* ── 2027년 1~2월 국비 수업 카드 (study-jobs.js course) ── */
  function fmtWon(n) { return String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원'; }
  function courseWeeks() {
    var groups = [], byKey = {};
    ((COURSE && COURSE.dates) || []).forEach(function (iso) {
      var p = F.parseISO(iso), dt = new Date(p.y, p.m - 1, p.d);
      var monday = isoAdd(iso, -((dt.getDay() + 6) % 7));
      if (!byKey[monday]) { byKey[monday] = { key: monday, dates: [] }; groups.push(byKey[monday]); }
      byKey[monday].dates.push(iso);
    });
    return groups;
  }
  function courseCard() {
    if (!COURSE) return '';
    var c = COURSE, wks = courseWeeks();
    var rows = wks.map(function (w, i) {
      var a = F.parseISO(w.dates[0]), b = F.parseISO(w.dates[w.dates.length - 1]);
      var dowA = WD[new Date(a.y, a.m - 1, a.d).getDay()], dowB = WD[new Date(b.y, b.m - 1, b.d).getDay()];
      var days = w.dates.map(function (iso) {
        var p = F.parseISO(iso);
        return '<i>' + WD[new Date(p.y, p.m - 1, p.d).getDay()] + '</i>';
      }).join('');
      return '<div class="crs-w"><span class="crs-wk">' + (i + 1) + '주차</span>' +
        '<b class="crs-range">' + a.m + '/' + a.d + '(' + dowA + ')~' + b.m + '/' + b.d + '(' + dowB + ')</b>' +
        '<span class="crs-days">' + days + '</span>' +
        '<i class="crs-h">' + w.dates.length * 4 + '시간</i></div>';
    }).join('');
    return '<article class="card sj-course" id="study-course">' +
      '<div class="crs-top"><span class="crs-badge">국비 · 내일배움카드</span>' +
        '<span class="tiny muted">고용24에서 직접 확인 · ' + esc(P.short(c.checkedOn)) + ' 기준</span></div>' +
      '<h4 class="crs-name">' + esc(c.name) + '</h4>' +
      '<dl class="kd-kv crs-kv">' +
        '<dt>기관</dt><dd>' + esc(c.org) + ' (' + esc(c.orgFrom) + ')<br>' + esc(c.addr) + '</dd>' +
        '<dt>기간</dt><dd>' + esc(P.pretty(c.start)) + ' ~ ' + esc(P.pretty(c.end)) + ' · ' + c.days + '일 · ' + c.hours + '시간</dd>' +
        '<dt>시간</dt><dd>평일 <b>' + esc(c.time) + '~' + esc(c.timeEnd) + '</b> (하루 4시간)</dd>' +
        '<dt>비용</dt><dd>총 ' + fmtWon(c.total) + ' 중 자비부담 <b>' + fmtWon(c.self) + '</b></dd>' +
        '<dt>교재</dt><dd>' + esc(c.books) + '</dd>' +
        '<dt>자격</dt><dd>' + esc(c.certs) + '</dd>' +
        '<dt>연락</dt><dd><a href="tel:' + String(c.phone).replace(/[^0-9]/g, '') + '">' + esc(c.phone) + '</a></dd>' +
      '</dl>' +
      '<div class="crs-tbl"><div class="crs-th">수업 시간표 <span class="tiny muted">' + wks.length + '주 · ' + c.days + '일</span></div>' +
        rows + '</div>' +
      '<p class="tiny muted crs-note">' + esc(c.offNote) + '</p>' +
      '<p class="tiny muted crs-note">' + esc(c.statusNote) + '</p>' +
      '<div class="btnrow">' +
        '<a class="btn small ghost" href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">고용24에서 보기 ↗</a>' +
        '<button class="btn small" data-act="course-open">📅 스케줄표 1월 보기</button></div>' +
      '</article>';
  }

  /* ── 내가 낸 지원과 그 뒤 일정 ── */
  function appliedJobs() {
    return (SD.jobs || []).filter(function (j) { return j.status && j.steps && j.steps.length; });
  }
  function stepEventId(j, s) { return 'step-' + j.id + '-' + String(s.date).replace(/-/g, ''); }
  function stepEvent(j, s) {
    return {
      id: stepEventId(j, s), date: s.date, type: 'me', shift: '', time: s.time || '',
      title: '📌 ' + s.label,
      short: s.short || s.label,
      note: j.org + (s.cond ? ' · 서류 합격 시' : '') + (s.detail ? ' · ' + s.detail : ''),
      remind: 'prev21', done: false, step: true
    };
  }
  function seedJobSteps(base) {
    base.seeded = Array.isArray(base.seeded) ? base.seeded : [];
    var changed = false;
    appliedJobs().forEach(function (j) {
      (j.steps || []).forEach(function (s) {
        if (!s.auto) return;
        var id = stepEventId(j, s);
        if (SUPERSEDED_STEPS[id]) return;   /* 확정된 고정 일정(fix-kordi-*)으로 대신 담았습니다 */
        if (base.seeded.indexOf(id) >= 0) return;
        base.seeded.push(id);
        changed = true;
        if (base.sched.events.filter(function (e) { return e.id === id; }).length) return;
        base.sched.events.push(stepEvent(j, s));
      });
    });
    return changed;
  }
  /* ── 옮겨 간 고정 일정 (12/30 → 12/31 재활센터 · 옛 공고 단계 → 확정된 개발원 일정) ──
     저장소에 옛 날짜로 담아 둔 예약은 지우고 새로 담는 대신, 그 자리에서 날짜·시간·제목·메모만
     옮깁니다. 진아님이 체크해 둔 완료 표시나 직접 고친 부분은 그대로 둡니다. */
  function migrateFixedEvents(base) {
    if (!base.sched || !Array.isArray(base.sched.events)) return false;
    base.seeded = Array.isArray(base.seeded) ? base.seeded : [];
    var changed = false;
    function hitOf(id) {
      return base.sched.events.filter(function (e) { return e.id === id; })[0];
    }
    function moveTo(hit, x) {
      hit.id = x.id; hit.date = x.date; hit.time = x.time;
      hit.title = x.title; hit.short = x.short; hit.note = x.note; hit.remind = x.remind;
    }
    FIXED_ME.forEach(function (x) {
      Object.keys(FIXED_MOVED).forEach(function (oldId) {
        if (FIXED_MOVED[oldId] !== x.id) return;
        var si = base.seeded.indexOf(oldId);
        if (si >= 0) { base.seeded.splice(si, 1); changed = true; }
        var hit = hitOf(oldId);
        if (!hit) return;            /* 지워 둔 일정은 새 일정으로 다시 담기게 둡니다 */
        moveTo(hit, x);
        base.seeded.push(x.id);
        changed = true;
      });
    });
    Object.keys(SUPERSEDED_STEPS).forEach(function (oldId) {
      var x = FIXED_ME.filter(function (f) { return f.id === SUPERSEDED_STEPS[oldId]; })[0];
      if (!x) return;
      var hit = hitOf(oldId);
      if (!hit) return;              /* 옛 단계를 담아 두지 않았으면 새 고정 일정이 한 번 담깁니다 */
      moveTo(hit, x);
      if (x.done) hit.done = true;
      delete hit.step;
      if (base.seeded.indexOf(x.id) < 0) base.seeded.push(x.id);
      changed = true;
    });
    return changed;
  }
  function seedFixedEvents(base) {
    if (!base.sched || !Array.isArray(base.sched.events)) return false;
    base.seeded = Array.isArray(base.seeded) ? base.seeded : [];
    var changed = false;
    FIXED_ME.forEach(function (x) {
      if (base.seeded.indexOf(x.id) >= 0) return;
      base.seeded.push(x.id);
      changed = true;
      if (base.sched.events.filter(function (e) { return e.id === x.id; }).length) return;
      base.sched.events.push({
        id: x.id, date: x.date, type: 'me', title: x.title, shift: '',
        time: x.time, note: x.note, short: x.short, remind: x.remind, done: !!x.done
      });
    });
    return changed;
  }
  function nextStep(j) {
    var list = (j.steps || []).filter(function (s) { return s.date >= TODAY; });
    return list[0] || null;
  }
  function appliedCard() {
    var js = appliedJobs();
    if (!js.length) return '';
    var h = '<div class="card sj-applied">';
    js.forEach(function (j) {
      var ns = nextStep(j);
      var waiting = (j.steps || []).filter(function (s) { return !s.auto && s.date >= TODAY && !hasStep(s, j); });
      h += '<div class="ap-head"><b>' + esc(j.org) + '</b>' +
        '<span class="chip">✓ ' + esc(j.status) + ' ' + esc(P.short(j.appliedOn)) + '</span></div>' +
        '<p class="ap-title">' + esc(j.title) + '</p>' +
        '<p class="tiny muted ap-meta">' + esc(j.place) + ' · 접수 마감 ' + esc(P.short(j.deadline)) + (j.time ? ' ' + esc(j.time) : '') + '</p>' +
        (ns
          ? '<div class="ap-next">다음 <b>' + esc(ns.label) + '</b> ' + esc(P.pretty(ns.date)) +
            (ns.time ? ' ' + esc(ns.time) : '') + ' ' + ddayChip(ns.date) + '</div>'
          : '<div class="ap-next">발표 일정이 모두 지났습니다. 결과를 확인해 보세요.</div>') +
        '<ol class="ap-steps">' + (j.steps || []).map(function (s) {
          var n = ddayOf(s.date);
          var past = n < 0;
          var inCal = hasStep(s, j);
          return '<li' + (past ? ' class="past"' : '') + '>' +
            '<span class="ap-when">' + esc(P.short(s.date)) + (s.end ? '~' + esc(P.short(s.end)) : '') +
              (s.time ? '<i>' + esc(s.time) + '</i>' : '') + '</span>' +
            '<span class="ap-what">' + (s.cond ? '<span class="chip line">합격 시</span> ' : '') +
              '<b>' + esc(s.label) + '</b>' +
              (s.detail ? '<span class="tiny muted">' + esc(s.detail) + '</span>' : '') +
              (inCal ? '<span class="tiny ap-cal">스케줄에 담김</span>' : '') + '</span>' +
            '<span class="ap-dday">' + (past ? '<span class="chip line">지남</span>' : ddayChip(s.date)) + '</span></li>';
        }).join('') + '</ol>' +
        (waiting.length
          ? '<button class="btn small ghost ap-btn" data-act="job-steps" data-id="' + esc(j.id) + '">📅 합격 뒤 일정도 스케줄표에 담기</button>'
          : '') +
        '<p class="tiny muted ap-last">발표·증빙·면접 날짜는 공고 원문 안내 기준입니다. 바뀌면 공고에서 다시 확인하세요.</p>';
    });
    return h + '</div>';
  }
  function hasStep(s, j) {
    var id = stepEventId(j, s);
    if (SUPERSEDED_STEPS[id]) return true;   /* 확정된 고정 일정(fix-kordi-*)으로 스케줄표에 이미 담김 */
    return eventsAll().filter(function (e) { return e.id === id; }).length > 0;
  }
  function jobAddSteps(id) {
    var j = appliedJobs().filter(function (x) { return x.id === id; })[0];
    if (!j) return;
    var n = 0;
    (j.steps || []).forEach(function (s) {
      if (hasStep(s, j)) return;
      eventsAll().push(stepEvent(j, s));
      n++;
    });
    save();
    renderSchedule(); renderStudy(); renderReminders();
    toast(n ? '스케줄표에 ' + n + '개를 담았습니다 · 12/21 발표부터' : '이미 스케줄표에 다 담겨 있어요');
  }
  function ddayOf(iso) {
    if (!iso) return 9999;
    var n = P.diffDays(TODAY, iso);
    return isNaN(n) ? 9999 : n;
  }
  function ddayChip(iso) {
    var n = ddayOf(iso);
    if (n < 0) return '<span class="chip line dj off">마감</span>';
    if (n === 0) return '<span class="chip rose dj now">오늘 마감</span>';
    return '<span class="chip ' + (n <= 3 ? 'rose' : 'gold') + ' dj">D-' + n + '</span>';
  }
  function byDeadline(a, b) {
    var da = ddayOf(a.deadline), db = ddayOf(b.deadline);
    var oa = da < 0 ? 1 : 0, ob = db < 0 ? 1 : 0;
    if (oa !== ob) return oa - ob;
    if (da !== db) return da - db;
    return String(a.time || '99:99').localeCompare(String(b.time || '99:99'));
  }

  function renderStudy() {
    var open = studyJobsList().filter(function (j) { return !j.status && ddayOf(j.deadline) >= 0; }).sort(byDeadline);
    var next = open[0];
    var html = head(7, '공부·취업', '공부 6분야 · 모집 중 채용 · 2027 로드맵');
    html += '<div class="card sj-sum">' +
      '<div class="sj-num"><b>' + open.length + '</b><span>모집 중<br>채용</span></div>' +
      '<div class="sj-next">' +
        (next
          ? '<span class="tiny muted">가장 급한 마감</span>' +
            '<b>' + esc(next.org) + ' · ' + esc(next.title) + '</b>' +
            '<span class="tiny">' + esc(P.pretty(next.deadline)) + (next.time ? ' ' + esc(next.time) : '') + '</span>'
          : '<b>지금은 접수 중인 공고가 없습니다</b><span class="tiny">새 공고가 뜨면 다시 정리할게요</span>') +
      '</div>' +
      '<div class="sj-next-chip">' + (next ? ddayChip(next.deadline) : '') + '</div>' +
    '</div>';
    html += '<p class="tiny muted sj-updated">' + esc(SD.updated || '') + ' 조사 · 금액·마감은 공고 원문 기준입니다. 신청 전 링크에서 꼭 다시 확인하세요.</p>';
    html += courseCard();
    html += appliedCard();

    html += '<div class="seg sj-seg" role="tablist">' +
      [['fields', '📖 공부 6분야'], ['jobs', '💼 모집 중 채용'], ['roadmap', '🏢 2027 로드맵']].map(function (x) {
        return '<button data-act="study-view" data-v="' + x[0] + '" aria-pressed="' + (state.studyView === x[0]) + '">' + x[1] + '</button>';
      }).join('') + '</div>';

    html += state.studyView === 'fields' ? studyFieldsHtml()
      : state.studyView === 'roadmap' ? studyRoadmapHtml()
      : studyJobsHtml();
    $('#sec-study').innerHTML = html;
  }

  /* ── 공부 6분야 ── */
  function studyFieldsHtml() {
    var h = '<div class="card sj-order">' +
      '<div class="sj-sub-h">지금 시작하는 순서 <span class="tiny muted">0원부터</span></div>' +
      '<ol class="ord-list">' + (SD.order || []).map(function (o) {
        return '<li><b>' + esc(o[0]) + '</b><span>' + esc(o[1]) + '</span></li>';
      }).join('') + '</ol></div>';

    h += (SD.fields || []).map(function (f) {
      return '<article class="st-card">' +
        '<div class="st-head"><span class="st-emoji" aria-hidden="true">' + esc(f.emoji) + '</span>' +
        '<h4>' + esc(f.title) + '</h4>' +
        (f.tag ? '<span class="chip line st-tag">' + esc(f.tag) + '</span>' : '') + '</div>' +
        '<ul class="st-items">' + (f.items || []).map(function (it) {
          return '<li>' +
            '<div class="st-src">' + esc(it.src) + '</div>' +
            '<div class="st-name">' + (it.link
              ? '<a href="' + esc(it.link) + '" target="_blank" rel="noopener noreferrer">' + esc(it.name) + ' ↗</a>'
              : esc(it.name)) + '</div>' +
            '<div class="st-meta">' + esc(it.meta) + '</div>' +
            (it.note ? '<div class="st-note">' + esc(it.note) + '</div>' : '') +
          '</li>';
        }).join('') + '</ul>' +
        (f.local ? '<p class="st-local"><b>춘천</b> ' + esc(f.local) + '</p>' : '') +
        (f.caution ? '<p class="st-caution">⚠ ' + esc(f.caution) + '</p>' : '') +
      '</article>';
    }).join('');

    h += '<div class="sj-sub-h">🎓 2027 평생교육 접수 일정</div>';
    h += '<ol class="tl">' + (SD.lifelong || []).map(function (r) {
      return '<li><div class="tl-when">' + esc(r.when) + '</div><div class="tl-body">' +
        '<b>' + (r.link ? '<a href="' + esc(r.link) + '" target="_blank" rel="noopener noreferrer">' + esc(r.name) + '</a>' : esc(r.name)) + '</b>' +
        '<p>' + esc(r.detail) + '</p></div></li>';
    }).join('') + '</ol>';

    h += '<details class="card sj-more"><summary>📞 전화로 확인할 것 ' + (SD.calls || []).length + '곳</summary>' +
      '<ul class="call-list">' + (SD.calls || []).map(function (c) {
        return '<li><b>' + esc(c[0]) + '</b>' +
          '<a href="tel:' + esc(String(c[1]).replace(/[^0-9]/g, '')) + '">' + esc(c[1]) + '</a>' +
          '<span>' + esc(c[2]) + '</span></li>';
      }).join('') + '</ul></details>';
    return h;
  }

  /* ── 모집 중 채용 ── */
  function jobCard(j) {
    var n = ddayOf(j.deadline);
    var h = '<article class="job-card' + (n < 0 ? ' off' : '') + (n >= 0 && n <= 1 ? ' urgent' : '') + '">' +
      '<div class="job-top"><span class="chip">' + esc(j.employ) + '</span>' +
      (n >= 0 && n <= 1 ? '<span class="chip rose">급해요</span>' : '') + ddayChip(j.deadline) + '</div>' +
      '<h4><a href="' + esc(j.link) + '" target="_blank" rel="noopener noreferrer">' + esc(j.title) + ' ↗</a></h4>' +
      '<p class="job-org">' + esc(j.org) + ' · ' + esc(j.place) + '</p>' +
      '<dl class="kd-kv">' +
        '<dt>마감</dt><dd>' + esc(P.pretty(j.deadline)) + (j.time ? ' ' + esc(j.time) : '') + '</dd>' +
        '<dt>보수</dt><dd>' + esc(j.pay) + '</dd>' +
        '<dt>자격</dt><dd>' + esc(j.qual) + '</dd>' +
        (j.sel ? '<dt>전형</dt><dd>' + esc(j.sel) + '</dd>' : '') +
      '</dl>' +
      (j.note ? '<p class="kd-note">' + esc(j.note) + '</p>' : '') +
      '<div class="kd-actions">' +
        '<a class="btn small ghost" href="' + esc(j.link) + '" target="_blank" rel="noopener noreferrer">공고 열기 ↗</a>' +
        (n >= 0 ? '<button class="btn small" data-act="job-add" data-id="' + esc(j.id) + '">📅 마감 담기</button>' : '') +
      '</div></article>';
    return h;
  }
  function studyJobsHtml() {
    var all = studyJobsList().filter(function (j) { return !j.status; }).sort(byDeadline);
    var open = all.filter(function (j) { return ddayOf(j.deadline) >= 0; });
    var past = all.filter(function (j) { return ddayOf(j.deadline) < 0; });
    var h = '';
    if (!open.length) h += '<p class="tiny muted sj-empty">접수 중인 공고가 없습니다. 아래 지난 공고는 기록으로 남겨 둡니다.</p>';
    h += open.map(jobCard).join('');
    h += '<p class="tiny muted sj-jobsnote">' + esc(SD.jobsNote || '') + '</p>';
    if (past.length) {
      h += '<details class="sj-past"><summary>지난 공고 ' + past.length + '건 보기</summary>' + past.map(jobCard).join('') + '</details>';
    }
    return h;
  }

  /* ── 2027 공단 로드맵 ── */
  function studyRoadmapHtml() {
    var h = '<div class="card sj-spec"><div class="sj-sub-h">스펙 준비 순서 <span class="tiny muted">공고 요강 기준</span></div>' +
      '<ol class="spec-list">' + (SD.spec || []).map(function (s) {
        return '<li><b>' + esc(s[0]) + '</b><span><strong>' + esc(s[1]) + '</strong> ' + esc(s[2]) + '</span></li>';
      }).join('') + '</ol></div>';

    h += '<ol class="tl road">' + (SD.roadmap || []).map(function (r) {
      return '<li><div class="tl-when">' + esc(r.when) + '</div><div class="tl-body">' +
        (r.key ? '<span class="chip rose tl-key">' + esc(r.key) + '</span>' : '') +
        '<b>' + esc(r.org) + '</b><span class="tl-post">' + esc(r.post) + '</span>' +
        '<p>' + esc(r.detail) + '</p>' +
        (r.fit ? '<p class="tl-fit">✔ ' + esc(r.fit) + '</p>' : '') +
        (r.odds ? '<p class="tl-odds">' + esc(r.odds) + '</p>' : '') +
      '</div></li>';
    }).join('') + '</ol>';

    h += '<div class="card sj-warn"><b>지원 전에 꼭 볼 것</b><ul>' +
      (SD.cautions || []).map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>';
    return h;
  }

  function jobAdd(id) {
    var j = studyJobsList().filter(function (x) { return x.id === id; })[0];
    if (!j) return;
    var title = '📌 ' + j.org + ' 마감';
    var already = eventsAll().filter(function (e) { return e.title === title && e.date === j.deadline; })[0];
    if (already) { toast('이미 스케줄표에 담겨 있어요'); return; }
    eventsAll().push({
      id: 'j' + Date.now() + Math.floor(Math.random() * 1000),
      date: j.deadline, type: 'me', title: title, shift: '', time: j.time || '',
      note: j.title + ' · ' + j.link, remind: 'prev21', done: false
    });
    save();
    var p = F.parseISO(j.deadline);
    state.selDate = j.deadline;
    state.scY = p.y; state.scM = p.m;
    renderSchedule(); renderReminders();
    toast('통합 스케줄표에 담았습니다 · ' + P.short(j.deadline) + ' 마감');
  }

  /* ── 이벤트 ── */
  function onCheck(id) {
    var item = C.CHECK.filter(function (c) { return c.id === id; })[0];
    var list = checksOf(TODAY).slice(), i = list.indexOf(id);
    if (item && item.steps && i < 0 && stepsOf(TODAY) < C.STEP_GOAL) {
      toast('걸음수를 6,000보 이상으로 올리면 저절로 체크됩니다 · 지금 ' + fmtSteps(stepsOf(TODAY)) + '보');
      return;
    }
    if (i >= 0) list.splice(i, 1); else list.push(id);
    store.checks[TODAY] = list;
    save();
    var box = $('#hk-checks');
    if (box) box.innerHTML = checksHtml();
    paintChecks();
    if (knownDone().length === C.CHECK.length) toast('오늘 ' + C.CHECK.length + '개 모두 채웠습니다 🌿');
  }
  function onSym(id, val) {
    var v = symOf(TODAY);
    v[id] = val;
    store.sym[TODAY] = v;
    saveSoon();
    var s = C.SYMPTOMS.filter(function (x) { return x.id === id; })[0];
    var el = $('#sv-' + id);
    if (el) el.textContent = val + ' · ' + (val === 0 ? s.low : val >= 4 ? s.high : '중간');
    paintTrend();
    paintMealPick();
  }
  function onMood(v) {
    var s = symOf(TODAY);
    s.mood = v;
    store.sym[TODAY] = s;
    save();
    $$('.moods button').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-v') === v); });
    paintMealPick();
    toast('오늘 기분을 남겼습니다');
  }
  function onAddPeriod() {
    var st = state.form.start, en = state.form.end;
    if (!st) { toast('시작일을 골라 주세요'); return; }
    if (st > TODAY) { toast('오늘 이후 날짜는 기록할 수 없습니다'); return; }
    if (!en) en = isoAdd(st, 4);
    if (en < st) { toast('마지막 날이 시작일보다 빠릅니다'); return; }
    if (P.diffDays(st, en) > 14) { toast('한 번의 생리는 보통 3~10일입니다'); return; }
    if (store.period.records.filter(function (r) { return r.start === st; }).length) { toast('이미 같은 시작일 기록이 있습니다'); return; }
    store.period.records.push({ start: st, end: en });
    store.period.records = P.normalize(store.period.records);
    state.form = { start: '', end: '' };
    save();
    renderSchedule();
    renderHealth();
    toast('생리 기록을 추가했습니다');
  }
  function onPauseStep(id) {
    var p = pauseOf(TODAY);
    p.steps = p.steps || [];
    var i = p.steps.indexOf(id);
    if (i >= 0) p.steps.splice(i, 1); else p.steps.push(id);
    store.pause[TODAY] = p;
    save();
    renderDuck();
  }
  function onPauseStart() {
    var p = pauseOf(TODAY);
    store.pause[TODAY] = { steps: p.steps || [], start: Date.now(), done: false, feeling: p.feeling || '' };
    save();
    renderDuck();
    if (pauseTimer) clearInterval(pauseTimer);
    pauseTimer = setInterval(function () {
      var cur = pauseOf(TODAY);
      var left = pauseLeft(cur);
      var el = $('#pause-time');
      if (!el) { clearInterval(pauseTimer); pauseTimer = null; return; }
      if (left <= 0) {
        cur.done = true;
        store.pause[TODAY] = cur;
        save();
        el.textContent = '오늘 10분 채웠습니다';
        clearInterval(pauseTimer); pauseTimer = null;
        toast('10분 멈춤 완료 · 다시 볼 준비가 되었습니다');
      } else {
        el.textContent = fmtSec(left) + ' 남음';
      }
    }, 1000);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!t) return;
    var act = t.getAttribute('data-act');
    if (act === 'view') {
      state.view = t.getAttribute('data-v');
      renderFortune();
      var f = $('#sec-fortune');
      if (f && f.offsetTop != null && window.scrollTo) window.scrollTo({ top: f.offsetTop - 80, behavior: 'smooth' });
    } else if (act === 'toggle-natal') {
      state.showNatal = !state.showNatal; renderFortune();
    } else if (act === 'more') {
      state.more = !state.more; renderFortune();
    } else if (act === 'quote-next') {
      var qn = (C.QUOTES || []).length;
      if (qn) {
        state.quoteIdx = ((state.quoteIdx == null ? -1 : state.quoteIdx) + 1) % qn;
        renderDuck();
      }
    } else if (act === 'check') {
      onCheck(t.getAttribute('data-id'));
    } else if (act === 'step-add') {
      applySteps(stepsOf(TODAY) + (+t.getAttribute('data-v') || 0), { rerender: true, notify: true });
    } else if (act === 'step-save') {
      var sIn = $('#step-input');
      var typed = sIn ? String(sIn.value).replace(/[^0-9]/g, '') : '';
      applySteps(typed ? +typed : 0, { rerender: true, notify: true });
    } else if (act === 'mood') {
      onMood(+t.getAttribute('data-v'));
    } else if (act === 'obj-save') {
      var factEl = $('#obj-fact'), feelEl = $('#obj-feel');
      store.obj[TODAY] = { fact: factEl ? factEl.value : '', feel: feelEl ? feelEl.value : '' };
      save();
      var rec = $('#duck-recent'); if (rec) rec.innerHTML = recentNotes();
      paintCounsel();
      toast('사실과 마음을 나눠 남겼습니다');
    } else if (act === 'muscle-copy-save') {
      saveMuscleCopy(true);
    } else if (act === 'pause-step') {
      onPauseStep(t.getAttribute('data-id'));
    } else if (act === 'pause-start') {
      onPauseStart();
    } else if (act === 'st-pick') {
      stopTimer();
      state.stId = t.getAttribute('data-id');
      timer.set = 1;
      $$('.st-chips button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-id') === state.stId); });
      paintTimer();
    } else if (act === 'st-start') {
      startTimer();
    } else if (act === 'st-stop') {
      stopTimer();
    } else if (act === 'meal-type') {
      onMealType(t.getAttribute('data-v'));
    } else if (act === 'meal-cat') {
      onMealCat(t.getAttribute('data-v'));
    } else if (act === 'meal-pick') {
      onMealPick(t.getAttribute('data-id'));
    } else if (act === 'meal-custom') {
      onMealCustom();
    } else if (act === 'meal-portion') {
      onMealPortion(+t.getAttribute('data-v'));
    } else if (act === 'meal-save') {
      onMealSave();
    } else if (act === 'meal-del') {
      onMealDel(t.getAttribute('data-id'));
    } else if (act === 'meal-photo-clear') {
      state.meal.photo = null;
      paintMealBox();
    } else if (act === 'sched-filter') {
      state.schedFilter = t.getAttribute('data-v');
      if (state.schedFilter === 'period') state.periodOpen = true;
      renderSchedule();
    } else if (act === 'sched-day') {
      state.selDate = t.getAttribute('data-iso');
      state.form2.date = state.selDate;
      renderSchedule();
    } else if (act === 'scal') {
      var v = +t.getAttribute('data-v'), m = state.scM + v, y = state.scY;
      if (m < 1) { m = 12; y -= 1; } else if (m > 12) { m = 1; y += 1; }
      state.scM = m; state.scY = y;
      renderSchedule();
    } else if (act === 'sched-type') {
      state.form2.type = t.getAttribute('data-v');
      renderSchedule();
    } else if (act === 'sched-shift') {
      var sv = t.getAttribute('data-v');
      state.form2.shift = sv;
      if (!state.form2.title.trim()) state.form2.title = shiftTitle(sv);
      renderSchedule();
    } else if (act === 'sched-remind') {
      state.form2.remind = t.getAttribute('data-v');
      renderSchedule();
    } else if (act === 'sched-save') {
      schedSave();
    } else if (act === 'sched-cancel') {
      state.editing = null;
      var d = state.form2.date;
      state.form2 = { type: 'me', date: d, title: '', shift: '', time: '', note: '', remind: '30' };
      renderSchedule();
    } else if (act === 'kids-filter') {
      state.kidsFilter = t.getAttribute('data-v');
      renderKids();
    } else if (act === 'kd-add') {
      kidsAdd(t.getAttribute('data-id'));
    } else if (act === 'study-view') {
      state.studyView = t.getAttribute('data-v');
      renderStudy();
    } else if (act === 'job-add') {
      jobAdd(t.getAttribute('data-id'));
    } else if (act === 'job-steps') {
      jobAddSteps(t.getAttribute('data-id'));
    } else if (act === 'course-open') {
      state.schedFilter = 'class';
      state.scY = 2027; state.scM = 1;
      state.selDate = '2027-01-04';
      renderSchedule();
      showTab('sec-schedule');
      toast('1월 4일 첫 수업부터 스케줄표에 담겨 있어요');
    } else if (act === 'cycle-toggle') {
      var cy = store.sched.cycle || { on: false, anchor: '2026-12-01', pattern: ['주', '야', '휴', '일'] };
      cy.on = !cy.on;
      store.sched.cycle = cy;
      save();
      renderSchedule();
      toast(cy.on ? '4일 순환 자동 채우기를 켰습니다' : '자동 채우기를 껐습니다');
    } else if (act === 'sched-edit' && String(t.getAttribute('data-id')).indexOf('cycle-') === 0) {
      var ciso = t.getAttribute('data-id').slice(6);
      var ch = husbandOn(ciso);
      state.editing = null;
      state.form2 = { type: 'husband', date: ciso, title: shiftTitle(ch ? ch.shift : '주'), shift: ch ? ch.shift : '주', time: '', note: '자동 순환 덮어쓰기', remind: '' };
      state.selDate = ciso;
      renderSchedule();
      toast('그날 근무를 바꾸면 자동 위에 고정됩니다');
    } else if (act === 'sched-edit') {
      var ev = eventsAll().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (ev) {
        state.editing = ev.id;
        state.form2 = { type: ev.type, date: ev.date, title: ev.title, shift: ev.shift || '', time: ev.time || '', note: ev.note || '', remind: ev.remind || '' };
        state.selDate = ev.date;
        renderSchedule();
      }
    } else if (act === 'sched-del') {
      var id = t.getAttribute('data-id');
      if (confirm('이 일정을 지울까요?')) {
        store.sched.events = eventsAll().filter(function (x) { return x.id !== id; });
        save(); renderSchedule(); renderReminders();
        toast('일정을 지웠습니다');
      }
    } else if (act === 'sched-done') {
      var ev2 = eventsAll().filter(function (x) { return x.id === t.getAttribute('data-id'); })[0];
      if (ev2) { ev2.done = !ev2.done; save(); renderSchedule(); }
    } else if (act === 'period-toggle') {
      state.periodOpen = !state.periodOpen;
      renderSchedule();
    } else if (act === 'p-add') {
      onAddPeriod();
    } else if (act === 'p-del') {
      var idx = +t.getAttribute('data-i');
      if (confirm('이 기록을 지울까요?')) {
        store.period.records.splice(idx, 1);
        if (!store.period.records.length) store.period.records = P.DEFAULTS.map(function (r) { return { start: r.start, end: r.end }; });
        save(); renderSchedule(); renderHealth();
        toast('기록을 지웠습니다');
      }
    } else if (act === 'p-reset') {
      if (confirm('지난 기록을 처음 6건으로 되돌릴까요?')) {
        store.period.records = P.DEFAULTS.map(function (r) { return { start: r.start, end: r.end }; });
        save(); renderSchedule(); renderHealth();
        toast('기본 기록으로 되돌렸습니다');
      }
    } else if (act === 'notif-toggle') {
      var perm = notifState();
      if (perm === 'unsupported') { toast('이 브라우저는 알림을 지원하지 않습니다'); return; }
      if (perm === 'denied') { toast('브라우저 설정에서 알림을 허용해 주세요'); return; }
      if (perm === 'default') {
        try {
          Notification.requestPermission().then(function (p) {
            store.notif = (p === 'granted'); save();
            renderSchedule();
            toast(p === 'granted' ? '알림을 켰습니다' : '알림이 허용되지 않았습니다');
          });
        } catch (err) { toast('알림을 켜지 못했습니다'); }
        return;
      }
      store.notif = !store.notif;
      save(); renderSchedule();
      toast(store.notif ? '알림 켜짐' : '알림 꺼짐');
    } else if (act === 'ics') {
      downloadICS();
    }
  });

  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.dataset && el.dataset.sym) {
      onSym(el.dataset.sym, +el.value);
    } else if (el.id === 'obj-fact' || el.id === 'obj-feel') {
      var o = objOf(TODAY);
      o[el.id === 'obj-fact' ? 'fact' : 'feel'] = el.value;
      store.obj[TODAY] = o;
      saveSoon();
      counselSoon();
    } else if (el.id === 'muscle-copy') {
      if (!store.quoteCopy) store.quoteCopy = {};
      store.quoteCopy[TODAY] = el.value;
      saveSoon();
      var mst = $('#muscle-copy-status');
      if (mst) mst.textContent = String(el.value || '').trim() ? '적는 중…' : '이 기기에만 저장';
      clearTimeout(muscleTimer);
      muscleTimer = setTimeout(function () {
        var s2 = $('#muscle-copy-status');
        if (s2) s2.textContent = '저장됨 ✓';
      }, 400);
    } else if (el.id === 'pause-feel') {
      var pz = pauseOf(TODAY);
      pz.feeling = el.value;
      store.pause[TODAY] = pz;
      saveSoon();
      humorSoon();
    } else if (el.id === 'p-start' || el.id === 'p-end') {
      state.form[el.id === 'p-start' ? 'start' : 'end'] = el.value;
      if (el.id === 'p-start' && el.value && !state.form.end) {
        state.form.end = isoAdd(el.value, 4);
        var pe = $('#p-end'); if (pe) pe.value = state.form.end;
      }
    } else if (el.id === 'sc-date') {
      state.form2.date = el.value;
    } else if (el.id === 'sc-title') {
      state.form2.title = el.value;
    } else if (el.id === 'sc-time') {
      state.form2.time = el.value;
    } else if (el.id === 'sc-note') {
      state.form2.note = el.value;
    } else if (el.id === 'step-input') {
      /* 치는 동안에는 숫자와 막대만 바로 반영하고, 통째로 다시 그리지 않습니다 */
      applySteps(String(el.value).replace(/[^0-9]/g, '') || 0, {});
    } else if (el.id === 'ml-q') {
      onMealQuery(el.value);
    } else if (el.id === 'ml-kcal') {
      state.meal.customKcal = el.value;
      paintMealLive();
    }
  });

  document.addEventListener('change', function (e) {
    if (e && e.target && e.target.id === 'ml-file') onMealFile(e.target);
    else if (e && e.target && e.target.id === 'step-input') {
      applySteps(String(e.target.value).replace(/[^0-9]/g, '') || 0, { rerender: true });
    }
  });

  /* ── 메뉴(탭) 전환 ─────────────────────────────────
     메인 화면에는 고른 구역 하나만 보입니다. 기본은 오늘의 운세. */
  function normTab(id) {
    var s = String(id == null ? '' : id).replace(/^#/, '');
    return TABS.indexOf(s) >= 0 ? s : TABS[0];
  }
  function hashTab() {
    var h = '';
    try { h = (window.location && window.location.hash) || ''; } catch (err) { h = ''; }
    return normTab(h);
  }
  function setHidden(el, on) {
    if (!el) return;
    if (on) el.setAttribute('hidden', '');
    else if (el.removeAttribute) el.removeAttribute('hidden');
  }
  function syncNav(id) {
    $$('.jump a').forEach(function (a) {
      var on = a.getAttribute('data-tab') === id;
      a.classList.toggle('on', on);
      if (on) a.setAttribute('aria-current', 'page');
      else if (a.removeAttribute) a.removeAttribute('aria-current');
    });
  }
  function showTab(id, opts) {
    opts = opts || {};
    id = normTab(id);
    state.tab = id;
    TABS.forEach(function (t) { setHidden(document.getElementById(t), t !== id); });
    syncNav(id);
    if (opts.scroll !== false && window.scrollTo) {
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) { window.scrollTo(0, 0); }
    }
    if (opts.url !== false) {
      try {
        if (window.history && window.history.replaceState) window.history.replaceState(null, '', '#' + id);
      } catch (err) { /* file:// 등에서 막히면 주소만 그대로 둡니다 */ }
    }
  }

  /* 메뉴 단추 · 알림 바의 '일정 보기' → 그 구역으로 전환 */
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-tab]') : null;
    if (!a) return;
    var id = a.getAttribute('data-tab');
    if (!id) return;
    if (e.preventDefault) e.preventDefault();
    showTab(id);
  });

  /* ── 시작 ── */
  function boot() {
    store = load();
    renderTop();
    renderFortune();
    renderDuck();
    renderHealth();
    renderWeather();
    renderSchedule();
    renderKids();
    renderStudy();
    renderReminders();
    showTab(hashTab(), { scroll: false, url: false });
    if (window.addEventListener) {
      window.addEventListener('hashchange', function () { showTab(hashTab(), { scroll: false, url: false }); });
    }
    W.load(TODAY).then(function (w) {
      state.weather = w;
      state.weatherState = 'ready';
      renderWeather();
    });
    setTimeout(checkReminders, 1500);
    setInterval(checkReminders, 60000);
  }

  window.__app = {
    state: state, store: function () { return store; }, today: TODAY, natal: NATAL,
    stepsOf: stepsOf, applySteps: applySteps, knownDone: knownDone, fmtSteps: fmtSteps,
    tabs: TABS, normTab: normTab, showTab: showTab, paintCounsel: paintCounsel, counselInner: counselInner,
    paintHumor: paintHumor, humorInner: humorInner, saveMuscleCopy: saveMuscleCopy,
    buildICS: buildICS, dueReminders: dueReminders, husbandOn: husbandOn, eventsOn: eventsOn,
    fixedMe: FIXED_ME, seedFixedEvents: seedFixedEvents, migrateFixedEvents: migrateFixedEvents,
    pickFood: pickFood, mealFitNow: mealFitNow, mealSum: mealSum, mealsOf: mealsOf,
    renderStudy: renderStudy, jobAdd: jobAdd, ddayOf: ddayOf,
    rerender: function () {
      renderTop(); renderFortune(); renderDuck(); renderHealth();
      renderWeather(); renderSchedule(); renderKids(); renderStudy(); renderReminders();
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
