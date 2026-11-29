/* app.js — 먼작귀 감성 집꾸미기 · 동물키우기 한문 급수 앱의 상태·화면·퀴즈·미션
   바깥으로는 window.__hh 로 점검용 함수를 열어 둡니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'hanjahouse_v1';
  var PROFILE_KEY = 'hanjahouse_v2';
  var BROKEN_KEY = 'hanjahouse_v2_broken';
  var MAX_PROFILES = 8;
  var STARTER_COINS = 150;
  var QUIZ_LEN = 10;
  var EXAM_HP = 100;
  var HIT = 12;
  var COIN_PER_CORRECT = 3;
  var COIN_EXAM = 40;
  var DAILY_LIMIT_SEC = 1800;   // 하루 30분
  var STUDY_NEED = 10;          // STEP 1 — 급수당 10자를 외워야 시험(STEP 2)이 열립니다
  var PET_MAX = 100;
  var PET_FEED_COST = 3;
  var PET_FEED_GAIN = 12;
  var PET_PAT_GAIN = 4;
  var PET_LEVELS = [
    { level: 1, label: '아기', min: 0 },
    { level: 2, label: '친한 친구', min: 30 },
    { level: 3, label: '단짝', min: 80 }
  ];

  var state = null;
  var profiles = { activeId: null, list: [] };
  var memStore = {};
  var storageWarned = false;
  var quiz = null;
  var usage = { timer: null };
  var neukim = { open: false };
  var ui = { tab: 'house', studyGrade: 'g8', shopCat: 'all', studyMode: 'cards' };

  /* ---------------- 깜빡이 공부 ---------------- */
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
  function comma(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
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
      name: '집사',
      charId: 'mochi',
      coins: STARTER_COINS,
      owned: {},
      placed: {},
      pets: {},
      houseLevel: 1,
      wallpaper: 'wall_pastel',
      learned: {},
      grades: {},
      gradeKey: 'g8',
      testMode: false,
      blinkSpeed: 1500,
      stats: {
        correct: 0, wrong: 0, quizzes: 0, bestCombo: 0, exams: 0, purchases: 0,
        learnedTotal: 0, feeds: 0, pats: 0, hearts: 0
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
    out(st);
    function out(o) {
      o.owned = o.owned || {};
      o.placed = o.placed || {};
      o.pets = o.pets || {};
      o.learned = o.learned || {};
      o.grades = o.grades || {};
      o.claimedAch = o.claimedAch || {};
      if (typeof o.houseLevel !== 'number' || o.houseLevel < 1 || o.houseLevel > 6) o.houseLevel = 1;
      if (!o.wallpaper) o.wallpaper = 'wall_pastel';
      if (typeof o.testMode !== 'boolean') o.testMode = false;
      if (typeof o.blinkSpeed !== 'number') o.blinkSpeed = 1500;
      if (!o.stats) o.stats = defaultState().stats;
      for (var sk in d.stats) if (o.stats[sk] === undefined) o.stats[sk] = 0;
      if (!o.daily || o.daily.date !== todayKey()) {
        o.daily = { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, fed: 0, claimed: {} };
      }
      if (!o.daily.claimed) o.daily.claimed = {};
      if (typeof o.daily.fed !== 'number') o.daily.fed = 0;
      // 반려동물 기록 모양을 맞춥니다
      for (var pid in o.pets) {
        var p = o.pets[pid];
        if (!p || typeof p !== 'object') { delete o.pets[pid]; continue; }
        if (typeof p.affection !== 'number' || !isFinite(p.affection)) p.affection = 0;
        p.affection = Math.max(0, Math.min(PET_MAX, Math.round(p.affection)));
        if (typeof p.feeds !== 'number') p.feeds = 0;
        if (typeof p.pats !== 'number') p.pats = 0;
      }
      // 하루 30분 사용 시간
      if (typeof o.dailyUsedSec !== 'number' || !isFinite(o.dailyUsedSec) || o.dailyUsedSec < 0) o.dailyUsedSec = 0;
      o.dailyUsedSec = Math.min(DAILY_LIMIT_SEC, Math.round(o.dailyUsedSec));
      if (o.dailyUsedDate !== todayKey()) { o.dailyUsedSec = 0; o.dailyUsedDate = todayKey(); }
    }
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
    return { name: st.name || '집사', charId: st.charId || 'mochi', learned: learned, coins: st.coins || 0 };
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
    window.__HH_STATE = state;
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
    window.__HH_STATE = state;
    if (!ok && !storageWarned && typeof document !== 'undefined') {
      storageWarned = true;
      if (typeof toast === 'function' && state && state.onboarded) toast('저장 공간이 부족해 이번 진행은 잠시만 기억할게요 🫧');
    }
    return ok;
  }

  /* --- 프로필: 추가 · 전환 · 삭제 --- */
  function profileAdd(name, charId) {
    if (profiles.list.length >= MAX_PROFILES) return { ok: false, msg: '사용자는 ' + MAX_PROFILES + '명까지 만들 수 있어요.' };
    save();
    var fresh = defaultState();
    if (name) fresh.name = String(name).slice(0, 10);
    if (charId) fresh.charId = charId;
    var p = { id: newProfileId(), state: fresh };
    profiles.list.push(p);
    profiles.activeId = p.id;
    state = fresh;
    blink.speed = state.blinkSpeed;
    blinkReset();
    quiz = null;
    ui.tab = 'crew';
    save();
    return { ok: true, id: p.id };
  }
  function profileSwitch(id) {
    if (!id || id === profiles.activeId || profileIndex(id) < 0) return { ok: false, msg: '그 사용자를 찾지 못했어요.' };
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
    if (i < 0) return { ok: false, msg: '이미 없는 사용자예요.' };
    if (profiles.list.length <= 1) return { ok: false, msg: '사용자가 최소 한 명은 있어야 해요.' };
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

  /* ---------------- 반려동물 키우기 ---------------- */
  function petRecord(id) { return state.pets && state.pets[id] ? state.pets[id] : null; }
  function petAffection(id) {
    var p = petRecord(id);
    return p ? Math.max(0, Math.min(PET_MAX, p.affection || 0)) : 0;
  }
  function petLevel(aff) {
    var v = typeof aff === 'number' ? aff : 0;
    var lv = 1;
    for (var i = 0; i < PET_LEVELS.length; i++) if (v >= PET_LEVELS[i].min) lv = PET_LEVELS[i].level;
    return lv;
  }
  function petLevelLabel(aff) {
    var lv = petLevel(aff);
    for (var i = 0; i < PET_LEVELS.length; i++) if (PET_LEVELS[i].level === lv) return PET_LEVELS[i].label;
    return PET_LEVELS[0].label;
  }
  function petLevelName(aff) { return 'Lv.' + petLevel(aff) + ' ' + petLevelLabel(aff); }
  function petNextGoal(aff) {
    var v = typeof aff === 'number' ? aff : 0;
    for (var i = 0; i < PET_LEVELS.length; i++) {
      if (v < PET_LEVELS[i].min) return { level: PET_LEVELS[i].level, label: PET_LEVELS[i].label, need: PET_LEVELS[i].min - v, at: PET_LEVELS[i].min };
    }
    return null;
  }
  function ownedPets() {
    var out = [];
    var list = window.PETS || [];
    for (var i = 0; i < list.length; i++) if (state.pets[list[i].id]) out.push(list[i].id);
    return out;
  }
  function petFeed(id) {
    var info = window.petById(id);
    if (!info) return { ok: false, msg: '없는 반려동물이에요.' };
    var rec = petRecord(id);
    if (!rec) return { ok: false, msg: info.name + '을(를) 먼저 상점에서 맞이해 주세요.' };
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙' };
    if (state.coins < PET_FEED_COST) return { ok: false, msg: '동전이 ' + (PET_FEED_COST - state.coins) + '개 부족해요.' };
    state.coins -= PET_FEED_COST;
    var before = petLevel(rec.affection || 0);
    rec.affection = Math.min(PET_MAX, (rec.affection || 0) + PET_FEED_GAIN);
    rec.feeds = (rec.feeds || 0) + 1;
    state.stats.feeds = (state.stats.feeds || 0) + 1;
    state.stats.hearts = (state.stats.hearts || 0) + 1;
    state.daily.fed = (state.daily.fed || 0) + 1;
    var after = petLevel(rec.affection);
    save();
    return {
      ok: true, affinity: rec.affection, levelUp: after > before,
      msg: info.name + ' 간식 냠냠! 마음 +' + PET_FEED_GAIN + (after > before ? ' · ' + petLevelName(rec.affection) + '이 되었어요!' : '')
    };
  }
  function petPat(id) {
    var info = window.petById(id);
    if (!info) return { ok: false, msg: '없는 반려동물이에요.' };
    var rec = petRecord(id);
    if (!rec) return { ok: false, msg: info.name + '을(를) 먼저 상점에서 맞이해 주세요.' };
    if (usageLocked()) return { ok: false, msg: '오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙' };
    var before = petLevel(rec.affection || 0);
    rec.affection = Math.min(PET_MAX, (rec.affection || 0) + PET_PAT_GAIN);
    rec.pats = (rec.pats || 0) + 1;
    state.stats.pats = (state.stats.pats || 0) + 1;
    state.stats.hearts = (state.stats.hearts || 0) + 1;
    var after = petLevel(rec.affection);
    save();
    return {
      ok: true, affinity: rec.affection, levelUp: after > before,
      msg: info.name + ' 쓰다듬쓰다듬 🤍 마음 +' + PET_PAT_GAIN + (after > before ? ' · ' + petLevelName(rec.affection) + '이 되었어요!' : '')
    };
  }

  /* ---------------- 우리 집 ---------------- */
  function houseLevel() { return Math.max(1, Math.min(6, state.houseLevel || 1)); }
  function houseTitle() { return window.houseLevelInfo(houseLevel()).name; }
  function nextHouseItem() {
    if (houseLevel() >= 6) return null;
    return window.shopItem('house_lv' + (houseLevel() + 1));
  }
  function placedFurniture() {
    var out = [];
    var list = window.FURNITURE || [];
    for (var i = 0; i < list.length; i++) if (state.placed[list[i].id]) out.push(list[i].id);
    return out;
  }
  function ownedFurniture() {
    var out = [];
    var list = window.FURNITURE || [];
    for (var i = 0; i < list.length; i++) if (state.owned[list[i].id]) out.push(list[i].id);
    return out;
  }
  function activeWallpaper() { return window.wallById(state.wallpaper); }
  function wallOwned(id) { return id === 'wall_pastel' || !!state.owned[id]; }
  function setWallpaper(id) {
    if (!wallOwned(id)) return { ok: false, msg: '먼저 상점에서 이 벽지를 사야 해요.' };
    state.wallpaper = id;
    save();
    return { ok: true, msg: window.wallById(id).name + '으로 바꿨어요!' };
  }
  function toggleFurniture(id) {
    var it = window.furnById(id);
    if (!it) return { ok: false, msg: '없는 가구예요.' };
    if (!state.owned[id]) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (state.placed[id]) {
      delete state.placed[id];
      save();
      return { ok: true, msg: it.name + '을(를) 집에서 잠시 뺐어요.' };
    }
    state.placed[id] = 1;
    save();
    return { ok: true, msg: it.name + '을(를) 집에 놓았어요!' };
  }
  function roomHTML() {
    return window.roomSVG({
      charId: state.charId,
      pets: ownedPets(),
      furniture: placedFurniture(),
      wallpaper: state.wallpaper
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
      '<h2>오늘의 30분 공부를 모두 마쳤어요!</h2>' +
      '<p>우리 집 친구들과 눈을 쉬게 해 주고 내일 다시 만나요 🫧</p>' +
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
    { id: 'd_quiz1', name: '첫 시험', desc: '오늘 급수 시험 1번 보기', reward: 30, metric: 'dailyQuiz', target: 1 },
    { id: 'd_combo5', name: '연속 5정답', desc: '한 판에서 5문제 연속 정답', reward: 50, metric: 'dailyCombo', target: 5 },
    { id: 'd_learn10', name: '도감 10자', desc: '오늘 한자 10자를 새로 학습', reward: 40, metric: 'dailyLearn', target: 10 },
    { id: 'd_correct15', name: '정답 15개', desc: '오늘 정답 15개 맞히기', reward: 80, metric: 'dailyCorrect', target: 15 },
    { id: 'd_feed3', name: '간식 3번', desc: '오늘 반려동물에게 간식 3번 주기', reward: 30, metric: 'dailyFed', target: 3 },
    { id: 'd_buy1', name: '집에 새 살림', desc: '오늘 상점에서 1개 구매', reward: 20, metric: 'dailyBuys', target: 1 }
  ];

  var ACH_MISSIONS = [
    { id: 'a_exam1', name: '첫 시험 합격', desc: '급수 시험에서 처음 합격하기', reward: 100, metric: 'exams', target: 1 },
    { id: 'a_learn50', name: '한자 수집가', desc: '한자 50자 학습', reward: 150, metric: 'learnedTotal', target: 50 },
    { id: 'a_own10', name: '꾸미기 달인', desc: '상점 아이템 10개 보유', reward: 200, metric: 'owned', target: 10 },
    { id: 'a_correct100', name: '백발백중', desc: '누적 정답 100개', reward: 250, metric: 'correct', target: 100 },
    { id: 'a_pet3', name: '우리 집 친구들', desc: '반려동물 3마리 맞이하기', reward: 180, metric: 'pets', target: 3 },
    { id: 'a_house3', name: '다락방의 꿈', desc: '우리 집 Lv.3 달성', reward: 200, metric: 'houseLevel', target: 3 },
    { id: 'a_grades', name: '여섯 마당', desc: '6개 급수 시험 모두 합격', reward: 300, metric: 'grades', target: 6 }
  ];

  function metricValue(metric) {
    switch (metric) {
      case 'dailyQuiz': return state.daily.quiz;
      case 'dailyCombo': return state.daily.comboBest;
      case 'dailyLearn': return state.daily.learn;
      case 'dailyCorrect': return state.daily.correct;
      case 'dailyFed': return state.daily.fed || 0;
      case 'dailyBuys': return state.daily.buys;
      case 'exams': return state.stats.exams || 0;
      case 'learnedTotal': return state.stats.learnedTotal;
      case 'owned': return ownedCount();
      case 'correct': return state.stats.correct;
      case 'pets': return ownedPets().length;
      case 'houseLevel': return houseLevel();
      case 'grades': return clearedCount();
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
          ' style="animation-duration:' + st.dur + 'ms;animation-delay:' + st.start + 'ms"'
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

  /* ---------------- 급수 시험 (STEP 2) ---------------- */
  function startQuiz(gradeKey) {
    if (!isUnlocked(gradeKey)) return null;
    if (!examReady(gradeKey)) return null;
    if (usageLocked()) { openLimitModal(); return null; }
    var g = gradeOf(gradeKey);
    quiz = {
      grade: gradeKey,
      examiner: g.boss, examinerEmoji: g.bossEmoji,
      examHp: EXAM_HP, hearts: 3, idx: 0,
      combo: 0, bestCombo: 0, correct: 0, coins: 0,
      lastOk: null,
      questions: makeQuiz(gradeKey, QUIZ_LEN),
      answered: false, finished: false, victory: false, result: null
    };
    state.gradeKey = gradeKey;
    ui.tab = 'house';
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
      quiz.examHp = Math.max(0, quiz.examHp - HIT);
    } else {
      quiz.combo = 0;
      quiz.hearts -= 1;
      state.stats.wrong += 1;
    }
    if (quiz.bestCombo > state.stats.bestCombo) state.stats.bestCombo = quiz.bestCombo;
    if (quiz.bestCombo > state.daily.comboBest) state.daily.comboBest = quiz.bestCombo;
    if (quiz.examHp <= 0) { quiz.victory = true; quiz.finished = true; }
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
      bonus = COIN_EXAM;
      var first = !(gs.clears || 0);
      if (first) bonus += 60;
      gs.clears = (gs.clears || 0) + 1;
      state.stats.exams += 1;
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
      '<button class="hud-me" data-act="tab" data-tab="crew" aria-label="내 정보">' +
      '<span class="hud-ava">' + window.characterSVG({ id: state.charId, size: 40 }) + '</span>' +
      '<span class="hud-id"><b>' + esc(state.name) + '</b><i>' + c.name + ' · ' + c.role + '</i></span>' +
      '</button>' +
      '<div class="hud-right">' +
      usageBadgeHTML() +
      (profiles.list.length > 1
        ? '<button class="prof-pill" data-act="tab" data-tab="crew" aria-label="사용자 전환">👥 <b>' + profiles.list.length + '</b></button>' : '') +
      '<span class="coin-pill" title="동전">🪙 <b>' + comma(state.coins) + '</b></span>' +
      (badge ? '<span class="badge-dot" title="받을 미션 ' + badge + '개">' + badge + '</span>' : '') +
      '</div></header>';
  }

  var TABS = [
    { key: 'house', label: '우리 집', ico: '🏠' },
    { key: 'study', label: '급수공부', ico: '📖' },
    { key: 'shop', label: '상점', ico: '🛍️' },
    { key: 'missions', label: '미션', ico: '🎯' },
    { key: 'crew', label: '내 정보', ico: '🐾' }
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
      '<span class="tt-text"><b>테스트 모드</b><i>' + (on ? '모든 급수가 열려 있어요' : '잠긴 급수도 바로 체험') + '</i></span>' +
      '<span class="sw' + (on ? ' on' : '') + '"></span></button>';
  }

  function petStripHTML() {
    var pets = ownedPets();
    if (!pets.length) {
      return '<div class="panel pet-empty">' +
        '<div class="pe-ico">🐾</div>' +
        '<div><b>아직 우리 집에 친구가 없어요</b>' +
        '<p class="muted small">상점에서 반려동물을 맞이하면 집에서 함께 살아요. 간식을 주고 쓰다듬어 단짝을 만들어 보세요!</p></div>' +
        '<button class="btn btn-mint" data-act="tab" data-tab="shop" data-cat="pet">반려동물 보러 가기</button>' +
        '</div>';
    }
    return '<div class="pet-strip">' + pets.map(function (id) {
      var info = window.petById(id);
      var aff = petAffection(id);
      var goal = petNextGoal(aff);
      return '<article class="pet-card" data-pet="' + id + '">' +
        '<button class="pet-fig" data-act="pet-open" data-id="' + id + '" aria-label="' + info.name + ' 돌보기">' +
        '<span class="pet-bubble">🤍</span>' + window.petSVG({ id: id, size: 68 }) + '</button>' +
        '<div class="pet-meta"><b>' + info.name + '</b>' +
        '<span class="pet-lv">' + petLevelName(aff) + '</span>' +
        '<div class="pet-bar"><i style="width:' + aff + '%"></i></div>' +
        '<span class="pet-goal">' + (goal ? '마음 ' + aff + ' · ' + goal.need + ' 더 주면 ' + goal.label : '마음 가득 ' + aff + ' 💗') + '</span></div>' +
        '<div class="pet-acts">' +
        '<button class="btn btn-small btn-mint" data-act="pet-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
        '<button class="btn btn-small btn-gold" data-act="pet-feed" data-id="' + id + '">🍪 간식 ' + PET_FEED_COST + '🪙</button>' +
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
      '<div class="step-body"><b>한자 공부</b>' +
      '<span class="step-desc">' + (s1 ? '목표 10자를 채웠어요. 이제 시험을 볼 수 있어요!' : '이 급수 한자 ' + STUDY_NEED + '자를 외우면 STEP 2 시험이 열려요') + '</span>' +
      '<div class="step-bar"><span class="bar"><i style="width:' + pct + '%"></i></span><em>' + Math.min(studied, STUDY_NEED) + '/' + STUDY_NEED + '자</em></div>' +
      '</div>' +
      '<button class="btn btn-mint step-btn" data-act="study-go" data-key="' + g.key + '">공부하기</button>' +
      '</div>' +
      '<div class="step-tools">' +
      '<button class="btn btn-ghost" data-act="study-go" data-key="' + g.key + '">📖 도감 보기</button>' +
      '<button class="btn btn-mint" data-act="blink-go" data-key="' + g.key + '">✨ 뇌새김 암기</button>' +
      '</div>' +
      '<div class="step step-exam' + (exam ? ' ready' : ' locked') + '">' +
      '<span class="step-tag">STEP 2</span>' +
      '<div class="step-body"><b>급수 시험</b>' +
      '<span class="step-desc">' + (locked
        ? '앞 급수 시험에 먼저 합격하면 이 급수를 볼 수 있어요'
        : (exam ? g.boss + ' 선생님과 한자 시험 — 합격하면 다음 급수가 열려요!' : '공부 ' + studied + '/' + STUDY_NEED + ' 완료 후 시험 가능')) + '</span>' +
      '</div>' +
      (exam
        ? '<button class="btn btn-gold step-btn" data-act="start-quiz" data-key="' + g.key + '">시험 보기</button>'
        : '<button class="btn btn-locked step-btn" data-act="study-go" data-key="' + g.key + '">' + (locked ? '🔒 잠김' : '🔒 공부 먼저') + '</button>') +
      '</div>' +
      (state.testMode ? '<p class="muted small">🧪 테스트 모드 — 공부·잠금을 건너뛰고 모든 시험을 볼 수 있어요.</p>' : '') +
      '</div>';
  }

  function houseHTML() {
    var g = gradeOf(state.gradeKey) || window.HANJA_GRADES[0];
    var gs = gradeState(g.key);
    var lv = houseLevel();
    var next = nextHouseItem();
    var wall = activeWallpaper();
    var learned = learnedIn(g.key);
    var total = g.hanja.length;
    var pct = Math.round(learned / total * 100);

    var dots = '';
    for (var i = 1; i <= 6; i++) dots += '<i class="hdot' + (i <= lv ? ' on' : '') + '"></i>';

    var walls = (window.WALLPAPERS || []).filter(function (w) { return wallOwned(w.id); }).map(function (w) {
      return '<button class="wall-chip' + (state.wallpaper === w.id ? ' on' : '') + '" data-act="wall-set" data-id="' + w.id + '">' +
        '<span class="wall-dot" style="background:linear-gradient(135deg,' + w.wall1 + ',' + w.accent + ')"></span>' + w.name + '</button>';
    }).join('');

    var furnRow = ownedFurniture().length ? '<div class="furn-chips">' + ownedFurniture().map(function (id) {
      var f = window.furnById(id);
      var on = !!state.placed[id];
      return '<button class="furn-chip' + (on ? ' on' : '') + '" data-act="furn-toggle" data-id="' + id + '">' +
        '<span>' + f.emoji + '</span>' + f.name + '<i>' + (on ? '집에 있음' : '빼 둠') + '</i></button>';
    }).join('') + '</div>' : '<p class="muted small">상점에서 가구를 사면 바로 집에 놓여요. 아래에서 넣고 뺄 수 있어요.</p>';

    return '<section class="view view-house">' +
      '<div class="house-hero">' +
      '<div class="hero-house">' + window.houseSVG({ level: lv }) + '</div>' +
      '<div class="house-plaque">' +
      '<b>' + esc(state.name) + '의 집</b>' +
      '<span class="hp-lv">Lv.' + lv + ' · ' + houseTitle() + '</span>' +
      '<div class="hprog">' + dots + '</div>' +
      '<span class="hp-wall">' + wall.name + '</span>' +
      '</div></div>' +

      '<div class="room-card' + (wall.id === 'wall_star' ? ' night' : '') + '" data-wall="' + wall.id + '">' +
      roomHTML() +
      '<div class="room-hint">💡 방 안의 친구를 콕 누르면 함께 놀 수 있어요</div>' +
      '</div>' +

      petStripHTML() +

      '<div class="panel house-panel">' +
      '<div class="panel-head"><h2>🏡 집 업그레이드</h2><span class="muted small">Lv.' + lv + ' / 6</span></div>' +
      (next
        ? '<div class="upgrade-row">' +
          '<div class="up-thumb">' + window.houseSVG({ level: Math.min(6, lv + 1) }) + '</div>' +
          '<div class="up-body"><b>다음 집 · ' + next.name + '</b>' +
          '<span class="muted small">' + next.desc + '</span>' +
          '<span class="up-price">🪙 ' + comma(next.price) + (state.coins >= next.price ? ' · 살 수 있어요!' : ' · ' + comma(next.price - state.coins) + '개 더 모아요') + '</span></div>' +
          '<button class="btn ' + (state.coins >= next.price ? 'btn-gold' : 'btn-locked') + '" data-act="buy" data-id="' + next.id + '"' + (state.coins >= next.price ? '' : ' disabled') + '>업그레이드</button>' +
          '</div>'
        : '<p class="up-done">🌈 무지개 구름 성까지 완성했어요. 최고의 집이에요!</p>') +
      '<div class="wall-row"><span class="wall-label">벽지 테마</span><div class="wall-chips">' + walls +
      '<button class="wall-chip shop" data-act="tab" data-tab="shop" data-cat="wall">+ 더 보기</button></div></div>' +
      '<div class="furn-box"><span class="wall-label">집 안 가구 <b>' + placedFurniture().length + '</b>/' + (window.FURNITURE || []).length + '</span>' + furnRow + '</div>' +
      '</div>' +

      '<div class="panel grade-panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<span class="studied">도감 <b>' + learned + '</b>/' + total + '</span></div>' +
      '<p class="muted">' + g.intro + '</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + pct + '%;background:' + g.color + '"></i></span>' +
      '<span class="bar-label">' + learned + '/' + total + '자</span></div>' +
      '<div class="exam-row"><span class="exam-face">' + g.bossEmoji + '</span>' +
      '<span class="exam-name">' + g.boss + '</span>' +
      '<span class="exam-clear">' + (gs.clears ? '합격 ' + gs.clears + '회' : '아직 시험 전') + '</span></div>' +
      stepsHTML(g, !isUnlocked(g.key)) +
      '</div>' +
      '</section>';
  }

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

    var stepBanner = '<div class="step-banner' + (step1Done(key) ? ' done' : '') + '">' +
      '<b>STEP 1 · 공부</b><span>' + Math.min(step1Count(key), STUDY_NEED) + '/' + STUDY_NEED + '자</span>' +
      '<div class="step-banner-bar"><i style="width:' + Math.min(100, Math.round(Math.min(step1Count(key), STUDY_NEED) / STUDY_NEED * 100)) + '%"></i></div>' +
      '<em>' + (step1Done(key) ? '시험 볼 준비 완료' : (STUDY_NEED - step1Count(key)) + '자 더 외우면 시험 열림') + '</em>' +
      '</div>';
    var modes = '<div class="study-modes">' +
      '<button class="mode-chip' + (ui.studyMode === 'cards' ? ' on' : '') + '" data-act="study-mode" data-mode="cards">📇 한자 카드</button>' +
      '<button class="mode-chip' + (ui.studyMode === 'blink' ? ' on' : '') + '" data-act="study-mode" data-mode="blink">✨ 상형·깜빡이</button>' +
      '</div>';
    var head = '<section class="view view-study"><div class="gchips">' + chips + '</div>' + stepBanner + modes;

    if (ui.studyMode === 'blink') {
      return head + blinkHTML() + '<div class="cta-row">' +
        (examReady(key)
          ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 급수 시험 보기</button>'
          : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 시험 — 공부 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
        '</div></section>';
    }

    return head +
      '<div class="panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="studied">학습 <b>' + learned + '</b>/' + g.hanja.length + '</div></div>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(learned / g.hanja.length * 100) + '%;background:' + g.color + '"></i></span></div>' +
      '<div class="htiles">' + tiles + '</div>' +
      '<div class="cta-row">' +
      (examReady(key)
        ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚡ STEP 2 · 급수 시험 보기</button>'
        : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 시험 — 공부 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
      '</div>' +
      '</div>' +
      '<div class="panel">' +
      '<h3 class="panel-title">📜 대표 한자어</h3>' +
      '<ul class="vocab">' + vocab + '</ul>' +
      '</div>' +
      '</section>';
  }

  function shopThumb(it) {
    if (it.cat === 'pet') return window.petSVG({ id: it.id, size: 88 });
    if (it.cat === 'furniture') return window.furnitureSVG({ id: it.id, size: 88 });
    if (it.cat === 'house') return window.houseSVG({ level: it.level || 2 });
    if (it.cat === 'wall') {
      var w = window.wallById(it.id);
      return '<span class="wall-swatch" style="background:linear-gradient(135deg,' + w.wall1 + ',' + w.wall2 + ' 60%,' + w.accent + ')">' +
        '<i style="background:' + w.floor + '"></i><em>🎨</em></span>';
    }
    return '';
  }

  function shopCard(it) {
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
        ? '<button class="btn btn-worn" data-act="furn-toggle" data-id="' + it.id + '">집에 놓임 · 빼기</button>'
        : '<button class="btn btn-equip" data-act="furn-toggle" data-id="' + it.id + '">집에 놓기</button>';
    } else if (it.cat === 'wall') {
      btn = active
        ? '<button class="btn btn-worn" disabled>적용 중</button>'
        : '<button class="btn btn-equip" data-act="wall-set" data-id="' + it.id + '">이 벽지로 바꾸기</button>';
    }
    var tag = owned ? '<span class="shop-own">보유 ✓</span>' : '';
    return '<article class="shop-card' + (owned ? ' owned' : '') + ' cat-' + it.cat + '">' +
      '<div class="shop-thumb' + (it.cat === 'house' ? ' house-thumb' : '') + '">' + shopThumb(it) + tag + '</div>' +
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
    return '<section class="view view-shop">' +
      '<div class="shop-hero">' +
      '<div class="hero-figure">' + window.characterSVG({ id: state.charId, size: 150 }) + '</div>' +
      '<div class="hero-side"><span class="hero-name">' + charName(state.charId) + '</span>' +
      '<span class="hero-coins">🪙 ' + comma(state.coins) + '</span>' +
      '<div class="eqchips"><span class="eqchip on">🏡 Lv.' + houseLevel() + ' ' + houseTitle() + '</span>' +
      '<span class="eqchip">🐾 반려동물 ' + ownedPets().length + '</span>' +
      '<span class="eqchip">🛋️ 가구 ' + placedFurniture().length + '</span></div></div>' +
      '</div>' +
      '<div class="cats">' + cats + '</div>' +
      '<div class="shop-grid">' + cards + '</div>' +
      '<p class="muted small shop-note">동전은 한자 공부(+3🪙)·급수 시험·미션 보상으로 모아요. 산 가구는 바로 우리 집에 놓여요.</p>' +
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

  function crewHTML() {
    var c = window.characterById(state.charId);
    var profs = profiles.list.map(function (p) {
      var s = profileSummary(p);
      var on = p.id === profiles.activeId;
      var pc = window.characterById(s.charId);
      return '<li class="prof' + (on ? ' on' : '') + '">' +
        '<span class="prof-ava">' + window.characterSVG({ id: s.charId, size: 44 }) + '</span>' +
        '<span class="prof-meta"><b>' + esc(s.name) + '</b>' +
        '<i>' + pc.name + ' · 한자 ' + s.learned + '/120 · 🪙 ' + comma(s.coins) + '</i></span>' +
        (on ? '<span class="prof-now">사용 중</span>'
          : '<button class="mini" data-act="prof-switch" data-id="' + p.id + '">전환</button>') +
        (profiles.list.length > 1
          ? '<button class="mini prof-del" data-act="prof-del" data-id="' + p.id + '">삭제</button>' : '') +
        '</li>';
    }).join('');
    var picker = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick' + (ch.id === state.charId ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, size: 76 }) +
        '<span class="cp-name">' + ch.name + '</span></button>';
    }).join('');
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    var pets = ownedPets();
    var petRows = pets.length ? pets.map(function (id) {
      var info = window.petById(id);
      var aff = petAffection(id);
      return '<li class="pet-line"><span>' + window.petSVG({ id: id, size: 36 }) + '</span>' +
        '<b>' + info.name + '</b><i>' + petLevelName(aff) + ' · 마음 ' + aff + '/100</i>' +
        '<button class="mini" data-act="pet-open" data-id="' + id + '">돌보기</button></li>';
    }).join('') : '<p class="muted small">아직 반려동물이 없어요. 상점에서 친구를 맞이해 보세요.</p>';

    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.characterSVG({ id: state.charId, size: 200 }) + '</div>' +
      '<div class="crew-meta"><span class="chip chip-grade">' + c.role + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">' + c.tag + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="내 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">👥 함께 쓰는 사용자 (' + profiles.list.length + '/' + MAX_PROFILES + ')</h3>' +
      '<p class="muted">이 기기를 여러 명이 쓸 때, 사용자마다 이름·캐릭터·동전·집·도감 진행이 따로 저장돼요.</p>' +
      '<ul class="proflist">' + profs + '</ul>' +
      '<button class="btn btn-mint" data-act="prof-add">+ 새 사용자 추가</button>' +
      '<p class="muted small">추가하면 그 사용자의 준비(이름·캐릭터 고르기)로 넘어가요.</p></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('동전', comma(state.coins)) + stat('학습한 한자', state.stats.learnedTotal + '/120') +
      stat('정답', state.stats.correct) + stat('합격한 급수', clearedCount() + '/6') +
      stat('우리 집', 'Lv.' + houseLevel()) + stat('반려동물', ownedPets().length + '마리') +
      stat('모은 하트', comma(state.stats.hearts || 0)) + stat('보유 아이템', ownedCount() + '/' + window.SHOP_ITEMS.length) +
      '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🐾 우리 집 친구들</h3><ul class="pet-lines">' + petRows + '</ul></div>' +
      '<div class="panel"><h3 class="panel-title">👒 캐릭터 고르기</h3>' +
      '<div class="chpicks">' + picker + '</div></div>' +
      '<div class="panel"><h3 class="panel-title">🧪 테스트 모드</h3>' +
      '<p class="muted">잠긴 급수(8급~3급)를 바로 열어 미리 체험해 봅니다. 끄면 원래 잠금으로 돌아가요.</p>' +
      '<div class="crew-test">' + testToggleHTML() + '</div></div>' +
      '<div class="panel danger"><h3 class="panel-title">⚙️ 설정</h3>' +
      '<button class="btn btn-ghost" data-act="reset">처음부터 다시 시작</button></div>' +
      '</section>';
  }

  function battleHTML() {
    if (!quiz) return houseHTML();
    var g = gradeOf(quiz.grade);
    if (quiz.result) {
      var r = quiz.result;
      return '<section class="view view-battle">' +
        '<div class="result-card' + (r.victory ? ' win' : '') + '">' +
        '<div class="result-emoji">' + (r.victory ? '🏆' : '☁️') + '</div>' +
        '<h2>' + (r.victory ? '시험 합격!' : '조금만 더!') + '</h2>' +
        '<p class="muted">' + g.name + ' · ' + g.boss + '</p>' +
        '<div class="result-grid">' +
        '<div><span>정답</span><b>' + r.correct + '/' + r.total + '</b></div>' +
        '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
        '<div><span>합격 보너스</span><b>' + (r.bonus ? '+' + r.bonus : '0') + '</b></div>' +
        '<div><span>최고 기록</span><b>' + r.best + '문제</b></div>' +
        '</div>' +
        (r.firstClear ? '<p class="unlock-note">🎉 다음 급수가 열렸어요! 우리 집도 더 멋져질 수 있어요.</p>' : '') +
        '<div class="cta-row"><button class="btn btn-gold" data-act="start-quiz" data-key="' + quiz.grade + '">다시 보기</button>' +
        '<button class="btn btn-ghost" data-act="close-result">우리 집으로</button></div>' +
        '</div></section>';
    }
    var q = quiz.questions[quiz.idx];
    var hpPct = Math.round(quiz.examHp / EXAM_HP * 100);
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
    return '<section class="view view-battle">' +
      '<div class="battle-top">' +
      '<div class="exam-box"><div class="exam-emoji">' + quiz.examinerEmoji + '</div>' +
      '<div class="exam-hp"><div class="hpbar"><i style="width:' + hpPct + '%"></i></div>' +
      '<span>' + quiz.examiner + ' ' + quiz.examHp + '/' + EXAM_HP + '</span></div></div>' +
      '<div class="battle-side"><span class="hearts">' + hearts + '</span>' +
      '<button class="mini" data-act="quit-quiz">그만두기</button></div>' +
      '</div>' +
      '<div class="stage stage-cute">' +
      '<div class="stage-exam">' + quiz.examinerEmoji + '</div>' +
      '<div class="stage-char">' + window.characterSVG({ id: state.charId, size: 120, mood: quiz.answered && latest ? 'joy' : 'happy' }) + '</div>' +
      '<div class="stage-combo">' + (quiz.combo > 1 ? quiz.combo + ' 연속!' : '') + '</div>' +
      '</div>' +
      '<div class="qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (quiz.idx + 1) + ' / ' + quiz.questions.length + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (quiz.answered ? (latest ? ' good' : ' bad') : '') + '">' +
      (quiz.answered ? (latest ? '⭕ 정답! ' : '❌ 아쉬워요. ') + esc(q.explain) : '정답을 고르면 시험관에게 ' + HIT + ' 데미지!') +
      '</div>' +
      (quiz.answered ? '<button class="btn btn-gold btn-big" data-act="next-q">' + (quiz.finished ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div></section>';
  }

  function viewHTML() {
    if (quiz && ui.tab === 'house') return battleHTML();
    switch (ui.tab) {
      case 'study': return studyHTML();
      case 'shop': return shopHTML();
      case 'missions': return missionsHTML();
      case 'crew': return crewHTML();
      default: return houseHTML();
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

  /* ---------------- 시트(한자 상세 · 반려동물 돌보기) ---------------- */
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

  function petSheetHTML(id) {
    var info = window.petById(id);
    if (!info) return '';
    var rec = petRecord(id);
    var aff = petAffection(id);
    var goal = petNextGoal(aff);
    var lv = petLevel(aff);
    var hearts = '';
    for (var i = 0; i < 3; i++) hearts += '<i class="ph' + (i < lv ? ' on' : '') + '">💗</i>';
    return '<div class="sheet-card pet-card">' +
      '<button class="sheet-x" data-act="close-sheet">✕</button>' +
      '<div class="pet-hero">' + window.petSVG({ id: id, size: 132, mood: 'love' }) + '</div>' +
      '<h2 class="pet-name">' + info.name + '</h2>' +
      '<div class="pet-lv-big">' + petLevelName(aff) + '</div>' +
      '<div class="pet-hearts">' + hearts + '</div>' +
      '<div class="pet-bar big"><i style="width:' + aff + '%"></i></div>' +
      '<p class="pet-aff">마음 <b>' + aff + '</b> / 100' + (goal ? ' · ' + goal.need + ' 더 주면 ' + goal.label : ' · 마음이 가득 찼어요!') + '</p>' +
      '<div class="pet-actions">' +
      '<button class="btn btn-gold" data-act="pet-feed" data-id="' + id + '">🍪 간식 주기 (' + PET_FEED_COST + '🪙)</button>' +
      '<button class="btn btn-mint" data-act="pet-pat" data-id="' + id + '">🤍 쓰다듬기</button>' +
      '</div>' +
      '<p class="pet-tip">간식은 마음 +' + PET_FEED_GAIN + ', 쓰다듬기는 +' + PET_PAT_GAIN + '. 마음이 30이면 친한 친구, 80이면 단짝이 돼요.</p>' +
      '<div class="pet-log">함께한 기록 · 간식 ' + ((rec && rec.feeds) || 0) + '번 · 쓰다듬기 ' + ((rec && rec.pats) || 0) + '번</div>' +
      '</div>';
  }
  function openPet(id) {
    if (!petRecord(id)) return null;
    var sheet = document.getElementById('sheet');
    if (!sheet) return null;
    sheet.innerHTML = petSheetHTML(id);
    sheet.classList.add('open');
    return id;
  }
  function refreshPetSheet(id) {
    var sheet = document.getElementById('sheet');
    if (!sheet || !sheet.classList.contains('open')) return;
    sheet.innerHTML = petSheetHTML(id);
  }

  /* ---------------- 온보딩 ---------------- */
  function onboardHTML() {
    var picks = window.CHARACTERS.map(function (ch) {
      return '<button class="chpick ob' + (ch.id === (state.charId || 'mochi') ? ' on' : '') + '" data-act="choose" data-id="' + ch.id + '">' +
        window.characterSVG({ id: ch.id, size: 74 }) + '<span class="cp-name">' + ch.name + '</span></button>';
    }).join('');
    return '<div class="ob-card">' +
      '<div class="ob-top"><span class="ob-flag">🏡</span>' +
      '<h1>우리 집 한자 친구들</h1><p>귀여운 친구와 집을 꾸미며 한자 120자를 모아요!</p></div>' +
      '<div class="ob-body"><p class="ob-label">함께 살 친구를 고르세요</p>' +
      '<div class="chpicks ob-picks">' + picks + '</div>' +
      '<label class="ob-name"><span>내 이름</span><input id="obName" maxlength="10" placeholder="집사" value="' + esc(state.name) + '"></label>' +
      '<button class="btn btn-gold btn-big" data-act="finish-onboard">🏠 우리 집 시작하기</button>' +
      '<p class="ob-bonus">첫 이사 축하 🪙 ' + STARTER_COINS + ' 동전을 드려요!</p></div></div>';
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

    if (usageLocked() && (act === 'start-quiz' || act === 'blink-go' || act === 'blink-play')) {
      openLimitModal();
      toast('오늘의 30분을 다 썼어요. 내일 다시 만나요 🌙');
      return;
    }

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      var cat = el.getAttribute('data-cat');
      if (cat) ui.shopCat = cat;
      if (ui.tab !== 'study') { blink.playing = false; blinkTimerStop(); }
      if (ui.tab !== 'house') { if (quiz && quiz.result) quiz = null; }
      render();
      window.scrollTo(0, 0);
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
    } else if (act === 'pet-open') {
      openPet(id);
    } else if (act === 'pet-feed') {
      var fr = petFeed(id);
      toast(fr.msg);
      render();
      refreshPetSheet(id);
    } else if (act === 'pet-pat') {
      var pr = petPat(id);
      toast(pr.msg);
      render();
      refreshPetSheet(id);
    } else if (act === 'furn-toggle') {
      var ft = toggleFurniture(id);
      toast(ft.msg);
      render();
    } else if (act === 'wall-set') {
      var ws = setWallpaper(id);
      toast(ws.msg);
      render();
    } else if (act === 'prof-add') {
      var padd = profileAdd();
      if (!padd.ok) { toast(padd.msg); return; }
      render();
      window.scrollTo(0, 0);
      toast('새 사용자를 추가했어요. 이름과 친구를 골라 주세요 🏡');
    } else if (act === 'prof-switch') {
      var psw = profileSwitch(id);
      render();
      window.scrollTo(0, 0);
      toast(psw.ok ? psw.name + ' 님으로 바꿨어요.' : psw.msg);
    } else if (act === 'prof-del') {
      if (el.getAttribute('data-confirm') !== '1') {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 지울까요?';
      } else {
        var pdel = profileDelete(id);
        render();
        toast(pdel.ok ? pdel.name + ' 님 기록을 지웠어요.' : pdel.msg);
      }
    } else if (act === 'study-need') {
      toast('STEP 1 — 이 급수 한자 ' + STUDY_NEED + '자를 외우면 시험을 볼 수 있어요.');
    } else if (act === 'toggle-test') {
      state.testMode = !state.testMode;
      if (!state.testMode) {
        var fallback = 'g8';
        window.HANJA_GRADES.forEach(function (gr) { if (isUnlocked(gr.key)) fallback = gr.key; });
        if (!isUnlocked(state.gradeKey)) { state.gradeKey = fallback; ui.studyGrade = fallback; blinkReset(); }
      }
      save();
      render();
      toast(state.testMode ? '🧪 테스트 모드 ON — 모든 급수가 열렸어요!' : '테스트 모드 OFF — 원래 잠금으로 돌아갔어요.');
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
      // 이미 외운 글자라도 다음 글자로 넘어가게 합니다
      var before = blinkItem().c;
      var rb0 = blinkLearn();
      var rb = rb0.fresh ? rb0 : blinkLearnAndNext();
      beep(rb.fresh);
      toast(rb.fresh ? rb.msg : before + '은(는) 이미 도감에 있어요. 다음 글자로 넘어갈게요.');
      render();
    } else if (act === 'start-quiz') {
      if (!isUnlocked(key)) { toast('아직 잠긴 급수예요 🔒'); return; }
      if (!examReady(key)) { toast('STEP 1 — 한자 ' + STUDY_NEED + '자를 먼저 외워 주세요.'); return; }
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
      toast('우리 집으로 돌아왔어요.');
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
      var r3 = window.shopUnequip(state, el.getAttribute('data-slot'));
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
      toast(charName(id) + '이(가) 우리 집에 왔어요!');
    } else if (act === 'set-name') {
      var inp = document.getElementById('nameInput');
      var v = inp && inp.value ? inp.value.trim().slice(0, 10) : '';
      if (v) { state.name = v; save(); toast('이름을 저장했어요.'); render(); }
    } else if (act === 'reset') {
      if (el.getAttribute('data-confirm') === '1') {
        resetAll();
        render();
        toast('새 집에서 다시 시작해요.');
      } else {
        el.setAttribute('data-confirm', '1');
        el.textContent = '정말 처음부터 시작할까요? 한 번 더 누르면 지워져요';
      }
    } else if (act === 'finish-onboard') {
      var obName = document.getElementById('obName');
      var nm = obName && obName.value ? obName.value.trim().slice(0, 10) : '';
      state.name = nm || '집사';
      state.onboarded = true;
      save();
      render();
      toast('이사 완료! 🪙 ' + STARTER_COINS + ' 동전을 받았어요.');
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
  window.claimMission = claimMission;
  window.learnHanja = learnHanja;
  window.__hh = {
    get state() { return state; },
    set state(v) { state = v; },
    get quiz() { return quiz; },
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
    makeQuiz: makeQuiz, startQuiz: startQuiz, answerQuiz: answerQuiz, nextQuestion: nextQuestion,
    finishQuiz: finishQuiz, claimMission: claimMission, learnHanja: learnHanja,
    isUnlocked: isUnlocked, learnedIn: learnedIn, clearedCount: clearedCount,
    ownedCount: ownedCount, metricValue: metricValue, missionReady: missionReady,
    claimableCount: claimableCount, gradeState: gradeState, todayKey: todayKey,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS, render: render,
    openSheet: openSheet, closeSheet: closeSheet,
    houseHTML: houseHTML, studyHTML: studyHTML, shopHTML: shopHTML,
    missionsHTML: missionsHTML, crewHTML: crewHTML, battleHTML: battleHTML,
    roomHTML: roomHTML,
    setTab: function (t) { ui.tab = t; render(); },
    clearQuiz: function () { quiz = null; },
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
    /* STEP 1 공부 → STEP 2 시험 */
    STUDY_NEED: STUDY_NEED, step1Count: step1Count, step1Done: step1Done, examReady: examReady,
    stepsHTML: stepsHTML, studyHTML: studyHTML,
    /* 전체화면 뇌새김 */
    neukim: neukim, neukimHTML: neukimHTML, openNeukim: openNeukim, closeNeukim: closeNeukim,
    neukimRefresh: neukimRefresh, neukimBuild: neukimBuild, blinkLearnAndNext: blinkLearnAndNext, neukimSwipe: neukimSwipe,
    /* 반려동물 키우기 */
    PET_LEVELS: PET_LEVELS, PET_MAX: PET_MAX, PET_FEED_COST: PET_FEED_COST,
    PET_FEED_GAIN: PET_FEED_GAIN, PET_PAT_GAIN: PET_PAT_GAIN,
    ownedPets: ownedPets, petRecord: petRecord, petAffection: petAffection,
    petLevel: petLevel, petLevelName: petLevelName, petLevelLabel: petLevelLabel, petNextGoal: petNextGoal,
    petFeed: petFeed, petPat: petPat, petSheetHTML: petSheetHTML, openPet: openPet,
    /* 우리 집 */
    houseLevel: houseLevel, houseTitle: houseTitle, nextHouseItem: nextHouseItem,
    placedFurniture: placedFurniture, ownedFurniture: ownedFurniture,
    activeWallpaper: activeWallpaper, wallOwned: wallOwned, setWallpaper: setWallpaper,
    toggleFurniture: toggleFurniture, roomSVG: function () { return roomHTML(); },
    /* 상점 */
    shopItems: function () { return window.SHOP_ITEMS; },
    /* 깜빡이 */
    blink: blink, BLINK_SPEEDS: BLINK_SPEEDS, PHASES: PHASES,
    blinkHTML: blinkHTML, blinkStageHTML: blinkStageHTML, blinkDotsHTML: blinkDotsHTML,
    blinkGo: blinkGo, blinkStep: blinkStep, blinkToggle: blinkToggle, blinkSetSpeed: blinkSetSpeed,
    blinkLearn: blinkLearn, blinkReset: blinkReset, blinkItem: blinkItem,
    compareCardHTML: compareCardHTML, testToggleHTML: testToggleHTML,
    EXAM_HP: EXAM_HP, QUIZ_LEN: QUIZ_LEN, STARTER_COINS: STARTER_COINS, MAX_PROFILES: MAX_PROFILES
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
