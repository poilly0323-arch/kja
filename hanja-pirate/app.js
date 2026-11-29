/* app.js — 한문 급수 탐험 앱의 상태·화면·퀴즈·미션
   바깥으로는 window.__hp 로 점검용 함수를 열어 둡니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'hanjapirate_v1';
  var STARTER_COINS = 150;
  var QUIZ_LEN = 10;
  var BOSS_HP = 100;
  var HIT = 12;
  var COIN_PER_CORRECT = 3;
  var COIN_BOSS = 40;

  var state = null;
  var quiz = null;          // 진행 중인 배틀
  var ui = { tab: 'voyage', studyGrade: 'g8', shopCat: 'all', pickChar: null, studyMode: 'cards' };

  /* ---------------- 깜빡이 공부 ---------------- */
  var PHASES = ['pic', 'hanja', 'hun'];
  var PHASE_LABEL = { pic: '그림', hanja: '한자', hun: '훈·음' };
  var BLINK_SPEEDS = [
    { ms: 2400, label: '느리게', sub: '2.4초' },
    { ms: 1500, label: '보통', sub: '1.5초' },
    { ms: 900, label: '빠르게', sub: '0.9초' }
  ];
  var blink = { idx: 0, phase: 0, playing: false, speed: 1500, timer: null };

  /* ---------------- 유틸 ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey(d) {
    var t = d || new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function bountyOf(st) {
    var cleared = 0;
    for (var k in st.grades) if (st.grades[k] && st.grades[k].clears) cleared += 1;
    return 1000000 + (st.stats.learnedTotal || 0) * 250000 + (st.stats.bosses || 0) * 1500000 +
      (st.stats.correct || 0) * 15000 + cleared * 800000;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------------- 상태 ---------------- */
  function defaultState() {
    return {
      v: 1,
      onboarded: false,
      name: '선장',
      charId: 'luffy',
      coins: STARTER_COINS,
      owned: {},
      equip: { pet: null, weapon: null, haki: null, outfit: null, ship: null },
      learned: {},
      grades: {},
      island: 'g8',
      testVoyage: false,
      blinkSpeed: 1500,
      stats: { correct: 0, wrong: 0, quizzes: 0, bestCombo: 0, bosses: 0, purchases: 0, learnedTotal: 0 },
      daily: { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, claimed: {} },
      claimedAch: {},
      sound: true
    };
  }

  function normalize(st) {
    var d = defaultState();
    if (!st || typeof st !== 'object') return d;
    var out = d;
    for (var k in d) if (st[k] === undefined) st[k] = d[k];
    out = st;
    out.equip = out.equip || { pet: null, weapon: null, haki: null, outfit: null, ship: null };
    ['pet', 'weapon', 'haki', 'outfit', 'ship'].forEach(function (s) { if (out.equip[s] === undefined) out.equip[s] = null; });
    if (typeof out.testVoyage !== 'boolean') out.testVoyage = false;
    if (typeof out.blinkSpeed !== 'number') out.blinkSpeed = 1500;
    out.stats = out.stats || d.stats;
    for (var sk in d.stats) if (out.stats[sk] === undefined) out.stats[sk] = 0;
    out.owned = out.owned || {};
    out.learned = out.learned || {};
    out.grades = out.grades || {};
    out.claimedAch = out.claimedAch || {};
    if (out.daily.date !== todayKey()) {
      out.daily = { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, claimed: {} };
    }
    out.daily.claimed = out.daily.claimed || {};
    return out;
  }

  function load() {
    var raw = null;
    try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    var st = null;
    if (raw) { try { st = JSON.parse(raw); } catch (e) { st = null; } }
    state = normalize(st || defaultState());
    if (!state.testVoyage && !isUnlocked(state.island)) state.island = 'g8';
    blink.speed = state.blinkSpeed || 1500;
    window.HP_STATE = state;
    return state;
  }

  function save() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 실패는 조용히 */ }
    window.HP_STATE = state;
  }

  function gradeOf(key) { return window.HANJA_BY_KEY[key]; }
  function gradeIndex(key) {
    var gs = window.HANJA_GRADES;
    for (var i = 0; i < gs.length; i++) if (gs[i].key === key) return i;
    return 0;
  }
  function gradeState(key) {
    if (!state.grades[key]) state.grades[key] = { clears: 0, best: 0 };
    return state.grades[key];
  }
  function isUnlocked(key) {
    if (state.testVoyage) return true;
    var i = gradeIndex(key);
    if (i === 0) return true;
    var prev = window.HANJA_GRADES[i - 1];
    return (gradeState(prev.key).clears || 0) > 0;
  }
  function learnedIn(key) {
    var g = gradeOf(key);
    if (!g) return 0;
    var n = 0;
    for (var i = 0; i < g.hanja.length; i++) if (state.learned[key + ':' + g.hanja[i].c]) n += 1;
    return n;
  }
  function clearedCount() {
    var n = 0;
    for (var k in state.grades) if (state.grades[k] && state.grades[k].clears) n += 1;
    return n;
  }
  function ownedCount() {
    var n = 0;
    for (var k in state.owned) if (state.owned[k]) n += 1;
    return n;
  }

  /* ---------------- 퀴즈 만들기 ---------------- */
  function allHanja() {
    var out = [];
    window.HANJA_GRADES.forEach(function (g) { out = out.concat(g.hanja); });
    return out;
  }

  function fillOptions(correct, pool, k, rnd) {
    var uniq = [];
    for (var i = 0; i < pool.length; i++) {
      var v = pool[i];
      if (v !== correct && uniq.indexOf(v) < 0) uniq.push(v);
    }
    uniq = shuffle(uniq, rnd);
    if (uniq.length < k) {
      var extra = allHanja();
      for (var j = 0; j < extra.length && uniq.length < k; j++) {
        var e = extra[j];
        if (e.c !== correct && uniq.indexOf(e.c) < 0) uniq.push(e.c);
      }
    }
    return uniq.slice(0, k);
  }

  function makeQuestion(gradeKey, item, type, rnd) {
    var g = gradeOf(gradeKey);
    var pool = g.hanja;
    var correct, choices, prompt, sub, tag;

    if (type === 'hun') {
      correct = item.h;
      var hs = pool.map(function (x) { return x.h; });
      choices = [correct].concat(fillOptions(correct, hs, 3, rnd));
      prompt = item.c;
      sub = '이 한자의 훈과 음은?';
      tag = '훈음';
    } else if (type === 'hanja') {
      correct = item.c;
      var cs = pool.map(function (x) { return x.c; });
      choices = [correct].concat(fillOptions(correct, cs, 3, rnd));
      prompt = '「' + item.m + '」';
      sub = '이 뜻을 가진 한자는?';
      tag = '한자 찾기';
    } else if (type === 'sound') {
      correct = item.s;
      var ss = pool.map(function (x) { return x.s; });
      choices = [correct].concat(fillOptions(correct, ss, 3, rnd));
      prompt = item.c;
      sub = '이 한자의 음(소리)은?';
      tag = '음 맞히기';
    } else if (type === 'stroke') {
      correct = String(item.st);
      var nums = [];
      var cands = [item.st - 1, item.st + 1, item.st + 2, item.st - 2, item.st + 3, item.st + 4];
      for (var i = 0; i < cands.length && nums.length < 3; i++) {
        var n = cands[i];
        if (n > 0 && n !== item.st && nums.indexOf(String(n)) < 0) nums.push(String(n));
      }
      while (nums.length < 3) nums.push(String(item.st + 5 + nums.length));
      choices = [String(correct)].concat(nums);
      prompt = item.c;
      sub = '이 한자의 획수는?';
      tag = '획수';
    } else {
      // 한자어 뜻
      var voc = g.vocab;
      var pick = voc[Math.floor(rnd() * voc.length)];
      var vitem = { w: pick[0], r: pick[1], m: pick[2] };
      correct = vitem.m;
      var ms = voc.map(function (x) { return x[2]; });
      choices = [correct].concat(fillOptions(correct, ms, 3, rnd));
      prompt = vitem.w;
      sub = '「' + vitem.r + '」의 뜻은?';
      tag = '한자어';
      item = vitem;
    }

    choices = shuffle(choices, rnd);
    return {
      type: type, tag: tag, prompt: prompt, sub: sub, choices: choices,
      answer: choices.indexOf(correct), correctText: correct,
      hanja: item.c || item.w, explain: explainFor(item, type)
    };
  }

  function explainFor(item, type) {
    if (type === 'vocab') return '「' + item.w + '」 ' + item.r + ' — ' + item.m;
    return item.c + ' = ' + item.h + ' · ' + item.st + '획';
  }

  function makeQuiz(gradeKey, n, seed) {
    var rnd = mulberry32(seed || (Date.now() % 2147483647));
    var g = gradeOf(gradeKey);
    var total = n || QUIZ_LEN;
    var bag = shuffle(g.hanja, rnd);
    var types = ['hun', 'hanja', 'sound', 'hun', 'stroke', 'hanja', 'vocab', 'hun', 'hanja', 'sound'];
    var out = [];
    var vocabUsed = {};
    for (var i = 0; i < total; i++) {
      var item = bag[i % bag.length];
      var type = types[i % types.length];
      if (type === 'vocab') {
        // 같은 한자어가 한 판에 두 번 나오지 않게
        var guard = 0;
        while (vocabUsed[item.c] && guard < 4) { item = bag[(i + ++guard) % bag.length]; }
        vocabUsed[item.c] = 1;
      }
      out.push(makeQuestion(gradeKey, item, type, rnd));
    }
    return out;
  }

  /* ---------------- 미션 ---------------- */
  var DAILY_MISSIONS = [
    { id: 'd_quiz1', name: '첫 출항', desc: '오늘 퀴즈 1판 완료', reward: 30, metric: 'dailyQuiz', target: 1 },
    { id: 'd_combo5', name: '연속 5정답', desc: '한 판에서 5문제 연속 정답', reward: 50, metric: 'dailyCombo', target: 5 },
    { id: 'd_learn10', name: '도감 10자', desc: '오늘 한자 10자를 새로 학습', reward: 40, metric: 'dailyLearn', target: 10 },
    { id: 'd_correct15', name: '정답 15개', desc: '오늘 정답 15개 맞히기', reward: 80, metric: 'dailyCorrect', target: 15 },
    { id: 'd_buy1', name: '상점 구경', desc: '오늘 아이템 1개 구매', reward: 20, metric: 'dailyBuys', target: 1 }
  ];

  var ACH_MISSIONS = [
    { id: 'a_boss1', name: '첫 보스 격파', desc: '보스 배틀에서 승리', reward: 100, metric: 'bosses', target: 1 },
    { id: 'a_learn50', name: '한자 수집가', desc: '한자 50자 학습', reward: 150, metric: 'learnedTotal', target: 50 },
    { id: 'a_own10', name: '꾸미기 달인', desc: '상점 아이템 10개 보유', reward: 200, metric: 'owned', target: 10 },
    { id: 'a_correct100', name: '백발백중', desc: '누적 정답 100개', reward: 250, metric: 'correct', target: 100 },
    { id: 'a_islands', name: '대항해시대', desc: '6개 섬 모두 정복', reward: 300, metric: 'islands', target: 6 }
  ];

  function metricValue(metric) {
    switch (metric) {
      case 'dailyQuiz': return state.daily.quiz;
      case 'dailyCombo': return state.daily.comboBest;
      case 'dailyLearn': return state.daily.learn;
      case 'dailyCorrect': return state.daily.correct;
      case 'dailyBuys': return state.daily.buys;
      case 'bosses': return state.stats.bosses;
      case 'learnedTotal': return state.stats.learnedTotal;
      case 'owned': return ownedCount();
      case 'correct': return state.stats.correct;
      case 'islands': return clearedCount();
      default: return 0;
    }
  }
  function isClaimed(m, daily) {
    return daily ? !!state.daily.claimed[m.id] : !!state.claimedAch[m.id];
  }
  function missionReady(m, daily) {
    return !isClaimed(m, daily) && metricValue(m.metric) >= m.target;
  }
  function claimMission(id, daily) {
    var list = daily ? DAILY_MISSIONS : ACH_MISSIONS;
    var m = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) m = list[i];
    if (!m) return { ok: false, msg: '없는 미션' };
    if (isClaimed(m, daily)) return { ok: false, msg: '이미 받았어요.' };
    if (metricValue(m.metric) < m.target) return { ok: false, msg: '아직 조건을 못 채웠어요.' };
    if (daily) state.daily.claimed[id] = 1; else state.claimedAch[id] = 1;
    state.coins += m.reward;
    save();
    return { ok: true, msg: '미션 보상 +' + m.reward + '🪙', reward: m.reward };
  }
  function claimableCount() {
    var n = 0;
    DAILY_MISSIONS.forEach(function (m) { if (missionReady(m, true)) n += 1; });
    ACH_MISSIONS.forEach(function (m) { if (missionReady(m, false)) n += 1; });
    return n;
  }

  /* ---------------- 학습 기록 ---------------- */
  function learnHanja(gradeKey, c) {
    var key = gradeKey + ':' + c;
    if (state.learned[key]) return false;
    state.learned[key] = 1;
    state.stats.learnedTotal = (state.stats.learnedTotal || 0) + 1;
    state.daily.learn += 1;
    save();
    return true;
  }

  /* ---------------- 상형 그림 · 깜빡이 공부 ---------------- */
  function compareCardHTML(h, cls) {
    return '<div class="cmp-card' + (cls ? ' ' + cls : '') + '">' +
      '<div class="cmp-pic">' + (h.pic || '') + '</div>' +
      '<span class="cmp-arrow">↔</span>' +
      '<div class="cmp-side"><span class="cmp-hanja">' + h.c + '</span>' +
      '<b>' + esc(h.h) + '</b><em>' + h.st + '획</em></div></div>' +
      '<p class="cmp-origin">📜 ' + esc(h.origin || '') + '</p>';
  }

  function blinkGrade() { return gradeOf(ui.studyGrade) || window.HANJA_GRADES[0]; }
  function blinkList() { return blinkGrade().hanja; }
  function blinkItem() {
    var list = blinkList();
    if (blink.idx < 0) blink.idx = 0;
    if (blink.idx >= list.length) blink.idx = list.length - 1;
    return list[blink.idx];
  }
  function blinkReset() { blink.idx = 0; blink.phase = 0; blink.playing = false; blinkTimerStop(); }

  function blinkStageHTML() {
    var h = blinkItem();
    var act = PHASES[blink.phase];
    var cells = [
      { k: 'pic', inner: '<span class="bs-pic">' + (h.pic || '') + '</span>' },
      { k: 'hanja', inner: '<span class="bs-hanja">' + h.c + '</span>' },
      { k: 'hun', inner: '<b class="bs-hun">' + esc(h.h) + '</b><span class="bs-sub">' + h.st + '획</span>' }
    ].map(function (t) {
      return '<div class="bs-cell' + (t.k === act ? ' on' : '') + '" data-phase="' + t.k + '">' +
        t.inner + '<span class="bs-label">' + PHASE_LABEL[t.k] + '</span></div>';
    }).join('');
    return '<div class="blink-stage' + (blink.playing ? ' playing' : '') + '" data-phase="' + act + '" style="--bspeed:' + blink.speed + 'ms">' + cells + '</div>';
  }

  function blinkPhaseDotsHTML() {
    return PHASES.map(function (p, i) {
      return '<span class="bphase' + (i === blink.phase ? ' on' : '') + '">' + PHASE_LABEL[p] + '</span>';
    }).join('<span class="bphase-sep">→</span>');
  }

  function blinkDotsHTML() {
    var g = blinkGrade();
    return blinkList().map(function (it, i) {
      var on = !!state.learned[g.key + ':' + it.c];
      return '<i class="bdot' + (on ? ' on' : '') + (i === blink.idx ? ' here' : '') + '"></i>';
    }).join('');
  }

  function blinkHTML() {
    var g = blinkGrade();
    var h = blinkItem();
    var n = blinkList().length;
    var learned = learnedIn(g.key);
    var speeds = BLINK_SPEEDS.map(function (sp) {
      return '<button class="speed-chip' + (blink.speed === sp.ms ? ' on' : '') + '" data-act="blink-speed" data-ms="' + sp.ms + '">' +
        sp.label + ' <i>' + sp.sub + '</i></button>';
    }).join('');
    return '<div class="panel blink-panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>✨ 상형·깜빡이 공부라인</h2></div>' +
      '<div class="studied"><b>' + (blink.idx + 1) + '</b> / ' + n + '<br><span class="muted small">외움 ' + learned + '</span></div></div>' +
      '<p class="muted">그림 ↔ 한자를 나란히 놓고, 그림 → 한자 → 훈·음을 리듬에 맞춰 깜빡이며 외워요.</p>' +
      compareCardHTML(h) +
      '<div id="blinkStage">' + blinkStageHTML() + '</div>' +
      '<div class="blink-phases">' + blinkPhaseDotsHTML() + '</div>' +
      '<div class="blink-dots">' + blinkDotsHTML() + '</div>' +
      '<div class="blink-ctrl">' +
      '<button class="btn btn-ghost" data-act="blink-prev">◀ 이전</button>' +
      '<button class="btn btn-gold blink-play" data-act="blink-play">' + (blink.playing ? '⏸ 일시정지' : '▶ 자동 깜빡이') + '</button>' +
      '<button class="btn btn-ghost" data-act="blink-next">다음 ▶</button>' +
      '</div>' +
      '<div class="blink-speed-row">' + speeds + '</div>' +
      '<button class="btn btn-learn btn-big" data-act="blink-learn">⭕ 외웠어요!</button>' +
      '</div>';
  }

  function blinkTimerStop() {
    if (blink.timer && typeof clearInterval === 'function') clearInterval(blink.timer);
    blink.timer = null;
  }
  function blinkTimerStart() {
    blinkTimerStop();
    if (typeof setInterval !== 'function') return;
    blink.timer = setInterval(function () { blinkStep(); }, blink.speed);
  }
  function blinkStep() {
    if (!blink.playing) return null;
    blink.phase = (blink.phase + 1) % PHASES.length;
    var stage = typeof document !== 'undefined' ? document.getElementById('blinkStage') : null;
    if (stage) stage.innerHTML = blinkStageHTML();
    var ph = typeof document !== 'undefined' ? document.querySelector('.blink-phases') : null;
    if (ph) ph.innerHTML = blinkPhaseDotsHTML();
    return blink.phase;
  }
  function blinkToggle() {
    blink.playing = !blink.playing;
    if (blink.playing) blinkTimerStart(); else blinkTimerStop();
    return blink.playing;
  }
  function blinkGo(delta) {
    var n = blinkList().length;
    blink.idx = (blink.idx + delta + n) % n;
    blink.phase = 0;
    return blink.idx;
  }
  function blinkSetSpeed(ms) {
    var ok = false;
    for (var i = 0; i < BLINK_SPEEDS.length; i++) if (BLINK_SPEEDS[i].ms === ms) ok = true;
    if (!ok) return blink.speed;
    blink.speed = ms;
    state.blinkSpeed = ms;
    save();
    if (blink.playing) blinkTimerStart();
    return blink.speed;
  }
  function blinkLearn() {
    var g = blinkGrade();
    var h = blinkItem();
    var isNew = learnHanja(g.key, h.c);
    if (isNew) {
      state.coins += 3;
      save();
      return { ok: true, fresh: true, msg: h.c + ' ' + h.h + ' 외웠어요! +3🪙' };
    }
    return { ok: true, fresh: false, msg: '이미 도감에 있는 글자예요.' };
  }

  /* ---------------- 퀴즈 진행 ---------------- */
  function startQuiz(gradeKey) {
    if (!isUnlocked(gradeKey)) return null;
    var g = gradeOf(gradeKey);
    quiz = {
      grade: gradeKey,
      boss: g.boss, bossEmoji: g.bossEmoji,
      bossHp: BOSS_HP, hearts: 3, idx: 0,
      combo: 0, bestCombo: 0, correct: 0, coins: 0,
      questions: makeQuiz(gradeKey, QUIZ_LEN),
      answered: false, finished: false, victory: false, result: null
    };
    state.island = gradeKey;
    ui.tab = 'voyage';
    return quiz;
  }

  function answerQuiz(index) {
    if (!quiz || quiz.finished || quiz.answered) return null;
    var q = quiz.questions[quiz.idx];
    var ok = index === q.answer;
    quiz.answered = true;
    var gained = 0;
    if (ok) {
      quiz.correct += 1;
      quiz.combo += 1;
      if (quiz.combo > quiz.bestCombo) quiz.bestCombo = quiz.combo;
      gained = COIN_PER_CORRECT + (quiz.combo >= 5 ? 2 : 0);
      quiz.coins += gained;
      state.coins += gained;
      state.stats.correct += 1;
      state.daily.correct += 1;
      quiz.bossHp = Math.max(0, quiz.bossHp - HIT);
    } else {
      quiz.combo = 0;
      quiz.hearts -= 1;
      state.stats.wrong += 1;
    }
    if (quiz.bestCombo > state.stats.bestCombo) state.stats.bestCombo = quiz.bestCombo;
    if (quiz.bestCombo > state.daily.comboBest) state.daily.comboBest = quiz.bestCombo;
    if (quiz.bossHp <= 0) { quiz.victory = true; quiz.finished = true; }
    else if (quiz.hearts <= 0) { quiz.finished = true; }
    else if (quiz.idx >= quiz.questions.length - 1) { quiz.finished = true; }
    save();
    return { ok: ok, gained: gained, explain: q.explain, finished: quiz.finished };
  }

  function nextQuestion() {
    if (!quiz) return;
    if (quiz.finished) return finishQuiz();
    quiz.idx += 1;
    quiz.answered = false;
    return quiz;
  }

  function finishQuiz() {
    if (!quiz) return null;
    var gs = gradeState(quiz.grade);
    gs.best = Math.max(gs.best || 0, quiz.correct);
    var bonus = 0;
    if (quiz.victory) {
      bonus = COIN_BOSS;
      var first = !(gs.clears || 0);
      if (first) bonus += 60;
      gs.clears = (gs.clears || 0) + 1;
      state.stats.bosses += 1;
    }
    var firstClear = quiz.victory && gs.clears === 1;
    state.coins += bonus;
    state.stats.quizzes += 1;
    state.daily.quiz += 1;
    quiz.result = {
      correct: quiz.correct, total: quiz.questions.length, coins: quiz.coins + bonus,
      bonus: bonus, victory: quiz.victory, best: gs.best, firstClear: firstClear
    };
    quiz.finished = true;
    save();
    return quiz.result;
  }

  /* ---------------- 화면 ---------------- */
  function charName(id) { return window.characterById(id).name; }

  function hudHTML() {
    var c = window.characterById(state.charId);
    var badge = claimableCount();
    return '<header class="hud">' +
      '<button class="hud-me" data-act="tab" data-tab="crew" aria-label="선원 정보">' +
      '<span class="hud-ava">' + window.characterSVG({ id: state.charId, equip: state.equip, size: 40 }) + '</span>' +
      '<span class="hud-id"><b>' + esc(state.name) + '</b><i>' + c.name + ' · ' + c.role + '</i></span>' +
      '</button>' +
      '<div class="hud-right">' +
      '<span class="coin-pill" title="동전">🪙 <b>' + comma(state.coins) + '</b></span>' +
      (badge ? '<span class="badge-dot" title="받을 미션 ' + badge + '개">' + badge + '</span>' : '') +
      '</div></header>';
  }

  var TABS = [
    { key: 'voyage', label: '항해', ico: '⛵' },
    { key: 'study', label: '급수공부', ico: '📖' },
    { key: 'shop', label: '상점', ico: '🛒' },
    { key: 'missions', label: '미션', ico: '🎯' },
    { key: 'crew', label: '선원', ico: '👒' }
  ];

  function tabbarHTML() {
    return '<nav class="tabbar">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t.key ? ' on' : '') + '" data-act="tab" data-tab="' + t.key + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  /* --- 항해 --- */
  var ISLAND_POS = {
    g8: { x: 17, y: 80 },
    g7: { x: 37, y: 68 },
    g6: { x: 64, y: 78 },
    g5: { x: 82, y: 58 },
    g4: { x: 56, y: 43 },
    g3: { x: 29, y: 30 }
  };

  function coastHTML() {
    var compass = '<circle cx="50" cy="50" r="38" fill="none" stroke="#f2c14e" stroke-width="1.4" opacity="0.5"/>' +
      '<circle cx="50" cy="50" r="27" fill="none" stroke="#f2c14e" stroke-width="1" opacity="0.35"/>' +
      '<path d="M50,8 L50,92 M8,50 L92,50 M20,20 L80,80 M80,20 L20,80" stroke="#f2c14e" stroke-width="1" opacity="0.28"/>' +
      '<path d="M50,26 L56,50 L50,74 L44,50 Z" fill="#f2c14e" opacity="0.45"/>';
    return '<div class="coast" aria-hidden="true">' +
      '<div class="coast-sky"></div>' +
      '<div class="coast-sun"></div>' +
      '<svg class="coast-isles" viewBox="0 0 340 100" preserveAspectRatio="none">' +
      '<path d="M0,100 L0,68 C24,50 44,44 62,56 C74,64 84,62 96,52 C112,40 128,44 138,58 L152,100 Z" fill="#0d3f5c" opacity="0.5"/>' +
      '<path d="M186,100 C202,64 226,44 254,48 C282,52 300,72 312,100 Z" fill="#0a3049" opacity="0.6"/>' +
      '<path d="M340,100 L340,70 C320,60 304,66 292,78 L284,100 Z" fill="#0d3f5c" opacity="0.45"/>' +
      '<path d="M0,84 Q34,76 68,84 T136,84 T204,84 T272,84 T340,84" fill="none" stroke="#9fd8ea" stroke-width="2" opacity="0.35"/>' +
      '</svg>' +
      '<div class="coast-foam"></div>' +
      '<svg class="coast-compass" viewBox="0 0 100 100">' + compass + '</svg>' +
      '</div>';
  }

  function testToggleHTML() {
    var on = !!state.testVoyage;
    return '<button class="test-toggle' + (on ? ' on' : '') + '" data-act="toggle-test" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="tt-ico">🧪</span>' +
      '<span class="tt-text"><b>테스트 항해</b><i>' + (on ? '모든 섬이 열려 있어요' : '잠긴 섬도 바로 항해') + '</i></span>' +
      '<span class="sw' + (on ? ' on' : '') + '"></span></button>';
  }

  function voyageHTML() {
    var g = gradeOf(state.island) || window.HANJA_GRADES[0];
    var gs = gradeState(g.key);
    var pos = ISLAND_POS[g.key] || ISLAND_POS.g8;
    var test = !!state.testVoyage;
    var nodes = window.HANJA_GRADES.map(function (gr) {
      var st = gradeState(gr.key);
      var unlocked = isUnlocked(gr.key);
      var p = ISLAND_POS[gr.key];
      // 지금 타고 있는 섬은 배가 그 자리에 있으므로 표시를 배에 맡깁니다
      if (unlocked && gr.key === g.key) return '';
      return '<button class="island' + (unlocked ? '' : ' locked') + '" ' +
        'style="left:' + p.x + '%;top:' + p.y + '%" data-act="sail" data-key="' + gr.key + '" ' +
        (unlocked ? '' : 'data-locked="1"') + '>' +
        '<span class="isle-emoji' + (unlocked ? '' : ' isle-lock') + '">' + (unlocked ? gr.emoji : '🔒') + '</span>' +
        '<span class="isle-label">' + gr.label + '</span>' +
        (st.clears ? '<span class="isle-star">★' + (st.clears > 3 ? '3' : st.clears) + '</span>' : '') +
        '</button>';
    }).join('');

    var ship = '<div class="ship" style="left:' + pos.x + '%;top:' + pos.y + '%">' +
      '<span class="ship-label">' + g.label + ' · ' + g.name + '</span>' +
      '<div class="ship-bob">' + window.shipSVG({ id: state.charId, equip: state.equip }) + '</div>' +
      '</div>';

    var learned = learnedIn(g.key);
    var total = g.hanja.length;
    var pct = Math.round(learned / total * 100);
    var locked = !isUnlocked(g.key);

    return '<section class="view view-voyage">' +
      '<div class="sea">' +
      '<div class="sea-sky"></div>' +
      '<div class="sea-map">' + coastHTML() + nodes + ship +
      '<div class="wave wave1"></div><div class="wave wave2"></div><div class="wave wave3"></div>' +
      '<div class="map-tools">' + testToggleHTML() + '</div>' +
      (test ? '<span class="test-badge">🧪 테스트 항해 중</span>' : '') +
      '</div></div>' +
      '<div class="panel voyage-panel">' +
      '<div class="panel-head">' +
      '<div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="bounty">현상금 <b>' + comma(bountyOf(state)) + '</b> 베리</div>' +
      '</div>' +
      '<p class="muted">' + g.intro + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%;background:' + g.color + '"></i></span>' +
      '<span class="bar-label">도감 ' + learned + '/' + total + '</span></div>' +
      '<div class="boss-row"><span class="boss-face">' + g.bossEmoji + '</span>' +
      '<span class="boss-name">보스 · ' + g.boss + '</span>' +
      '<span class="boss-clear">' + (gs.clears ? '격파 ' + gs.clears + '회' : '미격파') + '</span></div>' +
      '<div class="cta-row">' +
      (locked
        ? '<p class="lock-note">🔒 앞 섬의 보스를 먼저 격파하면 이 섬에 닿을 수 있어요.<span class="lock-tip">🧪 테스트 항해를 켜면 바로 갈 수 있어요.</span></p>'
        : '<button class="btn btn-gold btn-big" data-act="start-quiz" data-key="' + g.key + '">⚓ 출항! 퀴즈 배틀 시작</button>') +
      '</div>' +
      '<div class="cta-row">' +
      '<button class="btn btn-ghost" data-act="study-go" data-key="' + g.key + '">📖 도감 보기</button>' +
      '<button class="btn btn-mint" data-act="blink-go" data-key="' + g.key + '">✨ 상형·깜빡이 공부</button>' +
      '</div></div>' +
      '</section>';
  }

  /* --- 급수공부 --- */
  function studyHTML() {
    var key = ui.studyGrade;
    var g = gradeOf(key);
    var learned = learnedIn(key);
    var tiles = g.hanja.map(function (h) {
      var on = !!state.learned[key + ':' + h.c];
      return '<button class="htile' + (on ? ' learned' : '') + '" data-act="hanja" data-key="' + key + '" data-c="' + h.c + '">' +
        '<span class="hchar">' + h.c + '</span><span class="hhun">' + esc(h.h) + '</span>' +
        (on ? '<span class="hcheck">✓</span>' : '') + '</button>';
    }).join('');
    var vocab = g.vocab.map(function (v) {
      return '<li class="vocab-item"><b>' + v[0] + '</b><span class="vread">' + v[1] + '</span>' +
        '<span class="vmean">' + esc(v[2]) + '</span></li>';
    }).join('');
    var chips = window.HANJA_GRADES.map(function (gr) {
      var locked = !isUnlocked(gr.key);
      return '<button class="gchip' + (gr.key === key ? ' on' : '') + (locked ? ' locked' : '') + '" ' +
        'data-act="grade" data-key="' + gr.key + '">' + (locked ? '🔒 ' : '') + gr.label + '</button>';
    }).join('');

    var modes = '<div class="study-modes">' +
      '<button class="mode-chip' + (ui.studyMode === 'cards' ? ' on' : '') + '" data-act="study-mode" data-mode="cards">📇 한자 카드</button>' +
      '<button class="mode-chip' + (ui.studyMode === 'blink' ? ' on' : '') + '" data-act="study-mode" data-mode="blink">✨ 상형·깜빡이</button>' +
      '</div>';
    var head = '<section class="view view-study"><div class="gchips">' + chips + '</div>' + modes;

    if (ui.studyMode === 'blink') {
      return head + blinkHTML() +
        '<div class="cta-row study-cta"><button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚔️ 이 급수로 배틀</button></div>' +
        '</section>';
    }

    return head +
      '<div class="panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="studied">학습 <b>' + learned + '</b>/' + g.hanja.length + '</div></div>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(learned / g.hanja.length * 100) + '%;background:' + g.color + '"></i></span></div>' +
      '<div class="htiles">' + tiles + '</div>' +
      '<div class="cta-row"><button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚔️ 이 급수로 배틀</button></div>' +
      '</div>' +
      '<div class="panel">' +
      '<h3 class="panel-title">📜 대표 한자어</h3>' +
      '<ul class="vocab">' + vocab + '</ul>' +
      '</div>' +
      '</section>';
  }

  /* --- 상점 --- */
  function shopHTML() {
    var eq = state.equip;
    var eqChips = ['pet', 'weapon', 'haki', 'outfit', 'ship'].map(function (s) {
      var id = eq[s];
      var it = id ? window.shopItem(id) : null;
      return it ? '<button class="eqchip on" data-act="unequip" data-slot="' + s + '">' + it.emoji + ' ' + it.name + ' ✕</button>'
        : '<span class="eqchip">' + ({ pet: '🐾 동료', weapon: '⚔️ 무기', haki: '🔥 패기', outfit: '👑 의상', ship: '🚢 해적선' }[s]) + ' 없음</span>';
    }).join('');

    var cats = window.SHOP_CATS.map(function (c) {
      return '<button class="cat' + (ui.shopCat === c.key ? ' on' : '') + '" data-act="cat" data-key="' + c.key + '">' +
        c.emoji + ' ' + c.label + '</button>';
    }).join('');

    var items = window.SHOP_ITEMS.filter(function (it) { return ui.shopCat === 'all' || it.cat === ui.shopCat; });
    var cards = items.map(function (it) {
      var owned = window.shopOwns(state, it.id);
      var worn = window.shopEquippedSlot(state, it.id);
      var afford = state.coins >= it.price;
      var thumbEquip = { pet: null, weapon: null, haki: null, outfit: null, ship: null };
      thumbEquip[it.cat] = it.id;
      var thumb = it.cat === 'pet'
        ? window.petOnlySVG(it.id)
        : it.cat === 'ship'
          ? window.shipOnlySVG(it.id)
          : window.characterSVG({ id: state.charId, equip: thumbEquip, size: 92 });
      var btn;
      if (!owned) {
        btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' +
          (afford ? '' : ' disabled') + '>🪙 ' + it.price + ' 구매</button>';
      } else if (worn) {
        btn = '<button class="btn btn-worn" data-act="unequip" data-slot="' + worn + '">착용 중 · 해제</button>';
      } else {
        btn = '<button class="btn btn-equip" data-act="equip" data-id="' + it.id + '">착용하기</button>';
      }
      return '<article class="shop-card' + (owned ? ' owned' : '') + '">' +
        '<div class="shop-thumb' + (it.cat === 'ship' ? ' ship-thumb' : '') + '">' + thumb + '</div>' +
        '<div class="shop-body"><h4>' + it.emoji + ' ' + it.name + '</h4>' +
        '<p class="shop-desc">' + esc(it.desc) + '</p>' + btn + '</div>' +
        '</article>';
    }).join('');

    return '<section class="view view-shop">' +
      '<div class="shop-hero">' +
      '<div class="hero-figure">' + window.characterSVG({ id: state.charId, equip: state.equip, size: 176 }) + '</div>' +
      '<div class="hero-side"><span class="hero-name">' + charName(state.charId) + '</span>' +
      '<span class="hero-coins">🪙 ' + comma(state.coins) + '</span>' +
      '<div class="eqchips">' + eqChips + '</div></div>' +
      '</div>' +
      '<div class="cats">' + cats + '</div>' +
      '<div class="shop-grid">' + cards + '</div>' +
      '</section>';
  }

  /* --- 미션 --- */
  function missionRow(m, daily) {
    var val = Math.min(metricValue(m.metric), m.target);
    var done = metricValue(m.metric) >= m.target;
    var claimed = isClaimed(m, daily);
    var btn;
    if (claimed) btn = '<button class="btn btn-done" disabled>받음 ✓</button>';
    else if (done) btn = '<button class="btn btn-gold" data-act="mission" data-id="' + m.id + '" data-daily="' + (daily ? 1 : 0) + '">+ ' + m.reward + '🪙 받기</button>';
    else btn = '<button class="btn btn-locked" disabled>' + val + '/' + m.target + '</button>';
    return '<li class="mission' + (claimed ? ' claimed' : '') + '">' +
      '<div class="m-info"><b>' + m.name + '</b><span>' + m.desc + '</span>' +
      '<span class="bar small"><i style="width:' + Math.round(val / m.target * 100) + '%"></i></span></div>' +
      '<div class="m-reward">🪙 ' + m.reward + btn + '</div>' +
      '</li>';
  }

  function missionsHTML() {
    var d = DAILY_MISSIONS.map(function (m) { return missionRow(m, true); }).join('');
    var a = ACH_MISSIONS.map(function (m) { return missionRow(m, false); }).join('');
    return '<section class="view view-missions">' +
      '<div class="panel"><div class="panel-head"><h2>🎯 오늘의 미션</h2>' +
      '<span class="muted small">자정에 새로 열려요</span></div>' +
      '<ul class="missions">' + d + '</ul></div>' +
      '<div class="panel"><div class="panel-head"><h2>🏅 업적</h2><span class="muted small">한 번만 받을 수 있어요</span></div>' +
      '<ul class="missions">' + a + '</ul></div>' +
      '</section>';
  }

  /* --- 선원 --- */
  function crewHTML() {
    var c = window.characterById(state.charId);
    var picker = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick' + (ch.id === state.charId ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, equip: null, size: 76 }) +
        '<span class="cp-name">' + ch.name + '</span></button>';
    }).join('');
    var eqRows = ['pet', 'weapon', 'haki', 'outfit', 'ship'].map(function (s) {
      var id = state.equip[s];
      var it = id ? window.shopItem(id) : null;
      return '<li><span>' + ({ pet: '동물 동료', weapon: '무기', haki: '패기', outfit: '의상', ship: '해적선' }[s]) + '</span>' +
        '<b>' + (it ? it.emoji + ' ' + it.name : '—') + '</b>' +
        (it ? '<button class="mini" data-act="unequip" data-slot="' + s + '">해제</button>' : '') + '</li>';
    }).join('');
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.characterSVG({ id: state.charId, equip: state.equip, size: 220 }) + '</div>' +
      '<div class="crew-meta"><span class="chip chip-grade">' + c.role + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">' + c.tag + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="해적 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('현상금', comma(bountyOf(state))) + stat('동전', comma(state.coins)) +
      stat('정답', state.stats.correct) + stat('정복한 섬', clearedCount() + '/6') +
      stat('학습한 한자', state.stats.learnedTotal + '/120') + stat('보유 아이템', ownedCount() + '/' + window.SHOP_ITEMS.length) +
      '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🧭 착용 중</h3><ul class="eqlist">' + eqRows + '</ul>' +
      '<button class="btn btn-ghost" data-act="tab" data-tab="shop">상점에서 꾸미기 →</button></div>' +
      '<div class="panel"><h3 class="panel-title">👒 캐릭터 고르기</h3>' +
      '<div class="chpicks">' + picker + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🧪 테스트 항해</h3>' +
      '<p class="muted">잠긴 섬(8급~3급)을 바로 열어 미리 항해해 봅니다. 끄면 원래 잠금으로 돌아가요.</p>' +
      '<div class="crew-test">' + testToggleHTML() + '</div></div>' +
      '<div class="panel danger"><h3 class="panel-title">⚙️ 설정</h3>' +
      '<button class="btn btn-ghost" data-act="reset">처음부터 다시 시작</button></div>' +
      '</section>';
  }

  /* --- 배틀 --- */
  function battleHTML() {
    if (!quiz) return voyageHTML();
    var g = gradeOf(quiz.grade);
    if (quiz.result) {
      var r = quiz.result;
      return '<section class="view view-battle">' +
        '<div class="result-card' + (r.victory ? ' win' : '') + '">' +
        '<div class="result-emoji">' + (r.victory ? '🏆' : '💨') + '</div>' +
        '<h2>' + (r.victory ? '보스 격파!' : '다음엔 꼭!') + '</h2>' +
        '<p class="muted">' + g.name + ' · ' + g.boss + '</p>' +
        '<div class="result-grid">' +
        '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
        '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
        '<div><span>보스 보너스</span><b>' + (r.bonus ? '+' + r.bonus : '0') + '</b></div>' +
        '<div><span>최고 기록</span><b>' + r.best + '문제</b></div>' +
        '</div>' +
        (r.firstClear ? '<p class="unlock-note">🎉 다음 섬이 열렸어요!</p>' : '') +
        '<div class="cta-row"><button class="btn btn-gold" data-act="start-quiz" data-key="' + quiz.grade + '">다시 출항</button>' +
        '<button class="btn btn-ghost" data-act="close-result">항해로 돌아가기</button></div>' +
        '</div></section>';
    }
    var q = quiz.questions[quiz.idx];
    var hpPct = Math.round(quiz.bossHp / BOSS_HP * 100);
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += (i < quiz.hearts ? '❤️' : '🤍');
    var choices = q.choices.map(function (ch, idx) {
      var cls = 'choice';
      if (quiz.answered) {
        if (idx === q.answer) cls += ' right';
        else cls += ' dim';
      }
      var label = q.type === 'hanja' ? '<span class="c-hanja">' + ch + '</span>'
        : q.type === 'stroke' ? '<span class="c-num">' + ch + '획</span>'
          : '<span class="c-text">' + esc(ch) + '</span>';
      return '<button class="' + cls + '" data-act="answer" data-idx="' + idx + '"' + (quiz.answered ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    var latest = quiz.lastOk;
    return '<section class="view view-battle">' +
      '<div class="battle-top">' +
      '<div class="boss-box"><div class="boss-emoji">' + quiz.bossEmoji + '</div>' +
      '<div class="boss-hp"><div class="hpbar"><i style="width:' + hpPct + '%"></i></div>' +
      '<span>' + quiz.boss + ' ' + quiz.bossHp + '/' + BOSS_HP + '</span></div></div>' +
      '<div class="battle-side"><span class="hearts">' + hearts + '</span>' +
      '<button class="mini" data-act="quit-quiz">그만두기</button></div>' +
      '</div>' +
      '<div class="stage">' +
      '<div class="stage-boss">' + quiz.bossEmoji + '</div>' +
      '<div class="stage-ship">' + window.shipSVG({ id: state.charId, equip: state.equip }) + '</div>' +
      '<div class="stage-combo">' + (quiz.combo > 1 ? quiz.combo + ' 연속!' : '') + '</div>' +
      '</div>' +
      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (quiz.idx + 1) + ' / ' + quiz.questions.length + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (quiz.answered ? (latest ? ' good' : ' bad') : '') + '">' +
      (quiz.answered ? (latest ? '⭕ 정답! ' : '❌ 아쉬워요. ') + esc(q.explain) : '정답을 고르면 보스에게 ' + HIT + ' 데미지!') +
      '</div>' +
      (quiz.answered ? '<button class="btn btn-gold btn-big" data-act="next-q">' + (quiz.finished ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div></section>';
  }

  function viewHTML() {
    if (quiz && !quiz.result && ui.tab === 'voyage') return battleHTML();
    if (quiz && quiz.result && ui.tab === 'voyage') return battleHTML();
    switch (ui.tab) {
      case 'study': return studyHTML();
      case 'shop': return shopHTML();
      case 'missions': return missionsHTML();
      case 'crew': return crewHTML();
      default: return voyageHTML();
    }
  }

  function render() {
    var view = document.getElementById('view');
    if (!view) return;
    var hud = document.getElementById('hud-slot');
    if (hud) hud.innerHTML = hudHTML();
    view.innerHTML = viewHTML();
    var tb = document.getElementById('tab-slot');
    if (tb) tb.innerHTML = tabbarHTML();
    var ob = document.getElementById('onboard');
    if (ob) {
      ob.style.display = state.onboarded ? 'none' : 'flex';
      if (!state.onboarded) {
        var curInput = document.getElementById('obName');
        var typedName = curInput ? curInput.value : state.name;
        ob.innerHTML = onboardHTML();
        var nextInput = document.getElementById('obName');
        if (nextInput && typedName !== undefined) nextInput.value = typedName;
      }
    }
  }

  /* ---------------- 시트(한자 상세) ---------------- */
  function openSheet(gradeKey, c) {
    var g = gradeOf(gradeKey);
    var h = null;
    for (var i = 0; i < g.hanja.length; i++) if (g.hanja[i].c === c) h = g.hanja[i];
    if (!h) return;
    learnHanja(gradeKey, c);
    var sheet = document.getElementById('sheet');
    if (!sheet) return;
    sheet.innerHTML = '<div class="sheet-card">' +
      '<button class="sheet-x" data-act="close-sheet">✕</button>' +
      '<div class="sheet-head"><span class="sheet-hanja">' + h.c + '</span>' +
      '<div><b class="sheet-hun">' + esc(h.h) + '</b><span class="muted">' + g.label + ' · ' + h.st + '획</span></div></div>' +
      '<div class="sheet-pic">' + compareCardHTML(h) + '</div>' +
      '<div class="sheet-words"><span>대표 단어</span>' +
      h.w.map(function (w) { return '<b>' + w[0] + '</b> <i>' + w[1] + '</i>'; }).join('') + '</div>' +
      '<div class="sheet-tip">획순을 손으로 그려 보면 더 오래 기억나요. ✍️</div>' +
      '</div>';
    sheet.classList.add('open');
    render();
  }
  function closeSheet() {
    var sheet = document.getElementById('sheet');
    if (sheet) { sheet.classList.remove('open'); sheet.innerHTML = ''; }
  }

  /* ---------------- 온보딩 ---------------- */
  function onboardHTML() {
    var picks = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick ob' + (ch.id === (state.charId || 'luffy') ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, equip: null, size: 74 }) + '<span class="cp-name">' + ch.name + '</span></button>';
    }).join('');
    return '<div class="ob-card">' +
      '<div class="ob-top"><span class="ob-flag">🏴‍☠️</span>' +
      '<h1>한문 급수 대항해</h1><p>해적선을 타고 6개 섬에서 한자 120자를 모아라!</p></div>' +
      '<div class="ob-body"><p class="ob-label">함께 항해할 선원을 고르세요</p>' +
      '<div class="chpicks ob-picks">' + picks + '</div>' +
      '<label class="ob-name"><span>해적 이름</span><input id="obName" maxlength="10" placeholder="선장" value="' + esc(state.name) + '"></label>' +
      '<button class="btn btn-gold btn-big" data-act="finish-onboard">⛵ 출항하기</button>' +
      '<p class="ob-bonus">첫 출항 축하 🪙 ' + STARTER_COINS + ' 동전을 드려요!</p></div></div>';
  }

  /* ---------------- 이벤트 ---------------- */
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }

  function beep(ok) {
    if (!state.sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!beep._ctx) beep._ctx = new AC();
      var ctx = beep._ctx;
      var o = ctx.createOscillator();
      var gnode = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = ok ? 880 : 220;
      gnode.gain.value = 0.05;
      o.connect(gnode); gnode.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + 0.09);
    } catch (e) { /* 소리는 없어도 됩니다 */ }
  }

  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var key = el.getAttribute('data-key');
    var id = el.getAttribute('data-id');
    var slot = el.getAttribute('data-slot');

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      if (ui.tab !== 'study') { blink.playing = false; blinkTimerStop(); }
      if (ui.tab !== 'voyage' && quiz && quiz.result) quiz = null;
      render();
      window.scrollTo(0, 0);
    } else if (act === 'toggle-test') {
      state.testVoyage = !state.testVoyage;
      if (!state.testVoyage) {
        var fallback = 'g8';
        window.HANJA_GRADES.forEach(function (gr) { if (isUnlocked(gr.key)) fallback = gr.key; });
        if (!isUnlocked(state.island)) { state.island = fallback; ui.studyGrade = fallback; blinkReset(); }
      }
      save();
      render();
      toast(state.testVoyage ? '🧪 테스트 항해 ON — 모든 섬이 열렸어요!' : '테스트 항해 OFF — 원래 잠금으로 돌아갔어요.');
    } else if (act === 'sail') {
      if (el.getAttribute('data-locked')) { toast('앞 섬의 보스를 먼저 격파해야 해요 🔒'); return; }
      state.island = key;
      ui.studyGrade = key;
      save();
      render();
    } else if (act === 'grade') {
      if (!isUnlocked(key)) { toast('아직 잠긴 급수예요 🔒'); return; }
      ui.studyGrade = key;
      state.island = key;
      blinkReset();
      save();
      render();
    } else if (act === 'study-go') {
      ui.studyGrade = key; ui.tab = 'study'; blink.playing = false; blinkTimerStop(); render(); window.scrollTo(0, 0);
    } else if (act === 'blink-go') {
      if (key) ui.studyGrade = key;
      ui.tab = 'study';
      ui.studyMode = 'blink';
      blinkReset();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'study-mode') {
      ui.studyMode = el.getAttribute('data-mode') || 'cards';
      blink.playing = false;
      blinkTimerStop();
      render();
    } else if (act === 'blink-prev') {
      blinkGo(-1);
      render();
    } else if (act === 'blink-next') {
      blinkGo(1);
      render();
    } else if (act === 'blink-play') {
      blinkToggle();
      render();
    } else if (act === 'blink-speed') {
      blinkSetSpeed(parseInt(el.getAttribute('data-ms'), 10));
      render();
    } else if (act === 'blink-learn') {
      var rb = blinkLearn();
      beep(rb.fresh);
      toast(rb.msg);
      render();
    } else if (act === 'start-quiz') {
      if (!isUnlocked(key)) { toast('아직 잠긴 섬이에요 🔒'); return; }
      startQuiz(key);
      render();
      window.scrollTo(0, 0);
    } else if (act === 'answer') {
      var idx = parseInt(el.getAttribute('data-idx'), 10);
      var res = answerQuiz(idx);
      if (res) { quiz.lastOk = res.ok; beep(res.ok); }
      render();
    } else if (act === 'next-q') {
      if (quiz && quiz.finished) finishQuiz();
      else nextQuestion();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'quit-quiz') {
      quiz = null;
      render();
      toast('항해로 돌아왔어요.');
    } else if (act === 'close-result') {
      quiz = null;
      render();
    } else if (act === 'hanja') {
      openSheet(key, el.getAttribute('data-c'));
    } else if (act === 'close-sheet') {
      closeSheet();
    } else if (act === 'cat') {
      ui.shopCat = key;
      render();
    } else if (act === 'buy') {
      var r = window.shopBuy(state, id);
      if (r.ok) {
        state.daily.buys += 1;
        save();
        toast(r.msg);
        render();
      } else toast(r.msg);
    } else if (act === 'equip') {
      var r2 = window.shopEquip(state, id);
      save();
      toast(r2.msg);
      render();
    } else if (act === 'unequip') {
      var r3 = window.shopUnequip(state, slot);
      save();
      toast(r3.msg);
      render();
    } else if (act === 'mission') {
      var daily = el.getAttribute('data-daily') === '1';
      var r4 = claimMission(id, daily);
      toast(r4.msg);
      render();
    } else if (act === 'choose') {
      state.charId = id;
      save();
      render();
      toast(charName(id) + ' 선원이 합류했어요!');
    } else if (act === 'set-name') {
      var inp = document.getElementById('nameInput');
      var v = inp && inp.value ? inp.value.trim().slice(0, 10) : '';
      if (v) { state.name = v; save(); toast('이름을 저장했어요.'); render(); }
    } else if (act === 'reset') {
      if (el.getAttribute('data-confirm') === '1') {
        state = defaultState();
        state.onboarded = false;
        quiz = null;
        save();
        render();
        toast('새 항해를 시작해요.');
      } else {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 처음부터 시작할까요? 한 번 더 누르면 지워져요';
      }
    } else if (act === 'finish-onboard') {
      var obName = document.getElementById('obName');
      var nm = obName && obName.value ? obName.value.trim().slice(0, 10) : '';
      state.name = nm || '선장';
      state.onboarded = true;
      save();
      render();
      toast('출항! 🪙 ' + STARTER_COINS + ' 동전을 받았어요.');
    }
  }

  /* ---------------- 시작 ---------------- */
  function boot() {
    window.__errs = window.__errs || [];
    load();
    if (typeof document === 'undefined') return;
    var ob = document.getElementById('onboard');
    if (ob) ob.innerHTML = onboardHTML();
    document.addEventListener('click', onClick);
    render();
  }

  window.makeQuiz = makeQuiz;
  window.claimMission = claimMission;
  window.learnHanja = learnHanja;
  window.__hp = {
    get state() { return state; },
    set state(v) { state = v; },
    get quiz() { return quiz; },
    ui: ui,
    load: load, save: save, defaultState: defaultState, normalize: normalize,
    makeQuiz: makeQuiz, startQuiz: startQuiz, answerQuiz: answerQuiz, nextQuestion: nextQuestion,
    finishQuiz: finishQuiz, claimMission: claimMission, learnHanja: learnHanja,
    isUnlocked: isUnlocked, learnedIn: learnedIn, bountyOf: bountyOf, clearedCount: clearedCount,
    ownedCount: ownedCount, metricValue: metricValue, missionReady: missionReady,
    claimableCount: claimableCount, gradeState: gradeState, todayKey: todayKey,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS, render: render,
    openSheet: openSheet, voyageHTML: voyageHTML, studyHTML: studyHTML, shopHTML: shopHTML,
    missionsHTML: missionsHTML, crewHTML: crewHTML, battleHTML: battleHTML,
    setTab: function (t) { ui.tab = t; render(); },
    clearQuiz: function () { quiz = null; },
    setStudyGrade: function (g) { ui.studyGrade = g; blinkReset(); },
    setShopCat: function (c) { ui.shopCat = c; },
    setStudyMode: function (m) { ui.studyMode = m; render(); },
    setTestVoyage: function (v) { state.testVoyage = !!v; save(); render(); },
    blink: blink, BLINK_SPEEDS: BLINK_SPEEDS, PHASES: PHASES,
    blinkHTML: blinkHTML, blinkStageHTML: blinkStageHTML, blinkDotsHTML: blinkDotsHTML,
    blinkGo: blinkGo, blinkStep: blinkStep, blinkToggle: blinkToggle, blinkSetSpeed: blinkSetSpeed,
    blinkLearn: blinkLearn, blinkReset: blinkReset, blinkItem: blinkItem,
    compareCardHTML: compareCardHTML, coastHTML: coastHTML, testToggleHTML: testToggleHTML
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
