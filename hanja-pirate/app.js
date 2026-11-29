/* app.js — 한문 급수 탐험 앱의 상태·화면·퀴즈·미션
   바깥으로는 window.__hp 로 점검용 함수를 열어 둡니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'hanjapirate_v1';        // 예전(한 명) 저장소 — 읽기만 합니다
  var PROFILE_KEY = 'hanjapirate_v2';        // 여러 명 프로필 저장소
  var BROKEN_KEY = 'hanjapirate_v2_broken';  // 깨진 저장본 백업
  var MAX_PROFILES = 8;
  var STARTER_COINS = 150;
  var QUIZ_LEN = 10;
  var BOSS_HP = 100;
  var HIT = 12;
  var COIN_PER_CORRECT = 3;
  var COIN_BOSS = 40;
  var DAILY_LIMIT_SEC = 1800;   // 하루 30분 = 1,800초
  var DUEL_UNLOCK = 1;          // 1단계(8급) 격파 시 스페셜 대결 해금 (예전 표기 — 지금은 단계별 해금)
  var DUEL_HP = 100;
  var DUEL_BASE_DMG = 22;
  var DUEL_TIME = 10;           // 문제당 10초
  var DUEL_LEN = 8;             // 한 판 8문제
  var DUEL_HIT_COINS = 5;       // 명중 1회당 동전
  var STUDY_NEED = 10;          // STEP 1 — 급수당 10자를 외워야 시험(보스 배틀)이 열립니다

  var state = null;
  var profiles = { activeId: null, list: [] };   // 이 기기를 함께 쓰는 사용자들
  var memStore = {};                              // localStorage 를 못 쓸 때(사생활 보호 모드 등) 임시 보관
  var storageWarned = false;
  var quiz = null;          // 진행 중인 배틀
  var duel = null;          // 진행 중인 스페셜 1:1 대결
  var usage = { timer: null };  // 하루 30분 사용 시간 재는 시계
  var neukim = { open: false };  // 전체화면 뇌새김 암기
  var ui = { tab: 'voyage', studyGrade: 'g8', shopCat: 'all', pickChar: null, studyMode: 'cards', duelPick: false };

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
  // 🐾 함께 타고 있는 동료 목록 — equip.pets 가 기준, 예전 저장본(equip.pet 하나)도 읽습니다
  function isPetId(id) {
    if (typeof id !== 'string') return false;
    if (!window.shopItem) return id.indexOf('pet_') === 0;
    var it = window.shopItem(id);
    return !!(it && it.cat === 'pet');
  }
  function equippedPets() {
    var eq = state && state.equip;
    var out = [];
    if (!eq) return out;
    if (Object.prototype.toString.call(eq.pets) === '[object Array]') {
      for (var i = 0; i < eq.pets.length; i++) {
        var id = eq.pets[i];
        if (typeof id === 'string' && isPetId(id) && out.indexOf(id) < 0) out.push(id);
      }
    }
    if (!out.length && typeof eq.pet === 'string' && isPetId(eq.pet)) out.push(eq.pet);
    return out;
  }
  function petNames(list) {
    return list.map(function (id) {
      var it = window.shopItem(id);
      return it ? it.name : id;
    });
  }
  function bountyOf(st) {
    var cleared = 0;
    for (var k in st.grades) if (st.grades[k] && st.grades[k].clears) cleared += 1;
    return 1000000 + (st.stats.learnedTotal || 0) * 250000 + (st.stats.bosses || 0) * 1500000 +
      (st.stats.correct || 0) * 15000 + cleared * 800000 + (st.stats.duelWins || 0) * 3000000;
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
      equip: { pets: [], pet: null, weapon: null, haki: null, outfit: null, ship: null },
      learned: {},
      grades: {},
      island: 'g8',
      testVoyage: false,
      duelStage: 0,            // 스페셜 대결에서 PASS 한 단계 수 (0~6)
      blinkSpeed: 1500,
      stats: { correct: 0, wrong: 0, quizzes: 0, bestCombo: 0, bosses: 0, purchases: 0, learnedTotal: 0, duels: 0, duelWins: 0 },
      daily: { date: todayKey(), quiz: 0, comboBest: 0, learn: 0, correct: 0, buys: 0, claimed: {} },
      dailyUsedSec: 0,
      dailyUsedDate: todayKey(),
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
    out.equip = out.equip || { pets: [], pet: null, weapon: null, haki: null, outfit: null, ship: null };
    // 🐾 동료는 여러 마리 — 예전 저장본의 equip.pet(한 마리)을 equip.pets 배열로 옮겨 담습니다
    var eq = out.equip;
    var pets = [];
    if (Object.prototype.toString.call(eq.pets) === '[object Array]') {
      for (var pi = 0; pi < eq.pets.length; pi++) {
        var pid = eq.pets[pi];
        if (typeof pid === 'string' && isPetId(pid) && pets.indexOf(pid) < 0) pets.push(pid);
      }
    }
    if (!pets.length && typeof eq.pet === 'string' && isPetId(eq.pet)) pets.push(eq.pet);
    eq.pets = pets;
    eq.pet = pets[0] || null;      // 예전 코드가 읽는 대표 한 마리
    ['weapon', 'haki', 'outfit', 'ship'].forEach(function (s) { if (eq[s] === undefined) eq[s] = null; });
    if (typeof out.testVoyage !== 'boolean') out.testVoyage = false;
    // ⚔️ 스페셜 대결 단계 — 예전 저장본에는 없으므로 0(1단계부터)으로 옮겨 담습니다
    var ds = out.duelStage;
    if (typeof ds !== 'number' || !isFinite(ds)) ds = 0;
    ds = Math.floor(ds);
    if (ds < 0) ds = 0;
    if (ds > DUEL_LADDER.length) ds = DUEL_LADDER.length;
    out.duelStage = ds;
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
    // 하루 30분 사용 시간 — 날짜가 바뀌면 0부터 다시 잽니다
    if (typeof out.dailyUsedSec !== 'number' || !isFinite(out.dailyUsedSec) || out.dailyUsedSec < 0) out.dailyUsedSec = 0;
    out.dailyUsedSec = Math.min(DAILY_LIMIT_SEC, Math.round(out.dailyUsedSec));
    if (out.dailyUsedDate !== todayKey()) { out.dailyUsedSec = 0; out.dailyUsedDate = todayKey(); }
    return out;
  }

  /* ---------------- 저장소 · 여러 명 프로필 ---------------- */
  // localStorage 가 없거나 막혀도(사생활 보호 모드·용량 초과·깨진 값) 앱은 계속 돌아가야 합니다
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
  // 화면이 쓰는 state 를 지금 프로필에 그대로 연결합니다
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
      profiles: profiles.list.map(function (p) {
        return { id: p.id, state: p.state };
      })
    };
  }
  function profileSummary(p) {
    var st = p.state || {};
    var learned = st.stats && typeof st.stats.learnedTotal === 'number' ? st.stats.learnedTotal : 0;
    return { name: st.name || '선장', charId: st.charId || 'luffy', learned: learned, coins: st.coins || 0 };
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
      // 예전(한 명짜리) 저장본을 그대로 프로필 1로 옮겼습니다 — 동전·도감·진행이 그대로예요
      var legacy = parseJSON(storeGet(STORAGE_KEY));
      var migrated = null;
      try { migrated = legacy ? normalize(legacy) : defaultState(); } catch (e) { migrated = defaultState(); }
      list = [{ id: 'p1', state: migrated }];
      profiles.list = list;
      profiles.activeId = 'p1';
      state = migrated;
      if (legacy) save();  // 새 형식으로 한 번 적어 둠 (원래 값은 그대로 두고 읽기만)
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
      // 어떤 이유로든 읽기·해석이 실패하면 새 항해로 시작합니다 (앱이 멈추지 않게)
      profiles.list = [{ id: newProfileId(), state: defaultState() }];
      profiles.activeId = profiles.list[0].id;
      state = profiles.list[0].state;
    }
    if (!state.testVoyage && !isUnlocked(state.island)) state.island = 'g8';
    blink.speed = state.blinkSpeed || 1500;
    window.HP_STATE = state;
    return state;
  }

  function save() {
    var ok = true;
    try {
      ok = storeSet(PROFILE_KEY, JSON.stringify(storageEnvelope()));
    } catch (e) {
      ok = false;
      // 저장에 실패하면 원인을 남겨 두고 메모리로만 계속합니다
      try { storeSet(BROKEN_KEY, String((e && e.message) || e)); } catch (e2) { /* 무시 */ }
    }
    window.HP_STATE = state;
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
    if (duel) { duelTimerStop(); duel = null; }
    ui.tab = 'crew';
    ui.duelPick = false;
    save();
    return { ok: true, id: p.id };
  }
  function profileSwitch(id) {
    if (!id || id === profiles.activeId || profileIndex(id) < 0) return { ok: false, msg: '그 사용자를 찾지 못했어요.' };
    save();
    profiles.activeId = id;
    state = activeProfile().state;
    try { state = normalize(state); activeProfile().state = state; } catch (e) { /* 깨져도 그대로 진행 */ }
    blink.speed = state.blinkSpeed || 1500;
    blinkReset();
    quiz = null;
    if (duel) { duelTimerStop(); duel = null; }
    ui.studyGrade = isUnlocked(state.island) ? state.island : 'g8';
    ui.duelPick = false;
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
      if (duel) { duelTimerStop(); duel = null; }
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
  function step1Count(key) { return learnedIn(key); }
  function step1Done(key) { return learnedIn(key) >= STUDY_NEED; }
  function examReady(key) {
    if (!isUnlocked(key)) return false;
    return !!state.testVoyage || step1Done(key);
  }
  function ownedCount() {
    var n = 0;
    for (var k in state.owned) if (state.owned[k]) n += 1;
    return n;
  }
  function josa(word, withBatchim, withoutBatchim) {
    var s = String(word);
    if (!s.length) return s + withoutBatchim;
    var code = s.charCodeAt(s.length - 1);
    var hasBatchim = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
    return s + (hasBatchim ? withBatchim : withoutBatchim);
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
    if (typeof document === 'undefined') { return; }
    // 배지 숫자만 바꿔서 HUD 전체를 다시 그리지 않습니다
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
    // 켜 둔 채 자정을 넘기면 새 날 30분으로 다시 시작합니다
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
      '<div class="limit-ico">⏱️</div>' +
      '<h2>오늘의 30분 항해를 모두 마쳤어요!</h2>' +
      '<p>눈을 쉬게 해 주고 내일 00:00에 다시 출항해요 🌙</p>' +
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
    if (duel) { duelTimerStop(); duel = null; }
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
    var p = activeProfile();   // 지금 사용자만 처음으로 — 다른 사용자 기록은 그대로
    p.state = state;
    quiz = null;
    if (duel) { duelTimerStop(); }
    duel = null;
    ui.duelPick = false;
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
    { id: 'a_duel1', name: '해적 대결 승리', desc: '스페셜 대결에서 1승', reward: 200, metric: 'duelWins', target: 1 },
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
      case 'duelWins': return state.stats.duelWins || 0;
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
      '<h2>✨ 상형·깜빡이 공부라인</h2></div>' +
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
      '<button class="btn btn-learn btn-big" data-act="blink-learn">⭕ 외웠어요!</button>' +
      '</div>';
  }

  function blinkTimerStop() {
    if (blink.timer && typeof clearInterval === 'function') clearInterval(blink.timer);
    blink.timer = null;
  }
  // 붓 획순 단계는 획을 다 그릴 때까지 기다렸다가 넘어갑니다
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
    // 다음 단계에 맞춰 쉬는 시간을 다시 잡습니다 (붓 획순은 더 오래)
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
  // hanja_strokes.js 의 1024 좌표(y 위쪽)를 화면 좌표로 뒤집는 변환
  var BRUSH_FLIP = 'scale(1,-1) translate(0,-900)';
  var BRUSH_GAP = 90;      // 획과 획 사이 (ms)
  var BRUSH_END = 900;     // 마지막 획 뒤 여운 (ms)
  var BRUSH_CAP = 6000;    // 획이 많은 글자도 6초 안에 다 그립니다
  var brushSeq = 0;        // mask id 고유 번호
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
  // 획마다 시작 시각·길이를 잡습니다 (획이 길면 천천히)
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
    // 급수 획수와 그림 획 수가 다르면(艸·辶·廴·骨 셈법) 작게 알려 줍니다
    var stn = Number(st);
    var note = stn && stn !== plan.n ? '<span class="brush-note" title="급수 획수는 艸·辶·廴·骨을 더 세는 기준이에요">급수 ' + stn + '획</span>' : '';
    return '<div class="brush-bar">' + brushCountText(animate ? 0 : plan.n, plan.n) + note +
      '<span class="brush-done">✓ 완성!</span>' +
      '<button class="brush-again" data-act="brush-replay">🖌️ 획순 다시 보기</button></div>';
  }
  // 붓 획순 칸 (격자 종이 + 획 애니메이션 + 획 카운터 + 다시 보기)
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
        // 중심선만 있는 획(敎) — 굵은 붓 stroke 로 그립니다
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
  // 다시 보기 — 애니메이션을 처음부터 (DOM 이 있을 때만)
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
  // 지금 몇 번째 획을 쓰는지 숫자만 갱신합니다 (붓은 CSS 애니메이션이 그립니다)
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
        // 도감 시트에서는 획순이 끝나면 확인 버튼을 강조합니다
        var wrapEl = brushClock.box && brushClock.box.closest ? brushClock.box.closest('.sheet-brush-wrap') : null;
        var okBtn = wrapEl && wrapEl.querySelector ? wrapEl.querySelector('.sheet-ok') : null;
        if (okBtn && okBtn.classList) okBtn.classList.add('ready');
        brushClockStop();
      }
    }, 90);
    return plan;
  }
  // 붓 획순 단계가 화면에 나올 때 애니메이션을 처음부터 틀어 줍니다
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
  var nkLastAct = '';
  function neukimRefresh() {
    if (typeof document === 'undefined' || !neukim.open) return;
    var el = document.getElementById('neukim');
    if (!el) return;
    // 같은 글자면 강조 단계만 바꿔서 화면이 끊기지 않게 합니다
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
    // 🖌️ 붓 획순 단계로 들어올 때마다 처음부터 그립니다
    if (act === 'brush' && nkLastAct !== 'brush') {
      var wrap = el.querySelector ? el.querySelector('.nk-brush-wrap') : null;
      if (wrap) brushAutoPlay(wrap);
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

  /* ---------------- 퀴즈 진행 ---------------- */
  function startQuiz(gradeKey) {
    if (!isUnlocked(gradeKey)) return null;
    if (!examReady(gradeKey)) return null;
    if (usageLocked()) { openLimitModal(); return null; }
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

  /* ---------------- ⚔️ 스페셜 스테이지: 다른 해적과 1:1 대결 ---------------- */
  var DUEL_TIERS = {
    mate: { key: 'mate', label: '동료 해적', reward: 80, rivalDmg: 14, color: '#3f9a5a' },
    warlord: { key: 'warlord', label: '칠무해급', reward: 120, rivalDmg: 20, color: '#2d6b96' },
    yonko: { key: 'yonko', label: '사황급', reward: 180, rivalDmg: 26, color: '#c0392b' }
  };

  var DUEL_RIVALS = [
    { id: 'zoro', tier: 'mate', taunt: '삼도류로 승부다!' },
    { id: 'nami', tier: 'mate', taunt: '항해술로 이겨 줄게.' },
    { id: 'usopp', tier: 'mate', taunt: '용감한 저격수답게 한 방에!' },
    { id: 'chopper', tier: 'mate', taunt: '의사로서 널 치료해 줄게!' },
    { id: 'vivi', tier: 'mate', taunt: '사막의 왕녀를 얕보지 마!' },
    { id: 'bonney', tier: 'mate', taunt: '배가 부르면 힘도 세져!' },
    { id: 'sanji', tier: 'warlord', taunt: '발차기 한 방이면 충분해.' },
    { id: 'robin', tier: 'warlord', taunt: '고고학자의 지식을 보여 줄게.' },
    { id: 'jinbe', tier: 'warlord', taunt: '바다를 아는 자가 이긴다.' },
    { id: 'uta', tier: 'warlord', taunt: '노래로 널 잠재워 줄게!' },
    { id: 'kaido', tier: 'yonko', taunt: '하늘을 나는 사황 앞에 무릎 꿇어라.' },
    { id: 'bigmom', tier: 'yonko', taunt: '혼혼 열매의 여왕이 직접 상대해 주마.' }
  ];

  /* 6단계 사다리 — 이 순서대로 한 명씩 상대합니다.
     alts: 내 캐릭터가 그 상대와 같을 때 대신 나설 후보 (앞에서부터, 이미 쓴 상대는 건너뜀) */
  var DUEL_LADDER = [
    { id: 'nami', tier: 'mate', taunt: '항해술로 이겨 줄게.', alts: ['usopp', 'vivi', 'bonney', 'chopper'] },
    { id: 'sanji', tier: 'warlord', taunt: '발차기 한 방이면 충분해.', alts: ['robin', 'jinbe', 'uta'] },
    { id: 'zoro', tier: 'warlord', taunt: '삼도류로 승부다!', alts: ['jinbe', 'robin', 'sanji'] },
    { id: 'bigmom', tier: 'yonko', taunt: '혼혼 열매의 여왕이 직접 상대해 주마.', alts: ['kaido', 'shanks'] },
    { id: 'kaido', tier: 'yonko', taunt: '하늘을 나는 사황 앞에 무릎 꿇어라.', alts: ['shanks', 'bigmom'] },
    { id: 'shanks', tier: 'yonko', taunt: '사황의 패기를 보여 주지.', alts: ['kaido', 'bigmom', 'jinbe'] }
  ];

  var WEAPON_VERB = {
    weapon_sword: '해적 명검으로 바람을 가르며',
    weapon_twin: '쌍검을 회전시켜',
    weapon_pistol: '권총을 뽑아 겨누고',
    weapon_rifle: '저격총을 조준해',
    weapon_trident: '황금 삼지창을 휘둘러',
    weapon_axe: '해적 도끼를 내리치고'
  };
  var HAKI_VERB = {
    haki_buso: '팔에 무장색을 두르고',
    haki_kenbun: '견문색으로 기척을 읽고',
    haki_haoshoku: '패왕색 번개를 터뜨리며'
  };

  function duelTierOf(key) { return DUEL_TIERS[key] || DUEL_TIERS.mate; }
  function duelRivalInfo(id) {
    for (var i = 0; i < DUEL_RIVALS.length; i++) if (DUEL_RIVALS[i].id === id) return DUEL_RIVALS[i];
    return null;
  }
  function duelUnlocked() { return !!state.testVoyage || clearedCount() > duelStageIndex(); }
  function duelProgress() { return duelStageIndex(); }
  function duelStageMax() { return DUEL_LADDER.length; }
  function duelStageIndex() {
    var n = state && typeof state.duelStage === 'number' ? Math.floor(state.duelStage) : 0;
    if (!isFinite(n) || n < 0) n = 0;
    if (n > DUEL_LADDER.length) n = DUEL_LADDER.length;
    return n;
  }
  function charExists(id) {
    var list = window.CHARACTERS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return true;
    return false;
  }
  // 1~6단계 상대 명단 — 내 캐릭터와 같은 상대는 다른 후보로 바꿔 한 번도 겹치지 않게 합니다
  function duelLadder() {
    var used = {};
    if (state && state.charId) used[state.charId] = true;
    var out = [];
    for (var i = 0; i < DUEL_LADDER.length; i++) {
      var L = DUEL_LADDER[i];
      var cands = [L.id].concat(L.alts || []);
      var pick = null;
      for (var j = 0; j < cands.length; j++) {
        if (!used[cands[j]] && charExists(cands[j])) { pick = cands[j]; break; }
      }
      if (!pick) pick = L.id;
      used[pick] = true;
      var c = window.characterById(pick);
      var extra = duelRivalInfo(pick);
      // 대체 선수로 바뀌면 그 선수의 원래 급수를 따릅니다 (예: 사황급 자리에 온 징베는 칠무해급)
      var tierKey = (pick === L.id) ? L.tier : ((extra && extra.tier) || L.tier);
      var tier = duelTierOf(tierKey);
      var swapped = pick !== L.id;
      out.push({
        stage: i + 1, id: pick, name: c.name, role: c.role,
        tier: tier.key, tierLabel: tier.label, reward: tier.reward, rivalDmg: tier.rivalDmg,
        taunt: (swapped && extra && extra.taunt) ? extra.taunt : (L.taunt || (extra && extra.taunt) || ''),
        swapped: swapped
      });
    }
    return out;
  }
  function duelStageRival() {
    var idx = duelStageIndex();
    var ladder = duelLadder();
    return idx < ladder.length ? ladder[idx] : null;
  }
  // 다음 잠금을 풀어 줄 급수 — 지금까지 깬 섬 수만큼 앞의 급수가 필요합니다
  function duelNeededGrade() {
    var n = clearedCount();
    var gs = window.HANJA_GRADES || [];
    return n < gs.length ? gs[n] : null;
  }
  function duelRivals() {
    return DUEL_RIVALS.filter(function (r) { return r.id !== state.charId; });
  }
  function duelPool() {
    var keys = ['g8', 'g7', 'g6'].filter(function (k) { return isUnlocked(k); });
    return keys.length ? keys : ['g8'];
  }
  function makeDuelQuestions(n, rnd) {
    var pool = duelPool();
    var types = ['hun', 'hanja', 'sound', 'hun', 'hanja', 'sound', 'hun', 'hanja'];
    var out = [];
    for (var i = 0; i < n; i++) {
      var gk = pool[Math.floor(rnd() * pool.length)];
      var g = gradeOf(gk);
      var item = g.hanja[Math.floor(rnd() * g.hanja.length)];
      out.push(makeQuestion(gk, item, types[i % types.length], rnd));
    }
    return out;
  }
  function duelPlayerDamage() {
    var d = DUEL_BASE_DMG;
    if (state.equip.weapon) d += 8;
    if (state.equip.haki) d += 6;
    var pets = equippedPets().length;
    if (pets) d += Math.min(6, pets * 2);   // 동료 한 마리 +2, 여러 마리면 최대 +6
    if (state.equip.outfit) d += 1;
    return d;
  }
  function duelAttackLine(dmg) {
    var bits = [];
    if (state.equip.haki && HAKI_VERB[state.equip.haki]) bits.push(HAKI_VERB[state.equip.haki]);
    if (state.equip.weapon && WEAPON_VERB[state.equip.weapon]) bits.push(WEAPON_VERB[state.equip.weapon]);
    if (!bits.length) bits.push('맨주먹을 쥐고');
    var pets = petNames(equippedPets());
    return '⚔️ ' + bits.join(' ') + ' ' + josa(duel.rivalName, '을', '를') + ' 덮쳤어요! ' + dmg + ' 피해' +
      (pets.length ? ' · ' + pets.join(', ') + '도 함께 달려들었어요.' : '');
  }
  function duelPushLog(line) {
    if (!duel) return;
    duel.log.push(line);
    if (duel.log.length > 2) duel.log.shift();
  }

  function startDuel(rivalId) {
    if (usageLocked()) { openLimitModal(); return null; }
    if (!duelUnlocked()) return null;
    var rung = duelStageRival();
    if (!rung) return null;                          // 6단계까지 모두 PASS
    if (rivalId && rivalId !== rung.id) return null; // 이번 단계 상대만 도전할 수 있습니다
    var info = duelRivalInfo(rung.id);
    var c = window.characterById(rung.id);
    var tier = duelTierOf(rung.tier);
    var rnd = mulberry32(Date.now() % 2147483647);
    duel = {
      rivalId: rung.id, rivalName: c.name, rivalRole: c.role, tier: tier.key, tierLabel: tier.label,
      stage: rung.stage, stageTotal: duelStageMax(), passed: false,
      rivalHp: DUEL_HP, myHp: DUEL_HP, idx: 0, answered: false, finished: false, victory: false,
      correct: 0, wrong: 0, combo: 0, bestCombo: 0, coins: 0, timer: DUEL_TIME,
      lastOk: null, log: [], result: null, interval: null, taunt: rung.taunt || (info && info.taunt) || '',
      questions: makeDuelQuestions(DUEL_LEN, rnd)
    };
    ui.tab = 'voyage';
    ui.duelPick = false;
    duelTimerStart();
    return duel;
  }

  function duelTimerStart() {
    duelTimerStop();
    if (!duel || duel.finished || duel.answered) return null;
    if (typeof setInterval !== 'function') return null;
    duel.interval = setInterval(function () { duelTick(); }, 1000);
    return duel.interval;
  }
  function duelTimerStop() {
    if (duel && duel.interval !== null && typeof clearInterval === 'function') clearInterval(duel.interval);
    if (duel) duel.interval = null;
  }
  function updateDuelTimer() {
    if (typeof document === 'undefined' || !duel) return;
    var el = document.getElementById('duelTimer');
    if (!el) return;
    el.textContent = '⏱️ ' + duel.timer + '초';
    if (duel.timer <= 3) el.classList.add('warn'); else el.classList.remove('warn');
  }
  function duelTick() {
    if (!duel || duel.finished || duel.answered) return null;
    if (typeof document !== 'undefined' && document.visibilityState && document.visibilityState !== 'visible') return duel.timer;
    duel.timer -= 1;
    if (duel.timer <= 0) {
      duel.timer = 0;
      duelTimeUp();
    }
    updateDuelTimer();
    return duel.timer;
  }
  function duelTimeUp() {
    if (!duel || duel.finished || duel.answered) return null;
    var tier = duelTierOf(duel.tier);
    duel.answered = true;
    duel.lastOk = false;
    duel.wrong += 1;
    duel.combo = 0;
    duel.myHp = Math.max(0, duel.myHp - tier.rivalDmg);
    duelPushLog('⌛ 시간 초과! ' + duel.rivalName + '의 반격에 ' + tier.rivalDmg + ' 피해를 입었어요.');
    duelRoundEnd();
    return duel.myHp;
  }
  function duelRoundEnd() {
    if (!duel) return null;
    duelTimerStop();
    if (duel.rivalHp <= 0) { duel.finished = true; duel.victory = true; }
    else if (duel.myHp <= 0) { duel.finished = true; duel.victory = false; }
    else if (duel.idx >= duel.questions.length - 1) {
      duel.finished = true;
      duel.victory = duel.myHp > duel.rivalHp;
    }
    save();
    return { finished: duel.finished, victory: duel.victory };
  }

  function answerDuel(index) {
    if (!duel || duel.finished || duel.answered) return null;
    var q = duel.questions[duel.idx];
    var ok = index === q.answer;
    var tier = duelTierOf(duel.tier);
    duel.answered = true;
    duelTimerStop();
    var dmg = 0;
    if (ok) {
      dmg = duelPlayerDamage();
      duel.correct += 1;
      duel.combo += 1;
      if (duel.combo > duel.bestCombo) duel.bestCombo = duel.combo;
      duel.rivalHp = Math.max(0, duel.rivalHp - dmg);
      duel.coins += DUEL_HIT_COINS;
      state.coins += DUEL_HIT_COINS;
      state.stats.correct += 1;
      state.daily.correct += 1;
      if (duel.bestCombo > state.stats.bestCombo) state.stats.bestCombo = duel.bestCombo;
      if (duel.bestCombo > state.daily.comboBest) state.daily.comboBest = duel.bestCombo;
      duelPushLog(duelAttackLine(dmg));
    } else {
      duel.wrong += 1;
      duel.combo = 0;
      duel.myHp = Math.max(0, duel.myHp - tier.rivalDmg);
      state.stats.wrong += 1;
      duelPushLog('❌ 아쉬워요! ' + duel.rivalName + '의 반격에 ' + tier.rivalDmg + ' 피해!');
    }
    duel.lastOk = ok;
    var end = duelRoundEnd();
    return { ok: ok, dmg: dmg, explain: q.explain, finished: end.finished };
  }

  function nextDuelQuestion() {
    if (!duel) return null;
    if (duel.finished) return finishDuel();
    duel.idx += 1;
    duel.answered = false;
    duel.lastOk = null;
    duel.timer = DUEL_TIME;
    duelTimerStart();
    return duel;
  }

  function finishDuel() {
    if (!duel) return null;
    if (duel.result) return duel.result;
    var tier = duelTierOf(duel.tier);
    var bonus = 0;
    if (duel.victory) {
      bonus = tier.reward;
      if (duel.myHp === DUEL_HP) bonus += 40;
    }
    state.coins += bonus;
    state.stats.duels = (state.stats.duels || 0) + 1;
    if (duel.victory) state.stats.duelWins = (state.stats.duelWins || 0) + 1;
    // 이번 단계 상대를 이기면 PASS — 단계를 하나 올리고 다음 섬을 깰 때까지 잠깁니다
    var passed = false;
    if (duel.victory && !duel.passed) {
      var rung = duelStageRival();
      if (rung && rung.id === duel.rivalId && duelStageIndex() < duelStageMax()) {
        state.duelStage = duelStageIndex() + 1;
        passed = true;
      }
      duel.passed = true;
    }
    var nextRung = duelStageRival();
    var lockedNow = !duelUnlocked();
    var need = duelNeededGrade();
    duel.result = {
      victory: duel.victory, coins: duel.coins + bonus, bonus: bonus,
      correct: duel.correct, total: duel.questions.length,
      myHp: duel.myHp, rivalHp: duel.rivalHp, bestCombo: duel.bestCombo,
      duelWins: state.stats.duelWins || 0,
      stage: duel.stage, stageTotal: duel.stageTotal, passed: passed,
      rivalName: duel.rivalName, rivalId: duel.rivalId,
      passCount: duelStageIndex(), nextName: nextRung ? nextRung.name : '',
      lockedNow: lockedNow, needGrade: need ? need.label : ''
    };
    duel.finished = true;
    duelTimerStop();
    duelStopCeleb();
    if (duel.victory) {
      duel.celebrating = true;
      if (typeof setTimeout === 'function' && typeof requestAnimationFrame === 'function') {
        duelCelebTimer = setTimeout(function () {
          duelCelebTimer = null;
          if (duel && duel.celebrating) {
            duel.celebrating = false;
            render();
          }
        }, 3000);
      }
    }
    save();
    return duel.result;
  }

  var duelCelebTimer = null;
  function duelStopCeleb() {
    if (duelCelebTimer && typeof clearTimeout === 'function') clearTimeout(duelCelebTimer);
    duelCelebTimer = null;
  }
  function duelSkipCeleb() {
    duelStopCeleb();
    if (duel) duel.celebrating = false;
  }

  function quitDuel() {
    duelTimerStop();
    duelStopCeleb();
    duel = null;
    return null;
  }

  /* ---------------- 화면 ---------------- */
  function charName(id) { return window.characterById(id).name; }

  function hudHTML() {
    var c = window.characterById(state.charId);
    var badge = claimableCount();
    return '<header class="hud">' +
      '<button class="hud-me" data-act="tab" data-tab="crew" aria-label="선원 정보">' +
      '<span class="hud-ava">' + window.characterSVG({ id: state.charId, equip: state.equip, size: 40, noPets: true }) + '</span>' +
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
      /* STEP 1 바로 밀 — 도감 보기 · 뇌새김 암기 */
      '<div class="step-tools">' +
      '<button class="btn btn-ghost" data-act="study-go" data-key="' + g.key + '">📖 도감 보기</button>' +
      '<button class="btn btn-mint" data-act="blink-go" data-key="' + g.key + '">✨ 뇌새김 암기</button>' +
      '</div>' +
      '<div class="step step-exam' + (exam ? ' ready' : ' locked') + '">' +
      '<span class="step-tag">STEP 2</span>' +
      '<div class="step-body"><b>급수 시험</b>' +
      '<span class="step-desc">' + (locked
        ? '앞 섬 보스를 먼저 격파해야 이 섬 시험을 볼 수 있어요'
        : (exam ? '보스 · ' + g.boss + ' 격파 — 보스를 이기면 다음 섬이 열려요!' : '공부 ' + studied + '/' + STUDY_NEED + ' 완료 후 시험 가능')) + '</span>' +
      '</div>' +
      (exam
        ? '<button class="btn btn-gold step-btn" data-act="start-quiz" data-key="' + g.key + '">시험 보기</button>'
        : '<button class="btn btn-locked step-btn" data-act="study-go" data-key="' + g.key + '">' + (locked ? '🔒 잠김' : '🔒 공부 먼저') + '</button>') +
      '</div>' +
      (state.testVoyage ? '<p class="muted small">🧪 테스트 항해 중 — 공부·섬 잠금을 건너뛰고 모든 시험을 볼 수 있어요.</p>' : '') +
      '</div>';
  }

  function studyExamCTA(key) {
    var rdy = examReady(key);
    return '<div class="cta-row">' +
      (rdy
        ? '<button class="btn btn-gold" data-act="start-quiz" data-key="' + key + '">⚔️ STEP 2 · 급수 시험 보기</button>'
        : '<button class="btn btn-locked" data-act="study-need" data-key="' + key + '">🔒 STEP 2 시험 — 공부 ' + step1Count(key) + '/' + STUDY_NEED + '</button>') +
      '</div>';
  }

  /* --- 🎒 항해 홈 · 배 위 착용 바 --- */
  var SHIP_SLOTS = ['pet', 'weapon', 'haki', 'outfit', 'ship'];
  var SLOT_HEAD = { pet: '동료', weapon: '무기', haki: '패기', outfit: '의상', ship: '해적선' };

  function ownedItemsOf(slot) {
    return window.SHOP_ITEMS.filter(function (it) {
      return it.cat === slot && window.shopOwns(state, it.id);
    });
  }

  function shipWornCount() {
    var n = 0;
    SHIP_SLOTS.forEach(function (s) {
      if (s === 'pet') n += equippedPets().length;
      else if (state.equip && state.equip[s]) n += 1;
    });
    return n;
  }

  function shipEquipBarHTML() {
    var head = '<div class="se-head">' +
      '<span class="se-title">🎒 배 위 착용</span>' +
      '<span class="se-count">' + shipWornCount() + '종</span>' +
      '<button class="se-shop" data-act="tab" data-tab="shop">🛍️ 상점</button>' +
      '</div>';
    var groups = SHIP_SLOTS.map(function (slot) {
      return { slot: slot, list: ownedItemsOf(slot) };
    }).filter(function (gr) { return gr.list.length > 0; });

    if (!groups.length) {
      return '<div class="sea-equip empty">' + head +
        '<button class="se-cta" data-act="tab" data-tab="shop">🛍️ 상점에서 아이템 구경하기</button>' +
        '<p class="se-empty">산 아이템은 여기서 탭 한 번으로 배 위 캐릭터에게 입혀요</p></div>';
    }

    var chips = groups.map(function (gr) {
      return '<span class="se-slot">' + SLOT_HEAD[gr.slot] + '</span>' +
        gr.list.map(function (it) {
          var on = !!window.shopEquippedSlot(state, it.id);
          return '<button class="se-chip' + (on ? ' on' : '') + '" data-act="ship-equip" data-id="' + it.id + '" ' +
            'aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(it.name) + ' ' + (on ? '해제' : '착용') + '">' +
            '<span class="se-emo">' + it.emoji + '</span>' +
            '<span class="se-nm">' + esc(it.name) + '</span>' +
            '<span class="se-badge">' + (on ? '✓ 착용' : '　') + '</span>' +
            '</button>';
        }).join('');
    }).join('');

    return '<div class="sea-equip">' + head +
      '<div class="se-scroll">' + chips + '</div>' +
      '<p class="se-hint">탭하면 바로 입고 벗어요 · 동료는 여러 마리 함께 태울 수 있어요</p></div>';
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
      shipEquipBarHTML() +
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
      stepsHTML(g, locked) +
      '</div>' +
      duelCardHTML() +
      '</section>';
  }

  /* --- ⚔️ 스페셜 대결 카드 · 도전장 · 1:1 무대 --- */
  function duelCardHTML() {
    var un = duelUnlocked();
    var stage = duelStageIndex();
    var total = duelStageMax();
    var test = !!state.testVoyage;
    var rung = duelStageRival();
    var allPass = stage >= total;
    var need = duelNeededGrade();
    var note;
    if (allPass) {
      note = '🏆 ' + total + '단계 상대를 모두 PASS! 스페셜 대결을 완주했어요.';
    } else if (test && !un) {
      note = '🧪 테스트 미리보기 — ' + (stage + 1) + '단계 ' + rung.name + '과 미리 겨뤄 볼 수 있어요.';
    } else if (un) {
      note = (stage + 1) + '단계 상대 ' + josa(rung.name, '과', '와') + ' 1:1 승부! 이기면 PASS, 다음 상대는 새 섬을 깨면 열려요.';
    } else {
      note = '🔒 ' + (need ? need.label + '(' + (stage + 1) + '단계)를 완료하면 ' + (stage + 1) + '단계 ' + josa(rung.name, '이', '가') + ' 다시 열려요.' : '모든 섬을 깨면 열려요.');
    }
    var btnTxt = allPass ? '🏆 6단계 모두 PASS'
      : (un ? '도전장 펼치기 →' : '진행 상황 보기 →');
    return '<div class="duel-card' + (un ? ' on' : '') + (allPass ? ' done' : '') + '">' +
      '<div class="dc-top"><span class="dc-ico">⚔️</span>' +
      '<div class="dc-txt"><b>스페셜 대결</b><i>6단계 상대와 차례로 1:1 승부</i></div>' +
      '<span class="dc-prog' + (un ? ' on' : '') + '">' + (allPass ? 'ALL PASS' : 'PASS ' + stage + '/' + total) + '</span></div>' +
      '<p class="dc-note">' + note + '</p>' +
      '<div class="dc-bar"><span class="bar"><i style="width:' + Math.round(stage / total * 100) + '%;"></i></span>' +
      '<span class="dc-bar-label">' + stage + '/' + total + ' 단계 PASS</span></div>' +
      '<button class="btn ' + (un && !allPass ? 'btn-gold' : (allPass ? 'btn-locked' : 'btn-ghost')) + '" data-act="duel-open"' + (allPass ? ' disabled' : '') + '>' +
      btnTxt + '</button>' +
      '</div>';
  }

  function duelPickHTML() {
    var un = duelUnlocked();
    var stage = duelStageIndex();
    var total = duelStageMax();
    var need = duelNeededGrade();
    var head = '<div class="panel duel-pick-head">' +
      '<div class="panel-head"><div><span class="chip chip-duel">⚔️ 스페셜</span><h2>' + total + '단계 · 차례로 도전</h2></div>' +
      '<button class="mini" data-act="duel-close">✕ 닫기</button></div>' +
      '<p class="muted">1:1 승부 · 문제당 ' + DUEL_TIME + '초 · 정답이면 내 공격, 틀리거나 시간이 지나면 상대의 반격!</p>' +
      '<p class="muted">이긴 상대는 ✅ PASS로 남고, 다음 상대는 그 섬을 깨야 열려요.</p>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(stage / total * 100) + '%"></i></span>' +
      '<span class="bar-label">PASS ' + stage + '/' + total + ' 단계</span></div>' +
      (state.testVoyage ? '<span class="test-badge inline">🧪 테스트 미리보기</span>' : '') +
      '</div>';
    if (!un && !state.testVoyage) {
      head += '<div class="panel duel-locked"><div class="dl-ico">🔒</div><h3>지금은 대결장이 잠겨 있어요</h3>' +
        '<p class="muted">' + (need ? need.label + '(' + (stage + 1) + '단계) 보스를 격파하면 ' + (stage + 1) + '단계 상대가 열려요.' : '모든 섬을 깨면 열려요.') + '</p>' +
        '<p class="muted">아직 ' + stage + '/' + total + ' 단계 PASS · 🧪 테스트 항해를 켜면 미리 볼 수 있어요.</p>' +
        '<button class="btn btn-ghost" data-act="duel-close">항해로 돌아가기</button></div>';
    }
    var ladder = duelLadder();
    var rows = ladder.map(function (r, idx) {
      var cls = 'ladder-row';
      var right;
      if (idx < stage) {
        cls += ' pass';
        right = '<span class="pass-badge">✅ PASS</span>';
      } else if (idx === stage && un) {
        cls += ' now';
        right = '<button class="btn btn-gold rc-btn" data-act="duel-start" data-id="' + r.id + '">⚔️ 도전하기</button>';
      } else if (idx === stage) {
        cls += ' now locked';
        right = '<span class="lock-badge">🔒 ' + (need ? need.label : '다음 급수') + '(' + r.stage + '단계) 학습 완료 후 열림</span>';
      } else {
        cls += ' future';
        right = '<span class="lock-badge">🔒 이전 상대 PASS 후 도전</span>';
      }
      return '<article class="' + cls + '" style="--t:' + duelTierOf(r.tier).color + '">' +
        '<span class="ladder-no">' + r.stage + '</span>' +
        '<div class="rc-ava">' + window.characterSVG({ id: r.id, equip: null, size: 84 }) + '</div>' +
        '<div class="rc-body"><b>' + esc(r.name) + '</b><i>' + esc(r.role) + '</i>' +
        '<span class="tier-chip">' + r.tierLabel + '</span>' +
        '<span class="rc-taunt">“' + esc(r.taunt) + '”</span>' +
        '<span class="rc-reward">승리 +' + r.reward + '🪙</span></div>' +
        right + '</article>';
    }).join('');
    return '<section class="view view-duel">' + head + '<div class="ladder-list">' + rows + '</div></section>';
  }

  function duelSideHTML(kind) {
    var isMe = kind === 'me';
    var c = window.characterById(isMe ? state.charId : duel.rivalId);
    var hpv = isMe ? duel.myHp : duel.rivalHp;
    var pct = Math.round(hpv / DUEL_HP * 100);
    var name = isMe ? esc(state.name) : c.name;
    var sub = isMe ? c.name : c.role;
    return '<div class="duel-side ' + kind + '">' +
      '<div class="ds-head"><b>' + name + '</b><i>' + sub + '</i></div>' +
      '<div class="hpbar duel-hp"><i style="width:' + pct + '%"></i></div>' +
      '<span class="ds-hp">' + hpv + '/' + DUEL_HP + '</span>' +
      '<div class="ds-fig">' + window.characterSVG({ id: isMe ? state.charId : duel.rivalId, equip: isMe ? state.equip : null, size: 112 }) + '</div>' +
      '</div>';
  }

  function duelBattleHTML() {
    if (!duel) return voyageHTML();
    var rvC = window.characterById(duel.rivalId);
    var t = duelTierOf(duel.tier);
    if (duel.result && duel.celebrating) {
      var cr = duel.result;
      var myC = window.characterById(state.charId);
      return '<section class="view view-duel-battle">' +
        '<div class="duel-celeb-card">' +
        '<div class="duel-celeb-badge">🏴‍☠️ 스페셜 스테이지 승리! · 3초 축하</div>' +
        '<div class="duel-celeb-deck">' +
        '<div class="duel-celeb-sparkles" aria-hidden="true"><span>✨</span><span>🎉</span><span>⭐</span><span>💗</span><span>🏴‍☠️</span></div>' +
        '<div class="duel-celeb-pair">' +
        '<div class="duel-celeb-pirate me">' + window.characterSVG({ id: state.charId, size: 112, mood: 'joy' }) +
        '<div class="duel-celeb-legs" aria-hidden="true"><i></i><i></i></div><span>' + esc(myC.name) + '</span></div>' +
        '<div class="duel-celeb-arm" aria-hidden="true">🤝</div>' +
        '<div class="duel-celeb-pirate rv">' + window.characterSVG({ id: duel.rivalId, size: 112, mood: 'joy' }) +
        '<div class="duel-celeb-legs" aria-hidden="true"><i></i><i></i></div><span>' + esc(rvC.name) + '</span></div>' +
        '</div>' +
        '<div class="duel-celeb-wave" aria-hidden="true">🌊🌊🌊🌊🌊</div>' +
        '</div>' +
        '<button class="btn btn-ghost btn-small" data-act="duel-skip-celeb">PASS 바로 보기</button>' +
        '</div></section>';
    }
    if (duel.result) {
      var r = duel.result;
      var stageNote;
      if (r.victory && r.passed) {
        stageNote = '✅ ' + r.stage + '단계 PASS — ' + josa(r.rivalName, '을', '를') + ' 이겼어요!' +
          (r.passCount >= r.stageTotal
            ? ' 🏆 6단계 상대를 모두 PASS했어요!'
            : (r.lockedNow
              ? ' 🔒 다음 상대 ' + josa(r.nextName, '은', '는') + ' ' + josa(r.needGrade || '다음 급수', '을', '를') + ' 완료하면 다시 열려요.'
              : ' ⚔️ 다음 상대 ' + josa(r.nextName, '은', '는') + (state.testVoyage ? ' 테스트 항해라 바로 도전할 수 있어요.' : ' 바로 도전할 수 있어요.')));
      } else if (r.victory) {
        stageNote = '⚔️ 승리! 이미 PASS한 상대와 다시 겨뤄 동전을 벌었어요.';
      } else {
        stageNote = '💪 같은 상대에게 다시 도전할 수 있어요 — 기회는 그대로예요.';
      }
      var cta = r.victory
        ? '<button class="btn btn-gold" data-act="duel-quit">대결장으로</button>'
        : ('<button class="btn btn-gold" data-act="duel-again" data-id="' + duel.rivalId + '">다시 도전</button>' +
          '<button class="btn btn-ghost" data-act="duel-quit">대결장으로</button>');
      return '<section class="view view-duel-battle">' +
        '<div class="result-card duel-result' + (r.victory ? ' win' : '') + '">' +
        '<div class="result-emoji">' + (r.victory ? '🏴‍☠️' : '💨') + '</div>' +
        '<h2>' + (r.victory ? '승리! ' + josa(rvC.name, '을', '를') + ' 이겼어요' : '패배… ' + rvC.name + '에게 졌어요') + '</h2>' +
        '<p class="muted">' + r.stage + '단계 · ' + rvC.name + ' · ' + t.label + ' 대결</p>' +
        '<div class="result-grid">' +
        '<div><span>명중</span><b>' + r.correct + '/' + r.total + '</b></div>' +
        '<div><span>획득 동전</span><b>+' + r.coins + '🪙</b></div>' +
        '<div><span>승리 보너스</span><b>' + (r.bonus ? '+' + r.bonus : '0') + '</b></div>' +
        '<div><span>남은 HP</span><b>' + r.myHp + ' / ' + DUEL_HP + '</b></div>' +
        '</div>' +
        '<p class="unlock-note">' + stageNote + '</p>' +
        '<p class="unlock-note">🪙 대결 승리 ' + r.duelWins + '회 · 현상금이 올라갔어요!</p>' +
        '<div class="cta-row">' + cta + '</div>' +
        '</div></section>';
    }
    var q = duel.questions[duel.idx];
    var choices = q.choices.map(function (ch, idx) {
      var cls = 'choice';
      if (duel.answered) {
        if (idx === q.answer) cls += ' right';
        else cls += ' dim';
      }
      var label = q.type === 'hanja' ? '<span class="c-hanja">' + ch + '</span>'
        : q.type === 'stroke' ? '<span class="c-num">' + ch + '획</span>'
          : '<span class="c-text">' + esc(ch) + '</span>';
      return '<button class="' + cls + '" data-act="duel-choice" data-idx="' + idx + '"' + (duel.answered ? ' disabled' : '') + '>' + label + '</button>';
    }).join('');
    var logLine = duel.log.length ? duel.log[duel.log.length - 1] : '';
    return '<section class="view view-duel-battle">' +
      '<div class="duel-arena">' + duelSideHTML('me') +
      '<div class="duel-vs">VS</div>' + duelSideHTML('foe') + '</div>' +
      '<div class="duel-timer-row">' +
      '<span id="duelTimer" class="duel-timer' + (duel.timer <= 3 ? ' warn' : '') + '">⏱️ ' + duel.timer + '초</span>' +
      '<span class="duel-tname">' + duel.stage + '단계 · ' + rvC.name + ' · ' + t.label + '</span>' +
      '<button class="mini" data-act="duel-quit">그만두기</button></div>' +
      '<div class="qcard duel-qcard">' +
      '<div class="qmeta"><span class="chip">' + q.tag + '</span><span class="qnum">' + (duel.idx + 1) + ' / ' + duel.questions.length + '</span></div>' +
      '<div class="qprompt"><span class="q-main">' + q.prompt + '</span><span class="q-sub">' + q.sub + '</span></div>' +
      '<div class="choices">' + choices + '</div>' +
      '<div class="feedback' + (duel.answered ? (duel.lastOk ? ' good' : ' bad') : '') + '">' +
      (duel.answered ? esc(logLine) : '정답이면 내 공격! 틀리거나 ' + DUEL_TIME + '초가 지나면 반격을 받아요.') +
      '</div>' +
      (duel.answered ? '<button class="btn btn-gold btn-big" data-act="duel-next">' + (duel.finished ? '결과 보기' : '다음 문제 →') + '</button>' : '') +
      '</div></section>';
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
      return head + blinkHTML() + studyExamCTA(key) + '</section>';
    }

    return head +
      '<div class="panel">' +
      '<div class="panel-head"><div><span class="chip chip-grade" style="--g:' + g.color + '">' + g.label + '</span>' +
      '<h2>' + g.emoji + ' ' + g.name + '</h2></div>' +
      '<div class="studied">학습 <b>' + learned + '</b>/' + g.hanja.length + '</div></div>' +
      '<div class="bar-row"><span class="bar"><i style="width:' + Math.round(learned / g.hanja.length * 100) + '%;background:' + g.color + '"></i></span></div>' +
      '<div class="htiles">' + tiles + '</div>' +
      studyExamCTA(key) +
      '</div>' +
      '<div class="panel">' +
      '<h3 class="panel-title">📜 대표 한자어</h3>' +
      '<ul class="vocab">' + vocab + '</ul>' +
      '</div>' +
      '</section>';
  }

  /* --- 상점 --- */
  function shopHTML() {
    var eqChips = (function () {
      var out = [];
      var pets = equippedPets();
      if (pets.length) {
        pets.forEach(function (id) {
          var it = window.shopItem(id);
          out.push('<button class="eqchip on" data-act="unequip" data-slot="pet" data-id="' + id + '">' +
            (it ? it.emoji + ' ' + esc(it.name) : id) + ' ✕</button>');
        });
      } else {
        out.push('<span class="eqchip">🐾 동료 없음</span>');
      }
      ['weapon', 'haki', 'outfit', 'ship'].forEach(function (s) {
        var id = state.equip && state.equip[s];
        var it = id ? window.shopItem(id) : null;
        out.push(it
          ? '<button class="eqchip on" data-act="unequip" data-slot="' + s + '">' + it.emoji + ' ' + it.name + ' ✕</button>'
          : '<span class="eqchip">' + ({ weapon: '⚔️ 무기', haki: '🔥 패기', outfit: '👑 의상', ship: '🚢 해적선' }[s]) + ' 없음</span>');
      });
      return out.join('');
    })();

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
        btn = '<button class="btn btn-worn" data-act="unequip" data-slot="' + worn + '" data-id="' + it.id + '">착용 중 · 해제</button>';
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
    var profs = profiles.list.map(function (p) {
      var s = profileSummary(p);
      var on = p.id === profiles.activeId;
      var pc = window.characterById(s.charId);
      return '<li class="prof' + (on ? ' on' : '') + '">' +
        '<span class="prof-ava">' + window.characterSVG({ id: s.charId, equip: null, size: 44 }) + '</span>' +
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
        window.characterSVG({ id: ch.id, equip: null, size: 76 }) +
        '<span class="cp-name">' + ch.name + '</span></button>';
    }).join('');
    var eqRows = (function () {
      var out = [];
      var pets = equippedPets();
      if (pets.length) {
        pets.forEach(function (id) {
          var it = window.shopItem(id);
          out.push('<li><span>동물 동료' + (pets.length > 1 ? ' ' + (pets.indexOf(id) + 1) : '') + '</span>' +
            '<b>' + (it ? it.emoji + ' ' + esc(it.name) : id) + '</b>' +
            '<button class="mini" data-act="unequip" data-slot="pet" data-id="' + id + '">해제</button></li>');
        });
      } else {
        out.push('<li><span>동물 동료</span><b>—</b></li>');
      }
      ['weapon', 'haki', 'outfit', 'ship'].forEach(function (s) {
        var id = state.equip && state.equip[s];
        var it = id ? window.shopItem(id) : null;
        out.push('<li><span>' + ({ weapon: '무기', haki: '패기', outfit: '의상', ship: '해적선' }[s]) + '</span>' +
          '<b>' + (it ? it.emoji + ' ' + it.name : '—') + '</b>' +
          (it ? '<button class="mini" data-act="unequip" data-slot="' + s + '">해제</button>' : '') + '</li>');
      });
      return out.join('');
    })();
    var stat = function (label, val) { return '<div class="stat"><span>' + label + '</span><b>' + val + '</b></div>'; };
    return '<section class="view view-crew">' +
      '<div class="crew-hero"><div class="crew-figure">' + window.characterSVG({ id: state.charId, equip: state.equip, size: 220 }) + '</div>' +
      '<div class="crew-meta"><span class="chip chip-grade">' + c.role + '</span>' +
      '<h2>' + esc(state.name) + '</h2><p class="muted">' + c.tag + '</p>' +
      '<div class="name-edit"><input id="nameInput" maxlength="10" value="' + esc(state.name) + '" aria-label="해적 이름">' +
      '<button class="btn btn-small" data-act="set-name">저장</button></div></div></div>' +
      '<div class="panel"><h3 class="panel-title">👥 함께 쓰는 사용자 (' + profiles.list.length + '/' + MAX_PROFILES + ')</h3>' +
      '<p class="muted">이 기기를 여러 명이 쓸 때, 사용자마다 이름·선원·동전·도감·시험 진행이 따로 저장돼요.</p>' +
      '<ul class="proflist">' + profs + '</ul>' +
      '<button class="btn btn-mint" data-act="prof-add">+ 새 사용자 추가</button>' +
      '<p class="muted small">추가하면 그 사용자의 출항 준비(이름·선원 고르기)로 넘어가요.</p></div>' +
      '<div class="panel"><h3 class="panel-title">💰 내 기록</h3><div class="stats">' +
      stat('현상금', comma(bountyOf(state))) + stat('동전', comma(state.coins)) +
      stat('정답', state.stats.correct) + stat('정복한 섬', clearedCount() + '/6') +
      stat('대결 승리', (state.stats.duelWins || 0) + '승') +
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
        (r.victory && duelUnlocked() && duelStageRival()
          ? '<p class="unlock-note">⚔️ 스페셜 스테이지 ' + (duelStageIndex() + 1) + '단계(' + esc(duelStageRival().name) + ')가 열렸어요!</p>'
          : '') +
        '<div class="cta-row">' +
        (r.victory && duelUnlocked() && duelStageRival()
          ? '<button class="btn btn-gold" data-act="duel-open">⚔️ 스페셜 대결</button>'
          : '<button class="btn btn-gold" data-act="start-quiz" data-key="' + quiz.grade + '">다시 출항</button>') +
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
    if (ui.tab === 'voyage' && duel) return duelBattleHTML();
    if (ui.tab === 'voyage' && ui.duelPick) return duelPickHTML();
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
    // 배 위 착용 바를 옆으로 밀어 보던 위치를 유지합니다 (칩을 누를 때마다 처음으로 돌아가지 않게)
    var seBefore = view.querySelector ? view.querySelector('.se-scroll') : null;
    var seLeft = seBefore ? seBefore.scrollLeft : 0;
    view.innerHTML = viewHTML();
    if (seLeft) {
      var seAfter = view.querySelector ? view.querySelector('.se-scroll') : null;
      if (seAfter) seAfter.scrollLeft = seLeft;
    }
    var tb = document.getElementById('tab-slot');
    if (tb) tb.innerHTML = tabbarHTML();
    var ob = document.getElementById('onboard');
    if (ob) {
      // 이미 열려 있던 이름 입력값만 이어받습니다 (다른 사용자의 이름이 새 사용자에게 새지 않게)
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

  /* 상점 구매 — 사면 그 자리에서 바로 착용 （항해 홈 배 위에 입고 섬） */
  function buyItem(id) {
    var r = window.shopBuy(state, id);
    if (!r.ok) return r;
    state.daily.buys += 1;
    window.shopEquip(state, id);
    save();
    var many = equippedPets().length;
    var tail = r.item.cat === 'pet' && many > 1
      ? ' · 배 위에 동료 ' + many + '마리가 함께 타요'
      : ' · 배 위에 바로 착용했어요';
    r.msg = r.item.name + ' 구매 완료! −' + r.item.price + '🪙' + tail;
    return r;
  }

  /* 배 위에서 탭 한 번 — 그 자리에서 입고 벗습니다 */
  function shipEquipToggle(id) {
    var r = window.shopToggle(state, id);
    if (!r.ok) return r;
    save();
    var it = window.shopItem(id);
    var on = !!window.shopEquippedSlot(state, id);
    var many = equippedPets().length;
    r.msg = it
      ? it.name + (on
        ? (it.cat === 'pet' && many > 1 ? ' 착용! 배 위에서 동료 ' + many + '마리가 함께 항해해요' : ' 착용! 배 위에서 바로 보여요')
        : ' 해제했어요')
      : r.msg;
    return r;
  }

  function onClick(e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    var key = el.getAttribute('data-key');
    var id = el.getAttribute('data-id');
    var slot = el.getAttribute('data-slot');

    // 하루 30분을 다 쓴 날에는 새 학습·대결을 시작하지 않습니다
    if (usageLocked() && (act === 'start-quiz' || act === 'blink-go' || act === 'blink-play' || act === 'duel-start')) {
      openLimitModal();
      toast('오늘의 30분을 다 썼어요. 내일 다시 출항해요 🌙');
      return;
    }

    if (act === 'tab') {
      ui.tab = el.getAttribute('data-tab');
      if (ui.tab !== 'study') { blink.playing = false; blinkTimerStop(); }
      if (ui.tab !== 'voyage') {
        if (quiz && quiz.result) quiz = null;
        if (duel) duelTimerStop();
      } else if (duel && !duel.finished && !duel.answered) {
        duelTimerStart();
      }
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
    } else if (act === 'prof-add') {
      var padd = profileAdd();
      if (!padd.ok) { toast(padd.msg); return; }
      render();
      window.scrollTo(0, 0);
      toast('새 사용자를 추가했어요. 이름과 선원을 골라 주세요 🏴‍☠️');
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
    } else if (act === 'duel-open') {
      ui.duelPick = true;
      quiz = null;
      render();
      window.scrollTo(0, 0);
    } else if (act === 'duel-close') {
      ui.duelPick = false;
      render();
      window.scrollTo(0, 0);
    } else if (act === 'duel-start') {
      if (usageLocked()) { openLimitModal(); return; }
      if (!duelUnlocked()) {
        var dneed = duelNeededGrade();
        toast(dneed ? dneed.label + ' 보스를 격파하면 이 상대가 열려요 🔒' : '아직 이 상대에게 도전할 수 없어요 🔒');
        return;
      }
      var dq = startDuel(id);
      if (!dq) { toast('지금은 이 상대에게 도전할 수 없어요. 6단계 순서대로 도전해요 ⚔️'); return; }
      render();
      window.scrollTo(0, 0);
    } else if (act === 'duel-choice') {
      var dres = answerDuel(parseInt(el.getAttribute('data-idx'), 10));
      if (dres) beep(dres.ok);
      render();
    } else if (act === 'duel-next') {
      if (duel && duel.finished) finishDuel();
      else nextDuelQuestion();
      render();
      window.scrollTo(0, 0);
    } else if (act === 'duel-again') {
      if (!startDuel(id)) { toast('다음 상대는 새 섬을 깨면 열려요 ⚔️'); return; }
      render();
      window.scrollTo(0, 0);
    } else if (act === 'duel-skip-celeb') {
      duelSkipCeleb(); render();
    } else if (act === 'duel-quit') {
      quitDuel();
      ui.duelPick = true;
      render();
      window.scrollTo(0, 0);
      toast('대결장으로 돌아왔어요.');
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
      var r = buyItem(id);
      toast(r.msg);
      if (r.ok) render();
    } else if (act === 'ship-equip') {
      var rs = shipEquipToggle(id);
      toast(rs.msg);
      if (rs.ok) render();
    } else if (act === 'equip') {
      var r2 = window.shopEquip(state, id);
      save();
      toast(r2.msg);
      render();
    } else if (act === 'unequip') {
      var r3 = window.shopUnequip(state, slot, id);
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
        resetAll();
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
    document.addEventListener('click', onClick);
    // 하루 30분 사용 시간 — 보이는 동안에만 1초씩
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
      if (duel) duelTimerStop();
    }
  }

  window.makeQuiz = makeQuiz;
  window.claimMission = claimMission;
  window.learnHanja = learnHanja;
  window.__hp = {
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
    isUnlocked: isUnlocked, learnedIn: learnedIn, bountyOf: bountyOf, clearedCount: clearedCount,
    ownedCount: ownedCount, metricValue: metricValue, missionReady: missionReady,
    claimableCount: claimableCount, gradeState: gradeState, todayKey: todayKey,
    DAILY_MISSIONS: DAILY_MISSIONS, ACH_MISSIONS: ACH_MISSIONS, render: render,
    openSheet: openSheet, closeSheet: closeSheet, voyageHTML: voyageHTML, studyHTML: studyHTML, shopHTML: shopHTML,
    missionsHTML: missionsHTML, crewHTML: crewHTML, battleHTML: battleHTML,
    setTab: function (t) { ui.tab = t; render(); },
    clearQuiz: function () { quiz = null; },
    setStudyGrade: function (g) { ui.studyGrade = g; blinkReset(); },
    setShopCat: function (c) { ui.shopCat = c; },
    setStudyMode: function (m) { ui.studyMode = m; render(); },
    setTestVoyage: function (v) { state.testVoyage = !!v; save(); render(); },
    /* 하루 30분 제한 */
    usageTick: usageTick, usageTickBy: usageTickBy, usageStart: usageStart, usageStop: usageStop,
    usageLocked: usageLocked, usageRemaining: usageRemaining, usageUsed: usageUsed,
    usageClock: usageClock, usageBadgeHTML: usageBadgeHTML, usageBadge: usageBadgeHTML,
    limitModalHTML: limitModalHTML, openLimitModal: openLimitModal, closeLimitModal: closeLimitModal,
    onUsageLimit: onUsageLimit, resetAll: resetAll, DAILY_LIMIT_SEC: DAILY_LIMIT_SEC,
    /* STEP 1 공부 → STEP 2 시험 */
    STUDY_NEED: STUDY_NEED, step1Count: step1Count, step1Done: step1Done, examReady: examReady,
    stepsHTML: stepsHTML, studyExamCTA: studyExamCTA, studyHTML: studyHTML,
    /* 전체화면 뇌새김 */
    neukim: neukim, neukimHTML: neukimHTML, openNeukim: openNeukim, closeNeukim: closeNeukim,
    neukimRefresh: neukimRefresh, neukimBuild: neukimBuild, blinkLearnAndNext: blinkLearnAndNext, neukimSwipe: neukimSwipe,
    /* ⚔️ 스페셜 대결 */
    get duel() { return duel; },
    duelUnlocked: duelUnlocked, duelProgress: duelProgress, duelRivals: duelRivals,
    duelLadder: duelLadder, duelStageRival: duelStageRival, duelStageIndex: duelStageIndex,
    duelStageMax: duelStageMax, duelNeededGrade: duelNeededGrade,
    duelRivalInfo: duelRivalInfo, duelTierOf: duelTierOf, startDuel: startDuel,
    answerDuel: answerDuel, nextDuelQuestion: nextDuelQuestion, finishDuel: finishDuel,
    duelSkipCeleb: duelSkipCeleb,
    duelTick: duelTick, duelTimeUp: duelTimeUp, duelTimerStart: duelTimerStart, duelTimerStop: duelTimerStop,
    duelPlayerDamage: duelPlayerDamage, quitDuel: quitDuel, makeDuelQuestions: makeDuelQuestions,
    duelPickHTML: duelPickHTML, duelBattleHTML: duelBattleHTML, duelCardHTML: duelCardHTML,
    DUEL_RIVALS: DUEL_RIVALS, DUEL_TIERS: DUEL_TIERS, DUEL_HP: DUEL_HP, DUEL_TIME: DUEL_TIME,
    DUEL_LEN: DUEL_LEN, DUEL_UNLOCK: DUEL_UNLOCK, DUEL_LADDER: DUEL_LADDER, josa: josa,
    setDuelPick: function (v) { ui.duelPick = !!v; render(); },
    blink: blink, BLINK_SPEEDS: BLINK_SPEEDS, PHASES: PHASES,
    blinkHTML: blinkHTML, blinkStageHTML: blinkStageHTML, blinkDotsHTML: blinkDotsHTML,
    blinkGo: blinkGo, blinkStep: blinkStep, blinkToggle: blinkToggle, blinkSetSpeed: blinkSetSpeed,
    blinkLearn: blinkLearn, blinkReset: blinkReset, blinkItem: blinkItem,
    compareCardHTML: compareCardHTML, coastHTML: coastHTML, testToggleHTML: testToggleHTML,
    /* 🎒 배 위 착용 바 */
    shipEquipBarHTML: shipEquipBarHTML, shipEquipToggle: shipEquipToggle, buyItem: buyItem,
    SHIP_SLOTS: SHIP_SLOTS, shipWornCount: shipWornCount, ownedItemsOf: ownedItemsOf
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } else {
    load();
  }
})();
