/* app.js — 컴활 하우스 · 컴퓨터활용능력 2·1급 필기 공부 앱의 상태·화면·퀴즈·모의고사
   바깥으로는 window.__ch 로 점검용 함수를 열어 둡니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'comhwalhouse_v1';
  var STARTER_COINS = 150;
  var COIN_CORRECT = 2;
  var COIN_UNIT_CLEAR = 25;
  var COIN_MOCK_PASS = 80;
  var COIN_NEW_CARD = 1;
  var UNIT_PASS = 60;          // 단원 문제 60점 이상이면 통과
  var PASS_SUBJECT = 40;       // 모의고사 과목별 과락 기준
  var PASS_AVG = 60;           // 모의고사 평균 합격 기준
  var MASTER_MAX = 6;          // 초대 손님 6명
  var PET_MAX = 100;
  var PET_FEED_COST = 3;
  var PET_FEED_GAIN = 12;
  var PET_PAT_GAIN = 4;
  var PET_LEVELS = [
    { level: 1, label: '새 친구', min: 0 },
    { level: 2, label: '친한 친구', min: 30 },
    { level: 3, label: '단짝', min: 80 }
  ];

  /* 초대 손님 — 모의고사에 합격할 때마다 한 명씩 (내 캐릭터는 제외) */
  var GUEST_ORDER = ['lala', 'bori', 'dubu', 'momo', 'kongi', 'buong', 'ruru'];
  var GUEST_ROLES = {
    lala: '함수 요정', bori: '단축키 달인', dubu: '셀 참조 박사', momo: '차트 마법사',
    kongi: 'SQL 탐험가', buong: '시험관 선배', ruru: '정규화 선생님'
  };
  var GUEST_LINES = {
    lala: '함수는 말이야, 인수 순서만 알면 다 풀려!',
    bori: '단축키 하나로 3초 아껴 봐요!',
    dubu: '$ 하나로 답이 달라진다니까요?',
    momo: '차트는 숲을 그리는 마음으로!',
    kongi: 'WHERE 다음엔 GROUP BY, 폴짝!',
    buong: '시험은 밤에 보는 게 제맛이지.',
    ruru: '정규화는 한 단계씩, 차근차근!'
  };

  var D = window.COMHWAL;
  var C = window.COMHWAL_CARDS;

  var state = null;
  var quiz = null;
  var mockCeleb = null;
  var mockTimer = null;
  var neukim = { open: false, unit: 'u1', idx: 0, flipped: false };
  var ui = { tab: 'house', dexTab: 'dex', dexCat: '전체', dexQuery: '', wrongFilter: 'all', shopCat: 'all' };
  var memStore = {};
  var storageWarned = false;

  /* ---------------- 유틸 ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey(d) {
    var t = d || new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  function nowISO() { return new Date().toISOString().slice(0, 19).replace('T', ' '); }
  function comma(n) { return String(n).replace(/\B(?=(?:\d{3})+(?!\d))/g, ','); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function josa(word, withBatchim, withoutBatchim) {
    var s = String(word);
    if (!s.length) return s + withoutBatchim;
    var code = s.charCodeAt(s.length - 1);
    var has = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
    return s + (has ? withBatchim : withoutBatchim);
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function seedNow() { return (Date.now() % 2147483647) || 1; }
  function shuffled(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function dayDiff(a, b) {
    // 'YYYY-MM-DD' 두 날짜의 일 차이
    var pa = String(a).split('-'), pb = String(b).split('-');
    var da = Date.UTC(+pa[0], +pa[1] - 1, +pa[2]);
    var db = Date.UTC(+pb[0], +pb[1] - 1, +pb[2]);
    return Math.round((db - da) / 86400000);
  }

  /* ---------------- 상태 ---------------- */
  function defaultState() {
    return {
      v: 1,
      onboarded: false,
      name: '공부하는 친구',
      charId: 'popo',
      coins: STARTER_COINS,
      grade: 'g2',
      units: {},
      wrong: {},
      mock: { passes: 0, tries: 0, best: { g2: 0, g1: 0 }, last: null },
      owned: {},
      placed: {},
      pets: {},
      houseLevel: 1,
      wallpaper: 'wall_cream',
      practice: false,
      sound: true,
      stats: {
        answered: 0, correct: 0, wrong: 0, units: 0, cards: 0,
        mockTries: 0, mockPasses: 0, purchases: 0, feeds: 0, pats: 0,
        wrongSolved: 0, studyDays: 0, streak: 0, lastDay: ''
      },
      daily: { date: todayKey(), answered: 0, correct: 0, units: 0, cards: 0, claimed: {} },
      claimedAch: {}
    };
  }

  function normalize(st) {
    var d = defaultState();
    if (!st || typeof st !== 'object') return d;
    for (var k in d) if (st[k] === undefined) st[k] = d[k];
    st.units = st.units && typeof st.units === 'object' ? st.units : {};
    st.wrong = st.wrong && typeof st.wrong === 'object' ? st.wrong : {};
    st.owned = st.owned && typeof st.owned === 'object' ? st.owned : {};
    st.placed = st.placed && typeof st.placed === 'object' ? st.placed : {};
    st.pets = st.pets && typeof st.pets === 'object' ? st.pets : {};
    st.claimedAch = st.claimedAch && typeof st.claimedAch === 'object' ? st.claimedAch : {};
    st.mock = st.mock && typeof st.mock === 'object' ? st.mock : { passes: 0, tries: 0, best: { g2: 0, g1: 0 }, last: null };
    if (!st.mock.best) st.mock.best = { g2: 0, g1: 0 };
    if (typeof st.mock.best.g2 !== 'number') st.mock.best.g2 = 0;
    if (typeof st.mock.best.g1 !== 'number') st.mock.best.g1 = 0;
    if (typeof st.mock.passes !== 'number') st.mock.passes = 0;
    if (!st.stats) st.stats = defaultState().stats;
    for (var sk in d.stats) if (typeof st.stats[sk] !== 'number') st.stats[sk] = d.stats[sk];
    if (typeof st.stats.lastDay !== 'string') st.stats.lastDay = '';
    if (typeof st.houseLevel !== 'number' || st.houseLevel < 1 || st.houseLevel > 6) st.houseLevel = 1;
    if (typeof st.coins !== 'number' || !isFinite(st.coins) || st.coins < 0) st.coins = STARTER_COINS;
    if (typeof st.name !== 'string' || !st.name.trim()) st.name = '공부하는 친구';
    if (typeof st.onboarded !== 'boolean') st.onboarded = false;
    if (typeof st.charId !== 'string' || !window.characterById(st.charId)) st.charId = 'popo';
    if (!st.wallpaper) st.wallpaper = 'wall_cream';
    if (typeof st.practice !== 'boolean') st.practice = false;
    if (typeof st.sound !== 'boolean') st.sound = true;
    if (st.grade !== 'g1' && st.grade !== 'g2') st.grade = 'g2';
    // 단원 기록 모양
    for (var uk in st.units) {
      var rec = st.units[uk];
      if (!rec || typeof rec !== 'object') { delete st.units[uk]; continue; }
      if (!rec.seen || typeof rec.seen !== 'object') rec.seen = {};
      if (typeof rec.best !== 'number') rec.best = 0;
      if (typeof rec.clears !== 'number') rec.clears = 0;
    }
    // 반려동물 기록
    for (var pid in st.pets) {
      var p = st.pets[pid];
      if (!p || typeof p !== 'object') { delete st.pets[pid]; continue; }
      if (typeof p.affection !== 'number' || !isFinite(p.affection)) p.affection = 0;
      p.affection = Math.max(0, Math.min(PET_MAX, Math.round(p.affection)));
      if (typeof p.feeds !== 'number') p.feeds = 0;
      if (typeof p.pats !== 'number') p.pats = 0;
    }
    // 오답 기록
    for (var qid in st.wrong) {
      var w = st.wrong[qid];
      if (!w || typeof w !== 'object' || !D.questionById(qid)) { delete st.wrong[qid]; continue; }
      if (typeof w.n !== 'number') w.n = 1;
    }
    // 날짜가 바뀌면 오늘 기록 초기화
    if (!st.daily || st.daily.date !== todayKey()) {
      st.daily = { date: todayKey(), answered: 0, correct: 0, units: 0, cards: 0, claimed: {} };
    }
    if (!st.daily.claimed) st.daily.claimed = {};
    return st;
  }

  function storeGet(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        var v = window.localStorage.getItem(key);
        if (v === null || v === undefined) delete memStore[key];
        return v;
      }
    } catch (e) { /* 메모리로 대체 */ }
    return Object.prototype.hasOwnProperty.call(memStore, key) ? memStore[key] : null;
  }
  function storeSet(key, val) {
    memStore[key] = val;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, val);
        return true;
      }
    } catch (e) { return false; }
    return false;
  }
  function parseJSON(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try { var v = JSON.parse(raw); return v && typeof v === 'object' ? v : null; } catch (e) { return null; }
  }

  function load() {
    var raw = parseJSON(storeGet(STORAGE_KEY));
    state = normalize(raw || defaultState());
    if (state.grade !== 'g2' && state.grade !== 'g1') state.grade = 'g2';
    window.__CH_STATE = state;
    return state;
  }
  function save() {
    var ok = true;
    try { ok = storeSet(STORAGE_KEY, JSON.stringify(state)); } catch (e) { ok = false; }
    window.__CH_STATE = state;
    if (!ok && !storageWarned && typeof document !== 'undefined' && state && state.onboarded) {
      storageWarned = true;
      toast('저장 공간이 부족해 이번 진행은 잠시만 기억할게요 🫧');
    }
    return ok;
  }

  /* ---------------- 진행도 ---------------- */
  function unitRec(key) {
    if (!state.units[key]) state.units[key] = { seen: {}, best: 0, clears: 0 };
    return state.units[key];
  }
  function seenCount(key) { return Object.keys(unitRec(key).seen).length; }
  function cardTotal(key) { return C.cardCount(key); }
  function step1Done(key) {
    var total = cardTotal(key);
    return total > 0 && seenCount(key) >= total;
  }
  function step1Pct(key) {
    var total = cardTotal(key);
    if (!total) return 0;
    return Math.min(100, Math.round(Math.min(seenCount(key), total) / total * 100));
  }
  function unitCleared(key) { return unitRec(key).clears > 0; }
  function unitBest(key) { return unitRec(key).best || 0; }
  function unitsOf(grade) { return D.unitsForGrade(grade || state.grade); }
  function unitsOfSubject(subjectKey, grade) { return D.unitsForSubject(grade || state.grade, subjectKey); }
  function unitUnlocked(key) {
    var u = D.unitByKey(key);
    if (!u) return false;
    if (state.practice) return true;
    var list = unitsOfSubject(u.subject, state.grade);
    for (var i = 0; i < list.length; i++) {
      if (list[i].key !== key) continue;
      return i === 0 || unitCleared(list[i - 1].key);
    }
    return false;
  }
  function gradeClearedCount(grade) {
    var n = 0;
    unitsOf(grade).forEach(function (u) { if (unitCleared(u.key)) n += 1; });
    return n;
  }
  function currentUnitKey() {
    var list = unitsOf(state.grade);
    for (var i = 0; i < list.length; i++) {
      if (!unitCleared(list[i].key) && unitUnlocked(list[i].key)) return list[i].key;
    }
    for (var j = 0; j < list.length; j++) if (!unitCleared(list[j].key)) return list[j].key;
    return list.length ? list[list.length - 1].key : 'u1';
  }
  function gradePasses(grade) {
    if (!state.mock || !state.mock.best) return 0;
    return state.mock.passes || 0;
  }

  /* ---------------- 초대 손님 ---------------- */
  function guestLadder() {
    var out = [];
    for (var i = 0; i < GUEST_ORDER.length && out.length < MASTER_MAX; i++) {
      var id = GUEST_ORDER[i];
      if (id === state.charId) continue;
      var c = window.characterById(id);
      out.push({ charId: id, name: c.name, role: GUEST_ROLES[id] || c.role, line: GUEST_LINES[id] || '' });
    }
    return out;
  }
  function guestPassCount() { return Math.min(MASTER_MAX, state.mock.passes || 0); }
  function nextGuest() {
    var ladder = guestLadder();
    var i = guestPassCount();
    return i < ladder.length ? ladder[i] : null;
  }

  /* ---------------- 소리 · 토스트 ---------------- */
  function toast(msg) {
    var el = typeof document !== 'undefined' ? document.getElementById('toast') : null;
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    if (typeof clearTimeout === 'function') clearTimeout(toast._t);
    if (typeof setTimeout === 'function') {
      toast._t = setTimeout(function () { el.classList.remove('on'); }, 1900);
    }
  }
  function beep(ok) {
    if (!state || !state.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!beep._ctx) beep._ctx = new AC();
      var ctx = beep._ctx;
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = ok ? 880 : 240;
      g.gain.value = 0.05;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.09);
    } catch (e) { /* 소리는 없어도 괜찮아요 */ }
  }

  /* ---------------- 날짜 · 코인 ---------------- */
  function touchDay() {
    var t = todayKey();
    if (state.stats.lastDay === t) return false;
    if (state.stats.lastDay && dayDiff(state.stats.lastDay, t) === 1) state.stats.streak += 1;
    else state.stats.streak = 1;
    state.stats.lastDay = t;
    state.stats.studyDays += 1;
    return true;
  }
  function addCoins(n) { state.coins = Math.max(0, (state.coins || 0) + n); }

  /* ---------------- 문제 만들기 ---------------- */
  function toQuizQuestion(item, rnd) {
    var order = [0, 1, 2, 3];
    order = shuffled(order, rnd);
    var choices = order.map(function (i) { return item.c[i]; });
    var answer = order.indexOf(item.a);
    var u = D.unitByKey(item.u);
    return {
      id: item.id, u: item.u, subject: u ? u.subject : 's1',
      q: item.q, choices: choices, answer: answer, exp: item.e
    };
  }
  function buildUnitQuestions(unitKey, seed) {
    var rnd = mulberry32(seed || seedNow());
    var items = D.unitQuestions(unitKey);
    return shuffled(items, rnd).map(function (it) { return toQuizQuestion(it, rnd); });
  }
  function buildWrongQuestions(seed) {
    var rnd = mulberry32(seed || seedNow());
    var ids = Object.keys(state.wrong || {});
    var items = [];
    ids.forEach(function (id) {
      var it = D.questionById(id);
      if (it) items.push(it);
    });
    items = shuffled(items, rnd).slice(0, 20);
    return items.map(function (it) { return toQuizQuestion(it, rnd); });
  }
  function buildMockQuestions(gradeKey, seed) {
    var g = D.gradeByKey(gradeKey);
    var rnd = mulberry32(seed || seedNow());
    var out = [];
    g.subjects.forEach(function (sk) {
      var pool = [];
      unitsOfSubject(sk, gradeKey).forEach(function (u) {
        pool = pool.concat(D.unitQuestions(u.key));
      });
      var picked = shuffled(pool, rnd).slice(0, g.mock.perSubject);
      picked.forEach(function (it) { out.push(toQuizQuestion(it, rnd)); });
    });
    return out;
  }

  /* ---------------- 퀴즈 ---------------- */
  function startUnitQuiz(unitKey) {
    var u = D.unitByKey(unitKey);
    if (!u) return { ok: false, msg: '없는 단원이에요.' };
    if (!unitUnlocked(unitKey)) return { ok: false, msg: '🔒 앞 단원을 먼저 통과하면 열려요!' };
    if (!step1Done(unitKey)) {
      return { ok: false, msg: 'STEP 1 — 암기 카드 ' + cardTotal(unitKey) + '장을 먼저 넘겨 보세요.' };
    }
    var qs = buildUnitQuestions(unitKey);
    if (!qs.length) return { ok: false, msg: '이 단원에는 아직 문제가 없어요.' };
    quiz = {
      mode: 'unit', unitKey: unitKey, grade: state.grade, subject: u.subject,
      questions: qs, idx: 0, answered: false, picked: -1, ok: null,
      correct: 0, picks: {}, startedAt: Date.now(), finished: false, result: null
    };
    ui.tab = 'study';
    return { ok: true };
  }
  function startWrongQuiz(ids) {
    var qs = [];
    if (ids && ids.length) {
      var rnd = mulberry32(seedNow());
      ids.forEach(function (id) {
        var it = D.questionById(id);
        if (it) qs.push(toQuizQuestion(it, rnd));
      });
    } else {
      qs = buildWrongQuestions();
    }
    if (!qs.length) return { ok: false, msg: '오답노트가 비어 있어요. 문제를 풀면 틀린 문제가 모여요!' };
    quiz = {
      mode: 'wrong', unitKey: null, grade: state.grade, subject: null,
      questions: qs, idx: 0, answered: false, picked: -1, ok: null,
      correct: 0, picks: {}, startedAt: Date.now(), finished: false, result: null
    };
    ui.tab = 'dex';
    ui.dexTab = 'wrong';
    return { ok: true };
  }
  function startMock(gradeKey) {
    var g = D.gradeByKey(gradeKey || state.grade);
    var qs = buildMockQuestions(g.key);
    if (!qs.length) return { ok: false, msg: '모의고사 문제를 준비하지 못했어요.' };
    var subjects = {};
    qs.forEach(function (q) { subjects[q.subject] = (subjects[q.subject] || 0) + 1; });
    quiz = {
      mode: 'mock', unitKey: null, grade: g.key, subject: null,
      questions: qs, idx: 0, answered: false, picked: -1, ok: null,
      correct: 0, picks: {}, startedAt: Date.now(), finished: false, result: null,
      subjectCounts: subjects, total: qs.length
    };
    mockCeleb = null;
    ui.tab = 'house';
    startMockTimer();
    return { ok: true };
  }
  function stopMockTimer() {
    if (mockTimer !== null && typeof clearInterval === 'function') clearInterval(mockTimer);
    mockTimer = null;
  }
  function startMockTimer() {
    stopMockTimer();
    if (typeof setInterval !== 'function') return;
    mockTimer = setInterval(function () {
      if (!quiz || quiz.mode !== 'mock' || quiz.finished) { stopMockTimer(); return; }
      var el = typeof document !== 'undefined' ? document.getElementById('mockClock') : null;
      if (el) el.textContent = '⏱ ' + clockText(mockElapsed());
    }, 1000);
  }
  function mockElapsed() {
    if (!quiz || !quiz.startedAt) return 0;
    return Math.max(0, Math.round((Date.now() - quiz.startedAt) / 1000));
  }
  function clockText(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad(s);
  }

  function answerQuiz(idx) {
    if (!quiz || quiz.finished || quiz.answered) return null;
    if (quiz.mode === 'mock') return pickMock(idx);
    var q = quiz.questions[quiz.idx];
    var ok = idx === q.answer;
    quiz.answered = true;
    quiz.picked = idx;
    quiz.ok = ok;
    state.stats.answered += 1;
    state.daily.answered += 1;
    touchDay();
    if (ok) {
      quiz.correct += 1;
      state.stats.correct += 1;
      state.daily.correct += 1;
      addCoins(COIN_CORRECT);
      if (state.wrong[q.id]) {
        delete state.wrong[q.id];
        state.stats.wrongSolved += 1;
      }
    } else {
      state.stats.wrong += 1;
      var w = state.wrong[q.id] || { n: 0, last: '' };
      w.n += 1;
      w.last = nowISO();
      state.wrong[q.id] = w;
    }
    beep(ok);
    save();
    return { ok: ok, exp: q.exp, answer: q.answer };
  }

  function pickMock(idx) {
    if (!quiz || quiz.finished || quiz.mode !== 'mock') return null;
    if (quiz.answered) return null;
    var q = quiz.questions[quiz.idx];
    quiz.answered = true;
    quiz.picked = idx;
    quiz.ok = idx === q.answer;
    quiz.picks[q.id] = idx;
    if (quiz.ok) quiz.correct += 1;
    beep(quiz.ok);
    return { ok: quiz.ok };
  }

  function nextQuestion() {
    if (!quiz) return null;
    if (quiz.finished) return quiz.result;
    if (quiz.mode === 'mock') {
      if (quiz.idx >= quiz.questions.length - 1) return finishMock();
      quiz.idx += 1;
      quiz.answered = false;
      quiz.picked = -1;
      quiz.ok = null;
      return quiz;
    }
    if (quiz.idx >= quiz.questions.length - 1) {
      if (quiz.mode === 'wrong') return finishWrongQuiz();
      return finishUnitQuiz();
    }
    quiz.idx += 1;
    quiz.answered = false;
    quiz.picked = -1;
    quiz.ok = null;
    return quiz;
  }

  function finishUnitQuiz() {
    if (!quiz) return null;
    quiz.finished = true;
    var total = quiz.questions.length;
    var score = total ? Math.round(quiz.correct / total * 100) : 0;
    var pass = score >= UNIT_PASS;
    var unitKey = quiz.unitKey;
    var rec = unitRec(unitKey);
    var firstClear = false;
    var bonus = 0;
    if (pass && rec.clears === 0) {
      rec.clears = 1;
      state.stats.units += 1;
      state.daily.units += 1;
      firstClear = true;
      bonus = COIN_UNIT_CLEAR;
      addCoins(bonus);
    }
    if (score > rec.best) rec.best = score;
    var u = D.unitByKey(unitKey);
    var list = unitsOfSubject(u.subject, state.grade);
    var nextKey = '';
    for (var i = 0; i < list.length - 1; i++) {
      if (list[i].key === unitKey) { nextKey = list[i + 1].key; break; }
    }
    quiz.result = {
      kind: 'unit', unitKey: unitKey, unitName: u.name, subject: u.subject,
      correct: quiz.correct, total: total, score: score, pass: pass,
      firstClear: firstClear, bonus: bonus,
      nextKey: nextKey, nextName: nextKey ? D.unitByKey(nextKey).name : '',
      best: rec.best
    };
    save();
    return quiz.result;
  }

  function finishWrongQuiz() {
    if (!quiz) return null;
    quiz.finished = true;
    var total = quiz.questions.length;
    var score = total ? Math.round(quiz.correct / total * 100) : 0;
    quiz.result = {
      kind: 'wrong', correct: quiz.correct, total: total, score: score,
      left: wrongList().length
    };
    save();
    return quiz.result;
  }

  function finishMock() {
    if (!quiz || quiz.mode !== 'mock') return null;
    quiz.finished = true;
    stopMockTimer();
    quiz.elapsed = mockElapsed();
    var g = D.gradeByKey(quiz.grade);
    var rows = g.subjects.map(function (sk) {
      var subj = D.SUBJECTS[sk];
      var qs = quiz.questions.filter(function (q) { return q.subject === sk; });
      var correct = 0;
      qs.forEach(function (q) {
        if (quiz.picks[q.id] === q.answer) {
          correct += 1;
          state.stats.correct += 1;
          state.daily.correct += 1;
        } else {
          state.stats.wrong += 1;
          var w = state.wrong[q.id] || { n: 0, last: '' };
          w.n += 1; w.last = nowISO();
          state.wrong[q.id] = w;
        }
      });
      state.stats.answered += qs.length;
      state.daily.answered += qs.length;
      var score = qs.length ? Math.round(correct / qs.length * 100) : 0;
      return {
        key: sk, name: subj.name, short: subj.short, emoji: subj.emoji, color: subj.color,
        correct: correct, total: qs.length, score: score, fail: score < PASS_SUBJECT
      };
    });
    var totalQ = quiz.questions.length;
    var totalCorrect = quiz.correct;
    var avg = totalQ ? Math.round(totalCorrect / totalQ * 100) : 0;
    var failed = rows.filter(function (r) { return r.fail; });
    var pass = failed.length === 0 && avg >= PASS_AVG;
    state.stats.mockTries += 1;
    state.mock.tries = (state.mock.tries || 0) + 1;
    if (!state.mock.best) state.mock.best = { g2: 0, g1: 0 };
    if (avg > (state.mock.best[quiz.grade] || 0)) state.mock.best[quiz.grade] = avg;
    var guest = null;
    var bonus = 0;
    if (pass) {
      var beforePasses = guestPassCount();
      var ladderNow = guestLadder();
      guest = beforePasses < ladderNow.length ? ladderNow[beforePasses] : null;
      state.stats.mockPasses += 1;
      state.mock.passes = (state.mock.passes || 0) + 1;
      bonus = COIN_MOCK_PASS;
      addCoins(bonus);
      state.mock.last = { grade: quiz.grade, score: avg, pass: true, at: nowISO() };
      if (guest) {
        mockCeleb = { guest: guest, until: Date.now() + 3000, done: false };
        if (typeof setTimeout === 'function') {
          var gid = guest.charId;
          setTimeout(function () {
            if (mockCeleb && mockCeleb.guest && mockCeleb.guest.charId === gid && !mockCeleb.done) {
              mockCeleb.done = true;
              render();
            }
          }, 3000);
        }
      }
    } else {
      state.mock.last = { grade: quiz.grade, score: avg, pass: false, at: nowISO() };
    }
    touchDay();
    quiz.result = {
      kind: 'mock', grade: quiz.grade, gradeLabel: g.label,
      rows: rows, correct: totalCorrect, total: totalQ, avg: avg,
      pass: pass, bonus: bonus, elapsed: quiz.elapsed,
      failed: failed, guest: guest,
      best: state.mock.best[quiz.grade] || avg,
      passes: state.mock.passes || 0
    };
    save();
    if (typeof setTimeout === 'function' && !pass) {
      setTimeout(function () { if (typeof render === 'function') render(); }, 0);
    }
    return quiz.result;
  }

  function retryUnitQuiz(unitKey) {
    if (!quiz) return null;
    var k = unitKey || (quiz.result && quiz.result.unitKey);
    if (!k) return null;
    var first = quiz.result && quiz.result.firstClear;
    quiz = null;
    return startUnitQuiz(k) || null;
  }

  function clearQuiz() {
    quiz = null;
    mockCeleb = null;
    stopMockTimer();
  }

  /* ---------------- 오답노트 ---------------- */
  function wrongList() {
    var out = [];
    for (var id in state.wrong) {
      var it = D.questionById(id);
      if (!it) continue;
      var u = D.unitByKey(it.u);
      out.push({ id: id, item: it, unit: u, n: state.wrong[id].n || 1, last: state.wrong[id].last || '' });
    }
    out.sort(function (a, b) {
      if (b.n !== a.n) return b.n - a.n;
      return String(b.last).localeCompare(String(a.last));
    });
    return out;
  }
  function dropWrong(id) {
    if (state.wrong[id]) { delete state.wrong[id]; save(); return { ok: true, msg: '오답노트에서 뺐어요.' }; }
    return { ok: false, msg: '이미 없어요.' };
  }

  /* ---------------- 암기 카드 ---------------- */
  function openNeukim(unitKey) {
    if (!D.unitByKey(unitKey)) return { ok: false, msg: '없는 단원이에요.' };
    neukim.open = true;
    neukim.unit = unitKey;
    neukim.idx = 0;
    neukim.flipped = false;
    markSeen(unitKey, 0);
    return { ok: true };
  }
  function closeNeukim() { neukim.open = false; return null; }
  function markSeen(unitKey, idx) {
    var rec = unitRec(unitKey);
    if (rec.seen[idx]) return false;
    rec.seen[idx] = 1;
    state.stats.cards += 1;
    state.daily.cards += 1;
    addCoins(COIN_NEW_CARD);
    touchDay();
    save();
    return true;
  }
  function neukimCard() {
    var list = C.cardsFor(neukim.unit);
    if (!list.length) return null;
    var i = Math.max(0, Math.min(list.length - 1, neukim.idx));
    return { card: list[i], idx: i, total: list.length };
  }
  function neukimGo(delta) {
    var list = C.cardsFor(neukim.unit);
    if (!list.length) return null;
    neukim.idx = Math.max(0, Math.min(list.length - 1, neukim.idx + delta));
    neukim.flipped = false;
    markSeen(neukim.unit, neukim.idx);
    return neukim.idx;
  }
  function neukimFlip() { neukim.flipped = !neukim.flipped; return neukim.flipped; }

  /* ---------------- 반려동물 ---------------- */
  function ownedPets() {
    var out = [];
    for (var id in state.pets) if (state.pets[id]) out.push(id);
    return out;
  }
  function petRecord(id) { return state.pets && state.pets[id] ? state.pets[id] : null; }
  function petAffection(id) { var r = petRecord(id); return r ? r.affection : 0; }
  function petLevel(aff) {
    var lv = 1;
    for (var i = 0; i < PET_LEVELS.length; i++) if (aff >= PET_LEVELS[i].min) lv = PET_LEVELS[i].level;
    return lv;
  }
  function petLevelLabel(aff) {
    var lv = petLevel(aff);
    for (var i = 0; i < PET_LEVELS.length; i++) if (PET_LEVELS[i].level === lv) return PET_LEVELS[i].label;
    return '새 친구';
  }
  function petLevelName(aff) { return 'Lv.' + petLevel(aff) + ' ' + petLevelLabel(aff); }
  function petNextGoal(aff) {
    for (var i = 0; i < PET_LEVELS.length; i++) {
      if (PET_LEVELS[i].min > aff) return { need: PET_LEVELS[i].min - aff, label: PET_LEVELS[i].label };
    }
    return null;
  }
  function petFeed(id) {
    var rec = petRecord(id);
    if (!rec) return { ok: false, msg: '먼저 반려동물을 맞이해 주세요.' };
    if (state.coins < PET_FEED_COST) return { ok: false, msg: '동전이 부족해요.' };
    state.coins -= PET_FEED_COST;
    rec.feeds += 1;
    rec.affection = Math.min(PET_MAX, rec.affection + PET_FEED_GAIN);
    state.stats.feeds += 1;
    save();
    return { ok: true, msg: '간식을 냠냠! 마음 +' + PET_FEED_GAIN + ' (−' + PET_FEED_COST + '🪙)' };
  }
  function petPat(id) {
    var rec = petRecord(id);
    if (!rec) return { ok: false, msg: '먼저 반려동물을 맞이해 주세요.' };
    rec.pats += 1;
    rec.affection = Math.min(PET_MAX, rec.affection + PET_PAT_GAIN);
    state.stats.pats += 1;
    save();
    return { ok: true, msg: '쓰담쓰담 🤍 마음 +' + PET_PAT_GAIN };
  }

  /* ---------------- 집 ---------------- */
  function houseLevel() { return Math.max(1, Math.min(6, state.houseLevel || 1)); }
  function houseTitle() { return window.houseLevelInfo(houseLevel()).name; }
  function activeWallpaper() { return window.wallById(state.wallpaper); }
  function placedFurniture() {
    var out = [];
    for (var id in state.placed) if (state.placed[id]) out.push(id);
    return out;
  }
  function ownedFurniture() {
    var out = [];
    for (var id in state.owned) {
      if (!state.owned[id]) continue;
      var it = window.shopItem(id);
      if (it && it.cat === 'furniture') out.push(id);
    }
    return out;
  }
  function nextHouseItem() {
    var lv = houseLevel();
    if (lv >= 6) return null;
    var want = 'house_lv' + (lv + 1);
    return window.shopItem(want);
  }

  /* ---------------- 미션 ---------------- */
  var DAILY_MISSIONS = [
    { id: 'd_answer', name: '문제 15개 풀기', desc: '단원 문제와 모의고사 모두 포함돼요', metric: 'dailyAnswered', target: 15, reward: 15 },
    { id: 'd_cards', name: '암기 카드 8장 보기', desc: '뇌새김 카드를 넘겨 보면 채워져요', metric: 'dailyCards', target: 8, reward: 10 },
    { id: 'd_unit', name: '단원 1개 통과', desc: '60점 이상이면 그 단원은 통과!', metric: 'dailyUnits', target: 1, reward: 20 }
  ];
  var ACH_MISSIONS = [
    { id: 'a_correct50', name: '정답 50개 모으기', desc: '꾸준함이 제일 큰 무기예요', metric: 'correct', target: 50, reward: 30 },
    { id: 'a_correct150', name: '정답 150개 모으기', desc: '이 정도면 감이 왔어요', metric: 'correct', target: 150, reward: 60 },
    { id: 'a_units5', name: '단원 5개 통과', desc: '과목 하나를 거의 다 봤어요', metric: 'units', target: 5, reward: 50 },
    { id: 'a_units10', name: '단원 10개 통과', desc: '1급 범위까지 시야가 넓어졌어요', metric: 'units', target: 10, reward: 80 },
    { id: 'a_mock1', name: '모의고사 첫 합격', desc: '초대 손님이 놀러 와요', metric: 'mockPasses', target: 1, reward: 100 },
    { id: 'a_mock3', name: '모의고사 3회 합격', desc: '합격이 습관이 되었어요', metric: 'mockPasses', target: 3, reward: 150 },
    { id: 'a_wrong10', name: '오답 10개 해결', desc: '틀린 문제를 다시 맞히면 지워져요', metric: 'wrongSolved', target: 10, reward: 40 },
    { id: 'a_streak3', name: '3일 연속 공부', desc: '하루에 한 문제라도 좋아요', metric: 'streak', target: 3, reward: 50 }
  ];
  function metricValue(metric) {
    switch (metric) {
      case 'dailyAnswered': return state.daily.answered || 0;
      case 'dailyCards': return state.daily.cards || 0;
      case 'dailyUnits': return state.daily.units || 0;
      case 'correct': return state.stats.correct || 0;
      case 'units': return state.stats.units || 0;
      case 'mockPasses': return state.stats.mockPasses || 0;
      case 'wrongSolved': return state.stats.wrongSolved || 0;
      case 'streak': return state.stats.streak || 0;
      default: return 0;
    }
  }
  function isClaimed(m, daily) {
    return daily ? !!state.daily.claimed[m.id] : !!state.claimedAch[m.id];
  }
  function missionReady(m, daily) { return metricValue(m.metric) >= m.target && !isClaimed(m, daily); }
  function claimMission(id, daily) {
    var list = daily ? DAILY_MISSIONS : ACH_MISSIONS;
    var m = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) m = list[i];
    if (!m) return { ok: false, msg: '없는 미션이에요.' };
    if (isClaimed(m, daily)) return { ok: false, msg: '이미 받았어요.' };
    if (metricValue(m.metric) < m.target) return { ok: false, msg: '아직 목표를 채우지 못했어요.' };
    if (daily) state.daily.claimed[m.id] = 1;
    else state.claimedAch[m.id] = 1;
    addCoins(m.reward);
    save();
    return { ok: true, msg: m.name + ' 완료! +' + m.reward + '🪙' };
  }
  function claimableCount() {
    var n = 0;
    DAILY_MISSIONS.forEach(function (m) { if (missionReady(m, true)) n += 1; });
    ACH_MISSIONS.forEach(function (m) { if (missionReady(m, false)) n += 1; });
    return n;
  }

  /* ---------------- HUD · 탭바 ---------------- */
  var TABS = [
    { key: 'house', label: '홈', ico: '🏠' },
    { key: 'study', label: '공부', ico: '📚' },
    { key: 'dex', label: '도감', ico: '🔖' },
    { key: 'shop', label: '상점', ico: '🛍️' },
    { key: 'crew', label: '내 정보', ico: '🐾' }
  ];

  function hudHTML() {
    var c = window.characterById(state.charId);
    var g = D.gradeByKey(state.grade);
    var badge = claimableCount();
    return '<header class="hud">' +
      '<button class="hud-me" data-act="tab" data-tab="crew" aria-label="내 정보">' +
      '<span class="hud-ava">' + window.characterSVG({ id: state.charId, size: 40 }) + '</span>' +
      '<span class="hud-id"><b>' + esc(state.name) + '</b><i>' + esc(g.label) + ' 필기 · 단원 ' + gradeClearedCount(state.grade) + '/' + unitsOf(state.grade).length + '</i></span>' +
      '</button>' +
      '<div class="hud-right">' +
      (claimableCount() ? '<span class="badge-dot" title="받을 미션">' + badge + '</span>' : '') +
      '<span class="coin-pill" title="동전">🪙 <b>' + comma(state.coins) + '</b></span>' +
      '</div></header>';
  }

  function tabbarHTML() {
    return '<nav class="tabbar">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t.key ? ' on' : '') + '" data-act="tab" data-tab="' + t.key + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function gradeSwitchHTML() {
    return '<div class="grade-switch">' + D.GRADES.map(function (g) {
      var on = state.grade === g.key;
      return '<button class="gswitch' + (on ? ' on' : '') + '" data-act="grade" data-key="' + g.key + '">' +
        '<span class="gs-emoji">' + g.emoji + '</span>' +
        '<span class="gs-text"><b>' + esc(g.short) + ' 필기</b><i>' + esc(g.subjects.length + '과목') + '</i></span>' +
        '</button>';
    }).join('') + '</div>';
  }

  /* ---------------- 홈 ---------------- */
  function stageChipsHTML(unitKey) {
    var u = D.unitByKey(unitKey);
    var list = unitsOfSubject(u.subject);
    var subj = D.SUBJECTS[u.subject];
    return '<div class="stage-chips">' + list.map(function (x) {
      var cls = 'schip';
      if (unitCleared(x.key)) cls += ' done';
      else if (!unitUnlocked(x.key)) cls += ' lock';
      if (x.key === unitKey) cls += ' cur';
      return '<button class="' + cls + '" data-act="unit-open" data-key="' + x.key + '" style="--c:' + subj.color + '">' +
        '<span class="sc-no">' + (unitCleared(x.key) ? '✓' : (unitUnlocked(x.key) ? x.no : '🔒')) + '</span>' +
        '<span class="sc-name">' + esc(x.name) + '</span></button>';
    }).join('') + '</div>';
  }

  function stepsHTML(unitKey) {
    var u = D.unitByKey(unitKey);
    var total = cardTotal(unitKey);
    var seen = Math.min(seenCount(unitKey), total);
    var ready = step1Done(unitKey);
    var qn = D.unitQuestions(unitKey).length;
    var cleared = unitCleared(unitKey);
    return '<div class="steps">' +
      '<div class="step' + (ready ? ' done' : ' on') + '">' +
      '<span class="step-tag">STEP 1</span>' +
      '<div class="step-body"><b>뇌새김 암기 카드</b>' +
      '<span class="step-desc">' + (ready ? '카드 ' + total + '장을 다 봤어요. 이제 단원 문제를 풀 수 있어요!' : '카드 ' + total + '장을 넘겨 보면 STEP 2 단원 문제가 열려요') + '</span>' +
      '<div class="step-bar"><span class="bar"><i style="width:' + step1Pct(unitKey) + '%"></i></span><em>' + seen + '/' + total + '장</em></div>' +
      '</div>' +
      '<button class="btn btn-mint step-btn" data-act="unit-cards" data-key="' + unitKey + '">카드 보기</button>' +
      '</div>' +
      '<div class="step step-exam' + (ready ? ' ready' : ' locked') + '">' +
      '<span class="step-tag">STEP 2</span>' +
      '<div class="step-body"><b>단원 문제 ' + qn + '문항</b>' +
      '<span class="step-desc">' + (cleared ? '통과했어요 · 최고 ' + unitBest(unitKey) + '점 (다시 풀어 실력을 확인해요)' : (ready ? '60점 이상이면 통과! 통과하면 다음 단원이 열려요' : '암기 카드를 먼저 봐 주세요')) + '</span>' +
      '</div>' +
      (ready
        ? '<button class="btn btn-gold step-btn" data-act="unit-quiz" data-key="' + unitKey + '">문제 풀기</button>'
        : '<button class="btn btn-locked step-btn" data-act="unit-need" data-key="' + unitKey + '">🔒 카드 먼저</button>') +
      '</div>' +
      '<div class="step-tools">' +
      '<button class="btn btn-ghost" data-act="nav-dex">🔖 핵심 도감</button>' +
      '<button class="btn btn-ghost" data-act="nav-wrong">📕 오답노트 <b class="mini-count">' + wrongList().length + '</b></button>' +
      '</div>' +
      '</div>';
  }

  function studyHeroHTML() {
    var unitKey = currentUnitKey();
    var u = D.unitByKey(unitKey);
    var subj = D.SUBJECTS[u.subject];
    var list = unitsOf(state.grade);
    var cleared = gradeClearedCount(state.grade);
    var pct = list.length ? Math.round(cleared / list.length * 100) : 0;
    return '<div class="panel study-hero" style="--c:' + subj.color + ';--tint:' + subj.tint + '">' +
      '<div class="panel-head">' +
      '<div class="sh-title"><span class="chip chip-subject" style="--c:' + subj.color + '">' + subj.no + '과목 · ' + esc(subj.name) + '</span>' +
      '<h2>' + u.emoji + ' ' + esc(u.name) + '</h2></div>' +
      '<span class="studied">단원 <b>' + cleared + '</b>/' + list.length + '</span></div>' +
      '<p class="muted sh-intro">' + esc(u.intro) + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%;background:' + subj.color + '"></i></span>' +
      '<span class="bar-label">' + cleared + '/' + list.length + ' 단원</span></div>' +
      stageChipsHTML(unitKey) +
      stepsHTML(unitKey) +
      '</div>';
  }

  function mockCardHTML() {
    var g = D.gradeByKey(state.grade);
    var ladder = guestLadder();
    var passes = guestPassCount();
    var last = state.mock && state.mock.last;
    var rows = ladder.map(function (f, i) {
      var done = i < passes;
      return '<div class="guest' + (done ? ' pass' : '') + '" title="' + esc(f.name) + ' · ' + esc(f.role) + '">' +
        window.characterSVG({ id: f.charId, size: 40, mood: done ? 'joy' : 'happy' }) +
        '<span class="guest-name">' + esc(f.name) + '</span>' +
        '<span class="guest-mark">' + (done ? '✅' : '🔒') + '</span>' +
        '</div>';
    }).join('');
    var next = nextGuest();
    var note;
    if (!next) note = '🎉 초대 손님 6명을 모두 만났어요! 정말 대단해요!';
    else note = '다음 손님은 ' + esc(josa(next.name, '이가', '가')) + ' 기다려요. ' + esc(g.label) + ' 모의고사에 합격하면 방에 놀러 와요!';
    return '<div class="panel mock-panel' + (passes >= MASTER_MAX ? ' all-pass' : '') + '">' +
      '<div class="panel-head"><div><span class="chip chip-special">🎓 스페셜</span>' +
      '<h2>🎓 스페셜 모의고사</h2></div>' +
      '<span class="studied">PASS <b>' + passes + '</b>/' + MASTER_MAX + '</span></div>' +
      '<p class="muted">실제 시험처럼 ' + g.subjects.length + '과목 × ' + g.mock.perSubject + '문항. <b>과목별 40점 이상 + 평균 60점 이상</b>이면 합격이에요.</p>' +
      '<div class="guest-row">' + rows + '</div>' +
      '<div class="mock-note">' + note + '</div>' +
      (last ? '<div class="mock-last">최근 ' + esc(D.gradeByKey(last.grade).label) + ' 모의고사 · <b>' + last.score + '점</b> ' + (last.pass ? '합격 🎉' : '아쉬워요') + '</div>' : '') +
      '<button class="btn btn-gold btn-big" data-act="mock-start">모의고사 시작 · ' + (g.subjects.length * g.mock.perSubject) + '문항</button>' +
      '</div>';
  }

  function houseHeroHTML() {
    var lv = houseLevel();
    var wall = activeWallpaper();
    var next = nextHouseItem();
    var dots = '';
    for (var i = 1; i <= 6; i++) dots += '<i class="hdot' + (i <= lv ? ' on' : '') + '"></i>';
    return '<div class="house-hero">' +
      '<div class="hero-house">' + window.houseSVG({ level: lv }) + '</div>' +
      '<div class="house-plaque">' +
      '<b>' + esc(state.name) + '의 공부방</b>' +
      '<span class="hp-lv">Lv.' + lv + ' · ' + esc(houseTitle()) + '</span>' +
      '<div class="hprog">' + dots + '</div>' +
      '<span class="hp-wall">' + esc(wall.name) + ' 벽지</span>' +
      (next ? '<button class="mini up-btn" data-act="shop-go" data-key="house">다음 집 ' + comma(next.price) + '🪙</button>' : '') +
      '</div></div>';
  }

  function petStripHTML() {
    var pets = ownedPets();
    if (!pets.length) {
      return '<div class="panel pet-empty">' +
        '<div class="pe-ico">🐾</div>' +
        '<div><b>아직 방에 반려동물이 없어요</b>' +
        '<p class="muted small">상점에서 친구를 맞이하면 공부하는 동안 옆에 앉아 있어요. 간식을 주고 쓰다듬어 단짝을 만들어 보세요!</p></div>' +
        '<button class="btn btn-mint" data-act="shop-go" data-key="pet">반려동물 보러 가기</button>' +
        '</div>';
    }
    return '<div class="pet-strip">' + pets.map(function (id) {
      var info = window.petById(id);
      var aff = petAffection(id);
      var goal = petNextGoal(aff);
      return '<article class="pet-card" data-pet="' + id + '">' +
        '<button class="pet-fig" data-act="pet-open" data-id="' + id + '" aria-label="' + esc(info.name) + ' 돌보기">' +
        window.petSVG({ id: id, size: 22 }) + '</button>' +
        '<div class="pet-meta"><b>' + esc(info.name) + '</b>' +
        '<span class="pet-lv">' + petLevelName(aff) + '</span>' +
        '<div class="pet-bar"><i style="width:' + aff + '%"></i></div>' +
        '<span class="pet-goal">' + (goal ? '마음 ' + aff + ' · ' + goal.need + ' 더 주면 ' + goal.label : '마음 가득 ' + aff + ' 💗') + '</span></div>' +
        '<div class="pet-acts">' +
        '<button class="btn btn-small btn-mint" data-act="pet-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
        '<button class="btn btn-small btn-gold" data-act="pet-feed" data-id="' + id + '">🍪 간식 ' + PET_FEED_COST + '🪙</button>' +
        '</div></article>';
    }).join('') + '</div>';
  }

  function missionRow(m, daily) {
    var val = Math.min(metricValue(m.metric), m.target);
    var done = metricValue(m.metric) >= m.target;
    var claimed = isClaimed(m, daily);
    var btn;
    if (claimed) btn = '<button class="btn btn-done" disabled>받음 ✓</button>';
    else if (done) btn = '<button class="btn btn-gold" data-act="mission" data-id="' + m.id + '" data-daily="' + (daily ? 1 : 0) + '">+ ' + m.reward + '🪙 받기</button>';
    else btn = '<button class="btn btn-locked" disabled>' + val + '/' + m.target + '</button>';
    return '<li class="mission' + (claimed ? ' claimed' : '') + '">' +
      '<div class="m-info"><b>' + esc(m.name) + '</b><span>' + esc(m.desc) + '</span>' +
      '<span class="bar small"><i style="width:' + Math.round(val / m.target * 100) + '%"></i></span></div>' +
      '<div class="m-reward">🪙 ' + m.reward + btn + '</div>' +
      '</li>';
  }

  function missionsCardHTML(full) {
    var d = DAILY_MISSIONS.map(function (m) { return missionRow(m, true); }).join('');
    var a = full ? ACH_MISSIONS.map(function (m) { return missionRow(m, false); }).join('') : '';
    return '<div class="panel"><div class="panel-head"><h2>🎯 오늘의 미션</h2>' +
      '<span class="muted small">자정에 새로 열려요</span></div>' +
      '<ul class="missions">' + d + '</ul>' +
      (full ? '<h3 class="panel-title mt">🏅 업적</h3><ul class="missions">' + a + '</ul>' : '') +
      '</div>';
  }

  function roomCardHTML() {
    var wall = activeWallpaper();
    return '<div class="room-card' + (wall.id === 'wall_star' ? ' night' : '') + '">' +
      window.roomSVG({ charId: state.charId, wallpaper: state.wallpaper, furniture: placedFurniture(), pets: ownedPets() }) +
      '<div class="room-hint">💡 방의 친구를 누르면 돌볼 수 있어요</div>' +
      '</div>';
  }

  function homeHTML() {
    return '<section class="view view-house">' +
      gradeSwitchHTML() +
      studyHeroHTML() +
      mockCardHTML() +
      houseHeroHTML() +
      roomCardHTML() +
      petStripHTML() +
      missionsCardHTML(false) +
      '</section>';
  }

  /* ---------------- 공부 ---------------- */
  function studyHTML() {
    var g = D.gradeByKey(state.grade);
    var cleared = gradeClearedCount(state.grade);
    var total = unitsOf(state.grade).length;
    var pct = total ? Math.round(cleared / total * 100) : 0;
    var sections = g.subjects.map(function (sk) {
      var subj = D.SUBJECTS[sk];
      var list = unitsOfSubject(sk);
      var done = 0;
      list.forEach(function (u) { if (unitCleared(u.key)) done += 1; });
      var rows = list.map(function (u) {
        var clearedU = unitCleared(u.key);
        var open = unitUnlocked(u.key);
        var ready = step1Done(u.key);
        var cls = 'unit-row' + (clearedU ? ' done' : '') + (!open ? ' lock' : '');
        var right = clearedU
          ? '<span class="u-best">최고 ' + unitBest(u.key) + '점</span>'
          : (open ? (ready ? '<span class="u-best ready">문제 열림</span>' : '<span class="u-best">카드 ' + seenCount(u.key) + '/' + cardTotal(u.key) + '</span>') : '<span class="u-best">🔒</span>');
        return '<li class="' + cls + '">' +
          '<span class="u-no">' + (clearedU ? '✓' : u.no) + '</span>' +
          '<div class="u-body"><b>' + u.emoji + ' ' + esc(u.name) + '</b>' +
          '<span class="u-desc">' + esc(u.intro) + '</span>' +
          '<div class="u-btns">' +
          '<button class="mini' + (open ? '' : ' lock') + '" data-act="unit-open" data-key="' + u.key + '">' + (open ? '암기 카드' : '🔒 잠김') + '</button>' +
          '<button class="mini' + (ready && open ? ' gold' : (open ? '' : ' lock')) + '" data-act="unit-quiz" data-key="' + u.key + '">단원 문제</button>' +
          '</div></div>' + right + '</li>';
      }).join('');
      return '<div class="panel subject-panel" style="--c:' + subj.color + ';--tint:' + subj.tint + '">' +
        '<div class="panel-head"><div><span class="chip chip-subject" style="--c:' + subj.color + '">' + subj.no + '과목</span>' +
        '<h2>' + subj.emoji + ' ' + esc(subj.name) + '</h2></div>' +
        '<span class="studied">단원 <b>' + done + '</b>/' + list.length + '</span></div>' +
        '<ul class="unit-list">' + rows + '</ul>' +
        '</div>';
    }).join('');
    return '<section class="view view-study">' +
      gradeSwitchHTML() +
      '<div class="panel progress-panel">' +
      '<div class="panel-head"><h2>📚 ' + esc(g.name) + '</h2><span class="studied">단원 <b>' + cleared + '</b>/' + total + '</span></div>' +
      '<p class="muted small">' + esc(g.intro) + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%"></i></span><span class="bar-label">' + pct + '%</span></div>' +
      '<div class="quick-row">' +
      '<button class="btn btn-ghost" data-act="nav-dex">🔖 핵심 도감</button>' +
      '<button class="btn btn-ghost" data-act="nav-wrong">📕 오답노트</button>' +
      '<button class="btn btn-ghost" data-act="mock-start">🎓 모의고사</button>' +
      '</div></div>' +
      sections +
      '</section>';
  }

  /* ---------------- 도감 · 오답노트 ---------------- */
  function dexFiltered() {
    var q = (ui.dexQuery || '').trim().toLowerCase();
    return C.DEX.filter(function (e) {
      if (ui.dexCat !== '전체' && e.cat !== ui.dexCat) return false;
      if (!q) return true;
      return (e.t + ' ' + e.b + ' ' + e.cat).toLowerCase().indexOf(q) >= 0;
    });
  }
  function dexCatChipsHTML() {
    return '<div class="cats">' + C.DEX_CATS.map(function (c) {
      return '<button class="cat' + (ui.dexCat === c ? ' on' : '') + '" data-act="dex-cat" data-key="' + c + '">' + c + '</button>';
    }).join('') + '</div>';
  }
  function dexListHTML() {
    var list = dexFiltered();
    if (!list.length) return '<p class="empty">찾는 내용이 없어요. 다른 낱말로 검색해 보세요 🫧</p>';
    return '<ul class="dex-list">' + list.map(function (e) {
      return '<li class="dex-item"><div class="dex-top"><span class="dex-cat">' + e.cat + '</span>' +
        '<b>' + esc(e.t) + '</b></div>' +
        '<p>' + esc(e.b) + '</p></li>';
    }).join('') + '</ul>';
  }
  function wrongItemsHTML() {
    var list = wrongList();
    if (ui.wrongFilter !== 'all') {
      list = list.filter(function (w) { return w.unit && w.unit.subject === ui.wrongFilter; });
    }
    if (!list.length) {
      return '<p class="empty">오답노트가 비어 있어요. 단원 문제나 모의고사에서 틀린 문제가 자동으로 모여요 🫧</p>';
    }
    return '<ul class="wrong-list">' + list.map(function (w) {
      var it = w.item;
      var u = w.unit;
      var subj = u ? D.SUBJECTS[u.subject] : null;
      var answer = it.c[it.a];
      return '<li class="wrong-item">' +
        '<div class="w-top"><span class="chip chip-subject" style="--c:' + (subj ? subj.color : '#aaa') + '">' + (u ? esc(u.name) : '기타') + '</span>' +
        '<span class="w-count">' + w.n + '번 틀림</span></div>' +
        '<p class="w-q">' + esc(it.q) + '</p>' +
        '<p class="w-a">정답 · <b>' + esc(answer) + '</b></p>' +
        '<p class="w-exp">' + esc(it.e) + '</p>' +
        '<div class="w-btns">' +
        '<button class="mini" data-act="wrong-one" data-id="' + w.id + '">이 문제 다시 풀기</button>' +
        '<button class="mini danger" data-act="wrong-drop" data-id="' + w.id + '">노트에서 빼기</button>' +
        '</div></li>';
    }).join('') + '</ul>';
  }
  function dexHTML() {
    var subTabs = '<div class="subtabs">' +
      '<button class="subtab' + (ui.dexTab === 'dex' ? ' on' : '') + '" data-act="dex-sub" data-key="dex">🔖 핵심 도감</button>' +
      '<button class="subtab' + (ui.dexTab === 'wrong' ? ' on' : '') + '" data-act="dex-sub" data-key="wrong">📕 오답노트 <b>' + wrongList().length + '</b></button>' +
      '</div>';
    if (ui.dexTab === 'wrong') {
      var filters = '<div class="cats">' +
        '<button class="cat' + (ui.wrongFilter === 'all' ? ' on' : '') + '" data-act="wrong-filter" data-key="all">전체</button>' +
        '<button class="cat' + (ui.wrongFilter === 's1' ? ' on' : '') + '" data-act="wrong-filter" data-key="s1">💻 컴퓨터 일반</button>' +
        '<button class="cat' + (ui.wrongFilter === 's2' ? ' on' : '') + '" data-act="wrong-filter" data-key="s2">📊 스프레드시트</button>' +
        '<button class="cat' + (ui.wrongFilter === 's3' ? ' on' : '') + '" data-act="wrong-filter" data-key="s3">🗄️ 데이터베이스</button>' +
        '</div>';
      return '<section class="view view-dex">' + subTabs + filters +
        '<div class="dex-count"><b>' + wrongList().length + '</b>문제가 다시 풀기를 기다려요</div>' +
        '<button class="btn btn-gold btn-big" data-act="wrong-start">📕 오답만 모아 다시 풀기</button>' +
        '<div class="dex-scroll">' + wrongItemsHTML() + '</div>' +
        '</section>';
    }
    return '<section class="view view-dex">' + subTabs +
      '<div class="dex-search"><span>🔍</span><input id="dexSearch" type="search" placeholder="함수·단축키·SQL·용어를 검색" value="' + esc(ui.dexQuery) + '" aria-label="도감 검색"></div>' +
      dexCatChipsHTML() +
      '<div class="dex-count"><b>' + dexFiltered().length + '</b>개 항목</div>' +
      '<div class="dex-scroll" id="dexList">' + dexListHTML() + '</div>' +
      '</section>';
  }

  /* ---------------- 상점 ---------------- */
  function shopThumb(it) {
    if (it.cat === 'pet') return window.petSVG({ id: it.id, size: 88 });
    if (it.cat === 'furniture') return window.furnitureSVG({ id: it.id, size: 88 });
    if (it.cat === 'house') return window.houseSVG({ level: it.level || 2 });
    if (it.cat === 'wall') {
      var w = window.wallById(it.id);
      return '<span class="wall-swatch" style="background:linear-gradient(135deg,' + w.wall1 + ',' + w.wall2 + ' 60%,' + w.accent + ')" aria-hidden="true">' +
        '<i style="background:' + w.floor + '"></i><em>🎨</em></span>';
    }
    return '';
  }
  function shopCardHTML(it) {
    var owned = window.shopOwns(state, it.id);
    var active = window.shopActiveSlot(state, it.id);
    var afford = state.coins >= it.price;
    var btn = '';
    if (it.cat === 'house') {
      var cur = houseLevel();
      if (it.level === cur) btn = '<button class="btn btn-worn" disabled>지금 우리 집</button>';
      else if (it.level < cur) btn = '<button class="btn btn-done" disabled>지나온 집</button>';
      else if (it.level === cur + 1) {
        btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 업그레이드</button>';
      } else btn = '<button class="btn btn-locked" disabled>Lv.' + (it.level - 1) + ' 먼저</button>';
    } else if (!owned) {
      btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 구매</button>';
    } else if (it.cat === 'pet') {
      btn = '<button class="btn btn-done" data-act="pet-open" data-id="' + it.id + '">키우는 중 · 돌보기</button>';
    } else if (it.cat === 'furniture') {
      btn = active
        ? '<button class="btn btn-worn" data-act="furn-toggle" data-id="' + it.id + '">방에 놓임 · 빼기</button>'
        : '<button class="btn btn-equip" data-act="furn-toggle" data-id="' + it.id + '">방에 놓기</button>';
    } else if (it.cat === 'wall') {
      btn = active
        ? '<button class="btn btn-worn" disabled>적용 중</button>'
        : '<button class="btn btn-equip" data-act="wall-set" data-id="' + it.id + '">이 벽지로 바꾸기</button>';
    }
    var tag = owned ? '<span class="shop-own">보유 ✓</span>' : '';
    return '<article class="shop-card' + (owned ? ' owned' : '') + ' cat-' + it.cat + '">' +
      '<div class="shop-thumb' + (it.cat === 'house' ? ' house-thumb' : '') + '">' + shopThumb(it) + tag + '</div>' +
      '<div class="shop-body"><h4>' + it.emoji + ' ' + esc(it.name) + '</h4>' +
      '<p class="shop-desc">' + esc(it.desc) + '</p>' + btn + '</div>' +
      '</article>';
  }
  function shopHTML() {
    var cats = window.SHOP_CATS.map(function (c) {
      return '<button class="cat' + (ui.shopCat === c.key ? ' on' : '') + '" data-act="cat" data-key="' + c.key + '">' + c.emoji + ' ' + c.label + '</button>';
    }).join('');
    var items = window.SHOP_ITEMS.filter(function (it) { return ui.shopCat === 'all' || it.cat === ui.shopCat; });
    return '<section class="view view-shop">' +
      '<div class="shop-hero">' +
      '<div class="hero-figure">' + window.characterSVG({ id: state.charId, size: 130 }) + '</div>' +
      '<div class="hero-side"><span class="hero-name">' + esc(window.characterById(state.charId).name) + '</span>' +
      '<span class="hero-coins">🪙 ' + comma(state.coins) + '</span>' +
      '<div class="eqchips"><span class="eqchip on">🏡 Lv.' + houseLevel() + ' ' + esc(houseTitle()) + '</span>' +
      '<span class="eqchip">🐾 ' + ownedPets().length + '마리</span>' +
      '<span class="eqchip">🛋️ ' + placedFurniture().length + '개</span></div></div>' +
      '</div>' +
      '<div class="cats">' + cats + '</div>' +
      '<div class="shop-grid">' + items.map(shopCardHTML).join('') + '</div>' +
      '<p class="muted small shop-note">동전은 문제 정답(+' + COIN_CORRECT + '🪙)·단원 통과(+' + COIN_UNIT_CLEAR + '🪙)·모의고사 합격(+' + COIN_MOCK_PASS + '🪙)·미션으로 모아요.</p>' +
      '</section>';
  }

  /* ---------------- 내 정보 ---------------- */
  function crewHTML() {
    var c = window.characterById(state.charId);
    var picker = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick' + (ch.id === state.charId ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, size: 76 }) +
        '<span class="cp-name">' + esc(ch.name) + '</span></button>';
    }).join('');
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    var pets = ownedPets();
    var petRows = pets.length ? pets.map(function (id) {
      var info = window.petById(id);
      var aff = petAffection(id);
      return '<li class="pet-line"><span>' + window.petSVG({ id: id, size: 36 }) + '</span>' +
        '<b>' + esc(info.name) + '</b><i>' + petLevelName(aff) + ' · 마음 ' + aff + '/100</i>' +
        '<button class="mini" data-act="pet-open" data-id="' + id + '">돌보기</button></li>';
    }).join('') : '<p class="muted small">아직 반려동물이 없어요. 상점에서 친구를 맞이해 보세요.</p>';
    var acc = (state.stats.answered ? Math.round(state.stats.correct / state.stats.answered * 100) : 0);
    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.characterSVG({ id: state.charId, size: 180 }) + '</div>' +
      '<div class="crew-meta"><span class="chip">' + esc(c.role) + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">' + esc(c.tag) + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="내 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('동전', comma(state.coins)) + stat('정답률', acc + '%') +
      stat('푼 문제', state.stats.answered) + stat('정답', state.stats.correct) +
      stat('통과한 단원', state.stats.units + '/' + D.UNITS.length) + stat('모의고사 합격', state.stats.mockPasses + '회') +
      stat('연속 공부', state.stats.streak + '일') + stat('오답 해결', state.stats.wrongSolved + '개') +
      '</div></div>' +
      '<div class="panel"><h3 class="panel-title">👒 캐릭터 고르기</h3><div class="chpicks">' + picker + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🐾 우리 방 친구들</h3><ul class="pet-lines">' + petRows + '</ul></div>' +
      missionsCardHTML(true) +
      '<div class="panel"><h3 class="panel-title">🧪 연습 모드</h3>' +
      '<p class="muted small">잠긴 단원도 바로 열어 미리 볼 수 있어요. 끄면 원래 순서로 돌아가요.</p>' +
      '<button class="test-toggle' + (state.practice ? ' on' : '') + '" data-act="toggle-practice" aria-pressed="' + (state.practice ? 'true' : 'false') + '">' +
      '<span class="tt-ico">🧪</span><span class="tt-text"><b>연습 모드</b><i>' + (state.practice ? '모든 단원이 열려 있어요' : '잠긴 단원도 바로 체험') + '</i></span>' +
      '<span class="sw' + (state.practice ? ' on' : '') + '"></span></button>' +
      '<button class="test-toggle' + (state.sound ? ' on' : '') + '" data-act="toggle-sound" aria-pressed="' + (state.sound ? 'true' : 'false') + '">' +
      '<span class="tt-ico">🔔</span><span class="tt-text"><b>효과음</b><i>' + (state.sound ? '정답·오답 소리가 나요' : '조용히 공부해요') + '</i></span>' +
      '<span class="sw' + (state.sound ? ' on' : '') + '"></span></button>' +
      '</div>' +
      '<div class="panel danger"><h3 class="panel-title">⚙️ 설정</h3>' +
      '<button class="btn btn-ghost" data-act="reset">처음부터 다시 시작</button></div>' +
      '</section>';
  }

  /* ---------------- 단원 퀴즈 화면 ---------------- */
  function quizHeaderHTML() {
    var q = quiz.questions[quiz.idx];
    var u = D.unitByKey(q.u);
    var subj = D.SUBJECTS[q.subject];
    var label = quiz.mode === 'wrong' ? '오답 다시 풀기' : (u ? u.name : '');
    return '<div class="qhead"><div><span class="chip chip-subject" style="--c:' + subj.color + '">' + esc(subj.short) + '</span>' +
      '<span class="qhead-name">' + esc(label) + '</span></div>' +
      '<span class="qnum">' + (quiz.idx + 1) + ' / ' + quiz.questions.length + '</span></div>' +
      '<div class="qdots">' + quiz.questions.map(function (_, i) {
        var cls = 'qdot';
        if (i < quiz.idx) cls += ' done';
        if (i === quiz.idx) cls += ' now';
        return '<i class="' + cls + '"></i>';
      }).join('') + '</div>';
  }

  function choicesHTML(disabled) {
    var q = quiz.questions[quiz.idx];
    return '<div class="choices">' + q.choices.map(function (ch, i) {
      var cls = 'choice';
      if (quiz.answered) {
        if (i === q.answer) cls += ' right';
        else if (i === quiz.picked) cls += ' wrong';
        else cls += ' dim';
      }
      return '<button class="' + cls + '" data-act="quiz-answer" data-idx="' + i + '"' + (disabled ? ' disabled' : '') + '>' +
        '<span class="c-no">' + (i + 1) + '</span><span class="c-text">' + esc(ch) + '</span></button>';
    }).join('') + '</div>';
  }

  function quizHTML() {
    if (!quiz) return homeHTML();
    if (quiz.result) return quizResultHTML();
    var q = quiz.questions[quiz.idx];
    var fb = quiz.answered
      ? (quiz.ok ? '⭕ 정답! ' : '❌ 아쉬워요. 정답은 ' + (q.answer + 1) + '번. ') + esc(q.exp)
      : '정답이라고 생각하는 번호를 눌러요. 틀린 문제는 오답노트에 자동으로 쌓여요.';
    return '<section class="view view-quiz">' +
      quizHeaderHTML() +
      '<div class="qcard">' +
      '<p class="q-prompt">' + esc(q.q) + '</p>' +
      choicesHTML(quiz.answered) +
      '<div class="feedback' + (quiz.answered ? (quiz.ok ? ' good' : ' bad') : '') + '">' + fb + '</div>' +
      (quiz.answered
        ? '<button class="btn btn-gold btn-big" data-act="quiz-next">' + (quiz.idx >= quiz.questions.length - 1 ? '결과 보기' : '다음 문제 →') + '</button>'
        : '') +
      '</div>' +
      '<div class="quiz-foot"><button class="mini" data-act="quiz-quit">그만두기</button>' +
      '<span class="muted small">' + (quiz.mode === 'wrong' ? '맞히면 오답노트에서 사라져요' : '틀린 문제는 오답노트에 저장돼요') + '</span></div>' +
      '</section>';
  }

  function quizResultHTML() {
    var r = quiz.result;
    if (r.kind === 'mock') return mockResultHTML();
    if (r.kind === 'wrong') {
      return '<section class="view view-quiz">' +
        '<div class="result-card' + (r.score >= UNIT_PASS ? ' win' : '') + '">' +
        '<div class="result-emoji">' + (r.score >= UNIT_PASS ? '📕✨' : '📕') + '</div>' +
        '<h2>오답 다시 풀기 완료</h2>' +
        '<p class="muted">맞힌 문제는 오답노트에서 사라져요</p>' +
        '<div class="score-ring' + (r.score >= UNIT_PASS ? ' pass' : '') + '"><b>' + r.score + '</b><span>점</span></div>' +
        '<div class="result-grid">' +
        '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
        '<div><span>남은 오답</span><b>' + r.left + '개</b></div>' +
        '</div>' +
        '<div class="cta-row">' +
        '<button class="btn btn-gold" data-act="wrong-start">한 번 더 풀기</button>' +
        '<button class="btn btn-ghost" data-act="nav-wrong">오답노트로</button>' +
        '</div></div></section>';
    }
    var u = D.unitByKey(r.unitKey);
    var subj = D.SUBJECTS[r.subject];
    var nextU = r.nextKey ? D.unitByKey(r.nextKey) : null;
    return '<section class="view view-quiz">' +
      '<div class="result-card' + (r.pass ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.pass ? '🎉' : '☁️') + '</div>' +
      '<h2>' + (r.pass ? '단원 통과!' : '조금만 더!') + '</h2>' +
      '<p class="muted">' + subj.no + '과목 · ' + esc(r.unitName) + '</p>' +
      '<div class="score-ring' + (r.pass ? ' pass' : '') + '"><b>' + r.score + '</b><span>점</span></div>' +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
      '<div><span>최고 기록</span><b>' + r.best + '점</b></div>' +
      '<div><span>받은 동전</span><b>' + (r.bonus ? '+' + r.bonus + '🪙' : '정답마다 +' + COIN_CORRECT + '🪙') + '</b></div>' +
      '<div><span>통과 기준</span><b>' + UNIT_PASS + '점</b></div>' +
      '</div>' +
      (r.firstClear && nextU ? '<p class="unlock-note">🔓 다음 단원 <b>' + esc(nextU.name) + '</b>' + josa(nextU.name, '이', '가') + ' 열렸어요!</p>' : '') +
      (!r.pass ? '<p class="unlock-note soft">60점을 넘으면 통과예요. 틀린 문제는 오답노트에서 다시 볼 수 있어요.</p>' : '') +
      '<div class="cta-row">' +
      '<button class="btn btn-gold" data-act="quiz-retry" data-key="' + r.unitKey + '">🔁 다시 풀기</button>' +
      (r.pass && nextU ? '<button class="btn btn-mint" data-act="unit-open" data-key="' + r.nextKey + '">다음 단원 →</button>' : '<button class="btn btn-ghost" data-act="quiz-home">공부 화면으로</button>') +
      '</div></div></section>';
  }

  /* ---------------- 모의고사 화면 ---------------- */
  function mockResultHTML() {
    var r = quiz.result;
    var rows = r.rows.map(function (row) {
      return '<li class="mock-row' + (row.fail ? ' fail' : '') + '">' +
        '<span class="mr-emoji">' + row.emoji + '</span>' +
        '<span class="mr-name">' + esc(row.name) + '</span>' +
        '<span class="mr-score">' + row.score + '점</span>' +
        '<span class="mr-mark">' + (row.fail ? '과락' : '통과') + '</span>' +
        '<div class="mr-bar"><i style="width:' + row.score + '%;background:' + row.color + '"></i></div>' +
        '</li>';
    }).join('');
    return '<section class="view view-mock">' +
      '<div class="result-card' + (r.pass ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.pass ? '🏅' : '☁️') + '</div>' +
      '<h2>' + esc(r.gradeLabel) + ' 모의고사 ' + (r.pass ? '합격!' : '아쉬워요') + '</h2>' +
      '<p class="muted">과목별 40점 이상 · 평균 60점 이상</p>' +
      '<div class="score-ring' + (r.pass ? ' pass' : '') + '"><b>' + r.avg + '</b><span>점</span></div>' +
      '<ul class="mock-rows">' + rows + '</ul>' +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
      '<div><span>걸린 시간</span><b>' + clockText(r.elapsed || 0) + '</b></div>' +
      '<div><span>합격 횟수</span><b>' + r.passes + '회</b></div>' +
      '<div><span>받은 동전</span><b>' + (r.bonus ? '+' + r.bonus + '🪙' : '0') + '</b></div>' +
      '</div>' +
      (r.pass && r.guest ? '<p class="unlock-note">🎉 ' + esc(josa(r.guest.name, '이가', '가')) + ' 방에 놀러 왔어요! (' + esc(r.guest.role) + ')</p>' : '') +
      (r.pass ? '' : '<p class="unlock-note soft">' + (r.failed.length ? '과락한 과목: ' + r.failed.map(function (f) { return esc(f.short); }).join(', ') + ' · ' : '') + '평균 60점을 넘으면 합격이에요.' + '</p>') +
      '<div class="cta-row">' +
      '<button class="btn btn-gold" data-act="mock-retry">🔁 다시 보기</button>' +
      '<button class="btn btn-ghost" data-act="mock-home">홈으로</button>' +
      '</div></div></section>';
  }

  function mockHTML() {
    if (!quiz) return homeHTML();
    if (quiz.result) return mockResultHTML();
    var q = quiz.questions[quiz.idx];
    var subj = D.SUBJECTS[q.subject];
    var total = quiz.questions.length;
    var pickedCount = Object.keys(quiz.picks).length + (quiz.answered && !quiz.picks[q.id] ? 1 : 0);
    return '<section class="view view-mock">' +
      '<div class="mock-top">' +
      '<div><span class="chip">' + esc(D.gradeByKey(quiz.grade).label) + ' 모의고사</span>' +
      '<span class="mock-clock" id="mockClock">⏱ ' + clockText(mockElapsed()) + '</span></div>' +
      '<span class="qnum">' + (quiz.idx + 1) + ' / ' + total + '</span>' +
      '</div>' +
      '<div class="qdots">' + quiz.questions.map(function (_, i) {
        var cls = 'qdot';
        if (quiz.picks[quiz.questions[i].id] !== undefined) cls += ' done';
        if (i === quiz.idx) cls += ' now';
        return '<i class="' + cls + '"></i>';
      }).join('') + '</div>' +
      '<div class="qcard">' +
      '<div class="mock-subj"><span style="background:' + subj.tint + ';color:' + subj.color + '">' + subj.emoji + ' ' + subj.no + '과목 ' + esc(subj.short) + '</span></div>' +
      '<p class="q-prompt">' + esc(q.q) + '</p>' +
      choicesHTML(quiz.answered) +
      '<p class="mock-tip">' + (quiz.answered ? '답을 골랐어요. 다음 문제로 넘어가세요.' : '실제 시험처럼 정답은 마지막에 한꺼번에 채점해요.') + '</p>' +
      (quiz.answered
        ? '<button class="btn btn-gold btn-big" data-act="mock-next">' + (quiz.idx >= total - 1 ? '채점하기' : '다음 문제 →') + '</button>'
        : '') +
      '</div>' +
      '<div class="quiz-foot"><button class="mini" data-act="mock-quit">그만두기</button>' +
      '<span class="muted small">' + pickedCount + '/' + total + '문항 선택</span></div>' +
      '</section>';
  }

  /* ---------------- 스페셜 성공 · 3초 만남 ---------------- */
  function celebrationHTML() {
    if (!mockCeleb || mockCeleb.done) return '';
    var g = mockCeleb.guest;
    var wall = activeWallpaper();
    return '<section class="view view-special">' +
      '<div class="sp-celeb-card" style="--w1:' + wall.wall1 + ';--w2:' + wall.wall2 + ';--fl:' + wall.floor + ';--acc:' + wall.accent + '">' +
      '<div class="sp-celeb-badge">🎉 모의고사 합격! · 3초 만남</div>' +
      '<div class="sp-celeb-room">' +
      '<div class="sp-celeb-hearts" aria-hidden="true"><span>💗</span><span>✨</span><span>💖</span><span>🌟</span><span>🎈</span></div>' +
      '<div class="sp-celeb-pair">' +
      '<div class="sp-celeb-char me">' + window.characterSVG({ id: state.charId, size: 105, mood: 'joy' }) + '<span>' + esc(state.name) + '</span></div>' +
      '<div class="sp-celeb-char fr">' + window.characterSVG({ id: g.charId, size: 105, mood: 'joy' }) + '<span>' + esc(g.name) + '</span></div>' +
      '</div></div>' +
      '<h2>방에서 만나 반가워해요!</h2>' +
      '<p class="muted">' + esc(state.name) + '와 ' + esc(josa(g.name, '이가', '가')) + ' 함께 기뻐하며 폴짝폴짝!<br><b>' + esc(g.name) + '</b> · ' + esc(g.role) + '</p>' +
      '<p class="sp-line">“' + esc(g.line) + '”</p>' +
      '<button class="btn btn-ghost btn-small" data-act="celeb-skip">결과 바로 보기</button>' +
      '</div></section>';
  }

  /* ---------------- 암기 카드 전체 화면 ---------------- */
  function neukimHTML() {
    if (!neukim.open) return '';
    var u = D.unitByKey(neukim.unit);
    var info = neukimCard();
    if (!u || !info) return '';
    var total = info.total;
    var seen = Math.min(seenCount(neukim.unit), total);
    var card = info.card;
    var body = neukim.flipped
      ? '<div class="nk-back"><span class="nk-side">뒷면 · 핵심 정리</span><p>' + esc(card.b).replace(/\n/g, '<br>') + '</p></div>'
      : '<div class="nk-front"><span class="nk-side">앞면 · 떠올려 보세요</span><p>' + esc(card.f) + '</p><span class="nk-tap">카드를 누르면 답이 보여요</span></div>';
    return '<div class="nk-card">' +
      '<div class="nk-head"><span class="nk-grade">' + esc(u.name) + '</span>' +
      '<span class="nk-count">' + (info.idx + 1) + ' / ' + total + '</span>' +
      '<button class="nk-x" data-act="nk-close">닫기 ✕</button></div>' +
      '<div class="nk-prog"><i style="width:' + (total ? Math.round((info.idx + 1) / total * 100) : 0) + '%"></i></div>' +
      '<div class="nk-stage' + (neukim.flipped ? ' flipped' : '') + '" data-act="nk-flip" role="button" tabindex="0" aria-label="카드 뒤집기">' + body + '</div>' +
      '<div class="nk-seen"><span>본 카드 <b>' + seen + '</b>/' + total + '</span>' +
      '<span class="bar"><i style="width:' + (total ? Math.round(seen / total * 100) : 0) + '%"></i></span></div>' +
      '<div class="nk-ctrl">' +
      '<button class="nk-nav" data-act="nk-prev" aria-label="이전 카드">◀</button>' +
      '<button class="nk-play" data-act="nk-flip">' + (neukim.flipped ? '앞면 보기' : '뒷면 보기') + '</button>' +
      '<button class="nk-nav" data-act="nk-next" aria-label="다음 카드">▶</button>' +
      '</div>' +
      '<p class="nk-hint">' + (seen >= total ? '🎉 카드를 모두 봤어요! 이제 단원 문제를 풀 수 있어요.' : (total - seen) + '장 더 보면 단원 문제가 열려요.') + '</p>' +
      '</div>';
  }

  /* ---------------- 반려동물 시트 ---------------- */
  function petSheetHTML(id) {
    var info = window.petById(id);
    if (!info) return '';
    var aff = petAffection(id);
    var goal = petNextGoal(aff);
    var rec = petRecord(id) || { feeds: 0, pats: 0 };
    var hearts = '';
    for (var i = 1; i <= 5; i++) hearts += '<i class="ph' + (aff >= i * 20 ? ' on' : '') + '">💗</i>';
    return '<div class="sheet-card">' +
      '<button class="sheet-x" data-act="close-sheet">닫기 ✕</button>' +
      '<div class="petsheet">' +
      '<div class="pet-hero">' + window.petSVG({ id: id, size: 120, mood: aff >= 80 ? 'love' : 'happy' }) + '</div>' +
      '<h2 class="pet-name">' + esc(info.name) + '</h2>' +
      '<span class="pet-lv-big">' + petLevelName(aff) + '</span>' +
      '<div class="pet-hearts">' + hearts + '</div>' +
      '<div class="pet-bar big"><i style="width:' + aff + '%"></i></div>' +
      '<p class="pet-aff">마음 <b>' + aff + '</b>/100 ' + (goal ? '· ' + goal.need + ' 더 주면 ' + goal.label : '· 가득 찼어요 💗') + '</p>' +
      '<div class="pet-actions">' +
      '<button class="btn btn-mint" data-act="pet-pat" data-id="' + id + '">🤍 쓰다듬기 +' + PET_PAT_GAIN + '</button>' +
      '<button class="btn btn-gold" data-act="pet-feed" data-id="' + id + '">🍪 간식 +' + PET_FEED_GAIN + ' (' + PET_FEED_COST + '🪙)</button>' +
      '</div>' +
      '<p class="pet-tip">간식 ' + rec.feeds + '번 · 쓰다듬기 ' + rec.pats + '번 함께했어요. 마음이 80을 넘으면 단짝이 돼요!</p>' +
      '</div></div>';
  }

  /* ---------------- 온보딩 ---------------- */
  function onboardHTML() {
    var picks = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick ob' + (ch.id === (state.charId || 'popo') ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, size: 74 }) + '<span class="cp-name">' + esc(ch.name) + '</span></button>';
    }).join('');
    return '<div class="ob-card">' +
      '<div class="ob-top"><span class="ob-flag">📊</span>' +
      '<h1>컴활 하우스</h1><p>동물 친구들과 공부방을 꾸미며 컴퓨터활용능력 필기를 준비해요!</p></div>' +
      '<div class="ob-body"><p class="ob-label">함께 공부할 친구를 고르세요</p>' +
      '<div class="chpicks ob-picks">' + picks + '</div>' +
      '<label class="ob-name"><span>내 이름</span><input id="obName" maxlength="10" placeholder="공부하는 친구" value="' + esc(state.name) + '"></label>' +
      '<button class="btn btn-gold btn-big" data-act="finish-onboard">📊 공부방 시작하기</button>' +
      '<p class="ob-bonus">첫 이사 축하 🪙 ' + STARTER_COINS + ' 동전을 드려요!</p></div></div>';
  }

  /* ---------------- 렌더 ---------------- */
  function viewHTML() {
    if (mockCeleb && !mockCeleb.done && quiz && quiz.result && quiz.result.kind === 'mock') return celebrationHTML();
    if (quiz) return quiz.mode === 'mock' ? mockHTML() : quizHTML();
    switch (ui.tab) {
      case 'study': return studyHTML();
      case 'dex': return dexHTML();
      case 'shop': return shopHTML();
      case 'crew': return crewHTML();
      default: return homeHTML();
    }
  }

  function render() {
    if (typeof document === 'undefined') return;
    var view = document.getElementById('view');
    if (!view) return;
    var hud = document.getElementById('hud-slot');
    if (hud) hud.innerHTML = hudHTML();
    view.innerHTML = viewHTML();
    var tb = document.getElementById('tab-slot');
    if (tb) tb.innerHTML = tabbarHTML();
    var nk = document.getElementById('neukim');
    if (nk) {
      nk.innerHTML = neukimHTML();
      nk.classList[neukim.open ? 'add' : 'remove']('open');
    }
    var ob = document.getElementById('onboard');
    if (ob) {
      var wasOpen = ob.style.display === 'flex';
      ob.style.display = state.onboarded ? 'none' : 'flex';
      if (!state.onboarded) {
        var curInput = wasOpen ? document.getElementById('obName') : null;
        var typed = curInput && curInput.value ? curInput.value : '';
        ob.innerHTML = onboardHTML();
        var nextInput = document.getElementById('obName');
        if (nextInput && typed) nextInput.value = typed;
      }
    }
  }

  function scrollTop() {
    try { if (typeof window !== 'undefined' && window.scrollTo) window.scrollTo(0, 0); } catch (e) { /* 무시 */ }
  }

  /* ---------------- 시트 ---------------- */
  function openSheet(html) {
    var sheet = typeof document !== 'undefined' ? document.getElementById('sheet') : null;
    if (!sheet) return;
    sheet.innerHTML = html;
    sheet.classList.add('open');
  }
  function closeSheet() {
    var sheet = typeof document !== 'undefined' ? document.getElementById('sheet') : null;
    if (!sheet) return;
    sheet.classList.remove('open');
    sheet.innerHTML = '';
  }
  function openPet(id) {
    if (!petRecord(id)) return { ok: false, msg: '먼저 반려동물을 맞이해 주세요.' };
    openSheet(petSheetHTML(id));
    return { ok: true };
  }
  function refreshPetSheet(id) {
    var sheet = typeof document !== 'undefined' ? document.getElementById('sheet') : null;
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.innerHTML = petSheetHTML(id);
  }

  /* ---------------- 이벤트 ---------------- */
  function onClick(e) {
    var el = e && e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var key = el.getAttribute('data-key');
    var id = el.getAttribute('data-id');

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      scrollTop();
      render();
    } else if (act === 'grade') {
      if (state.grade === key) return;
      state.grade = key;
      clearQuiz();
      save();
      render();
      scrollTop();
      toast(D.gradeByKey(key).short + ' 필기로 바꿨어요.');
    } else if (act === 'nav-dex') {
      ui.tab = 'dex'; ui.dexTab = 'dex'; render(); scrollTop();
    } else if (act === 'nav-wrong') {
      ui.tab = 'dex'; ui.dexTab = 'wrong'; render(); scrollTop();
    } else if (act === 'dex-sub') {
      ui.dexTab = key;
      render();
    } else if (act === 'dex-cat') {
      ui.dexCat = key;
      render();
    } else if (act === 'wrong-filter') {
      ui.wrongFilter = key;
      render();
    } else if (act === 'unit-open') {
      if (!unitUnlocked(key)) { toast('🔒 앞 단원을 먼저 통과하면 열려요.'); return; }
      if (quiz) clearQuiz();
      openNeukim(key);
      render();
    } else if (act === 'unit-cards') {
      if (!unitUnlocked(key)) { toast('🔒 앞 단원을 먼저 통과하면 열려요.'); return; }
      if (quiz) clearQuiz();
      openNeukim(key);
      render();
    } else if (act === 'unit-quiz') {
      var r = startUnitQuiz(key);
      if (!r.ok) { toast(r.msg); return; }
      render();
      scrollTop();
    } else if (act === 'unit-need') {
      toast('STEP 1 — 암기 카드 ' + cardTotal(key) + '장을 먼저 넘겨 보세요.');
    } else if (act === 'quiz-answer') {
      var res = answerQuiz(parseInt(el.getAttribute('data-idx'), 10));
      if (res) render();
    } else if (act === 'quiz-next') {
      if (!quiz) return;
      if (quiz.idx >= quiz.questions.length - 1) finishUnitQuiz();
      else nextQuestion();
      render();
      scrollTop();
    } else if (act === 'quiz-retry') {
      var isWrongMode = quiz && quiz.result && quiz.result.kind === 'wrong';
      var k = key || (quiz && quiz.result && quiz.result.unitKey);
      clearQuiz();
      var rr = isWrongMode ? startWrongQuiz() : startUnitQuiz(k);
      if (!rr.ok) toast(rr.msg);
      render();
      scrollTop();
    } else if (act === 'quiz-home') {
      clearQuiz();
      ui.tab = 'study';
      render();
      scrollTop();
    } else if (act === 'quiz-quit') {
      clearQuiz();
      render();
      toast('그만두었어요. 푼 문제의 정답은 그대로 기록돼요.');
    } else if (act === 'mock-start') {
      var mr = startMock(state.grade);
      if (!mr.ok) { toast(mr.msg); return; }
      render();
      scrollTop();
    } else if (act === 'mock-next') {
      if (!quiz) return;
      nextQuestion();
      render();
      scrollTop();
    } else if (act === 'mock-retry') {
      var g = quiz && quiz.result ? quiz.result.grade : state.grade;
      clearQuiz();
      var mr2 = startMock(g);
      if (!mr2.ok) toast(mr2.msg);
      render();
      scrollTop();
    } else if (act === 'mock-home') {
      clearQuiz();
      ui.tab = 'house';
      render();
      scrollTop();
    } else if (act === 'mock-quit') {
      var answeredBefore = quiz ? Object.keys(quiz.picks).length : 0;
      clearQuiz();
      render();
      toast(answeredBefore ? '그만두었어요. ' + answeredBefore + '문항은 채점하지 않았어요.' : '모의고사를 그만두었어요.');
    } else if (act === 'celeb-skip') {
      if (mockCeleb) mockCeleb.done = true;
      render();
      scrollTop();
    } else if (act === 'nk-close') {
      closeNeukim();
      render();
    } else if (act === 'nk-flip') {
      neukimFlip();
      render();
    } else if (act === 'nk-prev') {
      neukimGo(-1);
      render();
    } else if (act === 'nk-next') {
      neukimGo(1);
      render();
    } else if (act === 'wrong-start') {
      var wr = startWrongQuiz();
      if (!wr.ok) { toast(wr.msg); return; }
      render();
      scrollTop();
    } else if (act === 'wrong-one') {
      var wr2 = startWrongQuiz([id]);
      if (!wr2.ok) { toast(wr2.msg); return; }
      render();
      scrollTop();
    } else if (act === 'wrong-drop') {
      var wd = dropWrong(id);
      toast(wd.msg);
      render();
    } else if (act === 'cat') {
      ui.shopCat = key;
      render();
    } else if (act === 'shop-go') {
      ui.tab = 'shop';
      ui.shopCat = key || 'all';
      render();
      scrollTop();
    } else if (act === 'buy') {
      var br = window.shopBuy(state, id);
      if (br.ok) {
        save();
        toast(br.msg);
        render();
      } else toast(br.msg);
    } else if (act === 'furn-toggle') {
      var fr = window.shopTogglePlace(state, id);
      save();
      toast(fr.msg);
      render();
    } else if (act === 'wall-set') {
      var we = window.shopEquip(state, id);
      save();
      toast(we.msg);
      render();
    } else if (act === 'pet-open') {
      var po = openPet(id);
      if (!po.ok) toast(po.msg);
    } else if (act === 'pet-feed') {
      var pf = petFeed(id);
      toast(pf.msg);
      render();
      refreshPetSheet(id);
    } else if (act === 'pet-pat') {
      var pp = petPat(id);
      toast(pp.msg);
      render();
      refreshPetSheet(id);
    } else if (act === 'close-sheet') {
      closeSheet();
    } else if (act === 'mission') {
      var cm = claimMission(id, el.getAttribute('data-daily') === '1');
      toast(cm.msg);
      render();
    } else if (act === 'choose') {
      state.charId = id;
      save();
      render();
      toast(window.characterById(id).name + '이(가) 함께 공부해요!');
    } else if (act === 'set-name') {
      var inp = document.getElementById('nameInput');
      var v = inp && inp.value ? inp.value.trim().slice(0, 10) : '';
      if (v) { state.name = v; save(); toast('이름을 저장했어요.'); render(); }
    } else if (act === 'toggle-practice') {
      state.practice = !state.practice;
      save();
      render();
      toast(state.practice ? '🧪 연습 모드 ON — 모든 단원이 열렸어요!' : '연습 모드 OFF — 원래 순서로 돌아갔어요.');
    } else if (act === 'toggle-sound') {
      state.sound = !state.sound;
      save();
      render();
      toast(state.sound ? '🔔 효과음 ON' : '🔕 효과음 OFF');
    } else if (act === 'reset') {
      if (el.getAttribute('data-confirm') === '1') {
        resetAll();
        render();
        toast('새 공부방에서 다시 시작해요.');
      } else {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 처음부터 시작할까요? 한 번 더 누르면 지워져요';
      }
    } else if (act === 'finish-onboard') {
      var obName = document.getElementById('obName');
      state.name = obName && obName.value && obName.value.trim() ? obName.value.trim().slice(0, 10) : '공부하는 친구';
      state.onboarded = true;
      save();
      render();
      toast('공부방 완성! 🪙 ' + STARTER_COINS + ' 동전을 받았어요.');
    }
  }

  function onInput(e) {
    var t = e && e.target;
    if (!t || t.id !== 'dexSearch') return;
    ui.dexQuery = t.value || '';
    var box = typeof document !== 'undefined' ? document.getElementById('dexList') : null;
    if (box) {
      box.innerHTML = dexListHTML();
      var cnt = typeof document !== 'undefined' ? document.querySelector('.dex-count') : null;
      if (cnt) cnt.innerHTML = '<b>' + dexFiltered().length + '</b>개 항목';
    }
  }

  function resetAll() {
    var keepSound = state ? state.sound : true;
    state = defaultState();
    state.sound = keepSound;
    state.onboarded = true;
    clearQuiz();
    neukim.open = false;
    closeSheet();
    ui.tab = 'house';
    ui.dexTab = 'dex';
    save();
  }

  /* ---------------- 시작 ---------------- */
  function boot() {
    window.__errs = window.__errs || [];
    load();
    if (typeof document === 'undefined') return;
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('visibilitychange', function () { if (state) save(); });
    if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', save);
    render();
  }

  /* ---------------- 점검용 공개 ---------------- */
  window.__ch = {
    get state() { return state; },
    set state(v) { state = v; },
    get quiz() { return quiz; },
    get neukim() { return neukim; },
    ui: ui,
    D: D, C: C,
    load: load, save: save, render: render,
    defaultState: defaultState, normalize: normalize,
    resetAll: resetAll, storageKey: STORAGE_KEY,
    unitsOf: unitsOf, unitsOfSubject: unitsOfSubject,
    unitRec: unitRec, unitUnlocked: unitUnlocked, unitCleared: unitCleared,
    unitBest: unitBest, seenCount: seenCount, cardTotal: cardTotal,
    step1Done: step1Done, step1Pct: step1Pct, currentUnitKey: currentUnitKey,
    gradeClearedCount: gradeClearedCount,
    startUnitQuiz: startUnitQuiz, startWrongQuiz: startWrongQuiz, startMock: startMock,
    answerQuiz: answerQuiz, nextQuestion: nextQuestion, finishUnitQuiz: finishUnitQuiz,
    finishMock: finishMock, clearQuiz: clearQuiz, retryUnitQuiz: retryUnitQuiz,
    openNeukim: openNeukim, closeNeukim: closeNeukim, neukimGo: neukimGo, neukimFlip: neukimFlip,
    neukimCard: neukimCard, markSeen: markSeen,
    wrongList: wrongList, dropWrong: dropWrong,
    ownedPets: ownedPets, petFeed: petFeed, petPat: petPat, petAffection: petAffection,
    petLevelName: petLevelName, petNextGoal: petNextGoal, petSheetHTML: petSheetHTML, openPet: openPet,
    houseLevel: houseLevel, houseTitle: houseTitle, nextHouseItem: nextHouseItem,
    placedFurniture: placedFurniture, ownedFurniture: ownedFurniture,
    activeWallpaper: activeWallpaper,
    guestLadder: guestLadder, guestPassCount: guestPassCount, nextGuest: nextGuest,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS,
    metricValue: metricValue, missionReady: missionReady, claimMission: claimMission,
    claimableCount: claimableCount, isClaimed: isClaimed,
    homeHTML: homeHTML, studyHTML: studyHTML, dexHTML: dexHTML, shopHTML: shopHTML,
    crewHTML: crewHTML, quizHTML: quizHTML, mockHTML: mockHTML, mockResultHTML: mockResultHTML,
    celebrationHTML: celebrationHTML, neukimHTML: neukimHTML, onboardHTML: onboardHTML,
    dexListHTML: dexListHTML, wrongItemsHTML: wrongItemsHTML, hudHTML: hudHTML,
    dexFiltered: dexFiltered, buildMockQuestions: buildMockQuestions,
    get mockCeleb() { return mockCeleb; },
    UNIT_PASS: UNIT_PASS, PASS_SUBJECT: PASS_SUBJECT, PASS_AVG: PASS_AVG,
    MASTER_MAX: MASTER_MAX, COIN_CORRECT: COIN_CORRECT, COIN_UNIT_CLEAR: COIN_UNIT_CLEAR,
    COIN_MOCK_PASS: COIN_MOCK_PASS, STARTER_COINS: STARTER_COINS,
    PET_LEVELS: PET_LEVELS, PET_FEED_COST: PET_FEED_COST, GUEST_ORDER: GUEST_ORDER,
    clockText: clockText, DAY_PASS: true
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
