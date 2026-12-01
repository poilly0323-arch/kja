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
  function josa(word, withBatchim, withoutBatchim) {
    var s = String(word);
    if (!s.length) return s + withoutBatchim;
    var code = s.charCodeAt(s.length - 1);
    var hasBatchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
    return s + (hasBatchim ? withBatchim : withoutBatchim);
  }

  /* ---------------- 상태 ---------------- */
  function defaultState() {
    return {
      v: 1,
      onboarded: false,
      name: '트레이너',
      activePartner: 'pyto',
      partners: { pyto: { affinity: 20, feeds: 0, pats: 0, wins: 0 } },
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
      c: item.c || null, grade: gradeKey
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
      { k: 'hanja', inner: '<span class="bs-hanja">' + h.c + '</span><b class="bs-hun">' + esc(h.h) + '</b>' },
      { k: 'brush', inner: brushBoxHTML(h, { animate: act === 'brush', bare: true, cls: 'brush-mini' }) }
    ].map(function (t) {
      return '<div class="bs-cell' + (t.k === act ? ' on' : '') + '" data-phase="' + t.k + '">' +
        t.inner + '<span class="bs-label">' + PHASE_ICON[t.k] + ' ' + PHASE_LABEL[t.k] + '</span></div>';
    }).join('');
    return '<div class="blink-stage' + (blink.playing ? ' playing' : '') + '" data-phase="' + act + '" style="--bspeed:' + blink.speed + 'ms">' + cells + '</div>';
  }

  function blinkPhaseDotsHTML() {
    return PHASES.map(function (p, i) {
      return '<span class="bphase' + (i === blink.phase ? ' on' : '') + '">' + PHASE_ICON[p] + ' ' + PHASE_LABEL[p] + '</span>';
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
      '<h2>✨ 상형·깜빡이 공부</h2></div>' +
      '<div class="studied"><b>' + (blink.idx + 1) + '</b> / ' + n + '<br><span class="muted small">외움 ' + learned + '</span></div></div>' +
      '<p class="muted">그림 → 한자 → 붓 획순으로 이어지는 리듬에 맞춰 깜빡이며 외워요.</p>' +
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
      '<button class="btn btn-learn btn-big" data-act="blink-learn">' + (state.learned[g.key + ':' + h.c] ? '✓ 외운 글자 · 다음' : '⭕ 외웠어요!') + '</button>' +
      '</div>';
  }

  function blinkTimerStop() {
    if (blink.timer && typeof clearInterval === 'function') clearInterval(blink.timer);
    blink.timer = null;
  }
  function blinkPhaseDelay(phase) {
    var ph = PHASES[typeof phase === 'number' ? phase : blink.phase];
    var base = blink.speed || 1500;
    if (ph !== 'brush') return base;
    var plan = brushPlan(blinkItem().c);
    var need = plan ? plan.total + BRUSH_END + 300 : base;
    return Math.max(base, need);
  }
  function blinkTimerStart() {
    blinkTimerStop();
    if (typeof setInterval !== 'function') return;
    blink.timer = setInterval(function () { blinkStep(); }, blinkPhaseDelay(blink.phase));
  }
  function blinkStep() {
    if (!blink.playing) return null;
    blink.phase = (blink.phase + 1) % PHASES.length;
    var stage = typeof document !== 'undefined' ? document.getElementById('blinkStage') : null;
    if (stage) stage.innerHTML = blinkStageHTML();
    var ph = typeof document !== 'undefined' ? document.querySelector('.blink-phases') : null;
    if (ph) ph.innerHTML = blinkPhaseDotsHTML();
    if (typeof neukimRefresh === 'function') neukimRefresh();
    blinkTimerStart();
    return blink.phase;
  }
  function blinkToggle() {
    if (!blink.playing && usageLocked()) { openLimitModal(); return false; }
    blink.playing = !blink.playing;
    if (blink.playing) blinkTimerStart(); else blinkTimerStop();
    neukimRefresh();
    return blink.playing;
  }
  function blinkGo(delta) {
    var n = blinkList().length;
    blink.idx = (blink.idx + delta + n) % n;
    blink.phase = 0;
    return blink.idx;
  }
  function blinkLearnAndNext() {
    var r = blinkLearn();
    var n = blinkList().length;
    if (blink.idx < n - 1) blink.idx += 1;
    blink.phase = 0;
    return r;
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

  /* ---------------- 🖌️ 붓 획순 애니메이션 ---------------- */
  var BRUSH_FLIP = 'scale(1,-1) translate(0,-900)';
  var BRUSH_GAP = 90;
  var BRUSH_END = 900;
  var BRUSH_CAP = 6000;
  var brushSeq = 0;
  var brushClock = { timer: null, node: null, box: null };

  function strokeData(c) {
    var S = typeof window !== 'undefined' ? window.HANJA_STROKES : null;
    if (!S && typeof globalThis !== 'undefined' && globalThis.HANJA_STROKES) S = globalThis.HANJA_STROKES;
    return S && S[c] ? S[c] : null;
  }
  function brushStrokes(c) {
    var d = strokeData(c);
    return d && d.p && d.p.length ? d.p : null;
  }
  function polyLen(d) {
    var n = String(d || '').match(/-?\d+\.?\d*/g);
    if (!n || n.length < 4) return 0;
    var len = 0;
    for (var i = 2; i + 1 < n.length; i += 2) {
      var dx = +n[i] - +n[i - 2];
      var dy = +n[i + 1] - +n[i - 1];
      len += Math.sqrt(dx * dx + dy * dy);
    }
    return len;
  }
  function brushPlan(c) {
    var p = brushStrokes(c);
    if (!p) return null;
    var steps = [];
    var t = 0;
    for (var i = 0; i < p.length; i++) {
      var len = polyLen(p[i][1]);
      if (len < 140) len = 140;
      var dur = Math.round(Math.max(200, Math.min(620, len * 0.9)));
      steps.push({ i: i, start: t, dur: dur, len: Math.round(len * 1.06) });
      t += dur + BRUSH_GAP;
    }
    if (t > BRUSH_CAP) {
      var k = BRUSH_CAP / t;
      for (var j = 0; j < steps.length; j++) {
        steps[j].start = Math.round(steps[j].start * k);
        steps[j].dur = Math.max(130, Math.round(steps[j].dur * k));
      }
      t = BRUSH_CAP;
    }
    return { n: p.length, steps: steps, total: t };
  }
  function brushTotalMs(c) {
    var plan = brushPlan(c);
    return plan ? plan.total : 0;
  }
  function brushCountText(cur, total) {
    return '<span class="brush-count"><b>' + cur + '</b> / ' + total + '획</span>';
  }
  function brushBarHTML(plan, animate, st) {
    var stn = Number(st);
    var note = stn && stn !== plan.n ? '<span class="brush-note" title="급수 획수는 艸·辶·廴·骨을 더 세는 기준이에요">급수 ' + stn + '획</span>' : '';
    return '<div class="brush-bar">' + brushCountText(animate ? 0 : plan.n, plan.n) + note +
      '<span class="brush-done">✓ 완성!</span>' +
      '<button class="brush-again" data-act="brush-replay">🖌️ 획순 다시 보기</button></div>';
  }
  function brushBoxHTML(h, opts) {
    opts = opts || {};
    var c = h && h.c ? h.c : String(h || '');
    var plan = brushPlan(c);
    var cls = 'brush-box' + (opts.cls ? ' ' + opts.cls : '') + (opts.animate ? ' playing' : '');
    if (!plan) {
      return '<div class="' + cls + '" data-brush="' + esc(c) + '">' +
        '<div class="brush-missing">🖌️ ' + esc(c) + ' — 획순 자료를 찾지 못했어요</div></div>';
    }
    return '<div class="' + cls + '" data-brush="' + esc(c) + '" data-total="' + plan.n + '"' +
      (opts.bare ? ' data-bare="1"' : '') + (h && h.st ? ' data-st="' + h.st + '"' : '') + '>' +
      brushInnerHTML(c, plan, !!opts.animate) +
      (opts.bare ? '' : brushBarHTML(plan, !!opts.animate, h && h.st)) +
      '</div>';
  }
  function brushInnerHTML(c, plan, animate) {
    var p = brushStrokes(c);
    var uid = 'nb' + (++brushSeq);
    var defs = '';
    var body = '';
    for (var i = 0; i < plan.n; i++) {
      var outline = p[i][0] || '';
      var med = p[i][1] || '';
      var st = plan.steps[i];
      var anim = animate
        ? ' stroke-dasharray="' + st.len + '" stroke-dashoffset="' + st.len + '" class="brush-anim"' +
          ' style="--dash:' + st.len + ';animation-duration:' + st.dur + 'ms;animation-delay:' + st.start + 'ms"'
        : '';
      if (outline) {
        if (!animate) {
          body += '<path class="brush-ink" d="' + outline + '"/>';
        } else {
          var mid = uid + 's' + i;
          defs += '<mask id="' + mid + '" maskUnits="userSpaceOnUse" x="-160" y="-280" width="1344" height="1560">' +
            '<path d="' + med + '" fill="none" stroke="#fff" stroke-width="168" stroke-linecap="round"' +
            ' stroke-linejoin="round"' + anim + '/></mask>';
          body += '<path class="brush-ink" d="' + outline + '" mask="url(#' + mid + ')"/>';
        }
      } else {
        body += '<path class="brush-ink-line" d="' + med + '" fill="none" stroke-width="106"' +
          ' stroke-linecap="round" stroke-linejoin="round"' + anim + '/>';
      }
    }
    return '<svg class="brush-svg" viewBox="0 0 1024 1024" role="img" aria-label="' + esc(c) + ' 붓 획순">' +
      (defs ? '<defs>' + defs + '</defs>' : '') +
      '<rect class="brush-paper" x="14" y="14" width="996" height="996" rx="26"/>' +
      '<path class="brush-grid" d="M14 512H1010M512 14V1010M14 14L1010 1010M1010 14L14 1010M14 14H1010V1010H14Z"' +
      ' fill="none"/>' +
      '<g transform="' + BRUSH_FLIP + '">' + body + '</g>' +
      '</svg>';
  }
  function brushReplay(box) {
    if (!box || typeof document === 'undefined') return null;
    if (!box.getAttribute || !box.setAttribute) return null;
    var c = box.getAttribute('data-brush');
    var plan = brushPlan(c);
    if (!plan) return null;
    var bare = box.getAttribute('data-bare') === '1';
    box.innerHTML = brushInnerHTML(c, plan, true) + (bare ? '' : brushBarHTML(plan, true, box.getAttribute('data-st')));
    if (box.classList && box.classList.add) { box.classList.add('playing'); box.classList.remove('done'); }
    brushClockStart(box, plan);
    return c;
  }
  function brushClockStop() {
    if (brushClock.timer && typeof clearInterval === 'function') clearInterval(brushClock.timer);
    brushClock.timer = null;
  }
  function brushClockStart(box, plan) {
    brushClockStop();
    plan = plan || (box && box.getAttribute ? brushPlan(box.getAttribute('data-brush')) : null);
    if (!plan || typeof setInterval !== 'function' || typeof document === 'undefined') return null;
    var node = box && box.querySelector ? box.querySelector('.brush-count b') : null;
    var t0 = typeof Date !== 'undefined' ? Date.now() : 0;
    brushClock.box = box;
    brushClock.node = node;
    brushClock.timer = setInterval(function () {
      var t = (typeof Date !== 'undefined' ? Date.now() : 0) - t0;
      var cur = 0;
      for (var i = 0; i < plan.steps.length; i++) if (t >= plan.steps[i].start) cur = i + 1;
      if (cur > plan.n) cur = plan.n;
      if (brushClock.node) brushClock.node.textContent = String(cur);
      if (t >= plan.total + 200) {
        if (brushClock.box && brushClock.box.classList) brushClock.box.classList.add('done');
        var wrapEl = brushClock.box && brushClock.box.closest ? brushClock.box.closest('.sheet-brush-wrap') : null;
        var okBtn = wrapEl && wrapEl.querySelector ? wrapEl.querySelector('.sheet-ok') : null;
        if (okBtn && okBtn.classList) okBtn.classList.add('ready');
        brushClockStop();
      }
    }, 90);
    return plan;
  }
  function brushAutoPlay(root) {
    if (!root || !root.querySelector) return null;
    var box = root.querySelector('.brush-box');
    if (!box) return null;
    return brushReplay(box);
  }

  /* ---------------- 전체화면 뇌새김 암기 ---------------- */
  function neukimHTML() {
    var g = blinkGrade();
    var h = blinkItem();
    var n = blinkList().length;
    var act = PHASES[blink.phase];
    var learned = !!state.learned[g.key + ':' + h.c];
    var speeds = BLINK_SPEEDS.map(function (sp) {
      return '<button class="nk-speed' + (blink.speed === sp.ms ? ' on' : '') + '" data-act="nk-speed" data-ms="' + sp.ms + '">' + sp.label + '</button>';
    }).join('');
    return '<div class="nk-card">' +
      '<div class="nk-head">' +
      '<span class="nk-grade" style="--g:' + g.color + '">' + g.label + ' · 뇌새김</span>' +
      '<span class="nk-count">' + (blink.idx + 1) + ' / ' + n + '</span>' +
      '<button class="nk-x" data-act="nk-close" aria-label="닫기">✕ 닫기</button>' +
      '</div>' +
      '<div class="nk-prog"><i style="width:' + Math.round((blink.idx + 1) / n * 100) + '%"></i></div>' +
      '<div class="nk-stage" data-phase="' + act + '">' +
      '<div class="nk-block nk-pic' + (act === 'pic' ? ' on' : '') + '">' + h.pic + '</div>' +
      '<div class="nk-block nk-hanja-wrap' + (act === 'hanja' ? ' on' : '') + '">' +
      '<span class="nk-hanja">' + h.c + '</span>' +
      '<span class="nk-hun-line"><b class="nk-hun">' + esc(h.h) + '</b><span class="nk-st">' + h.st + '획</span></span></div>' +
      '<div class="nk-block nk-brush-wrap">' + brushBoxHTML(h, { cls: 'nk-brush' }) + '</div>' +
      '<p class="nk-origin">📜 ' + esc(h.origin || '') + '</p>' +
      '<div class="nk-words">' + h.w.map(function (w) {
        return '<span><b>' + w[0] + '</b><i>' + w[1] + '</i></span>';
      }).join('') + '</div>' +
      '</div>' +
      '<div class="nk-phases">' + PHASES.map(function (ph, i) {
        return '<button class="nk-phase' + (i === blink.phase ? ' on' : '') + '" data-act="nk-phase" data-i="' + i + '" data-ph="' + ph + '">' +
          '<i>' + PHASE_ICON[ph] + '</i>' + PHASE_LABEL[ph] + '</button>';
      }).join('<span class="nk-sep">→</span>') + '</div>' +
      '<div class="nk-hint">' + PHASE_HINT[act] + '</div>' +
      '<div class="nk-ctrl">' +
      '<button class="nk-nav" data-act="nk-prev" aria-label="이전 글자">◀</button>' +
      '<button class="nk-play" data-act="nk-play">' + (blink.playing ? '⏸ 일시정지' : '▶ 자동 재생') + '</button>' +
      '<button class="nk-nav" data-act="nk-next" aria-label="다음 글자">▶</button>' +
      '</div>' +
      '<div class="nk-foot">' +
      '<div class="nk-speeds">' + speeds + '</div>' +
      '<button class="nk-learn' + (learned ? ' done' : '') + '" data-act="nk-learn">' + (learned ? '✓ 외운 글자' : '⭕ 외웠어요!') + '</button>' +
      '</div>' +
      '</div>';
  }
  var nkLastAct = '';
  function neukimBuild() {
    if (typeof document === 'undefined') return null;
    var el = document.getElementById('neukim');
    if (!el) return null;
    el.innerHTML = neukimHTML();
    el.setAttribute('data-nk', blinkItem().c);
    nkLastAct = '';
    if (PHASES[blink.phase] === 'brush') {
      var wrap = el.querySelector ? el.querySelector('.nk-brush-wrap') : null;
      if (wrap) brushAutoPlay(wrap);
      nkLastAct = 'brush';
    }
    return el;
  }
  function neukimRefresh() {
    if (typeof document === 'undefined' || !neukim.open) return;
    var el = document.getElementById('neukim');
    if (!el) return;
    if (el.getAttribute('data-nk') !== blinkItem().c) { neukimBuild(); nkLastAct = ''; return; }
    var act = PHASES[blink.phase];
    var map = { pic: 'nk-pic', hanja: 'nk-hanja-wrap' };
    for (var k in map) {
      var node = el.querySelector ? el.querySelector('.' + map[k]) : null;
      if (!node) continue;
      if (k === act) node.classList.add('on'); else node.classList.remove('on');
    }
    var stage = el.querySelector ? el.querySelector('.nk-stage') : null;
    if (stage && stage.setAttribute) stage.setAttribute('data-phase', act);
    var chips = el.querySelectorAll ? el.querySelectorAll('.nk-phase') : [];
    for (var i = 0; i < chips.length; i++) {
      if (i === blink.phase) chips[i].classList.add('on'); else chips[i].classList.remove('on');
    }
    var play = el.querySelector ? el.querySelector('.nk-play') : null;
    if (play) play.textContent = blink.playing ? '⏸ 일시정지' : '▶ 자동 재생';
    var hint = el.querySelector ? el.querySelector('.nk-hint') : null;
    if (hint) hint.textContent = PHASE_HINT[act] || '';
    if (act === 'brush' && nkLastAct !== 'brush') {
      var wrap2 = el.querySelector ? el.querySelector('.nk-brush-wrap') : null;
      if (wrap2) brushAutoPlay(wrap2);
    }
    nkLastAct = act;
  }
  function openNeukim(key) {
    if (key) ui.studyGrade = key;
    if (!isUnlocked(ui.studyGrade)) return null;
    if (usageLocked()) { openLimitModal(); return null; }
    neukim.open = true;
    blink.phase = 0;
    if (typeof document === 'undefined') return neukim;
    var el = document.getElementById('neukim');
    if (el) { el.classList.add('open'); }
    neukimBuild();
    document.body.classList.add('nk-lock');
    return neukim;
  }
  function closeNeukim() {
    neukim.open = false;
    blink.playing = false;
    blinkTimerStop();
    if (typeof document === 'undefined') return;
    var el = document.getElementById('neukim');
    if (el) { el.classList.remove('open'); el.innerHTML = ''; }
    document.body.classList.remove('nk-lock');
    render();
  }
  function neukimSwipe(dx) {
    if (!neukim.open) return null;
    if (Math.abs(dx) < 40) return null;
    blinkGo(dx < 0 ? 1 : -1);
    neukimRefresh();
    return blink.idx;
  }

  /* ---------------- 포획 배틀 ---------------- */
  function wildIdFor(key) {
    var i = gradeIndex(key);
    var list = window.MONSTERS || [];
    return list[i % list.length].id;
  }
  function wildName(key) {
    var id = wildIdFor(key);
    return window.monsterStageName(id, 2);
  }
  function startQuiz(gradeKey, opts) {
    var key = gradeKey || state.gradeKey;
    if (!isUnlocked(key)) return { ok: false, msg: '아직 잠긴 급수예요 🔒' };
    var review = !!(opts && opts.review);
    if (!review && !examReady(key)) return { ok: false, msg: 'STEP 1 — 한자 ' + STUDY_NEED + '자를 먼저 등록해 주세요.' };
    if (usageLocked()) { openLimitModal(); return { ok: false, msg: '오늘의 30분을 다 썼어요.' }; }
    var qs = review ? makeReviewQuiz(QUIZ_LEN) : makeQuiz(key, QUIZ_LEN);
    if (!qs.length) return { ok: false, msg: '복습할 오답이 아직 없어요!' };
    quiz = {
      grade: key, wildId: wildIdFor(key), questions: qs, idx: 0,
      wildHp: WILD_HP, answered: false, lastOk: false, combo: 0, bestCombo: 0,
      hearts: 3, ballFx: 0, shakes: 0, correct: 0, wrong: 0, finished: false,
      result: null, review: review, wildHanja: qs[0].c || '日'
    };
    state.daily.quiz = (state.daily.quiz || 0) + 1;
    state.stats.quizzes = (state.stats.quizzes || 0) + 1;
    save();
    return { ok: true, quiz: quiz };
  }
  function answerQuiz(index) {
    if (!quiz || quiz.answered || quiz.result) return null;
    var q = quiz.questions[quiz.idx];
    var ok = index === q.answer;
    quiz.answered = true;
    quiz.lastOk = ok;
    if (ok) {
      quiz.correct += 1;
      quiz.combo += 1;
      if (quiz.combo > quiz.bestCombo) quiz.bestCombo = quiz.combo;
      quiz.wildHp = Math.max(0, quiz.wildHp - HIT);
      quiz.ballFx += 1;
      quiz.shakes = quiz.combo >= 3 ? 3 : quiz.combo >= 2 ? 2 : 1;
      var qg = q.grade || quiz.grade;
      if (q.c) {
        quiz.wildHanja = q.c;
        delete state.wrongBook[qg + ':' + q.c];
      } else {
        var hc = String(q.hanja || '');
        if (hc) delete state.wrongBook[qg + ':' + hc];
      }
      state.coins += COIN_PER_CORRECT;
      state.stats.correct = (state.stats.correct || 0) + 1;
      state.daily.correct = (state.daily.correct || 0) + 1;
      if (quiz.bestCombo > (state.stats.bestCombo || 0)) state.stats.bestCombo = quiz.bestCombo;
      if (quiz.bestCombo > (state.daily.comboBest || 0)) state.daily.comboBest = quiz.bestCombo;
    } else {
      quiz.combo = 0;
      quiz.wrong += 1;
      quiz.hearts -= 1;
      var qwg = q.grade || quiz.grade;
      if (q.c) state.wrongBook[qwg + ':' + q.c] = (state.wrongBook[qwg + ':' + q.c] || 0) + 1;
      state.stats.wrong = (state.stats.wrong || 0) + 1;
    }
    if (quiz.ballFx > 0 && quiz.wildHp === 0) quiz.capturedReady = true;
    save();
    return { ok: ok, correct: ok, text: q.correctText, quiz: quiz };
  }
  function nextQuestion() {
    if (!quiz) return null;
    if (quiz.hearts <= 0) { finishQuiz(); return quiz.result; }
    if (quiz.idx >= quiz.questions.length - 1) { finishQuiz(); return quiz.result; }
    quiz.idx += 1;
    quiz.answered = false;
    quiz.lastOk = false;
    quiz.shakes = 0;
    var q = quiz.questions[quiz.idx];
    if (q && q.c) quiz.wildHanja = q.c;
    return quiz.idx;
  }
  function finishQuiz() {
    if (!quiz || quiz.result) return quiz ? quiz.result : null;
    quiz.finished = true;
    var victory = quiz.hearts > 0 && quiz.correct >= 7;
    if (victory) quiz.wildHp = 0;
    var gs = gradeState(quiz.grade);
    var firstClear = false;
    var coins = 0;
    if (victory && !quiz.review) {
      gs.clears = (gs.clears || 0) + 1;
      firstClear = gs.clears === 1;
      coins = COIN_CAPTURE;
      state.coins += coins;
      state.stats.captures = (state.stats.captures || 0) + 1;
      state.stats.exams = (state.stats.exams || 0) + 1;
      var pid = activePartnerId();
      if (partnerRecord(pid)) {
        partnerRecord(pid).wins = (partnerRecord(pid).wins || 0) + 1;
        partnerRecord(pid).affinity = Math.min(PARTNER_MAX, partnerAffinity(pid) + 5);
      }
    }
    if (quiz.correct > (gs.best || 0)) gs.best = quiz.correct;
    quiz.result = {
      victory: victory, correct: quiz.correct, total: quiz.questions.length,
      coins: coins, firstClear: firstClear, best: gs.best, review: quiz.review
    };
    save();
    return quiz.result;
  }
  function closeQuiz() { quiz = null; }
  function quitQuiz() {
    quiz = null;
    ui.tab = 'camp';
    return true;
  }

  /* ---------------- 체육관 배틀 (스페셜 대결) ---------------- */
  function gymDepth() { return state.gymStage || 0; }
  function gymUnlocked(stage) {
    if (state.testMode) return true;
    if (stage > GYM_MAX) return false;
    if (stage <= gymDepth()) return false; // 이미 이긴 체육관
    if (stage > gymDepth() + 1) return false;
    return clearedCount() >= stage;
  }
  function gymGrade(stage) {
    var g = window.gymByStage(stage);
    return g ? g.grade : 'g8';
  }
  function gymRewardFor(stage) { return GYM_REWARDS[stage - 1] || 0; }
  function gymCardHTML() {
    var depth = gymDepth();
    var total = GYM_MAX;
    var rows = '';
    for (var i = 1; i <= total; i++) {
      var g = window.gymByStage(i);
      var done = depth >= i;
      var open = gymUnlocked(i);
      var grade = gradeOf(g.grade);
      var btn;
      if (done) btn = '<span class="gym-pass">✅ PASS</span>';
      else if (open) btn = '<button class="btn btn-gold btn-small" data-act="gym-start" data-id="' + i + '">⚔️ 도전</button>';
      else btn = '<span class="gym-lock">🔒 ' + (i === depth + 1 ? grade.label + ' 포획 성공 후' : (i - 1) + '단계 PASS 후') + '</span>';
      rows += '<li class="gym-row' + (done ? ' done' : open ? ' open' : '') + '">' +
        '<span class="gym-no">' + i + '</span>' +
        '<span class="gym-face">' + window.trainerBustSVG({ stage: i, size: 44 }) + '</span>' +
        '<span class="gym-who"><b>' + g.name + '</b><i>' + g.title + ' · ' + g.badge + '</i></span>' +
        btn + '</li>';
    }
    return '<div class="panel gym-panel">' +
      '<div class="panel-head"><div><h2>🏟️ 체육관 배틀</h2>' +
      '<p class="muted small">급수 포획을 성공하면 다음 관장이 기다려요. 이기면 배지를 받아요.</p></div>' +
      '<span class="gym-count">배지 <b>' + depth + '</b>/' + total + '</span></div>' +
      '<ul class="gym-ladder">' + rows + '</ul>' +
      (depth >= total ? '<p class="gym-done-note">🏆 여섯 배지를 모두 모았어요! 당신은 마스터 트레이너!</p>' : '') +
      '</div>';
  }

  function gymTimerStop() {
    if (gym && gym.timer && typeof clearInterval === 'function') clearInterval(gym.timer);
    if (gym) gym.timer = null;
  }
  function gymTimerStart() {
    if (!gym) return null;
    gymTimerStop();
    if (typeof setInterval !== 'function') return null;
    gym.timer = setInterval(function () {
      if (!gym || gym.answered || gym.result) return;
      gym.timeLeft -= 1;
      gymPaintClock();
      if (gym.timeLeft <= 0) gymTimeout();
    }, 1000);
    return gym.timer;
  }
  function gymPaintClock() {
    if (typeof document === 'undefined') return;
    var el = document.getElementById('gymClock');
    if (el) el.textContent = '⏰ ' + Math.max(0, gym ? gym.timeLeft : 0) + '초';
  }
  function gymStart(stage) {
    var n = parseInt(stage, 10);
    if (!(n >= 1 && n <= GYM_MAX)) return { ok: false, msg: '없는 체육관이에요.' };
    if (!gymUnlocked(n)) {
      if (gymDepth() >= n) return { ok: false, msg: '이미 이긴 체육관이에요! ✅' };
      return { ok: false, msg: gradeOf(gymGrade(n)).label + ' 포획을 먼저 성공해 주세요 🔒' };
    }
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요.' };
    var g = window.gymByStage(n);
    gym = {
      stage: n, gym: g, grade: g.grade, leader: g.name, leaderId: g.monsterId,
      myId: activePartnerId(), myHp: GYM_HP, foeHp: GYM_HP,
      questions: makeQuiz(g.grade, GYM_QS), idx: 0, answered: false, lastOk: false,
      correct: 0, wrong: 0, combo: 0, bestCombo: 0, timeLeft: GYM_TIME, timer: null,
      cheer: g.taunt, finished: false, result: null, celeb: false
    };
    state.stats.gymPlays = (state.stats.gymPlays || 0) + 1;
    save();
    gymTimerStart();
    return { ok: true, gym: gym };
  }
  function gymAnswer(idx) {
    if (!gym || gym.answered || gym.result) return null;
    var q = gym.questions[gym.idx];
    var ok = idx === q.answer;
    gym.answered = true;
    gym.lastOk = ok;
    gymTimerStop();
    var bonus = partnerAffinity(gym.myId) >= EVO2_AT ? GYM_PARTNER_BONUS : 0;
    if (ok) {
      gym.correct += 1;
      gym.combo += 1;
      if (gym.combo > gym.bestCombo) gym.bestCombo = gym.combo;
      gym.foeHp = Math.max(0, gym.foeHp - (GYM_HIT + bonus));
      gym.cheer = (bonus ? '🤝 ' + partnerName(gym.myId) + '의 도움! ' : '') + gym.gym.cheer;
      state.coins += COIN_PER_CORRECT;
      state.stats.correct = (state.stats.correct || 0) + 1;
      state.daily.correct = (state.daily.correct || 0) + 1;
      var gqk = q.grade || gym.grade;
      if (q.c) delete state.wrongBook[gqk + ':' + q.c];
    } else {
      gym.combo = 0;
      gym.wrong += 1;
      gym.myHp = Math.max(0, gym.myHp - GYM_PENALTY);
      gym.cheer = '아쉬워요! ' + (q.explain || '');
      state.stats.wrong = (state.stats.wrong || 0) + 1;
      var gqk2 = q.grade || gym.grade;
      if (q.c) state.wrongBook[gqk2 + ':' + q.c] = (state.wrongBook[gqk2 + ':' + q.c] || 0) + 1;
    }
    if (gym.foeHp <= 0 || gym.myHp <= 0) gym.finished = true;
    save();
    return { ok: ok, correct: ok };
  }
  function gymTimeout() {
    if (!gym || gym.answered || gym.result) return null;
    gym.answered = true;
    gym.lastOk = false;
    gym.wrong += 1;
    gym.combo = 0;
    gym.myHp = Math.max(0, gym.myHp - GYM_PENALTY);
    gym.cheer = '⏰ 시간 초과! ' + gym.gym.taunt;
    state.stats.wrong = (state.stats.wrong || 0) + 1;
    if (gym.myHp <= 0) gym.finished = true;
    gymTimerStop();
    save();
    if (typeof document !== 'undefined') {
      toast('⏰ 시간 초과! 다음 문제로 넘어가요.');
      render();
    }
    return { timeout: true };
  }
  function gymNext() {
    if (!gym) return null;
    if (gym.finished) return gymFinish();
    if (gym.idx >= gym.questions.length - 1) return gymFinish();
    gym.idx += 1;
    gym.answered = false;
    gym.lastOk = false;
    gym.timeLeft = GYM_TIME;
    gym.cheer = gym.gym.taunt;
    gymTimerStart();
    return gym.idx;
  }
  function gymFinish() {
    if (!gym || gym.result) return gym ? gym.result : null;
    gym.finished = true;
    gymTimerStop();
    var victory = gym.foeHp <= 0;
    var coins = 0;
    var firstWin = false;
    if (victory) {
      coins = gymRewardFor(gym.stage);
      state.coins += coins;
      firstWin = gym.stage === (state.gymStage || 0) + 1;
      if (gym.stage > (state.gymStage || 0)) state.gymStage = gym.stage;
      state.stats.gymWins = (state.stats.gymWins || 0) + 1;
      var pid = activePartnerId();
      if (partnerRecord(pid)) {
        partnerRecord(pid).wins = (partnerRecord(pid).wins || 0) + 1;
        partnerRecord(pid).affinity = Math.min(PARTNER_MAX, partnerAffinity(pid) + 10);
      }
      gym.celeb = true;
      if (typeof setTimeout === 'function' && !(typeof window !== 'undefined' && window.__KEEP_CELEB__)) {
        setTimeout(function () {
          if (gym && gym.result && gym.celeb) { gym.celeb = false; render(); }
        }, 3000);
      }
    }
    gym.result = {
      victory: victory, stage: gym.stage, leader: gym.gym.name, badge: gym.gym.badge,
      badgeColor: gym.gym.badgeColor, badgeShape: gym.gym.badgeShape,
      correct: gym.correct, wrong: gym.wrong, coins: coins, firstWin: firstWin
    };
    save();
    return gym.result;
  }
  function gymSkipCeleb() {
    if (!gym) return null;
    gym.celeb = false;
    render();
    return true;
  }
  function gymClose() {
    gymTimerStop();
    gym = null;
    ui.tab = 'camp';
    return true;
  }

  /* ---------------- 화면 ---------------- */
  function hudHTML() {
    var pid = activePartnerId();
    var badge = claimableCount();
    return '<header class="hud">' +
      '<button class="hud-me" data-act="tab" data-tab="trainer" aria-label="내 정보">' +
      '<span class="hud-ava">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 42 }) + '</span>' +
      '<span class="hud-id"><b>' + esc(state.name) + '</b><i>Lv.' + rank() + ' ' + rankTitle() + '</i></span>' +
      '</button>' +
      '<div class="hud-right">' +
      usageBadgeHTML() +
      (profiles.list.length > 1
        ? '<button class="prof-pill" data-act="tab" data-tab="trainer" aria-label="트레이너 전환">👥 <b>' + profiles.list.length + '</b></button>' : '') +
      '<span class="coin-pill" title="동전">🪙 <b>' + comma(state.coins) + '</b></span>' +
      (badge ? '<span class="badge-dot" title="받을 미션 ' + badge + '개">' + badge + '</span>' : '') +
      '</div></header>';
  }

  var TABS = [
    { key: 'camp', label: '캠프', ico: '⛺' },
    { key: 'study', label: '도감', ico: '📖' },
    { key: 'shop', label: '상점', ico: '🛍️' },
    { key: 'missions', label: '미션', ico: '🎯' },
    { key: 'trainer', label: '트레이너', ico: '🎒' }
  ];

  function tabbarHTML() {
    return '<nav class="tabbar">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t.key ? ' on' : '') + '" data-act="tab" data-tab="' + t.key + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function testToggleHTML() {
    var on = !!state.testMode;
    return '<button class="test-toggle' + (on ? ' on' : '') + '" data-act="toggle-test" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="tt-ico">🧪</span>' +
      '<span class="tt-text"><b>테스트 모드</b><i>' + (on ? '모든 급수·체육관이 열려 있어요' : '잠긴 급수도 바로 체험') + '</i></span>' +
      '<span class="sw' + (on ? ' on' : '') + '"></span></button>';
  }

  function partnerStripHTML() {
    var ids = ownedPartners();
    if (!ids.length) {
      return '<div class="panel partner-empty">' +
        '<div class="pe-ico">🥚</div>' +
        '<div><b>아직 캠프에 파트너가 없어요</b>' +
        '<p class="muted small">상점에서 파트너를 맞이하면 캠프에서 함께 자라요. 간식을 주고 쓰다듬어 진화시켜 보세요!</p></div>' +
        '<button class="btn btn-mint" data-act="tab" data-tab="shop" data-cat="partner">파트너 보러 가기</button>' +
        '</div>';
    }
    return '<div class="partner-strip">' + ids.map(function (id) {
      var info = window.monsterById(id);
      var aff = partnerAffinity(id);
      var stage = partnerStage(aff);
      var goal = partnerNextGoal(aff);
      var active = id === activePartnerId();
      return '<article class="partner-card' + (active ? ' active' : '') + '" data-partner="' + id + '">' +
        '<button class="partner-fig" data-act="partner-open" data-id="' + id + '" aria-label="' + window.monsterStageName(id, stage) + ' 돌보기">' +
        window.monsterSVG({ id: id, stage: stage, size: 64, mood: aff >= EVO3_AT ? 'love' : 'happy' }) + '</button>' +
        '<div class="partner-meta"><b>' + window.monsterStageName(id, stage) + '</b>' +
        '<span class="partner-attr" style="--a:' + info.attrColor + '">' + info.emoji + ' ' + info.attr + ' · ' + info.skill + '</span>' +
        '<div class="partner-bar"><i style="width:' + aff + '%"></i></div>' +
        '<span class="partner-goal">' + (goal ? '친밀도 ' + aff + ' · ' + goal.need + ' 더 주면 ' + goal.label : '친밀도 가득 ' + aff + ' 💗') + '</span></div>' +
        '<div class="partner-acts">' +
        (active ? '<span class="lead-tag">앞에 나옴</span>' : '<button class="btn btn-small btn-ghost" data-act="partner-lead" data-id="' + id + '">앞으로</button>') +
        '<button class="btn btn-small btn-mint" data-act="partner-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
        '<button class="btn btn-small btn-gold" data-act="partner-feed" data-id="' + id + '">🍪 간식 ' + SNACK_COST + '🪙</button>' +
        '</div></article>';
    }).join('') + '</div>';
  }

  function stepsHTML(g, locked) {
    var studied = step1Count(g.key);
    var s1 = step1Done(g.key);
    var exam = !locked && examReady(g.key);
    var pct = Math.min(100, Math.round(Math.min(studied, STUDY_NEED) / STUDY_NEED * 100));
    return '<div class="steps">' +
      '<div class="step' + (s1 ? ' done' : ' on') + '">' +
      '<span class="step-tag">STEP 1</span>' +
      '<div class="step-body"><b>한자 도감 등록</b>' +
      '<span class="step-desc">' + (s1 ? '10자 완료! 이제 배틀하러 가요!' : STUDY_NEED + '자 등록하면 배틀이 열려요') + '</span>' +
      '<div class="step-bar"><span class="bar"><i style="width:' + pct + '%"></i></span><em>' + Math.min(studied, STUDY_NEED) + '/' + STUDY_NEED + '자</em></div>' +
      '</div>' +
      '<button class="btn btn-mint step-btn" data-act="study-go" data-key="' + g.key + '">도감 열기</button>' +
      '</div>' +
      '<div class="step-tools">' +
      '<button class="btn btn-ghost" data-act="study-go" data-key="' + g.key + '">📖 도감 보기</button>' +
      '<button class="btn btn-mint" data-act="blink-go" data-key="' + g.key + '">✨ 뇌새김 암기</button>' +
      '</div>' +
      '<div class="step step-exam' + (exam ? ' ready' : ' locked') + '">' +
      '<span class="step-tag">STEP 2</span>' +
      '<div class="step-body"><b>포획 배틀</b>' +
      '<span class="step-desc">' + (locked
        ? '앞 급수 포획에 먼저 성공!'
        : (exam ? josa(wildName(g.key), '과', '와') + ' 배틀 — 이기면 포획!' : '도감 ' + studied + '/' + STUDY_NEED + ' 등록 후 배틀')) + '</span>' +
      '</div>' +
      (exam
        ? '<button class="btn btn-gold step-btn" data-act="start-quiz" data-key="' + g.key + '">🔴 포획 배틀</button>'
        : '<button class="btn btn-locked step-btn" data-act="study-go" data-key="' + g.key + '">' + (locked ? '🔒 잠김' : '🔒 공부 먼저') + '</button>') +
      '</div>' +
      (state.testMode ? '<p class="muted small">🧪 테스트 모드 — 공부·잠금을 건너뛰고 모든 배틀을 할 수 있어요.</p>' : '') +
      '</div>';
  }

  function campHTML() {
    var g = gradeOf(state.gradeKey) || window.HANJA_GRADES[0];
    var gs = gradeState(g.key);
    var lv = rank();
    var next = nextRankItem();
    var theme = activeTheme();
    var learned = learnedIn(g.key);
    var total = g.hanja.length;
    var pct = Math.round(learned / total * 100);
    var pid = activePartnerId();

    var dots = '';
    for (var i = 1; i <= 6; i++) dots += '<i class="hdot' + (i <= lv ? ' on' : '') + '"></i>';

    var themes = (window.CAMP_THEMES || []).filter(function (w) { return themeOwned(w.id); }).map(function (w) {
      return '<button class="wall-chip' + (state.theme === w.id ? ' on' : '') + '" data-act="theme-set" data-id="' + w.id + '">' +
        '<span class="wall-dot" style="background:linear-gradient(135deg,' + w.sky1 + ',' + w.accent + ')"></span>' + w.name + '</button>';
    }).join('');

    var decorRow = ownedDecor().length ? '<div class="furn-chips">' + ownedDecor().map(function (id) {
      var f = window.decorById(id);
      var on = !!state.placed[id];
      return '<button class="furn-chip' + (on ? ' on' : '') + '" data-act="decor-toggle" data-id="' + id + '">' +
        '<span>' + f.emoji + '</span>' + f.name + '<i>' + (on ? '캠프에 있음' : '빼 둠') + '</i></button>';
    }).join('') + '</div>' : '<p class="muted small">상점에서 캠프 장식을 사면 바로 캠프에 놓여요. 아래에서 넣고 뺄 수 있어요.</p>';

    return '<section class="view view-camp">' +
      '<div class="camp-hero">' +
      '<div class="hero-camp">' + window.campSVG({ level: lv }) + '</div>' +
      '<div class="camp-plaque">' +
      '<b>' + esc(state.name) + '의 캠프</b>' +
      '<span class="hp-lv">Lv.' + lv + ' · ' + rankTitle() + '</span>' +
      '<div class="hprog">' + dots + '</div>' +
      '<span class="hp-wall">' + theme.name + '</span>' +
      '</div>' +
      '<div class="lead-partner">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 84, mood: 'joy' }) +
      '<span class="lead-name">' + partnerName(pid) + '</span></div>' +
      '</div>' +

      '<div class="panel grade-panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<span class="studied">도감 <b>' + learned + '</b>/' + total + '</span></div>' +
      '<p class="muted">' + esc(g.intro.replace('우리 집 앞 ', '').replace('우리 집 ', '')) + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%;background:' + g.color + '"></i></span>' +
      '<span class="bar-label">' + learned + '/' + total + '자</span></div>' +
      '<div class="exam-row"><span class="exam-face">' + window.gymByGrade(g.key).emoji + '</span>' +
      '<span class="exam-name">' + wildName(g.key) + ' 서식지</span>' +
      '<span class="exam-clear">' + (gs.clears ? '포획 ' + gs.clears + '회' : '아직 포획 전') + '</span></div>' +
      stepsHTML(g, !isUnlocked(g.key)) +
      '</div>' +

      '<div class="scene-card" data-theme="' + theme.id + '">' +
      sceneHTML() +
      '<div class="room-hint">💡 캠프의 파트너를 콕 누르면 함께 놀 수 있어요</div>' +
      '</div>' +

      partnerStripHTML() +
      gymCardHTML() +

      '<div class="panel camp-deco-panel"><h3 class="panel-title">🎨 캠프 꾸미기</h3>' +
      '<div class="wall-chips">' + themes + '</div>' + decorRow + '</div>' +
      '</section>';
  }

  function reviewCardHTML() {
    var n = wrongCount();
    if (!n) return '';
    return '<div class="panel review-panel">' +
      '<div class="review-head"><span class="review-ico">📕</span>' +
      '<div><b>오답 복습 노트</b><p class="muted small">틀린 한자 ' + n + '자를 다시 만나면 도감이 더 튼튼해져요.</p></div>' +
      '<button class="btn btn-gold" data-act="review-start">🔁 오답 복습 배틀</button></div>' +
      '</div>';
  }

  function studyHTML() {
    var key = ui.studyGrade;
    var g = gradeOf(key);
    var learned = learnedIn(key);
    var tiles = g.hanja.map(function (h) {
      var on = !!state.learned[key + ':' + h.c];
      var wrong = state.wrongBook[key + ':' + h.c] || 0;
      return '<button class="htile' + (on ? ' learned' : '') + (wrong ? ' shaky' : '') + '" data-act="hanja" data-key="' + key + '" data-c="' + h.c + '">' +
        '<span class="hchar">' + h.c + '</span><span class="hhun">' + esc(h.h) + '</span>' +
        (wrong ? '<span class="hwrong">' + wrong + '</span>' : '') +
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

    var stepBanner = '<div class="step-banner' + (step1Done(key) ? ' done' : '') + '">' +
      '<b>STEP 1 · 도감</b><span>' + Math.min(step1Count(key), STUDY_NEED) + '/' + STUDY_NEED + '자</span>' +
      '<div class="step-banner-bar"><i style="width:' + Math.min(100, Math.round(Math.min(step1Count(key), STUDY_NEED) / STUDY_NEED * 100)) + '%"></i></div>' +
      '<em>' + (step1Done(key) ? '포획 배틀 준비 완료' : (STUDY_NEED - step1Count(key)) + '자 더 등록하면 배틀 열림') + '</em>' +
      '</div>';
    var modes = '<div class="study-modes">' +
      '<button class="mode-chip' + (ui.studyMode === 'cards' ? ' on' : '') + '" data-act="study-mode" data-mode="cards">📇 한자 카드</button>' +
      '<button class="mode-chip' + (ui.studyMode === 'blink' ? ' on' : '') + '" data-act="study-mode" data-mode="blink">✨ 상형·깜빡이</button>' +
      '</div>';
    var head = '<section class="view view-study"><div class="gchips">' + chips + '</div>' + stepBanner + modes;

    if (ui.studyMode === 'blink') {
      return head + blinkHTML() + reviewCardHTML() + '<div class="cta-row">' +
        (examReady(key)
          ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 포획 배틀</button>'
          : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 배틀 — 도감 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
        '</div></section>';
    }

    return head +
      '<div class="panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="studied">등록 <b>' + learned + '</b>/' + g.hanja.length + '</div></div>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(learned / g.hanja.length * 100) + '%;background:' + g.color + '"></i></span></div>' +
      '<div class="htiles">' + tiles + '</div>' +
      '<div class="cta-row">' +
      (examReady(key)
        ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 포획 배틀</button>'
        : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 배틀 — 도감 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
      '</div>' +
      '</div>' +
      reviewCardHTML() +
      '<div class="panel">' +
      '<h3 class="panel-title">📜 대표 한자어</h3>' +
      '<ul class="vocab">' + vocab + '</ul>' +
      '</div>' +
      '</section>';
  }

  function shopThumb(it) {
    if (it.cat === 'partner') return window.monsterSVG({ id: it.monsterId, stage: 1, size: 88 });
    if (it.cat === 'decor') return '<span class="decor-thumb">' + it.emoji + '</span>';
    if (it.cat === 'rank') return '<span class="rank-thumb">' + window.campSVG({ level: it.level || 2 }).replace('<svg class="camp-svg"', '<svg class="camp-svg mini"') + '</span>';
    if (it.cat === 'item') {
      var b = null;
      for (var i = 0; i < (window.SHOP_BALLS || []).length; i++) if ('ball_' + window.SHOP_BALLS[i].tone === it.id || window.SHOP_BALLS[i].id === it.id) b = window.SHOP_BALLS[i];
      return window.ballSVG({ size: 84, tone: (it.tone || 'red') });
    }
    if (it.cat === 'theme') {
      var w = window.themeById(it.id);
      return '<span class="wall-swatch" style="background:linear-gradient(135deg,' + w.sky1 + ',' + w.sky2 + ' 60%,' + w.accent + ')">' +
        '<i style="background:' + w.ground + '"></i><em>🎨</em></span>';
    }
    return '<span class="snack-thumb">' + it.emoji + '</span>';
  }

  function shopCard(it) {
    var owned = window.shopOwns(state, it.id);
    var active = window.shopActiveSlot(state, it.id);
    var afford = state.coins >= it.price;
    var btn = '';
    if (it.cat === 'snack') {
      btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 먹이기</button>';
    } else if (it.cat === 'rank') {
      var cur = rank();
      if (it.level === cur) btn = '<button class="btn btn-worn" disabled>지금 등급</button>';
      else if (it.level < cur) btn = '<button class="btn btn-done" disabled>지나온 등급</button>';
      else if (it.level === cur + 1) {
        btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 승급</button>';
      } else btn = '<button class="btn btn-locked" disabled>Lv.' + (it.level - 1) + ' 먼저</button>';
    } else if (it.cat === 'partner' && owned) {
      btn = active ? '<button class="btn btn-worn" disabled>앞에 나옴</button>'
        : '<button class="btn btn-done" data-act="partner-lead" data-id="' + it.monsterId + '">앞으로 부르기</button>';
    } else if (!owned) {
      btn = '<button class="btn btn-buy' + (afford ? '' : ' poor') + '" data-act="buy" data-id="' + it.id + '"' + (afford ? '' : ' disabled') + '>🪙 ' + comma(it.price) + ' 구매</button>';
    } else if (it.cat === 'decor') {
      btn = active
        ? '<button class="btn btn-worn" data-act="decor-toggle" data-id="' + it.id + '">캠프에 놓임 · 빼기</button>'
        : '<button class="btn btn-equip" data-act="decor-toggle" data-id="' + it.id + '">캠프에 놓기</button>';
    } else if (it.cat === 'theme') {
      btn = active
        ? '<button class="btn btn-worn" disabled>적용 중</button>'
        : '<button class="btn btn-equip" data-act="theme-set" data-id="' + it.id + '">이 테마로 바꾸기</button>';
    } else if (it.cat === 'item') {
      btn = active
        ? '<button class="btn btn-worn" disabled>사용 중</button>'
        : '<button class="btn btn-equip" data-act="ball-set" data-id="' + it.id + '">이 볼 쓰기</button>';
    }
    var tag = owned ? '<span class="shop-own">보유 ✓</span>' : '';
    return '<article class="shop-card' + (owned ? ' owned' : '') + ' cat-' + it.cat + '">' +
      '<div class="shop-thumb' + (it.cat === 'rank' ? ' rank-thumb-wrap' : '') + '">' + shopThumb(it) + tag + '</div>' +
      '<div class="shop-body"><h4>' + it.emoji + ' ' + it.name + '</h4>' +
      '<p class="shop-desc">' + esc(it.desc) + '</p>' + btn + '</div>' +
      '</article>';
  }

  function shopHTML() {
    var cats = window.SHOP_CATS.map(function (c) {
      return '<button class="cat' + (ui.shopCat === c.key ? ' on' : '') + '" data-act="cat" data-key="' + c.key + '">' +
        c.emoji + ' ' + c.label + '</button>';
    }).join('');
    var items = window.SHOP_ITEMS.filter(function (it) { return ui.shopCat === 'all' || it.cat === ui.shopCat; });
    var cards = items.map(shopCard).join('');
    var pid = activePartnerId();
    return '<section class="view view-shop">' +
      '<div class="shop-hero">' +
      '<div class="hero-figure">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 132 }) + '</div>' +
      '<div class="hero-side"><span class="hero-name">' + partnerName(pid) + '</span>' +
      '<span class="hero-coins">🪙 ' + comma(state.coins) + '</span>' +
      '<div class="eqchips"><span class="eqchip on">🎖️ Lv.' + rank() + ' ' + rankTitle() + '</span>' +
      '<span class="eqchip">🐾 파트너 ' + ownedPartners().length + '</span>' +
      '<span class="eqchip">🏅 배지 ' + gymDepth() + '</span></div></div>' +
      '</div>' +
      '<div class="cats">' + cats + '</div>' +
      '<div class="shop-grid">' + cards + '</div>' +
      '<p class="muted small shop-note">동전은 한자 공부(+3🪙)·포획 성공(+45🪙)·미션 보상으로 모아요. 간식은 사는 즉시 앞에 나온 파트너가 먹어요.</p>' +
      '</section>';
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

  function trainerHTML() {
    var pid = activePartnerId();
    var m = window.monsterById(pid);
    var profs = profiles.list.map(function (p) {
      var s = profileSummary(p);
      var on = p.id === profiles.activeId;
      var pc = window.monsterById(s.partnerId);
      return '<li class="prof' + (on ? ' on' : '') + '">' +
        '<span class="prof-ava">' + window.monsterSVG({ id: s.partnerId, stage: 1, size: 44 }) + '</span>' +
        '<span class="prof-meta"><b>' + esc(s.name) + '</b>' +
        '<i>' + pc.name + ' · 한자 ' + s.learned + '/120 · 🪙 ' + comma(s.coins) + '</i></span>' +
        (on ? '<span class="prof-now">사용 중</span>'
          : '<button class="mini" data-act="prof-switch" data-id="' + p.id + '">전환</button>') +
        (profiles.list.length > 1
          ? '<button class="mini prof-del" data-act="prof-del" data-id="' + p.id + '">삭제</button>' : '') +
        '</li>';
    }).join('');
    var picker = window.MONSTERS.map(function (ch) {
      var has = !!state.partners[ch.id];
      return '<button class="chpick' + (ch.id === pid ? ' on' : '') + (has ? ' has' : '') + '" data-act="partner-pick" data-id="' + ch.id + '">' +
        window.monsterSVG({ id: ch.id, stage: 1, size: 70 }) +
        '<span class="cp-name">' + ch.name + (has ? '' : ' 🔒') + '</span></button>';
    }).join('');
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    var ids = ownedPartners();
    var partnerRows = ids.length ? ids.map(function (id) {
      var info = window.monsterById(id);
      var aff = partnerAffinity(id);
      return '<li class="pet-line"><span>' + window.monsterSVG({ id: id, stage: partnerStage(aff), size: 40 }) + '</span>' +
        '<b>' + window.monsterStageName(id, partnerStage(aff)) + '</b><i>' + partnerStageLabel(aff) + ' · 친밀도 ' + aff + '/100</i>' +
        '<button class="mini" data-act="partner-open" data-id="' + id + '">돌보기</button></li>';
    }).join('') : '<p class="muted small">아직 파트너가 없어요. 상점에서 파트너를 맞이해 보세요.</p>';
    var badges = '';
    for (var i = 1; i <= 6; i++) {
      var g = window.gymByStage(i);
      var got = gymDepth() >= i;
      badges += '<div class="badge-slot' + (got ? ' got' : '') + '">' +
        window.badgeSVG({ shape: g.badgeShape, color: got ? g.badgeColor : '#cfc6d6', size: 52 }) +
        '<span>' + g.badge + '</span></div>';
    }

    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.monsterSVG({ id: pid, stage: partnerStage(partnerAffinity(pid)), size: 180, mood: 'joy' }) + '</div>' +
      '<div class="crew-meta"><span class="chip chip-grade">' + m.emoji + ' ' + m.attr + ' · ' + m.role + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">Lv.' + rank() + ' ' + rankTitle() + ' · ' + m.tag + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="내 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('동전', comma(state.coins)) + stat('등록한 한자', state.stats.learnedTotal + '/120') +
      stat('정답', state.stats.correct) + stat('포획 성공', state.stats.captures || 0) +
      stat('트레이너 등급', 'Lv.' + rank()) + stat('파트너', ownedPartners().length + '마리') +
      stat('모은 배지', gymDepth() + '/6') + stat('오답 노트', wrongCount() + '자') +
      '</div></div>' +
      '<div class="panel"><h3 class="panel-title">👥 트레이너</h3><ul class="prof-list">' + profs + '</ul>' +
      '<button class="btn btn-ghost prof-add" data-act="prof-add">➕ 새 트레이너 추가 (' + profiles.list.length + '/' + MAX_PROFILES + ')</button></div>' +
      '<div class="panel"><h3 class="panel-title">🏅 배지 케이스</h3><div class="badge-case">' + badges + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🐾 내 파트너</h3><ul class="pet-lines">' + partnerRows + '</ul></div>' +
      '<div class="panel"><h3 class="panel-title">🥚 스타팅 몬스터</h3>' +
      '<p class="muted small">처음 고른 파트너는 무료, 다른 파트너는 상점에서 맞이할 수 있어요.</p>' +
      '<div class="chpicks">' + picker + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🧪 테스트 모드</h3>' +
      '<p class="muted">잠긴 급수(8급~3급)와 체육관을 바로 열어 미리 체험해 봅니다. 끄면 원래 잠금으로 돌아가요.</p>' +
      '<div class="crew-test">' + testToggleHTML() + '</div></div>' +
      '<div class="panel danger"><h3 class="panel-title">⚙️ 설정</h3>' +
      '<button class="btn btn-ghost" data-act="reset">처음부터 다시 시작</button></div>' +
      '</section>';
  }

  /* ---------------- 포획 배틀 화면 ---------------- */
  function captureResultHTML() {
    var r = quiz.result;
    var wild = quiz.wildId;
    return '<section class="view view-battle">' +
      '<div class="result-card' + (r.victory ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.victory ? '🔴✨' : '💨') + '</div>' +
      '<h2>' + (r.victory ? '포획 성공!' : '도망갔어요…') + '</h2>' +
      '<p class="muted">' + gradeOf(quiz.grade).label + ' · ' + window.monsterStageName(wild, 2) + '</p>' +
      (r.victory ? '<div class="caught-fig">' + window.monsterSVG({ id: wild, stage: 2, size: 120, mood: 'joy' }) + '</div>' : '') +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
      '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
      '<div><span>남은 하트</span><b>' + quiz.hearts + '/3</b></div>' +
      '<div><span>최고 기록</span><b>' + r.best + '문제</b></div>' +
      '</div>' +
      (r.firstClear ? '<p class="unlock-note">🎉 ' + gradeOf(quiz.grade).label + ' 포획 완료! 다음 급수와 체육관이 열렸어요.</p>' : '') +
      '<div class="cta-row"><button class="btn btn-gold" data-act="start-quiz" data-key="' + quiz.grade + '">다시 배틀</button>' +
      '<button class="btn btn-ghost" data-act="close-result">캠프로</button></div>' +
      '</div></section>';
  }

  function captureHTML() {
    if (!quiz) return campHTML();
    if (quiz.result) return captureResultHTML();
    var q = quiz.questions[quiz.idx];
    var hpPct = Math.round(quiz.wildHp / WILD_HP * 100);
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += (i < quiz.hearts ? '💗' : '🤍');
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
    var wild = quiz.wildId;
    var ball = window.ballSVG({ size: 54, tone: (window.shopItem(state.ballId) || {}).tone || 'red', shake: quiz.answered && latest ? (quiz.shakes || 1) : 0 });
    var heal = quiz.answered && latest ? ' ball-hit' : '';
    return '<section class="view view-battle">' +
      '<div class="battle-top">' +
      '<div class="exam-box"><div class="exam-emoji">' + window.monsterSVG({ id: wild, stage: 2, size: 46 }) + '</div>' +
      '<div class="exam-hp"><div class="hpbar"><i style="width:' + hpPct + '%"></i></div>' +
      '<span>야생 ' + window.monsterStageName(wild, 2) + ' ' + quiz.wildHp + '/' + WILD_HP + '</span></div></div>' +
      '<div class="battle-side"><span class="hearts">' + hearts + '</span>' +
      '<button class="mini" data-act="quit-quiz">그만두기</button></div>' +
      '</div>' +

      '<div class="catch-stage' + heal + '">' +
      '<div class="stage-wild">' + window.monsterSVG({ id: wild, stage: 2, size: 132, mood: quiz.answered && latest ? 'battle' : 'happy', hanja: quiz.wildHanja }) + '</div>' +
      '<div class="stage-ball' + (quiz.answered && latest ? ' thrown' : '') + '">' + ball + '</div>' +
      '<div class="stage-combo">' + (quiz.combo > 1 ? quiz.combo + ' 연속 포획 찬스!' : '') + '</div>' +
      '<div class="stage-my">' + window.monsterSVG({ id: activePartnerId(), stage: partnerStage(partnerAffinity(activePartnerId())), size: 76, mood: quiz.answered && latest ? 'joy' : 'happy' }) + '</div>' +
      '</div>' +

      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (quiz.idx + 1) + ' / ' + quiz.questions.length + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (quiz.answered ? (latest ? ' good' : ' bad') : '') + '">' +
      (quiz.answered
        ? (latest ? '🔴 캡슐볼을 던졌어요! ' : '❌ 아쉬워요. ') + esc(q.explain)
        : '정답을 고르면 캡슐볼이 흔들리며 야생 한자몬의 HP를 ' + HIT + ' 깎아요!') +
      '</div>' +
      (quiz.answered ? '<button class="btn btn-gold btn-big" data-act="next-q">' + (quiz.hearts <= 0 || quiz.idx >= quiz.questions.length - 1 ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div></section>';
  }

  /* ---------------- 체육관 배틀 화면 ---------------- */
  function gymResultHTML() {
    var r = gym.result;
    return '<section class="view view-gym">' +
      '<div class="result-card gym-result' + (r.victory ? ' win' : '') + '">' +
      '<div class="result-emoji">' + (r.victory ? '🏅' : '🌧️') + '</div>' +
      '<h2>' + (r.victory ? r.badge + ' 획득!' : '다시 도전!') + '</h2>' +
      '<p class="muted">' + r.leader + ' · ' + gradeOf(gym.grade).label + '</p>' +
      (r.victory ? '<div class="gym-badge-big">' + window.badgeSVG({ shape: r.badgeShape, color: r.badgeColor, size: 104 }) + '</div>' : '') +
      '<div class="result-grid">' +
      '<div><span>정답</span><b>' + r.correct + '</b></div>' +
      '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
      '<div><span>남은 파트너 HP</span><b>' + gym.myHp + '</b></div>' +
      '<div><span>상대 HP</span><b>' + gym.foeHp + '</b></div>' +
      '</div>' +
      '<div class="cta-row">' +
      (r.victory ? '' : '<button class="btn btn-gold" data-act="gym-retry" data-id="' + gym.stage + '">🔁 다시 도전</button>') +
      '<button class="btn btn-ghost" data-act="gym-close">캠프로</button></div>' +
      '</div>' +
      gymCelebHTML() +
      '</section>';
  }

  function gymCelebHTML() {
    if (!gym || !gym.celeb || !gym.result || !gym.result.victory) return '';
    var g = gym.gym;
    return '<div class="gym-celeb" data-act="gym-skip-celeb">' +
      '<div class="celeb-spark">✨✨✨</div>' +
      '<div class="celeb-pair">' +
      '<div class="celeb-one">' + window.monsterSVG({ id: gym.myId, stage: partnerStage(partnerAffinity(gym.myId)), size: 120, mood: 'joy' }) + '</div>' +
      '<span class="celeb-heart">💫</span>' +
      '<div class="celeb-one">' + window.monsterSVG({ id: g.monsterId, stage: 2, size: 120, mood: 'love' }) + '</div>' +
      '</div>' +
      '<p class="celeb-line">' + josa(partnerName(gym.myId), '과', '와') + ' ' + josa(window.monsterStageName(g.monsterId, 2), '이', '가') + ' 만나 반짝!</p>' +
      '<div class="celeb-badge">' + window.badgeSVG({ shape: g.badgeShape, color: g.badgeColor, size: 70 }) +
      '<b>' + g.badge + '</b></div>' +
      '<span class="celeb-skip">화면을 누르면 바로 결과로</span>' +
      '</div>';
  }

  function gymHTML() {
    if (!gym) return campHTML();
    if (gym.result) return gymResultHTML();
    var q = gym.questions[gym.idx];
    var g = gym.gym;
    var myPct = Math.round(gym.myHp / GYM_HP * 100);
    var foePct = Math.round(gym.foeHp / GYM_HP * 100);
    var choices = q.choices.map(function (ch, idx) {
      var cls = 'choice';
      if (gym.answered) {
        if (idx === q.answer) cls += ' right';
        else cls += ' dim';
      }
      var label = q.type === 'hanja' ? '<span class="c-hanja">' + ch + '</span>'
        : q.type === 'stroke' ? '<span class="c-num">' + ch + '획</span>'
          : '<span class="c-text">' + esc(ch) + '</span>';
      return '<button class="' + cls + '" data-act="gym-answer" data-idx="' + idx + '"' + (gym.answered ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    return '<section class="view view-gym">' +
      '<div class="gym-arena">' +
      '<div class="arena-leader">' + window.trainerBustSVG({ stage: gym.stage, size: 60 }) +
      '<span class="arena-name">' + g.name + '</span></div>' +
      '<div class="hp-pair">' +
      '<div class="hp-card mine"><span>' + partnerName(gym.myId) + '</span><div class="hpbar mine"><i style="width:' + myPct + '%"></i></div><em>' + gym.myHp + '/' + GYM_HP + '</em></div>' +
      '<div class="hp-card foe"><span>' + window.monsterStageName(g.monsterId, 2) + '</span><div class="hpbar foe"><i style="width:' + foePct + '%"></i></div><em>' + gym.foeHp + '/' + GYM_HP + '</em></div>' +
      '</div>' +
      '<span class="gym-clock" id="gymClock">⏰ ' + Math.max(0, gym.timeLeft) + '초</span>' +
      '</div>' +
      '<div class="gym-stage">' +
      '<div class="gym-my">' + window.monsterSVG({ id: gym.myId, stage: partnerStage(partnerAffinity(gym.myId)), size: 96, mood: gym.answered && gym.lastOk ? 'joy' : 'happy' }) + '</div>' +
      '<div class="gym-vs">VS</div>' +
      '<div class="gym-foe">' + window.monsterSVG({ id: g.monsterId, stage: 2, size: 106, mood: gym.answered && !gym.lastOk ? 'battle' : 'happy' }) + '</div>' +
      '</div>' +
      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (gym.idx + 1) + ' / ' + gym.questions.length + '</span>' +
      '<span class="combo-badge">' + (gym.combo > 1 ? gym.combo + ' 연속!' : '') + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (gym.answered ? (gym.lastOk ? ' good' : ' bad') : '') + '">' +
      (gym.answered ? (gym.lastOk ? '⭕ 정답! ' : '❌ 아쉬워요. ') + esc(gym.cheer) : esc(gym.cheer)) +
      '</div>' +
      (gym.answered ? '<button class="btn btn-gold btn-big" data-act="gym-next">' + (gym.finished || gym.idx >= gym.questions.length - 1 ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div>' +
      '<div class="sp-quit"><button class="mini" data-act="gym-quit">그만두기</button>' +
      '<span class="muted small">이기면 🏅 배지 · 지면 도전권은 그대로!</span></div>' +
      '</section>';
  }

  function viewHTML() {
    if (gym) return gymHTML();
    if (quiz) return captureHTML();
    switch (ui.tab) {
      case 'study': return studyHTML();
      case 'shop': return shopHTML();
      case 'missions': return missionsHTML();
      case 'trainer': return trainerHTML();
      default: return campHTML();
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
      var wasOpen = ob.style.display === 'flex';
      ob.style.display = state.onboarded ? 'none' : 'flex';
      if (!state.onboarded) {
        var curInput = wasOpen ? document.getElementById('obName') : null;
        var typedName = curInput && curInput.value ? curInput.value : '';
        ob.innerHTML = onboardHTML();
        var nextInput = document.getElementById('obName');
        if (nextInput && typedName) nextInput.value = typedName;
      }
    }
  }

  /* ---------------- 시트(한자 상세 · 파트너 돌보기) ---------------- */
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
      '<div class="sheet-brush-wrap">' + brushBoxHTML(h, { animate: true }) +
      '<button class="btn btn-gold btn-big sheet-ok" data-act="close-sheet">✅ 확인 (이전 화면으로)</button></div>' +
      '<div class="sheet-words"><span>대표 단어</span>' +
      h.w.map(function (w) { return '<b>' + w[0] + '</b> <i>' + w[1] + '</i>'; }).join('') + '</div>' +
      '<div class="sheet-tip">🖌️ 붓이 쓰는 순서를 눈으로 따라가면 획순이 저절로 외워져요!</div>' +
      '</div>';
    sheet.classList.add('open');
    render();
    var bx = typeof document !== 'undefined' && document.querySelector ? document.querySelector('.sheet-brush-wrap .brush-box') : null;
    if (bx) brushClockStart(bx);
  }
  function closeSheet() {
    var sheet = document.getElementById('sheet');
    if (sheet) { sheet.classList.remove('open'); sheet.innerHTML = ''; }
  }

  function partnerSheetHTML(id) {
    var info = window.monsterById(id);
    if (!info) return '';
    var rec = partnerRecord(id);
    var aff = partnerAffinity(id);
    var goal = partnerNextGoal(aff);
    var stage = partnerStage(aff);
    var stages = '';
    for (var i = 1; i <= 3; i++) {
      stages += '<div class="evo-step' + (i <= stage ? ' on' : '') + '">' +
        window.monsterSVG({ id: id, stage: i, size: 62 }) +
        '<span>' + window.monsterStageName(id, i) + '</span><i>' + PARTNER_STAGES[i - 1].label + '</i></div>' +
        (i < 3 ? '<span class="evo-arrow">→</span>' : '');
    }
    return '<div class="sheet-card petsheet">' +
      '<button class="sheet-x" data-act="close-sheet">✕</button>' +
      '<div class="pet-hero">' + window.monsterSVG({ id: id, stage: stage, size: 132, mood: 'love' }) + '</div>' +
      '<h2 class="pet-name">' + window.monsterStageName(id, stage) + '</h2>' +
      '<div class="pet-lv-big">' + info.attr + ' · ' + partnerStageLabel(aff) + ' 단계 · ' + info.skill + '</div>' +
      '<div class="evo-row">' + stages + '</div>' +
      '<div class="pet-bar big"><i style="width:' + aff + '%"></i></div>' +
      '<p class="pet-aff">친밀도 <b>' + aff + '</b> / 100' + (goal ? ' · ' + goal.need + ' 더 주면 ' + goal.label : ' · 친밀도가 가득 찼어요!') + '</p>' +
      '<div class="pet-actions">' +
      '<button class="btn btn-gold" data-act="partner-feed" data-id="' + id + '">🍪 간식 주기 (' + SNACK_COST + '🪙)</button>' +
      '<button class="btn btn-mint" data-act="partner-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
      '</div>' +
      '<p class="pet-tip">간식은 친밀도 +' + SNACK_GAIN + ', 쓰다듬기는 +' + PAT_GAIN + '. 40이면 2단계 진화, 80이면 최종 진화!</p>' +
      '<div class="pet-log">함께한 기록 · 간식 ' + ((rec && rec.feeds) || 0) + '번 · 쓰다듬기 ' + ((rec && rec.pats) || 0) + '번 · 배틀 승리 ' + ((rec && rec.wins) || 0) + '번</div>' +
      '</div>';
  }
  function openPartner(id) {
    if (!partnerRecord(id)) return null;
    var sheet = document.getElementById('sheet');
    if (!sheet) return null;
    sheet.innerHTML = partnerSheetHTML(id);
    sheet.classList.add('open');
    return id;
  }
  function refreshPartnerSheet(id) {
    var sheet = document.getElementById('sheet');
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.innerHTML = partnerSheetHTML(id);
  }

  /* ---------------- 온보딩 ---------------- */
  function onboardHTML() {
    var pid = state.activePartner || 'pyto';
    var picks = window.MONSTERS.map(function (ch) {
      return '<button class="chpick ob' + (ch.id === pid ? ' on' : '') + '" data-act="partner-pick" data-id="' + ch.id + '">' +
        window.monsterSVG({ id: ch.id, stage: 1, size: 70 }) +
        '<span class="cp-name">' + ch.name + '</span><span class="cp-attr">' + ch.emoji + ' ' + ch.attr + '</span></button>';
    }).join('');
    return '<div class="ob-card">' +
      '<div class="ob-top"><span class="ob-flag">' + window.ballSVG({ size: 54 }) + '</span>' +
      '<h1>한자몬 트레이너</h1><p>파트너 몬스터와 함께 한자 120자를 포획하러 떠나요!</p></div>' +
      '<div class="ob-body"><p class="ob-label">함께할 스타팅 몬스터를 고르세요</p>' +
      '<div class="chpicks ob-picks">' + picks + '</div>' +
      '<label class="ob-name"><span>트레이너 이름</span><input id="obName" maxlength="10" placeholder="트레이너" value="' + esc(state.name) + '"></label>' +
      '<button class="btn btn-gold btn-big" data-act="finish-onboard">🔴 모험 시작하기</button>' +
      '<p class="ob-bonus">첫 모험 축하 🪙 ' + STARTER_COINS + ' 동전을 드려요!</p></div></div>';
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

    if (usageLocked() && (act === 'start-quiz' || act === 'blink-go' || act === 'blink-play' || act === 'gym-start' || act === 'review-start')) {
      openLimitModal();
      toast('오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙');
      return;
    }

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      var cat = el.getAttribute('data-cat');
      if (cat) ui.shopCat = cat;
      if (ui.tab !== 'study') { blink.playing = false; blinkTimerStop(); }
      if (ui.tab !== 'camp' && quiz && quiz.result) quiz = null;
      if (ui.tab !== 'camp' && gym) { gymTimerStop(); gym = null; }
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-start') {
      var gs = gymStart(id);
      toast(gs.msg);
      if (gs.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'gym-answer') {
      var ga = gymAnswer(parseInt(el.getAttribute('data-idx'), 10));
      if (ga) { beep(ga.ok); render(); }
    } else if (act === 'gym-next') {
      if (!gym) { render(); return; }
      if (gym.finished) gymFinish(); else gymNext();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-retry') {
      var gr = gymStart(parseInt(id, 10));
      toast(gr.msg);
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-quit') {
      gymClose();
      render();
      toast('캠프로 돌아왔어요. 도전권은 그대로예요!');
    } else if (act === 'gym-close') {
      gymClose();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'gym-skip-celeb') {
      gymSkipCeleb();
    } else if (act === 'limit-close') {
      closeLimitModal();
    } else if (act === 'nk-open') {
      openNeukim(key);
    } else if (act === 'nk-close') {
      closeNeukim();
    } else if (act === 'nk-prev') {
      blinkGo(-1);
      neukimRefresh();
    } else if (act === 'nk-next') {
      blinkGo(1);
      neukimRefresh();
    } else if (act === 'nk-play') {
      blinkToggle();
      neukimRefresh();
    } else if (act === 'nk-speed') {
      blinkSetSpeed(parseInt(el.getAttribute('data-ms'), 10));
      neukimRefresh();
    } else if (act === 'nk-learn') {
      var nl = blinkLearnAndNext();
      beep(nl.fresh);
      toast(nl.msg);
      neukimRefresh();
    } else if (act === 'nk-phase') {
      var pi = parseInt(el.getAttribute('data-i'), 10);
      if (pi >= 0 && pi < PHASES.length && pi !== blink.phase) {
        blink.phase = pi;
        nkLastAct = '';
        neukimRefresh();
      }
    } else if (act === 'brush-replay') {
      var bbox = el.closest ? el.closest('.brush-box') : null;
      if (bbox) brushReplay(bbox);
    } else if (act === 'partner-open') {
      openPartner(id);
    } else if (act === 'partner-feed') {
      var fr = partnerFeed(id);
      toast(fr.msg);
      render();
      refreshPartnerSheet(id);
    } else if (act === 'partner-pat') {
      var pr = partnerPat(id);
      toast(pr.msg);
      render();
      refreshPartnerSheet(id);
    } else if (act === 'partner-lead') {
      var pl = partnerSetActive(id);
      toast(pl.msg);
      render();
    } else if (act === 'partner-pick') {
      var pp = partnerRecord(id) ? partnerSetActive(id) : { ok: false, msg: '상점에서 먼저 맞이해 주세요 🥚' };
      if (!state.onboarded) {
        state.activePartner = id;
        save();
        render();
        return;
      }
      toast(pp.msg);
      render();
    } else if (act === 'decor-toggle') {
      var ft = toggleDecor(id);
      toast(ft.msg);
      render();
    } else if (act === 'theme-set') {
      var ws = setTheme(id);
      toast(ws.msg);
      render();
    } else if (act === 'ball-set') {
      var it = window.shopItem(id);
      var eq = window.shopEquip(state, id);
      if (eq.ok) { state.ballId = id; save(); }
      toast(eq.msg);
      render();
    } else if (act === 'review-start') {
      var rv = startQuiz(state.gradeKey, { review: true });
      toast(rv.msg || '오답 복습 배틀 시작!');
      if (rv.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'prof-add') {
      var padd = profileAdd();
      if (!padd.ok) { toast(padd.msg); return; }
      render();
      window.scrollTo(0, 0);
      toast('새 트레이너를 추가했어요. 이름과 파트너를 골라 주세요 🥚');
    } else if (act === 'prof-switch') {
      var psw = profileSwitch(id);
      render();
      window.scrollTo(0, 0);
      toast(psw.ok ? psw.name + ' 트레이너로 바꿨어요.' : psw.msg);
    } else if (act === 'prof-del') {
      if (el.getAttribute('data-confirm') !== '1') {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 지울까요?';
      } else {
        var pdel = profileDelete(id);
        render();
        toast(pdel.ok ? pdel.name + ' 트레이너 기록을 지웠어요.' : pdel.msg);
      }
    } else if (act === 'study-need') {
      toast('STEP 1 — 이 급수 한자 ' + STUDY_NEED + '자를 등록하면 포획 배틀이 열려요.');
    } else if (act === 'toggle-test') {
      state.testMode = !state.testMode;
      if (!state.testMode) {
        var fallback = 'g8';
        window.HANJA_GRADES.forEach(function (gr) { if (isUnlocked(gr.key)) fallback = gr.key; });
        if (!isUnlocked(state.gradeKey)) { state.gradeKey = fallback; ui.studyGrade = fallback; blinkReset(); }
      }
      save();
      render();
      toast(state.testMode ? '🧪 테스트 모드 ON — 모든 급수·체육관이 열렸어요!' : '테스트 모드 OFF — 원래 잠금으로 돌아갔어요.');
    } else if (act === 'grade') {
      if (!isUnlocked(key)) { toast('아직 잠긴 급수예요 🔒'); return; }
      ui.studyGrade = key;
      state.gradeKey = key;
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
      openNeukim(key);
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
      var before = blinkItem().c;
      var rb0 = blinkLearn();
      var rb = rb0.fresh ? rb0 : blinkLearnAndNext();
      beep(rb.fresh);
      toast(rb.fresh ? rb.msg : before + '은(는) 이미 도감에 있어요. 다음 글자로 넘어갈게요.');
      render();
    } else if (act === 'start-quiz') {
      var r = startQuiz(key, { review: el.getAttribute('data-review') === '1' });
      toast(r.msg);
      if (r.ok) { render(); window.scrollTo(0, 0); }
    } else if (act === 'answer') {
      var idx = parseInt(el.getAttribute('data-idx'), 10);
      var res = answerQuiz(idx);
      if (res) beep(res.ok);
      render();
    } else if (act === 'next-q') {
      nextQuestion();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'quit-quiz') {
      quitQuiz();
      render();
      toast('캠프로 돌아왔어요.');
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
      var br = window.shopBuy(state, id);
      if (br.ok) {
        state.daily.buys += 1;
        save();
        toast(br.msg);
        render();
      } else toast(br.msg);
    } else if (act === 'equip') {
      var r2 = window.shopEquip(state, id);
      save();
      toast(r2.msg);
      render();
    } else if (act === 'mission') {
      var daily = el.getAttribute('data-daily') === '1';
      var r4 = claimMission(id, daily);
      toast(r4.msg);
      render();
    } else if (act === 'set-name') {
      var inp = document.getElementById('nameInput');
      var v = inp && inp.value ? inp.value.trim().slice(0, 10) : '';
      if (v) { state.name = v; save(); toast('이름을 저장했어요.'); render(); }
    } else if (act === 'reset') {
      if (el.getAttribute('data-confirm') === '1') {
        resetAll();
        render();
        toast('새 캠프에서 다시 시작해요.');
      } else {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 처음부터 시작할까요? 한 번 더 누르면 지워져요';
      }
    } else if (act === 'finish-onboard') {
      var obName = document.getElementById('obName');
      var nm = obName && obName.value ? obName.value.trim().slice(0, 10) : '';
      state.name = nm || '트레이너';
      if (!state.partners[state.activePartner]) {
        state.partners[state.activePartner] = { affinity: 20, feeds: 0, pats: 0, wins: 0 };
      }
      // 온보딩에서 고른 스타팅만 남깁니다 (기본 파이토가 함께 남지 않도록)
      if (state.activePartner !== 'pyto' && state.partners.pyto && !state.partners.pyto.feeds && !state.partners.pyto.pats) {
        delete state.partners.pyto;
      }
      state.onboarded = true;
      save();
      render();
      toast('모험 시작! 🪙 ' + STARTER_COINS + ' 동전을 받았어요.');
    }
  }

  /* ---------------- 시작 ---------------- */
  function boot() {
    window.__errs = window.__errs || [];
    load();
    if (typeof document === 'undefined') return;
    document.addEventListener('click', onClick);
    usageStart();
    var nkEl = document.getElementById('neukim');
    if (nkEl) {
      nkEl.addEventListener('touchstart', function (e) {
        nkEl._x = e.touches && e.touches[0] ? e.touches[0].clientX : 0;
      });
      nkEl.addEventListener('touchend', function (e) {
        var x = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : nkEl._x;
        neukimSwipe((nkEl._x || 0) - x);
      });
    }
    document.addEventListener('visibilitychange', onVisibility);
    if (typeof window.addEventListener === 'function') window.addEventListener('pagehide', save);
    render();
    if (usageLocked()) openLimitModal();
  }

  function onVisibility() {
    if (!state) return;
    save();
    if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
      if (usageLocked()) { usageStop(); openLimitModal(); }
      else usageStart();
    } else {
      usageStop();
    }
  }

  window.makeQuiz = makeQuiz;
  window.makeReviewQuiz = makeReviewQuiz;
  window.claimMission = claimMission;
  window.learnHanja = learnHanja;
  window.__hm = {
    get state() { return state; },
    set state(v) { state = v; },
    get quiz() { return quiz; },
    get gym() { return gym; },
    ui: ui,
    profiles: profiles, profileAdd: profileAdd, profileSwitch: profileSwitch, profileDelete: profileDelete,
    profileList: function () { return profiles.list; }, activeProfileId: function () { return profiles.activeId; },
    profileSummary: profileSummary, storageEnvelope: storageEnvelope, loadProfiles: loadProfiles,
    storeGet: storeGet, storeSet: storeSet, PROFILE_KEY: PROFILE_KEY, STORAGE_KEY: STORAGE_KEY, MAX_PROFILES: MAX_PROFILES,
    /* 🖌️ 붓 획순 */
    brushPlan: brushPlan, brushTotalMs: brushTotalMs, brushBoxHTML: brushBoxHTML, brushInnerHTML: brushInnerHTML,
    brushReplay: brushReplay, brushStrokes: brushStrokes, strokeData: strokeData, polyLen: polyLen,
    brushPhaseDelay: blinkPhaseDelay, PHASE_ICON: PHASE_ICON, PHASE_HINT: PHASE_HINT,
    load: load, save: save, defaultState: defaultState, normalize: normalize,
    makeQuiz: makeQuiz, makeReviewQuiz: makeReviewQuiz, startQuiz: startQuiz, answerQuiz: answerQuiz, nextQuestion: nextQuestion,
    finishQuiz: finishQuiz, closeQuiz: closeQuiz, quitQuiz: quitQuiz,
    claimMission: claimMission, learnHanja: learnHanja,
    isUnlocked: isUnlocked, learnedIn: learnedIn, clearedCount: clearedCount, wrongCount: wrongCount,
    ownedCount: ownedCount, metricValue: metricValue, missionReady: missionReady,
    claimableCount: claimableCount, gradeState: gradeState, todayKey: todayKey,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS, render: render,
    openSheet: openSheet, closeSheet: closeSheet,
    campHTML: campHTML, studyHTML: studyHTML, shopHTML: shopHTML, shopCard: shopCard, shopThumb: shopThumb,
    missionsHTML: missionsHTML, trainerHTML: trainerHTML, captureHTML: captureHTML, gymHTML: gymHTML,
    sceneHTML: sceneHTML, gymCardHTML: gymCardHTML, reviewCardHTML: reviewCardHTML,
    setTab: function (t) { ui.tab = t; render(); },
    setQuiz: function (q) { quiz = q; },
    setGym: function (g) { gym = g; },
    setStudyGrade: function (g) { ui.studyGrade = g; blinkReset(); },
    setShopCat: function (c) { ui.shopCat = c; },
    setStudyMode: function (m) { ui.studyMode = m; render(); },
    setTestMode: function (v) { state.testMode = !!v; save(); render(); },
    /* 하루 30분 제한 */
    usageTick: usageTick, usageTickBy: usageTickBy, usageStart: usageStart, usageStop: usageStop,
    usageLocked: usageLocked, usageRemaining: usageRemaining, usageUsed: usageUsed,
    usageClock: usageClock, usageBadgeHTML: usageBadgeHTML,
    limitModalHTML: limitModalHTML, openLimitModal: openLimitModal, closeLimitModal: closeLimitModal,
    onUsageLimit: onUsageLimit, resetAll: resetAll, DAILY_LIMIT_SEC: DAILY_LIMIT_SEC,
    /* STEP 1 공부 → STEP 2 포획 */
    STUDY_NEED: STUDY_NEED, step1Count: step1Count, step1Done: step1Done, examReady: examReady,
    stepsHTML: stepsHTML,
    /* 전체화면 뇌새김 */
    neukim: neukim, neukimHTML: neukimHTML, openNeukim: openNeukim, closeNeukim: closeNeukim,
    neukimRefresh: neukimRefresh, neukimBuild: neukimBuild, blinkLearnAndNext: blinkLearnAndNext, neukimSwipe: neukimSwipe,
    /* 파트너 몬스터 */
    PARTNER_STAGES: PARTNER_STAGES, PARTNER_MAX: PARTNER_MAX, SNACK_COST: SNACK_COST,
    SNACK_GAIN: SNACK_GAIN, PAT_GAIN: PAT_GAIN, EVO2_AT: EVO2_AT, EVO3_AT: EVO3_AT,
    ownedPartners: ownedPartners, partnerRecord: partnerRecord, partnerAffinity: partnerAffinity,
    partnerStage: partnerStage, partnerStageLabel: partnerStageLabel, partnerName: partnerName,
    partnerNextGoal: partnerNextGoal, partnerFeed: partnerFeed, partnerPat: partnerPat,
    partnerSetActive: partnerSetActive, partnerSheetHTML: partnerSheetHTML, openPartner: openPartner,
    activePartnerId: activePartnerId,
    /* 캠프 */
    rank: rank, rankTitle: rankTitle, nextRankItem: nextRankItem,
    placedDecor: placedDecor, ownedDecor: ownedDecor,
    activeTheme: activeTheme, themeOwned: themeOwned, setTheme: setTheme,
    toggleDecor: toggleDecor,
    /* 상점 */
    shopItems: function () { return window.SHOP_ITEMS; },
    /* 깜빡이 */
    blink: blink, BLINK_SPEEDS: BLINK_SPEEDS, PHASES: PHASES,
    blinkHTML: blinkHTML, blinkStageHTML: blinkStageHTML, blinkDotsHTML: blinkDotsHTML,
    blinkGo: blinkGo, blinkStep: blinkStep, blinkToggle: blinkToggle, blinkSetSpeed: blinkSetSpeed,
    blinkLearn: blinkLearn, blinkReset: blinkReset, blinkItem: blinkItem,
    compareCardHTML: compareCardHTML, testToggleHTML: testToggleHTML,
    /* 포획 배틀 */
    WILD_HP: WILD_HP, HIT: HIT, COIN_PER_CORRECT: COIN_PER_CORRECT, COIN_CAPTURE: COIN_CAPTURE,
    wildIdFor: wildIdFor, wildName: wildName,
    /* 🏟️ 체육관 배틀 */
    GYM_MAX: GYM_MAX, GYM_HP: GYM_HP, GYM_TIME: GYM_TIME, GYM_HIT: GYM_HIT,
    GYM_PARTNER_BONUS: GYM_PARTNER_BONUS, GYM_PENALTY: GYM_PENALTY, GYM_QS: GYM_QS, GYM_REWARDS: GYM_REWARDS,
    gymDepth: gymDepth, gymUnlocked: gymUnlocked, gymGrade: gymGrade, gymRewardFor: gymRewardFor,
    gymCardHTML: gymCardHTML, gymStart: gymStart, gymAnswer: gymAnswer, gymTimeout: gymTimeout,
    gymNext: gymNext, gymFinish: gymFinish, gymClose: gymClose, gymSkipCeleb: gymSkipCeleb,
    gymCelebHTML: gymCelebHTML,
    EXAM_HP: WILD_HP, QUIZ_LEN: QUIZ_LEN, STARTER_COINS: STARTER_COINS
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
