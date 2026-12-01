/* app.js — 한자몬 트레이너 · 한자 포획 배틀 & 체육관 배지 앱의 상태·화면·퀴즈·배틀
   바깥으로는 window.__hm 로 점검용 함수를 열어 둡니다.
   저작권 안전: 실제 포켓몬의 이름·이미지를 쓰지 않습니다. 몬스터·볼·배지는 모두 오리지널 도형입니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'hanjamon_v1';
  var PROFILE_KEY = 'hanjamon_v2';
  var BROKEN_KEY = 'hanjamon_v2_broken';
  var MAX_PROFILES = 8;
  var STARTER_COINS = 150;
  var QUIZ_LEN = 10;
  var WILD_HP = 100;
  var HIT = 12;
  var COIN_PER_CORRECT = 3;
  var COIN_CAPTURE = 45;
  var DAILY_LIMIT_SEC = 1800;   // 하루 30분
  var STUDY_NEED = 10;          // 급수당 10자를 외워야 포획 배틀이 열립니다
  var PARTNER_MAX = 100;
  var SNACK_COST = 3;
  var SNACK_GAIN = 12;
  var PAT_GAIN = 4;
  var EVO2_AT = 40;
  var EVO3_AT = 80;
  var PARTNER_STAGES = [
    { stage: 1, label: '아기', min: 0 },
    { stage: 2, label: '성장', min: EVO2_AT },
    { stage: 3, label: '진화', min: EVO3_AT }
  ];

  /* 🏟️ 체육관 배틀 — 급수 합격마다 한 단계씩 열리고, 이기면 배지를 받아요 */
  var GYM_MAX = 6;
  var GYM_HP = 100;
  var GYM_TIME = 10;
  var GYM_HIT = 20;
  var GYM_PARTNER_BONUS = 5;
  var GYM_PENALTY = 15;
  var GYM_QS = 10;
  var GYM_REWARDS = [80, 120, 180, 250, 320, 400];

  var state = null;
  var profiles = { activeId: null, list: [] };
  var memStore = {};
  var storageWarned = false;
  var quiz = null;
  var gym = null;
  var usage = { timer: null };
  var neukim = { open: false };
  var ui = { tab: 'camp', studyGrade: 'g8', shopCat: 'all', studyMode: 'cards' };

  /* ---------------- 뇌새김(깜빡이) 단계 ---------------- */
  var PHASES = ['pic', 'hanja', 'brush'];
  var PHASE_LABEL = { pic: '그림', hanja: '한자', brush: '붓 획순' };
  var PHASE_ICON = { pic: '🖼️', hanja: '🀄', brush: '🖌️' };
  var PHASE_HINT = { pic: '상형 그림과 유래를 봐요', hanja: '한자와 훈·음을 봐요', brush: '붓으로 획순대로 완성!' };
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
  function comma(n) { return String(n).replace(/\B(?=(?:\d{3})+(?!\d))/g, ','); }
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
      name: '트레이너',
      activePartner: 'pyto',
      partners: {},
      coins: STARTER_COINS,
      owned: {},
      placed: {},
      rank: 1,
      theme: 'theme_meadow',
      ballId: 'ball_red',
      learned: {},
      wrongBook: {},
      grades: {},
      gradeKey: 'g8',
      gymStage: 0,
      testMode: false,
      blinkSpeed: 1500,
      stats: {
        correct: 0, wrong: 0, quizzes: 0, bestCombo: 0, exams: 0, purchases: 0,
        learnedTotal: 0, feeds: 0, pats: 0, hearts: 0, gymWins: 0, gymPlays: 0,
        captures: 0, evolutions: 0
      },
      daily: { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, fed: 0, claimed: {} },
      dailyUsedSec: 0,
      dailyUsedDate: todayKey(),
      claimedAch: {},
      sound: true
    };
  }

  function normalize(st) {
    var d = defaultState();
    if (!st || typeof st !== 'object') return d;
    for (var k in d) if (st[k] === undefined) st[k] = d[k];
    st.owned = st.owned || {};
    st.placed = st.placed || {};
    st.partners = st.partners || {};
    st.learned = st.learned || {};
    st.wrongBook = st.wrongBook || {};
    st.grades = st.grades || {};
    st.claimedAch = st.claimedAch || {};
    if (typeof st.rank !== 'number' || st.rank < 1 || st.rank > 6) st.rank = 1;
    if (!st.theme) st.theme = 'theme_meadow';
    if (!st.ballId) st.ballId = 'ball_red';
    if (typeof st.testMode !== 'boolean') st.testMode = false;
    if (typeof st.blinkSpeed !== 'number') st.blinkSpeed = 1500;
    if (typeof st.gymStage !== 'number' || !isFinite(st.gymStage)) st.gymStage = 0;
    st.gymStage = Math.max(0, Math.min(GYM_MAX, Math.round(st.gymStage)));
    if (!st.stats) st.stats = defaultState().stats;
    for (var sk in d.stats) if (st.stats[sk] === undefined) st.stats[sk] = 0;
    if (!st.daily || st.daily.date !== todayKey()) {
      st.daily = { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, fed: 0, claimed: {} };
    }
    if (!st.daily.claimed) st.daily.claimed = {};
    if (typeof st.daily.fed !== 'number') st.daily.fed = 0;
    for (var pid in st.partners) {
      var p = st.partners[pid];
      if (!p || typeof p !== 'object') { delete st.partners[pid]; continue; }
      if (typeof p.affinity !== 'number' || !isFinite(p.affinity)) p.affinity = 0;
      p.affinity = Math.max(0, Math.min(PARTNER_MAX, Math.round(p.affinity)));
      if (typeof p.feeds !== 'number') p.feeds = 0;
      if (typeof p.pats !== 'number') p.pats = 0;
      if (typeof p.wins !== 'number') p.wins = 0;
    }
    if (!st.activePartner || !st.partners[st.activePartner]) {
      var first = null;
      for (var q in st.partners) { first = q; break; }
      if (first) st.activePartner = first;
      else {
        var starter = (window.MONSTERS && window.MONSTERS[0]) ? window.MONSTERS[0].id : 'pyto';
        st.partners[starter] = { affinity: 20, feeds: 0, pats: 0, wins: 0 };
        st.activePartner = starter;
      }
    }
    if (typeof st.dailyUsedSec !== 'number' || !isFinite(st.dailyUsedSec) || st.dailyUsedSec < 0) st.dailyUsedSec = 0;
    st.dailyUsedSec = Math.min(DAILY_LIMIT_SEC, Math.round(st.dailyUsedSec));
    if (st.dailyUsedDate !== todayKey()) { st.dailyUsedSec = 0; st.dailyUsedDate = todayKey(); }
    return st;
  }

  /* ---------------- 저장소 · 여러 명 프로필 ---------------- */
  function storeGet(key) {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        var v = window.localStorage.getItem(key);
        if (v === null || v === undefined) delete memStore[key];
        return v;
      }
    } catch (e) { /* 읽기 실패 → 메모리 */ }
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
    try {
      var v = JSON.parse(raw);
      return v && typeof v === 'object' ? v : null;
    } catch (e) { return null; }
  }
  function newProfileId() {
    var t = typeof Date !== 'undefined' ? Date.now().toString(36) : 'x';
    return 'p' + t + Math.floor(Math.random() * 46656).toString(36);
  }
  function profileIndex(id) {
    for (var i = 0; i < profiles.list.length; i++) if (profiles.list[i].id === id) return i;
    return -1;
  }
  function activeProfile() {
    var i = profileIndex(profiles.activeId);
    if (i < 0) {
      if (!profiles.list.length) profiles.list.push({ id: newProfileId(), state: defaultState() });
      i = 0;
      profiles.activeId = profiles.list[0].id;
    }
    return profiles.list[i];
  }
  function bindActive() {
    if (!state) state = defaultState();
    var p = activeProfile();
    p.state = state;
    return p;
  }
  function storageEnvelope() {
    bindActive();
    return {
      v: 2,
      activeId: profiles.activeId,
      profiles: profiles.list.map(function (p) { return { id: p.id, state: p.state }; })
    };
  }
  function profileSummary(p) {
    var st = p.state || {};
    var learned = st.stats && typeof st.stats.learnedTotal === 'number' ? st.stats.learnedTotal : 0;
    return { name: st.name || '트레이너', partnerId: st.activePartner || 'pyto', learned: learned, coins: st.coins || 0 };
  }
  function profileCount() { return profiles.list.length; }

  function loadProfiles() {
    var env = parseJSON(storeGet(PROFILE_KEY));
    var list = [];
    if (env && env.profiles && env.profiles.length) {
      for (var i = 0; i < env.profiles.length && list.length < MAX_PROFILES; i++) {
        var raw = env.profiles[i];
        if (!raw || typeof raw !== 'object') continue;
        var st = null;
        try { st = normalize(raw.state); } catch (e) { st = defaultState(); }
        list.push({ id: String(raw.id || ('p' + list.length + 1)), state: st });
      }
    }
    if (!list.length) {
      var legacy = parseJSON(storeGet(STORAGE_KEY));
      var migrated = null;
      try { migrated = legacy ? normalize(legacy) : defaultState(); } catch (e) { migrated = defaultState(); }
      list = [{ id: 'p1', state: migrated }];
      profiles.list = list;
      profiles.activeId = 'p1';
      state = migrated;
      if (legacy) save();
      return state;
    }
    profiles.list = list;
    profiles.activeId = env && env.activeId && list.some(function (p) { return p.id === env.activeId; })
      ? env.activeId : list[0].id;
    state = activeProfile().state;
    return state;
  }

  function load() {
    var st = null;
    try { st = loadProfiles(); } catch (e) { st = null; }
    if (!st) {
      profiles.list = [{ id: newProfileId(), state: defaultState() }];
      profiles.activeId = profiles.list[0].id;
      state = profiles.list[0].state;
    }
    if (!state.testMode && !isUnlocked(state.gradeKey)) state.gradeKey = 'g8';
    blink.speed = state.blinkSpeed || 1500;
    window.__HM_STATE = state;
    return state;
  }

  function save() {
    var ok = true;
    try {
      ok = storeSet(PROFILE_KEY, JSON.stringify(storageEnvelope()));
    } catch (e) {
      ok = false;
      try { storeSet(BROKEN_KEY, String((e && e.message) || e)); } catch (e2) { /* 무시 */ }
    }
    window.__HM_STATE = state;
    if (!ok && !storageWarned && typeof document !== 'undefined') {
      storageWarned = true;
      if (typeof toast === 'function' && state && state.onboarded) toast('저장 공간이 부족해 이번 진행은 잠시만 기억할게요 🫧');
    }
    return ok;
  }

  /* --- 프로필: 추가 · 전환 · 삭제 --- */
  function profileAdd(name, partnerId) {
    if (profiles.list.length >= MAX_PROFILES) return { ok: false, msg: '트레이너는 ' + MAX_PROFILES + '명까지 만들 수 있어요.' };
    save();
    var fresh = defaultState();
    if (name) fresh.name = String(name).slice(0, 10);
    if (partnerId) {
      fresh.partners = {};
      fresh.partners[partnerId] = { affinity: 20, feeds: 0, pats: 0, wins: 0 };
      fresh.activePartner = partnerId;
    }
    var p = { id: newProfileId(), state: fresh };
    profiles.list.push(p);
    profiles.activeId = p.id;
    state = fresh;
    blink.speed = state.blinkSpeed;
    blinkReset();
    quiz = null;
    ui.tab = 'trainer';
    save();
    return { ok: true, id: p.id };
  }
  function profileSwitch(id) {
    if (!id || id === profiles.activeId || profileIndex(id) < 0) return { ok: false, msg: '그 트레이너를 찾지 못했어요.' };
    save();
    profiles.activeId = id;
    state = activeProfile().state;
    try { state = normalize(state); activeProfile().state = state; } catch (e) { /* 깨져도 진행 */ }
    blink.speed = state.blinkSpeed || 1500;
    blinkReset();
    quiz = null;
    ui.studyGrade = isUnlocked(state.gradeKey) ? state.gradeKey : 'g8';
    if (typeof document !== 'undefined') { closeNeukimSilent(); closeSheetSilent(); }
    save();
    return { ok: true, name: state.name };
  }
  function profileDelete(id) {
    var i = profileIndex(id);
    if (i < 0) return { ok: false, msg: '이미 없는 트레이너예요.' };
    if (profiles.list.length <= 1) return { ok: false, msg: '트레이너가 최소 한 명은 있어야 해요.' };
    var wasActive = profiles.activeId === id;
    var name = profileSummary(profiles.list[i]).name;
    profiles.list.splice(i, 1);
    if (wasActive) {
      profiles.activeId = profiles.list[0].id;
      state = profiles.list[0].state;
      blink.speed = state.blinkSpeed || 1500;
      blinkReset();
      quiz = null;
    }
    save();
    return { ok: true, name: name };
  }
  function closeNeukimSilent() {
    try {
      neukim.open = false;
      blink.playing = false;
      blinkTimerStop();
      var el = document.getElementById('neukim');
      if (el) { el.classList.remove('open'); el.innerHTML = ''; }
      document.body.classList.remove('nk-lock');
    } catch (e) { /* 무시 */ }
  }
  function closeSheetSilent() {
    try {
      var el = document.getElementById('sheet');
      if (el) { el.classList.remove('open'); el.innerHTML = ''; }
    } catch (e) { /* 무시 */ }
  }

  /* ---------------- 급수 · 도감 ---------------- */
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
    if (state.testMode) return true;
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
  function step1Count(key) { return learnedIn(key); }
  function step1Done(key) { return learnedIn(key) >= STUDY_NEED; }
  function examReady(key) {
    if (!isUnlocked(key)) return false;
    return !!state.testMode || step1Done(key);
  }
  function ownedCount() {
    var n = 0;
    for (var k in state.owned) if (state.owned[k]) n += 1;
    return n;
  }
  function wrongCount() {
    var n = 0;
    for (var k in state.wrongBook) if (state.wrongBook[k] > 0) n += 1;
    return n;
  }

  /* ---------------- 파트너 몬스터 키우기 ---------------- */
  function partnerRecord(id) { return state.partners && state.partners[id] ? state.partners[id] : null; }
  function partnerAffinity(id) {
    var p = partnerRecord(id);
    return p ? Math.max(0, Math.min(PARTNER_MAX, p.affinity || 0)) : 0;
  }
  function partnerStage(aff) {
    var v = typeof aff === 'number' ? aff : 0;
    if (v >= EVO3_AT) return 3;
    if (v >= EVO2_AT) return 2;
    return 1;
  }
  function partnerStageLabel(aff) {
    var s = partnerStage(aff);
    for (var i = 0; i < PARTNER_STAGES.length; i++) if (PARTNER_STAGES[i].stage === s) return PARTNER_STAGES[i].label;
    return PARTNER_STAGES[0].label;
  }
  function partnerName(id) {
    var aff = partnerAffinity(id);
    return window.monsterStageName(id, partnerStage(aff));
  }
  function partnerNextGoal(aff) {
    var v = typeof aff === 'number' ? aff : 0;
    if (v < EVO2_AT) return { stage: 2, label: '성장', need: EVO2_AT - v, at: EVO2_AT };
    if (v < EVO3_AT) return { stage: 3, label: '진화', need: EVO3_AT - v, at: EVO3_AT };
    return null;
  }
  function ownedPartners() {
    var out = [];
    var list = window.MONSTERS || [];
    for (var i = 0; i < list.length; i++) if (state.partners[list[i].id]) out.push(list[i].id);
    return out;
  }
  function activePartnerId() {
    if (state.activePartner && state.partners[state.activePartner]) return state.activePartner;
    var list = ownedPartners();
    return list.length ? list[0] : (window.MONSTERS ? window.MONSTERS[0].id : 'pyto');
  }
  function partnerFeed(id) {
    var info = window.monsterById(id);
    if (!info) return { ok: false, msg: '없는 파트너예요.' };
    var rec = partnerRecord(id);
    if (!rec) return { ok: false, msg: info.name + '을(를) 먼저 상점에서 맞이해 주세요.' };
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙' };
    if (state.coins < SNACK_COST) return { ok: false, msg: '동전이 ' + (SNACK_COST - state.coins) + '개 부족해요.' };
    state.coins -= SNACK_COST;
    var before = partnerStage(rec.affinity || 0);
    rec.affinity = Math.min(PARTNER_MAX, (rec.affinity || 0) + SNACK_GAIN);
    rec.feeds = (rec.feeds || 0) + 1;
    state.stats.feeds = (state.stats.feeds || 0) + 1;
    state.stats.hearts = (state.stats.hearts || 0) + 1;
    state.daily.fed = (state.daily.fed || 0) + 1;
    var after = partnerStage(rec.affinity);
    if (after > before) state.stats.evolutions = (state.stats.evolutions || 0) + 1;
    save();
    return {
      ok: true, affinity: rec.affinity, levelUp: after > before,
      msg: info.name + ' 간식 냠냠! 친밀도 +' + SNACK_GAIN + (after > before ? ' · ' + partnerName(id) + '으로 진화!' : '')
    };
  }
  function partnerPat(id) {
    var info = window.monsterById(id);
    if (!info) return { ok: false, msg: '없는 파트너예요.' };
    var rec = partnerRecord(id);
    if (!rec) return { ok: false, msg: info.name + '을(를) 먼저 상점에서 맞이해 주세요.' };
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙' };
    var before = partnerStage(rec.affinity || 0);
    rec.affinity = Math.min(PARTNER_MAX, (rec.affinity || 0) + PAT_GAIN);
    rec.pats = (rec.pats || 0) + 1;
    state.stats.pats = (state.stats.pats || 0) + 1;
    state.stats.hearts = (state.stats.hearts || 0) + 1;
    var after = partnerStage(rec.affinity);
    if (after > before) state.stats.evolutions = (state.stats.evolutions || 0) + 1;
    save();
    return {
      ok: true, affinity: rec.affinity, levelUp: after > before,
      msg: info.name + ' 쓰다듬쓰다듬 🤍 친밀도 +' + PAT_GAIN + (after > before ? ' · ' + partnerName(id) + '으로 진화!' : '')
    };
  }
  function partnerSetActive(id) {
    if (!partnerRecord(id)) return { ok: false, msg: '먼저 상점에서 파트너를 맞이해 주세요.' };
    state.activePartner = id;
    save();
    return { ok: true, msg: window.monsterStageName(id, partnerStage(partnerAffinity(id))) + '이(가) 앞에 나왔어요!' };
  }

  /* ---------------- 트레이너 캠프 ---------------- */
  function rank() { return Math.max(1, Math.min(6, state.rank || 1)); }
  function rankTitle() { return window.rankInfo(rank()).name; }
  function nextRankItem() {
    if (rank() >= 6) return null;
    return window.shopItem('rank_' + (rank() + 1));
  }
  function placedDecor() {
    var out = [];
    var list = window.CAMP_DECOR || [];
    for (var i = 0; i < list.length; i++) if (state.placed[list[i].id]) out.push(list[i].id);
    return out;
  }
  function ownedDecor() {
    var out = [];
    var list = window.CAMP_DECOR || [];
    for (var i = 0; i < list.length; i++) if (state.owned[list[i].id]) out.push(list[i].id);
    return out;
  }
  function activeTheme() { return window.themeById(state.theme); }
  function themeOwned(id) { return id === 'theme_meadow' || !!state.owned[id]; }
  function setTheme(id) {
    if (!themeOwned(id)) return { ok: false, msg: '먼저 상점에서 이 테마를 사야 해요.' };
    state.theme = id;
    save();
    return { ok: true, msg: window.themeById(id).name + '으로 바꿨어요!' };
  }
  function toggleDecor(id) {
    var it = window.decorById(id);
    if (!it) return { ok: false, msg: '없는 캠프 장식이에요.' };
    if (!state.owned[id]) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (state.placed[id]) {
      delete state.placed[id];
      save();
      return { ok: true, msg: it.name + '을(를) 캠프에서 잠시 뺐어요.' };
    }
    state.placed[id] = 1;
    save();
    return { ok: true, msg: it.name + '을(를) 캠프에 놓았어요!' };
  }
  function sceneHTML() {
    return window.campSceneSVG({
      theme: state.theme,
      partners: ownedPartners().slice(0, 3),
      stages: (function () {
        var o = {};
        ownedPartners().forEach(function (id) { o[id] = partnerStage(partnerAffinity(id)); });
        return o;
      })(),
      decor: placedDecor()
    });
  }

  /* ---------------- 하루 30분 사용 제한 ---------------- */
  function usageUsed() { return state && state.dailyUsedSec ? state.dailyUsedSec : 0; }
  function usageRemaining() { return Math.max(0, DAILY_LIMIT_SEC - usageUsed()); }
  function usageLocked() { return usageUsed() >= DAILY_LIMIT_SEC; }
  function usageClock(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60);
  }
  function usageBadgeHTML() {
    var left = usageRemaining();
    return '<span class="timer-pill' + (left <= 300 ? ' warn' : '') + '" id="usagePill" title="오늘 남은 시간">⏱️ <b>' + usageClock(left) + '</b></span>';
  }
  function usageRefresh() {
    if (typeof document === 'undefined') return;
    var pill = document.getElementById('usagePill');
    var b = pill && pill.querySelector ? pill.querySelector('b') : null;
    if (b) {
      b.textContent = usageClock(usageRemaining());
      if (usageRemaining() <= 300) pill.classList.add('warn'); else pill.classList.remove('warn');
      return;
    }
    var hud = document.getElementById('hud-slot');
    if (hud) hud.innerHTML = hudHTML();
  }
  function usageTick() {
    if (!state || !state.onboarded) return null;
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return null;
    if (state.dailyUsedDate !== todayKey()) {
      state.dailyUsedSec = 0;
      state.dailyUsedDate = todayKey();
      save();
      usageRefresh();
    }
    if (usageLocked()) { usageStop(); return null; }
    state.dailyUsedSec = usageUsed() + 1;
    if (state.dailyUsedSec % 5 === 0) save();
    if (usageLocked()) { save(); onUsageLimit(); }
    else usageRefresh();
    return state.dailyUsedSec;
  }
  function usageTickBy(n) {
    var left = n || 1;
    var last = null;
    while (left > 0) {
      var v = usageTick();
      if (v === null) break;
      last = v;
      left -= 1;
    }
    return last;
  }
  function usageStart() {
    usageStop();
    if (typeof setInterval !== 'function') return null;
    usage.timer = setInterval(usageTick, 1000);
    return usage.timer;
  }
  function usageStop() {
    if (usage.timer !== null && typeof clearInterval === 'function') clearInterval(usage.timer);
    usage.timer = null;
  }
  function limitModalHTML() {
    return '<div class="limit-card">' +
      '<div class="limit-ico">🌙</div>' +
      '<h2>오늘의 30분 배틀을 모두 마쳤어요!</h2>' +
      '<p>파트너와 눈을 쉬게 해 주고 내일 다시 만나요 🫧</p>' +
      '<div class="limit-bar"><i style="width:100%"></i></div>' +
      '<p class="limit-sub">오늘 쓴 시간 <b>30:00</b> / 30:00 · 자정에 30분이 다시 채워져요</p>' +
      '<button class="btn btn-gold btn-big" data-act="limit-close">🫧 알겠어요</button>' +
      '</div>';
  }
  function openLimitModal() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('limit');
    if (!el) return;
    el.innerHTML = limitModalHTML();
    el.classList.add('open');
  }
  function closeLimitModal() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('limit');
    if (el) { el.classList.remove('open'); el.innerHTML = ''; }
  }
  function onUsageLimit() {
    usageStop();
    if (blink.playing) { blink.playing = false; blinkTimerStop(); }
    quiz = null;
    gym = null;
    closeLimitModal();
    render();
    openLimitModal();
  }
  function resetAll() {
    var used = usageUsed();
    var day = state && state.dailyUsedDate ? state.dailyUsedDate : todayKey();
    var fresh = defaultState();
    fresh.onboarded = false;
    fresh.dailyUsedSec = day === todayKey() ? used : 0;
    fresh.dailyUsedDate = todayKey();
    state = fresh;
    var p = activeProfile();
    p.state = state;
    quiz = null;
    gym = null;
    save();
    return state;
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
      hanja: item.c || item.w, explain: explainFor(item, type),
      c: item.c || null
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
        var guard = 0;
        while (vocabUsed[item.c] && guard < 4) { item = bag[(i + ++guard) % bag.length]; }
        vocabUsed[item.c] = 1;
      }
      out.push(makeQuestion(gradeKey, item, type, rnd));
    }
    return out;
  }

  // 오답 복습 — 틀린 글자부터 다시 물어봐요
  function makeReviewQuiz(n, seed) {
    var rnd = mulberry32(seed || (Date.now() % 2147483647));
    var pool = [];
    for (var key in state.wrongBook) {
      if (!(state.wrongBook[key] > 0)) continue;
      var parts = key.split(':');
      var g = gradeOf(parts[0]);
      if (!g) continue;
      for (var i = 0; i < g.hanja.length; i++) if (g.hanja[i].c === parts[1]) pool.push({ g: g.key, h: g.hanja[i] });
    }
    if (!pool.length) return [];
    pool = shuffle(pool, rnd);
    var out = [];
    var types = ['hun', 'hanja', 'sound', 'hun', 'stroke'];
    var total = Math.min(n || QUIZ_LEN, pool.length);
    for (var k = 0; k < total; k++) {
      out.push(makeQuestion(pool[k].g, pool[k].h, types[k % types.length], rnd));
    }
    return out;
  }

  /* ---------------- 미션 ---------------- */
  var DAILY_MISSIONS = [
    { id: 'd_quiz1', name: '첫 포획 배틀', desc: '오늘 포획 배틀 1번 하기', reward: 30, metric: 'dailyQuiz', target: 1 },
    { id: 'd_combo5', name: '연속 5정답', desc: '한 판에서 5문제 연속 정답', reward: 50, metric: 'dailyCombo', target: 5 },
    { id: 'd_learn10', name: '도감 10자', desc: '오늘 한자 10자를 새로 등록', reward: 40, metric: 'dailyLearn', target: 10 },
    { id: 'd_correct15', name: '정답 15개', desc: '오늘 정답 15개 맞히기', reward: 80, metric: 'dailyCorrect', target: 15 },
    { id: 'd_feed3', name: '간식 3번', desc: '오늘 파트너에게 간식 3번 주기', reward: 30, metric: 'dailyFed', target: 3 },
    { id: 'd_buy1', name: '캠프에 새 살림', desc: '오늘 상점에서 1개 구매', reward: 20, metric: 'dailyBuys', target: 1 }
  ];

  var ACH_MISSIONS = [
    { id: 'a_capture1', name: '첫 포획', desc: '포획 배틀에서 처음 이기기', reward: 100, metric: 'captures', target: 1 },
    { id: 'a_learn50', name: '한자 수집가', desc: '한자 50자 학습', reward: 150, metric: 'learnedTotal', target: 50 },
    { id: 'a_own10', name: '꾸미기 달인', desc: '상점 아이템 10개 보유', reward: 200, metric: 'owned', target: 10 },
    { id: 'a_correct100', name: '백발백중', desc: '누적 정답 100개', reward: 250, metric: 'correct', target: 100 },
    { id: 'a_partner3', name: '우리 캠프 친구들', desc: '파트너 3마리 맞이하기', reward: 180, metric: 'partners', target: 3 },
    { id: 'a_rank3', name: '성장 트레이너', desc: '트레이너 Lv.3 달성', reward: 200, metric: 'rank', target: 3 },
    { id: 'a_badges', name: '여섯 배지', desc: '체육관 배지 6개 모두 모으기', reward: 300, metric: 'badges', target: 6 }
  ];

  function metricValue(metric) {
    switch (metric) {
      case 'dailyQuiz': return state.daily.quiz;
      case 'dailyCombo': return state.daily.comboBest;
      case 'dailyLearn': return state.daily.learn;
      case 'dailyCorrect': return state.daily.correct;
      case 'dailyFed': return state.daily.fed || 0;
      case 'dailyBuys': return state.daily.buys;
      case 'captures': return state.stats.captures || 0;
      case 'learnedTotal': return state.stats.learnedTotal;
      case 'owned': return ownedCount();
      case 'correct': return state.stats.correct;
      case 'partners': return ownedPartners().length;
      case 'rank': return rank();
      case 'badges': return state.gymStage || 0;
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
    if (!m) return { ok: false, msg: '없는 미션이에요.' };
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

