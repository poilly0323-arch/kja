/* =========================================================
   app.js — 모찌와 함께: 나만의 언어 학습 (1인용)
   상태 저장(localStorage) · 홈/학습/스페셜/내 정보 화면 · 레슨 엔진
   예전 2인 저장값은 1번 플레이어 값만 그대로 이어받아요.
   ========================================================= */
(function () {
  'use strict';

  var DATA = window.LESSON_DATA;
  var KEY = 'mochicoco_v1';
  var DEFAULT_NAME = '진아';

  /* ---------------- 상태 ---------------- */
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function yesterdayStr() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function freshState() {
    return {
      v: 3,
      onboarded: false,
      name: '',            /* 내 이름 */
      char: 'mochi',       /* 내 캐릭터 */
      charName: '',        /* 캐릭터 별명 (비어 있으면 캐릭터 기본 이름) */
      lang: 'en',
      age: { en: 7, ja: 7 },   /* 연령 단계 (7~12세) */
      xp: 0,
      coins: 120,          /* 상점에서 쓰는 코인 (XP 와 따로!) */
      owned: {},           /* 산 아이템 */
      equip: { hat: null, face: null, outfit: null, prop: null, bg: null },
      streak: { n: 0, last: null },
      prog: { en: {}, ja: {} },
      daily: { date: todayStr(), lessons: 0, mission: false, unlocked: false, usedSec: 0 },
      demo: false,
      sound: true,
      game: {
        omok: { wins: 0, plays: 0 },
        chess: { wins: 0, plays: 0 }
      }
    };
  }

  /* 일일 학습 한도: 하루 40분 */
  var LIMIT_SEC = 40 * 60;
  var STARTER_COINS = 120;

  var S = freshState();

  function charIds() { return (window.Chars && window.Chars.ids) || ['mochi', 'coco']; }

  /* 배열(예전 2인 저장값)이면 첫 번째 값, 아니면 값 자체 */
  function firstOf(v, dflt) {
    if (Array.isArray(v)) return v.length ? v[0] : dflt;
    return v == null ? dflt : v;
  }
  function num(v, dflt) {
    var n = Number(v);
    return (typeof n === 'number' && isFinite(n)) ? n : dflt;
  }
  function txt(v) { return String(v == null ? '' : v).trim(); }

  /* 예전 2인 저장값 → 1인 저장값으로 옮겨요 */
  function migrate(saved) {
    var s = freshState();
    if (!saved || typeof saved !== 'object') return s;

    s.name = txt(firstOf(saved.name != null ? saved.name : saved.names, ''));
    var ids = charIds();
    var ch = firstOf(saved.chars != null ? saved.chars : saved.char, 'mochi');
    s.char = ids.indexOf(ch) >= 0 ? ch : 'mochi';
    s.charName = txt(firstOf(saved.charNames != null ? saved.charNames : saved.charName, ''));
    if (!s.charName) s.charName = window.Chars.name(s.char);

    s.lang = saved.lang === 'ja' ? 'ja' : 'en';
    s.sound = saved.sound !== false;
    s.onboarded = !!saved.onboarded;
    s.xp = Math.max(0, Math.round(num(firstOf(saved.xp, 0), 0)));

    /* 코인·아이템은 XP 와 따로 저장해요 (사면 XP 가 줄지 않아요) */
    s.coins = saved.coins == null ? STARTER_COINS : Math.max(0, Math.round(num(saved.coins, STARTER_COINS)));
    if (saved.owned && typeof saved.owned === 'object' && !Array.isArray(saved.owned)) {
      Object.keys(saved.owned).forEach(function (k) {
        if (saved.owned[k] && window.Shop && window.Shop.byId(k)) s.owned[k] = true;
      });
    }
    var eq = saved.equip;
    if (eq && typeof eq === 'object' && !Array.isArray(eq)) {
      ['hat', 'face', 'outfit', 'prop', 'bg'].forEach(function (slot) {
        var id = eq[slot];
        if (id && window.Shop && window.Shop.byId(id) && s.owned[id]) s.equip[slot] = id;
      });
    }

    /* 연령 단계 (7~12세) */
    var ages = saved.age;
    if (ages && typeof ages === 'object' && !Array.isArray(ages)) {
      ['en', 'ja'].forEach(function (k) {
        var a = Math.round(num(ages[k], 7));
        if (a >= 7 && a <= 12) s.age[k] = a;
      });
    }

    ['en', 'ja'].forEach(function (lang) {
      var src = saved.prog && saved.prog[lang];
      var mine = firstOf(src, null);
      if (mine && typeof mine === 'object' && !Array.isArray(mine)) s.prog[lang] = mine;
    });

    if (saved.streak && typeof saved.streak === 'object') {
      s.streak.n = Math.max(0, Math.round(num(saved.streak.n, 0)));
      s.streak.last = saved.streak.last || null;
    }

    var d = saved.daily;
    if (d && typeof d === 'object' && d.date === todayStr()) {
      var lessons = Math.max(0, Math.round(num(firstOf(d.lessons, 0), 0)));
      var opened = !!(d.mission || d.unlocked) || lessons >= 1; /* 레슨 1개를 마쳤다면 오늘 미션도 채운 것 */
      var used = Math.max(0, Math.min(LIMIT_SEC, Math.round(num(d.usedSec, 0))));
      s.daily = { date: d.date, lessons: lessons, mission: opened, unlocked: opened, usedSec: used };
    }
    s.demo = !!saved.demo;

    if (saved.game && typeof saved.game === 'object') {
      ['omok', 'chess'].forEach(function (k) {
        var g = saved.game[k];
        if (!g || typeof g !== 'object') return;
        s.game[k] = {
          wins: Math.max(0, Math.round(num(firstOf(g.wins, 0), 0))),
          plays: Math.max(0, Math.round(num(g.plays, 0)))
        };
        if (g.mode === 'ai' || g.mode === 'duo') s.game[k].mode = g.mode;
      });
    }
    return s;
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      S = migrate(JSON.parse(raw));
    } catch (e) { /* 저장된 값이 깨져 있으면 새로 시작 */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간이 없어도 앱은 계속 */ }
  }

  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t) {
      S.daily = { date: t, lessons: 0, mission: false, unlocked: false, usedSec: 0 };
      limitShown = false;
      save();
    }
    if (typeof S.daily.usedSec !== 'number' || !isFinite(S.daily.usedSec)) S.daily.usedSec = 0;
  }

  /* ---------------- 40분 일일 한도 ---------------- */
  var limitShown = false;
  var tickId = null;
  var saveTick = 0;

  function usedSec() { ensureDaily(); return Math.min(LIMIT_SEC, Math.max(0, S.daily.usedSec || 0)); }
  function leftSec() { return Math.max(0, LIMIT_SEC - usedSec()); }
  function limitReached() { return usedSec() >= LIMIT_SEC; }
  function two(n) { return n < 10 ? '0' + n : '' + n; }
  function mmss(sec) {
    sec = Math.max(0, Math.round(sec));
    return two(Math.floor(sec / 60)) + ':' + two(sec % 60);
  }
  function clockNow() {
    var d = new Date();
    return two(d.getHours()) + ':' + two(d.getMinutes());
  }

  function visibleNow() {
    if (typeof document === 'undefined') return true;
    if (document.hidden) return false;
    if (document.visibilityState && document.visibilityState !== 'visible') return false;
    return true;
  }

  function tick() {
    if (!visibleNow()) return;
    ensureDaily();
    if (S.daily.usedSec >= LIMIT_SEC) { updateTimeBadge(); return; }
    S.daily.usedSec = Math.min(LIMIT_SEC, (S.daily.usedSec || 0) + 1);
    saveTick++;
    if (saveTick % 5 === 0) save();
    updateTimeBadge();
    if (S.daily.usedSec >= LIMIT_SEC) reachLimit();
  }

  function startTimer() {
    if (tickId != null) return;
    if (typeof setInterval !== 'function') return;
    tickId = setInterval(tick, 1000);
  }

  function reachLimit() {
    if (limitShown) return;
    limitShown = true;
    save();
    if (L) closeLesson();
    if (gameApi) closeGame();
    render();
    showLimit();
    sfx('tap');
  }

  function updateTimeBadge() {
    var left = leftSec();
    var pct = Math.min(100, (usedSec() / LIMIT_SEC) * 100);
    var txt = mmss(left);
    var v = document.getElementById('timeVal');
    if (v) v.textContent = txt;
    var hv = document.getElementById('homeTimeVal');
    if (hv) hv.textContent = txt;
    var f1 = document.getElementById('timeFill');
    if (f1) f1.style.width = pct.toFixed(2) + '%';
    var f2 = document.getElementById('homeTimeFill');
    if (f2) f2.style.width = pct.toFixed(2) + '%';
    var wrap = document.getElementById('timePill');
    if (wrap) {
      wrap.className = 'time-pill' + (left <= 0 ? ' over' : (left <= 300 ? ' warn' : ''));
    }
    var note = document.getElementById('homeTimeNote');
    if (note) {
      note.textContent = left <= 0
        ? '오늘 40분을 모두 채웠어요 · 내일 00:00에 다시 채워져요'
        : '남은 ' + txt + ' 동안 마음껏 공부해요 · 내일 00:00에 40분이 새로 채워져요';
    }
  }

  /* ---------------- 사운드 (아주 작은 효과음) ---------------- */
  var AC = null;
  function beep(freq, dur, type, vol) {
    if (!S.sound) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!AC) AC = new Ctx();
      if (AC.state === 'suspended') AC.resume();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.value = 0.0001;
      o.connect(g); g.connect(AC.destination);
      var t = AC.currentTime;
      g.gain.exponentialRampToValueAtTime(vol || 0.05, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* 소리는 없어도 됩니다 */ }
  }
  function sfx(kind) {
    if (kind === 'ok') { beep(660, 0.12, 'sine', 0.05); setTimeout(function () { beep(880, 0.16, 'sine', 0.05); }, 90); }
    else if (kind === 'no') { beep(200, 0.18, 'triangle', 0.045); }
    else if (kind === 'win') { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { beep(f, 0.16, 'sine', 0.05); }, i * 110); }); }
    else if (kind === 'tap') { beep(440, 0.06, 'sine', 0.03); }
  }

  /* ---------------- 공용 ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function charId() {
    var ids = charIds();
    return ids.indexOf(S.char) >= 0 ? S.char : 'mochi';
  }
  function charName() {
    var v = txt(S.charName);
    return v || window.Chars.name(charId());
  }
  function charSvg(mood) { return window.Chars.svg(charId(), mood, equipped()); }
  function pname() { return txt(S.name) || DEFAULT_NAME; }
  /* 받침에 맞춰 '가/이' 붙이기 */
  function ga(name) {
    var s = String(name || '');
    if (!s) return s;
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return s + ((c - 0xAC00) % 28 > 0 ? '이' : '가');
    return s + '가';
  }
  /* 받침에 맞춰 '와/과' 붙이기 */
  function wa(name) {
    var s = String(name || '');
    if (!s) return s;
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return s + ((c - 0xAC00) % 28 > 0 ? '과' : '와');
    return s + '와';
  }
  /* 받침에 맞춰 '을/를' 붙이기 */
  function eul(name) {
    var s = String(name || '');
    if (!s) return s;
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return s + ((c - 0xAC00) % 28 > 0 ? '을' : '를');
    return s + '을';
  }
  function track(lang) { return DATA[lang]; }

  /* ---------------- 리스닝 · 스피킹 ---------------- */
  function ttsLang(lang) { return lang === 'ja' ? 'ja-JP' : 'en-US'; }
  function ttsOk() { return !!(window.Speech && window.Speech.ttsSupported); }
  function sttOk() { return !!(window.Speech && window.Speech.sttSupported); }

  function doSay(text, slow) {
    if (!text) return;
    var ok = window.Speech && window.Speech.speak(text, ttsLang(L && L.lang), slow ? 0.68 : 1);
    if (!ok) toast('이 브라우저에서는 소리를 들려드릴 수 없어요');
  }

  function sayRow(text, opts) {
    if (!text) return '';
    opts = opts || {};
    var attr = esc(text);
    return '<div class="say-row' + (opts.cls ? ' ' + opts.cls : '') + '">' +
      '<button class="say-btn" data-q="say" data-t="' + attr + '" aria-label="발음 듣기">🔊 ' + esc(opts.label || '듣기') + '</button>' +
      '<button class="say-btn slow" data-q="say" data-slow="1" data-t="' + attr + '" aria-label="천천히 듣기">🐢 천천히</button>' +
      '</div>';
  }

  /* 말하기 인식 상태 */
  var recog = null;
  function stopRecog() {
    if (recog) { try { recog.abort(); } catch (e) { /* 무시 */ } recog = null; }
    if (window.Speech && window.Speech.cancelRecognition) window.Speech.cancelRecognition();
  }

  var SPEAK_UNSUP = '이 브라우저는 음성 인식을 지원하지 않아요. 크롬 최신 버전이나 아이폰(iOS 14.5 이상)에서 사용할 수 있어요.';
  function praiseMsgs() {
    return [
      '발음 좋아요! ' + ga(charName()) + ' 박수 쳐요 👏',
      '잘 들려요! 이 표현은 이제 내 거예요 💛',
      '완벽해요! ' + ga(charName()) + ' 방방 뛰어요 🎉'
    ];
  }
  var closeMsgs = ['조금 다르게 들렸어요. 한 번 더 말해 볼까요?', '거의 다 왔어요! 천천히 또박또박 다시!'];
  var gentleMsgs = ['조금 다르게 들렸지만 괜찮아요! 다음에 한 번 더 말해 봐요 🌱', '소리 내어 말해 본 것만으로 충분해요 💛'];

  function speakErrMsg(code) {
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      return '마이크 사용을 허용해 주셔야 해요. 주소창 옆 자물쇠(설정)에서 마이크를 켜 주세요.';
    }
    if (code === 'no-speech') return '목소리가 잘 안 들렸어요. 마이크 가까이에서 또박또박 말해 볼까요?';
    if (code === 'audio-capture') return '마이크를 찾지 못했어요. 다른 앱이 마이크를 쓰고 있지 않은지 확인해 주세요.';
    if (code === 'network') return '음성 인식 서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.';
    return '음성 인식을 시작하지 못했어요. 잠시 뒤 다시 해 볼까요?';
  }
  function allLessons(lang) {
    var out = [];
    track(lang).units.forEach(function (u) {
      u.lessons.forEach(function (l) { out.push({ unit: u, lesson: l }); });
    });
    return out;
  }
  function isDone(lang, id) { return !!(S.prog[lang] && S.prog[lang][id]); }
  function doneCount(lang) {
    return allLessons(lang).filter(function (x) { return isDone(lang, x.lesson.id); }).length;
  }
  function nextLesson(lang) {
    var age = (S.age && S.age[lang]) || 7;
    var mine = stageLessons(lang, age);
    for (var i = 0; i < mine.length; i++) if (!isDone(lang, mine[i].lesson.id)) return mine[i];
    var all = allLessons(lang);
    for (var j = 0; j < all.length; j++) if (!isDone(lang, all[j].lesson.id)) return all[j];
    return mine[0] || all[0];
  }
  function missionDone() { return S.daily.lessons >= 1; }
  function missionProgress() {
    var done = missionDone() ? 1 : 0;
    return { done: done, total: 1, pct: done * 100 };
  }
  function specialOpen() { return !!(S.daily.unlocked || S.daily.mission || S.demo); }

  function toast(msg) {
    if (window.showToast) return window.showToast(msg);
    var box = $('#toast');
    if (!box) { box = document.createElement('div'); box.id = 'toast'; document.body.appendChild(box); }
    box.textContent = msg; box.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { box.classList.remove('show'); }, 2400);
  }

  /* ---------------- 화면 상태 ---------------- */
  var view = 'home';

  /* ---------------- 온보딩 ---------------- */
  var ob = null; /* 온보딩 중 임시 선택 (이름·캐릭터·별명) */

  function obInit() {
    ob = {
      chars: [charId()],
      names: [txt(S.name)],
      nicks: [charName()]
    };
  }

  function obVal(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  function obSync() {
    if (!ob) return;
    ob.names = [obVal('obName1')];
    ob.nicks = [obVal('obNick1')];
  }

  function obPickChar(id) {
    if (!ob || !window.Chars.has(id)) return;
    obSync();
    var oldDefault = window.Chars.name(ob.chars[0]);
    var wasDefault = !txt(ob.nicks[0]) || txt(ob.nicks[0]) === oldDefault;
    ob.chars = [id];
    if (wasDefault) ob.nicks = [window.Chars.name(id)];
    sfx('tap');
    renderOnboard();
  }

  function chCards() {
    return window.Chars.list().map(function (ch) {
      var on = ob.chars[0] === ch.id;
      return '<button class="ch-card' + (on ? ' on' : '') + '" data-action="ob-pick" data-char="' + ch.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + ch.defaultName + ' ' + ch.tag + '">' +
        '<i class="cc-check">✓</i>' +
        '<span class="cc-ava">' + window.Chars.svg(ch.id, 'happy') + '</span>' +
        '<b>' + ch.defaultName + '</b><span>' + ch.tag + '</span></button>';
    }).join('');
  }

  function obPerson() {
    var dflt = window.Chars.name(ob.chars[0]);
    return '' +
      '<div class="ob-person">' +
      '  <div class="ob-row">' +
      '    <span class="ob-ava">' + window.Chars.svg(ob.chars[0], 'happy') + '</span>' +
      '    <input id="obName1" class="ob-input" maxlength="8" value="' + esc(ob.names[0]) + '" placeholder="내 이름" />' +
      '  </div>' +
      '  <p class="ob-mini">내 캐릭터 고르기 · 별명</p>' +
      '  <div class="ch-strip">' + chCards() + '</div>' +
      '  <div class="nick-row">' +
      '    <label for="obNick1">별명</label>' +
      '    <input id="obNick1" class="ob-input" maxlength="8" value="' + esc(ob.nicks[0]) + '" placeholder="' + esc(dflt) + '" />' +
      '  </div>' +
      '</div>';
  }

  function renderOnboard() {
    if (!ob) obInit();
    var box = $('#onboard');
    box.classList.remove('hidden');
    var nick = txt(ob.nicks[0]) || window.Chars.name(ob.chars[0]);
    box.innerHTML = '' +
      '<div class="onboard-inner">' +
      '  <div class="onboard-chars solo">' +
      '    <div class="ob-char">' + window.Chars.svg(ob.chars[0], 'cheer') + '</div>' +
      '    <div class="ob-heart">✨</div>' +
      '  </div>' +
      '  <h1 class="onboard-title">' + esc(wa(nick)) + ' 함께</h1>' +
      '  <p class="onboard-sub">혼자서도 가볍게 즐기는 <b>무료</b> 언어 학습<br/>매일 레슨 1개를 마치면 <b>오목 · 체스</b>가 열려요</p>' +
      '  <div class="onboard-card">' +
      '    <label class="ob-label">내 이름과 캐릭터</label>' +
      obPerson() +
      '    <label class="ob-label" style="margin-top:16px">먼저 배울 언어</label>' +
      '    <div class="lang-switch" id="obLang">' +
      '      <button class="lang-btn' + (S.lang === 'en' ? ' on' : '') + '" data-action="ob-lang" data-lang="en"><b class="lg en">EN</b> 영어</button>' +
      '      <button class="lang-btn' + (S.lang === 'ja' ? ' on' : '') + '" data-action="ob-lang" data-lang="ja"><b class="lg ja">JA</b> 일본어</button>' +
      '    </div>' +
      '  </div>' +
      '  <button class="btn-primary btn-big" data-action="ob-start">시작하기</button>' +
      '  <p class="onboard-foot">하트 무제한 · 광고 없음 · 100% 무료 💛</p>' +
      '</div>';
  }

  function startApp() {
    obSync();
    var n = ob ? txt(ob.names[0]) : '';
    S.name = n || DEFAULT_NAME;
    S.char = window.Chars.has(ob && ob.chars[0]) ? ob.chars[0] : 'mochi';
    S.charName = txt(ob && ob.nicks[0]) || window.Chars.name(S.char);
    ob = null;
    S.onboarded = true;
    save();
    $('#onboard').classList.add('hidden');
    $('#main').classList.remove('hidden');
    view = 'home';
    render();
    sfx('win');
  }

  /* ---------------- 공통 조각 ---------------- */
  function tabbar() {
    var tabs = [
      { id: 'home', ico: '🏠', label: '홈' },
      { id: 'learn', ico: '📚', label: '학습' },
      { id: 'shop', ico: '🛍️', label: '상점' },
      { id: 'special', ico: '🎮', label: '스페셜' },
      { id: 'me', ico: '🙂', label: '내 정보' }
    ];
    return '<nav class="tabbar">' + tabs.map(function (t) {
      var badge = (t.id === 'special' && specialOpen()) ? '<i class="tab-dot"></i>' : '';
      return '<button class="tab' + (view === t.id ? ' on' : '') + '" data-action="nav" data-view="' + t.id + '">' +
        '<span class="tab-ico">' + t.ico + badge + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function topbar() {
    var left = leftSec();
    var pct = Math.min(100, (usedSec() / LIMIT_SEC) * 100);
    var state = left <= 0 ? ' over' : (left <= 300 ? ' warn' : '');
    return '<header class="topbar">' +
      '<div class="top-row">' +
      '<div class="brand"><span class="brand-mark">🐾</span><span class="brand-txt">' + esc(charName()) + '</span></div>' +
      '<div class="top-stats">' +
      '<span class="pill-stat fire" title="연속 학습">🔥 <b>' + S.streak.n + '</b></span>' +
      '<span class="pill-stat star" title="내 XP">⭐ <b>' + S.xp + '</b></span>' +
      '<span class="pill-stat coin" title="내 코인">🪙 <b>' + (S.coins || 0) + '</b></span>' +
      '</div>' +
      '<button class="who-chip" data-action="edit-profile" title="내 캐릭터·이름 바꾸기">' +
      '<span class="who-ava">' + charSvg('happy') + '</span>' +
      '<span class="who-name">' + esc(pname()) + '</span>' +
      '</button>' +
      '</div>' +
      '<div class="top-time">' +
      '<span class="time-pill' + state + '" id="timePill" title="오늘 남은 학습 시간">' +
      '<span class="tp-ico">⏱️</span><span class="tp-label">오늘 남은 시간</span>' +
      '<b class="tp-val" id="timeVal">' + mmss(left) + '</b><span class="tp-max">/ 40:00</span>' +
      '</span>' +
      '<span class="time-track"><i id="timeFill" style="width:' + pct.toFixed(2) + '%"></i></span>' +
      '</div>' +
      '</header>';
  }

  /* ---------------- 코인 · 꾸미기 ---------------- */
  function equipped() { return S.equip || {}; }
  function ownedCount() {
    var n = 0;
    Object.keys(S.owned || {}).forEach(function (k) { if (S.owned[k]) n++; });
    return n;
  }
  function addCoins(n) {
    S.coins = Math.max(0, Math.round((S.coins || 0) + n));
    return S.coins;
  }

  function equipItem(item) {
    if (!item) return;
    if (!S.equip) S.equip = { hat: null, face: null, outfit: null, prop: null, bg: null };
    S.equip[item.slot] = item.id;
    save();
    sfx('tap');
    render();
  }

  /* ---------------- 연령 단계 ---------------- */
  function stagesOf(lang) {
    var t = track(lang);
    return (t && t.stages) || [];
  }
  function stageMeta(lang, age) {
    var list = stagesOf(lang);
    for (var i = 0; i < list.length; i++) if (list[i].age === age) return list[i];
    return list[0] || null;
  }
  function stageOf(lang) {
    var want = S.age && S.age[lang];
    return stageMeta(lang, want) || { age: 7, label: '7세', level: '입문', sub: '', desc: '' };
  }
  function stageUnits(lang, age) {
    return track(lang).units.filter(function (u) { return (u.stage || 7) === age; });
  }
  function stageLessons(lang, age) {
    var out = [];
    stageUnits(lang, age).forEach(function (u) {
      u.lessons.forEach(function (l) { out.push({ unit: u, lesson: l }); });
    });
    return out;
  }
  function stageDone(lang, age) {
    return stageLessons(lang, age).filter(function (x) { return isDone(lang, x.lesson.id); }).length;
  }
  function flagOf(lang) {
    var t = track(lang);
    return (t && (t.flag || t.emoji)) || '🌍';
  }
  function stageBadge(lang, age) {
    var t = track(lang);
    var m = stageMeta(lang, age);
    var region = (t && t.region) ? t.region + ' ' : '';
    return flagOf(lang) + ' ' + region + ((m && m.label) || (age + '세'));
  }

  function missionCard() {
    var mp = missionProgress();
    var done = mp.done >= 1;
    return '<section class="card mission-card' + (done ? ' done' : '') + '">' +
      '<div class="card-head">' +
      '<div><h2 class="card-title">오늘의 미션</h2>' +
      '<p class="card-sub">' + (done ? '오늘 미션 완료! 스페셜 스테이지가 열렸어요 🎉' : '오늘 레슨 1개를 완료하면 스페셜 스테이지가 열려요') + '</p></div>' +
      '<div class="mission-emoji">' + (done ? '🏆' : '🎯') + '</div>' +
      '</div>' +
      '<div class="bar"><i class="bar-fill" style="width:' + mp.pct + '%"></i></div>' +
      '<div class="mission-rows">' + missionRow() + '</div>' +
      '<div class="mission-foot">' +
      '<button class="btn-primary btn-block" data-action="mission-start">' +
      (done ? '스페셜 스테이지 가기' : '레슨 시작하기') + '</button>' +
      '</div>' +
      '</section>';
  }

  function missionRow() {
    var ok = missionDone();
    var n = Math.min(S.daily.lessons, 1);
    return '<div class="mission-row' + (ok ? ' ok' : '') + '">' +
      '<span class="mr-ava">' + charSvg(ok ? 'celebrate' : 'idle') + '</span>' +
      '<span class="mr-name">' + esc(pname()) + '</span>' +
      '<span class="mr-count">' + n + '/1 레슨</span>' +
      '<i class="mr-check">' + (ok ? '✓' : '') + '</i>' +
      '</div>';
  }

  function langSwitch() {
    var t = track(S.lang);
    return '<div class="lang-wrap">' +
      '<div class="lang-switch">' +
      '<button class="lang-btn' + (S.lang === 'en' ? ' on' : '') + '" data-action="lang" data-lang="en"><b class="lg en">EN</b> 영어</button>' +
      '<button class="lang-btn' + (S.lang === 'ja' ? ' on' : '') + '" data-action="lang" data-lang="ja"><b class="lg ja">JA</b> 일본어</button>' +
      '</div>' +
      '<span class="lang-note">' + esc(t.sub) + ' · ' + allLessons(S.lang).length + '레슨</span>' +
      '</div>';
  }

  /* ---------------- 오늘의 학습 시간 카드 ---------------- */
  function timeCard() {
    var left = leftSec();
    var pct = Math.min(100, (usedSec() / LIMIT_SEC) * 100);
    var over = left <= 0;
    return '<section class="card time-card' + (over ? ' over' : '') + '">' +
      '<div class="tc-head">' +
      '<span class="tc-ico">' + (over ? '🌙' : '⏱️') + '</span>' +
      '<div class="tc-copy">' +
      '<h2 class="card-title">' + (over ? '오늘의 학습 시간 완료' : '오늘 학습 시간') + '</h2>' +
      '<p class="card-sub">매일 40분 · 내일 00:00에 다시 채워져요</p>' +
      '</div>' +
      '<b class="tc-val" id="homeTimeVal">' + mmss(left) + '</b>' +
      '</div>' +
      '<div class="bar tc-bar"><i class="bar-fill" id="homeTimeFill" style="width:' + pct.toFixed(2) + '%"></i></div>' +
      '<p class="tc-note" id="homeTimeNote">' + (over
        ? '오늘 40분을 모두 채웠어요 · 내일 00:00에 다시 채워져요'
        : '남은 ' + mmss(left) + ' 동안 마음껏 공부해요 · 내일 00:00에 40분이 새로 채워져요') + '</p>' +
      '</section>';
  }

  /* ---------------- 연령 단계 고르기 ---------------- */
  function stageStrip() {
    var lang = S.lang;
    var cur = stageOf(lang).age;
    return '<section class="card stage-card">' +
      '<div class="sc-head">' +
      '<div><h2 class="card-title">연령 단계</h2>' +
      '<p class="card-sub">' + esc(track(lang).sub || '') + ' · 7세부터 12세까지</p></div>' +
      '<span class="sc-badge">' + stageBadge(lang, cur) + '</span>' +
      '</div>' +
      '<div class="stage-row">' + stagesOf(lang).map(function (st) {
        var on = st.age === cur;
        var done = stageDone(lang, st.age);
        var total = stageLessons(lang, st.age).length;
        return '<button class="stage-chip' + (on ? ' on' : '') + '" data-action="stage" data-lang="' + lang + '" data-age="' + st.age + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<b>' + esc(st.label) + '</b><span>' + esc(st.level) + '</span>' +
          '<i class="st-dot" aria-hidden="true"></i>' +
          '<em>' + done + '/' + total + '</em>' +
          '</button>';
      }).join('') + '</div>' +
      '<p class="stage-desc">' + esc(stageOf(lang).desc || '') + '</p>' +
      '</section>';
  }

  /* ---------------- 홈 ---------------- */
  function renderHome() {
    ensureDaily();
    var nl = nextLesson(S.lang);
    var total = allLessons(S.lang).length;
    var done = doneCount(S.lang);
    var mp = missionProgress();
    var open = specialOpen();

    return '' +
      '<section class="hero card">' +
      '  <div class="hero-chars solo">' +
      '    <div class="hero-char hc-solo">' + charSvg('happy') + '</div>' +
      '  </div>' +
      '  <div class="hero-copy">' +
      '    <span class="hero-hi">안녕, ' + esc(pname()) + '! 🌷</span>' +
      '    <h1 class="hero-title">오늘도 한 입만<br/><span class="hl">같이 배워 볼까요?</span></h1>' +
      '    <p class="hero-sub">' + stageBadge(S.lang, stageOf(S.lang).age) + ' · ' + esc(nl.unit.title) + ' · ' + esc(nl.lesson.title) + '</p>' +
      '    <button class="hero-edit" data-action="edit-profile">✏️ 내 캐릭터·이름 바꾸기</button>' +
      '  </div>' +
      '</section>' +
      '<div class="free-badge"><span>♾️ 하트 무제한</span><span>🚫 광고 없음</span><span>💛 100% 무료</span></div>' +
      langSwitch() +
      timeCard() +
      missionCard() +
      stageStrip() +
      '<section class="card quick">' +
      '  <div class="quick-top">' +
      '    <div class="quick-ava">' + charSvg('think') + '</div>' +
      '    <div>' +
      '      <h3 class="quick-title">이어서 학습하기</h3>' +
      '      <p class="quick-sub">' + esc(nl.unit.title) + ' · ' + esc(nl.lesson.title) + ' · 1분이면 충분해요</p>' +
      '    </div>' +
      '  </div>' +
      '  <div class="quick-bar"><i style="width:' + Math.round((done / total) * 100) + '%"></i></div>' +
      '  <div class="quick-foot">' +
      '    <span class="quick-progress">' + done + '/' + total + ' 레슨 완료</span>' +
      '    <button class="btn-primary" data-action="lesson" data-lang="' + S.lang + '" data-unit="' + nl.unit.id + '" data-lesson="' + nl.lesson.id + '">레슨 시작 →</button>' +
      '  </div>' +
      '</section>' +
      '<section class="card special-teaser' + (open ? ' open' : '') + '">' +
      '  <div class="st-left">' +
      '    <div class="st-badge">' + (open ? 'OPEN' : 'LOCK') + '</div>' +
      '    <h3 class="st-title">스페셜 스테이지</h3>' +
      '    <p class="st-sub">' + (open ? '오목 · 체스로 한 판 어때요?' : '미션 ' + mp.done + '/1 · 미리 체험도 가능해요') + '</p>' +
      '  </div>' +
      '  <div class="st-games">' +
      '    <div class="st-game"><span class="mini-omok">' + miniOmok() + '</span><b>오목</b><i>15×15</i></div>' +
      '    <div class="st-game"><span class="mini-chess">' + miniChess() + '</span><b>체스</b><i>8×8</i></div>' +
      '  </div>' +
      '  <button class="btn-soft btn-block" data-action="nav" data-view="special">' + (open ? '지금 플레이' : '스테이지 보기') + ' →</button>' +
      '</section>' +
      '<p class="foot-note">모찌·코코·냥이·도리·퐁이·삐요는 이 앱만의 오리지널 캐릭터예요 · 인사·카페·여행 회화를 저작권 걱정 없이 🐾</p>';
  }

  function miniOmok() {
    var cells = '';
    for (var i = 0; i < 25; i++) {
      var stone = [6, 7, 12, 13, 18].indexOf(i) >= 0 ? 'b' : ([0, 1, 5, 11].indexOf(i) >= 0 ? 'w' : '');
      cells += '<i class="' + (stone ? 'ms ' + stone : '') + '"></i>';
    }
    return '<span class="mini-grid om">' + cells + '</span>';
  }
  function miniChess() {
    var pieces = { 0: '♜', 1: '♞', 2: '♝', 3: '♛', 4: '♚', 5: '♝', 6: '♞', 7: '♜', 8: '♟', 15: '♙', 63: '♖' };
    var cells = '';
    for (var i = 0; i < 64; i++) {
      var light = (Math.floor(i / 8) + (i % 8)) % 2 === 0;
      cells += '<i class="' + (light ? 'l' : 'd') + '">' + (pieces[i] || '') + '</i>';
    }
    return '<span class="mini-grid ch">' + cells + '</span>';
  }

  /* ---------------- 학습 ---------------- */
  function renderLearn() {
    var t = track(S.lang);
    var total = allLessons(S.lang).length;
    var done = doneCount(S.lang);
    var age = stageOf(S.lang).age;
    var units = stageUnits(S.lang, age);
    var sd = stageDone(S.lang, age);
    var stTotal = stageLessons(S.lang, age).length;
    var locked = limitReached();

    return '' +
      '<section class="page-head">' +
      '  <h1 class="page-title">' + esc(t.name) + ' 학습</h1>' +
      '  <p class="page-sub">' + esc(pname()) + ' · ' + done + '/' + total + ' 레슨 완료 · ' + esc(t.sub || '') + '</p>' +
      '</section>' +
      langSwitch() +
      (locked
        ? '<section class="card lock-banner"><b>🌙 오늘 학습 시간을 다 채웠어요</b><p>내일 00:00에 다시 열려요. 지금은 상점에서 꾸미기를 즐겨 보세요!</p></section>'
        : '') +
      '<section class="card stage-card">' +
      '  <div class="sc-head">' +
      '    <div><h2 class="card-title">연령 단계</h2>' +
      '    <p class="card-sub">' + esc(t.sub || '') + ' · 7세부터 12세까지</p></div>' +
      '    <span class="sc-badge">' + stageBadge(S.lang, age) + '</span>' +
      '  </div>' +
      '  <div class="stage-row">' + stagesOf(S.lang).map(function (st) {
        var on = st.age === age;
        return '<button class="stage-chip' + (on ? ' on' : '') + '" data-action="stage" data-lang="' + S.lang + '" data-age="' + st.age + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<b>' + esc(st.label) + '</b><span>' + esc(st.level) + '</span>' +
          '<i class="st-dot" aria-hidden="true"></i>' +
          '<em>' + stageDone(S.lang, st.age) + '/' + stageLessons(S.lang, st.age).length + '</em>' +
          '</button>';
      }).join('') + '</div>' +
      '  <p class="stage-desc"><b>' + esc(stageOf(S.lang).sub) + '</b><br/>' + esc(stageOf(S.lang).desc || '') + '</p>' +
      '  <div class="stage-prog"><div class="bar"><i class="bar-fill" style="width:' + Math.round((sd / (stTotal || 1)) * 100) + '%"></i></div>' +
      '  <span class="stage-prog-txt">' + esc(stageOf(S.lang).label) + ' 단계 ' + sd + '/' + stTotal + ' 레슨</span></div>' +
      '</section>' +
      '<div class="unit-list">' + units.map(function (u, ui) {
        var ud = u.lessons.filter(function (l) { return isDone(S.lang, l.id); }).length;
        var all = ud === u.lessons.length;
        return '<section class="card unit-card accent-' + u.accent + '">' +
          '<div class="unit-head">' +
          '  <div class="unit-ico">' + u.icon + '</div>' +
          '  <div class="unit-info">' +
          '    <h2 class="unit-title">' + esc(u.title) + '</h2>' +
          '    <p class="unit-desc">' + esc(u.desc) + ' · ' + ud + '/' + u.lessons.length + '</p>' +
          '  </div>' +
          '  <div class="unit-ring' + (all ? ' all' : '') + '">' + (all ? '★' : ui + 1) + '</div>' +
          '</div>' +
          '<div class="lesson-list">' + u.lessons.map(function (l, li) {
            var d = isDone(S.lang, l.id);
            var rec = d ? S.prog[S.lang][l.id] : null;
            return '<button class="lesson-item' + (d ? ' done' : '') + (locked ? ' locked' : '') + '" data-action="lesson" data-lang="' + S.lang + '" data-unit="' + u.id + '" data-lesson="' + l.id + '">' +
              '<span class="li-ico">' + (d ? '✓' : l.icon) + '</span>' +
              '<span class="li-txt"><b>' + (li + 1) + '. ' + esc(l.title) + '</b>' +
              '<i>' + (d ? (rec ? rec.correct + '/' + rec.total + ' 정답 · +' + rec.xp + ' XP' : '완료') : l.qs.length + '문제 · 약 2분') + '</i></span>' +
              '<span class="li-go">' + (locked ? '🌙' : (d ? '↻' : '▶')) + '</span>' +
              '</button>';
          }).join('') + '</div>' +
          '</section>';
      }).join('') + '</div>' +
      '<p class="foot-note">단계를 바꾸면 그 나이에 맞는 레슨이 열려요. 레슨마다 🎧 리스닝 · 🎤 스피킹 문제가 들어 있고, 틀려도 하트가 줄지 않아요 💛</p>';
  }

  /* ---------------- 스페셜 ---------------- */
  function renderSpecial() {
    ensureDaily();
    var mp = missionProgress();
    var open = specialOpen();

    var head = '<section class="page-head">' +
      '<h1 class="page-title">🎮 스페셜 스테이지</h1>' +
      '<p class="page-sub">오늘의 레슨을 마치면 열리는 나만의 놀이터</p>' +
      '</section>';

    if (limitReached()) {
      return head +
        '<section class="card lock-card limit-card">' +
        '  <div class="lock-art"><span class="lock-ico">🌙</span>' +
        '    <div class="lock-chars">' + charSvg('sad') + '</div>' +
        '  </div>' +
        '  <h2 class="lock-title">오늘의 학습 시간 완료</h2>' +
        '  <p class="lock-sub">오늘 40분 동안 열심히 공부했어요!<br/>눈을 쉬게 해 주고 내일 다시 만나요 🌙</p>' +
        '  <div class="bar"><i class="bar-fill" style="width:100%"></i></div>' +
        '  <p class="lock-note">오목·체스도 내일 00:00에 다시 열려요.</p>' +
        '  <button class="btn-soft btn-block" data-action="nav" data-view="shop">🛍️ 상점 구경하기</button>' +
        '</section>';
    }

    if (!open) {
      return head +
        '<section class="card lock-card">' +
        '  <div class="lock-art"><span class="lock-ico">🔒</span>' +
        '    <div class="lock-chars">' + charSvg('think') + '</div>' +
        '  </div>' +
        '  <h2 class="lock-title">아직 잠겨 있어요</h2>' +
        '  <p class="lock-sub">오늘 레슨 1개를 마치면 오목과 체스가 열려요.<br/>1분이면 충분해요!</p>' +
        '  <div class="bar"><i class="bar-fill" style="width:' + mp.pct + '%"></i></div>' +
        '  <div class="mission-rows">' + missionRow() + '</div>' +
        '  <button class="btn-primary btn-block" data-action="mission-start">미션 깨러 가기</button>' +
        '  <button class="btn-line btn-block" data-action="demo">미리 체험하기 (데모 해금)</button>' +
        '</section>' +
        '<section class="card demo-note">' +
        '<b>데모 해금이 뭐예요?</b>' +
        '<p>오늘 미션을 못 채워도 게임을 먼저 구경할 수 있는 스위치예요. 레슨을 마치면 매일 진짜 보상으로 열려요.</p>' +
        '</section>';
    }

    return head +
      '<section class="card open-banner">' +
      '  <div class="ob-chars">' + charSvg('celebrate') + '</div>' +
      '  <div class="ob-txt"><b>' + (S.daily.mission ? '오늘의 미션 완료!' : '데모 모드 ON') + '</b>' +
      '  <span>' + (S.daily.mission ? '스페셜 스테이지가 활짝 열렸어요 🎉' : '레슨을 마치면 내일도 열려요') + '</span></div>' +
      '</section>' +
      '<div class="game-cards">' +
      gameCard('omok', '오목', '다섯 알을 먼저 이어 보세요', S.game.omok) +
      gameCard('chess', '체스', '체크메이트를 노려 보세요', S.game.chess) +
      '</div>' +
      '<section class="card how-card">' +
      '  <h3 class="how-title">이렇게 놀아요</h3>' +
      '  <ul class="how-list">' +
      '    <li><b>' + esc(window.Chars.name(rivalChar())) + ' AI 대전</b> — 귀여운 AI와 한 판</li>' +
      '    <li><b>번갈아 두기</b> — 친구와 한 폰으로 번갈아 둬요</li>' +
      '    <li><b>무르기 · 다시</b> — 실수해도 괜찮아요</li>' +
      '  </ul>' +
      (S.demo && !S.daily.mission ? '<button class="btn-line btn-block" data-action="demo-off">데모 끄기</button>' : '') +
      '</section>';
  }

  function gameCard(id, name, sub, rec) {
    return '<button class="card game-card" data-action="play" data-game="' + id + '">' +
      '<div class="gc-art ' + id + '">' +
      (id === 'omok' ? miniOmok() : miniChess()) +
      '</div>' +
      '<div class="gc-body">' +
      '<h3 class="gc-title">' + name + '</h3>' +
      '<p class="gc-sub">' + sub + '</p>' +
      '<div class="gc-meta">' +
      '<span>내 전적 ' + rec.wins + '승</span>' +
      '<span>' + rec.plays + '판</span>' +
      '</div>' +
      '</div>' +
      '<span class="gc-go">▶</span>' +
      '</button>';
  }

  /* ---------------- 내 정보 ---------------- */
  function charMeta(id) {
    var arr = window.Chars.list();
    for (var i = 0; i < arr.length; i++) { if (arr[i].id === id) return arr[i]; }
    return arr[0];
  }

  function rivalChar() {
    var ids = charIds();
    for (var i = 0; i < ids.length; i++) if (ids[i] !== charId()) return ids[i];
    return 'coco';
  }

  function nmRow() {
    return '<div class="nm-row">' +
      '  <span class="nm-ava">' + charSvg('happy') + '</span>' +
      '  <span class="nm-tag">' + esc(charName()) + '</span>' +
      '  <input id="nm0" class="ob-input" maxlength="8" value="' + esc(pname()) + '" placeholder="내 이름" />' +
      '</div>';
  }

  function pickBlock() {
    var meta = charMeta(charId());
    return '<div class="pick-block">' +
      '  <div class="pick-head"><span class="pick-who">캐릭터 고르기</span>' +
      '  <span class="pick-note">' + esc(meta.desc) + '</span></div>' +
      '  <div class="ch-grid">' + window.Chars.list().map(function (ch) {
        var on = charId() === ch.id;
        return '<button class="ch-card' + (on ? ' on' : '') + '" data-action="pick-char" data-char="' + ch.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<i class="cc-check">✓</i>' +
          '<span class="cc-ava">' + window.Chars.svg(ch.id, 'happy') + '</span>' +
          '<b>' + ch.defaultName + '</b><span>' + ch.tag + '</span></button>';
      }).join('') + '</div>' +
      '  <div class="nick-row">' +
      '    <label for="cn0">별명</label>' +
      '    <input id="cn0" class="ob-input" maxlength="8" value="' + esc(charName()) + '" placeholder="' + esc(meta.defaultName) + '" />' +
      '  </div>' +
      '</div>';
  }

  function renderMe() {
    var meta = charMeta(charId());
    var doneEn = doneCount('en');
    var doneJa = doneCount('ja');
    var wins = S.game.omok.wins + S.game.chess.wins;
    return '' +
      '<section class="page-head">' +
      '  <h1 class="page-title">🙂 내 정보</h1>' +
      '  <p class="page-sub">이름과 캐릭터, 학습 기록을 관리해요</p>' +
      '</section>' +

      '<section class="card set-card name-card" id="secName">' +
      '  <div class="set-head"><h3 class="set-title">내 이름</h3><span class="set-badge">바로 반영</span></div>' +
      '  <p class="set-sub">레슨·미션·게임 어디에나 이 이름으로 불러요. (8자까지)</p>' +
      nmRow() +
      '  <div class="set-save"><button class="btn-primary btn-save" data-action="save-names">이름 저장</button></div>' +
      '</section>' +

      '<section class="card set-card" id="secChar">' +
      '  <div class="set-head"><h3 class="set-title">내 캐릭터</h3><span class="set-badge">6종</span></div>' +
      '  <p class="set-sub">마음에 드는 캐릭터를 터치하면 바로 바뀌어요. 별명도 정해 보세요.</p>' +
      '  <div class="ch-preview solo">' +
      '    <div class="chp"><div class="chp-ava">' + charSvg('happy') + '</div><b>' + esc(pname()) + '</b><span>' + esc(charName()) + '</span><small>' + esc(meta.desc) + '</small></div>' +
      '  </div>' +
      pickBlock() +
      '  <div class="set-save"><button class="btn-soft" data-action="save-char-names">별명 저장</button></div>' +
      '</section>' +

      '<section class="card set-card" id="secStage">' +
      '  <div class="set-head"><h3 class="set-title">학습 단계</h3><span class="set-badge">7~12세</span></div>' +
      '  <p class="set-sub">나이에 맞는 단계를 고르면 그 단계의 레슨이 학습 탭에 열려요.</p>' +
      (['en', 'ja']).map(function (lg) {
        var t = track(lg);
        var cur = (S.age && S.age[lg]) || 7;
        return '<div class="stage-lang-row">' +
          '<span class="sl-name">' + flagOf(lg) + ' ' + esc(t.name) + '</span>' +
          '<div class="stage-mini">' + stagesOf(lg).map(function (st) {
            return '<button class="stage-mini-chip' + (st.age === cur ? ' on' : '') + '" data-action="stage" data-lang="' + lg + '" data-age="' + st.age + '" aria-pressed="' + (st.age === cur ? 'true' : 'false') + '">' + esc(st.label) + '</button>';
          }).join('') + '</div>' +
          '</div>';
      }).join('') +
      '</section>' +

      '<section class="card set-card shop-mini">' +
      '  <div class="set-head"><h3 class="set-title">꾸미기 상점</h3><span class="set-badge">' + ownedCount() + '/50</span></div>' +
      '  <div class="mini-shop">' +
      '    <div class="ms-ava">' + charSvg('happy') + '</div>' +
      '    <div class="ms-txt"><b>🪙 ' + (S.coins || 0) + ' 코인</b>' +
      '    <p>산 아이템 ' + ownedCount() + '개 · 레슨을 마치면 코인이 쌓여요</p></div>' +
      '    <button class="btn-primary btn-sm" data-action="nav" data-view="shop">상점 가기</button>' +
      '  </div>' +
      '</section>' +

      '<section class="card stats-card">' +
      '  <h3 class="how-title">내 기록</h3>' +
      '  <div class="stat-grid">' +
      '    <div class="stat"><b>' + S.xp + '</b><span>모은 XP</span></div>' +
      '    <div class="stat"><b>' + (S.coins || 0) + '</b><span>내 코인</span></div>' +
      '    <div class="stat"><b>' + S.streak.n + '</b><span>연속 학습일</span></div>' +
      '    <div class="stat"><b>' + (doneEn + doneJa) + '</b><span>완료 레슨</span></div>' +
      '  </div>' +
      '  <p class="stat-note">영어 ' + doneEn + '/' + allLessons('en').length + ' · 일본어 ' + doneJa + '/' + allLessons('ja').length + ' 레슨 완료 · 게임 ' + wins + '승</p>' +
      '</section>' +

      '<section class="card couple-card">' +
      '  <h3 class="how-title">앱 설정</h3>' +
      '  <div class="tg-row">' +
      '    <div><b>효과음</b><p class="tg-sub">정답·돌 놓는 소리</p></div>' +
      '    <button class="switch' + (S.sound ? ' on' : '') + '" data-action="toggle-sound" aria-label="효과음" aria-pressed="' + (S.sound ? 'true' : 'false') + '"><i></i></button>' +
      '  </div>' +
      '</section>' +

      '<section class="card danger-card">' +
      '  <h3 class="how-title">학습 기록 초기화</h3>' +
      '  <p class="share-sub">XP, 레슨 기록, 오늘 미션이 모두 사라져요. 되돌릴 수 없어요.</p>' +
      '  <button class="btn-line btn-block" data-action="reset-arm">' + (resetArmed ? '정말 초기화할까요? 한 번 더 누르세요' : '기록 초기화') + '</button>' +
      '</section>' +
      '<p class="foot-note">모찌·코코·냥이·도리·퐁이·삐요 v3.0 · 7~12세 단계 학습 · 꾸미기 상점 50종 · 하루 40분 · 이 앱의 캐릭터·문장은 모두 오리지널이며 특정 작품과 무관해요.</p>';
  }

  var resetArmed = false;

  /* ---------------- 🛍️ 상점 ---------------- */
  var shopCat = 'all';
  var shopArm = null;

  function shopItems() { return (window.Shop && window.Shop.list()) || []; }
  function shopSlotName(slot) {
    var m = window.Shop && window.Shop.slotMeta(slot);
    return m ? m.name : slot;
  }

  function shopCard(it) {
    var owned = !!(S.owned && S.owned[it.id]);
    var on = equipped()[it.slot] === it.id;
    var one = {};
    one[it.slot] = it.id;
    var arm = shopArm === it.id;
    var btn;
    if (!owned) {
      btn = '<button class="si-btn buy' + (arm ? ' arm' : '') + '" data-action="shop-buy" data-id="' + it.id + '">' +
        (arm ? '한 번 더! 🪙 ' + it.price : '🪙 ' + it.price + ' 구매') + '</button>';
    } else if (on) {
      btn = '<button class="si-btn off" data-action="shop-unequip" data-id="' + it.id + '">벗기</button>';
    } else {
      btn = '<button class="si-btn wear" data-action="shop-equip" data-id="' + it.id + '">착용하기</button>';
    }
    return '<div class="shop-item' + (owned ? ' owned' : '') + (on ? ' on' : '') + '">' +
      '<span class="si-ava">' + window.Chars.svg(charId(), 'happy', one) + '</span>' +
      '<b class="si-name">' + esc(it.name) + '</b>' +
      '<i class="si-slot">' + esc(shopSlotName(it.slot)) + '</i>' +
      (on ? '<span class="si-on">착용 중</span>' : '') +
      btn +
      '</div>';
  }

  function renderShop() {
    var all = shopItems();
    var eq = equipped();
    var cats = [{ id: 'all', name: '전체', ico: '✨' }].concat((window.Shop && window.Shop.SLOTS) || []);
    var list = shopCat === 'all' ? all : all.filter(function (it) { return it.slot === shopCat; });
    var worn = [];
    ((window.Shop && window.Shop.SLOTS) || []).forEach(function (sl) {
      var id = eq[sl.id];
      if (id) worn.push({ slot: sl.name, name: window.Shop.nameOf(id) });
    });
    var ownN = ownedCount();

    return '' +
      '<section class="page-head">' +
      '  <h1 class="page-title">🛍️ 꾸미기 상점</h1>' +
      '  <p class="page-sub">코인으로 ' + esc(eul(charName())) + ' 꾸며 보세요 · 50가지 아이템</p>' +
      '</section>' +

      '<section class="card shop-hero">' +
      '  <div class="sh-preview">' + charSvg('happy') + '</div>' +
      '  <div class="sh-info">' +
      '    <div class="sh-coins"><span class="sh-coin-ico">🪙</span><b>' + (S.coins || 0) + '</b><span>코인</span></div>' +
      '    <p class="sh-owned">산 아이템 <b>' + ownN + '</b>/50 개</p>' +
      '    <div class="sh-worn">' + (worn.length
        ? worn.map(function (w) { return '<span class="sh-chip">' + esc(w.name) + '</span>'; }).join('')
        : '<span class="sh-chip empty">아직 아무것도 안 걸쳤어요</span>') + '</div>' +
      '  </div>' +
      '</section>' +

      '<div class="shop-cats">' + cats.map(function (c) {
        var cnt = c.id === 'all' ? all.length : all.filter(function (it) { return it.slot === c.id; }).length;
        return '<button class="shop-cat' + (shopCat === c.id ? ' on' : '') + '" data-action="shop-cat" data-cat="' + c.id + '">' +
          '<span>' + (c.ico || '✨') + '</span>' + esc(c.name) + '<i>' + cnt + '</i></button>';
      }).join('') + '</div>' +

      '<div class="shop-grid">' + list.map(shopCard).join('') + '</div>' +

      '<section class="card shop-tip">' +
      '  <b>🪙 코인은 이렇게 모아요</b>' +
      '  <p>레슨을 마치면 <b>+20~40 코인</b>, 스페셜 게임을 하면 <b>+10~30 코인</b>을 받아요. XP 는 그대로 쌓이고, 코인만 따로 줄어들어요.</p>' +
      '</section>' +
      '<p class="foot-note">코인은 학습을 마칠수록 쌓여요 · 한 자리에는 하나만 착용할 수 있어요 💛</p>';
  }

  /* ---------------- 렌더 ---------------- */
  function render() {
    ensureDaily();
    var box = $('#view');
    var body = '';
    if (view === 'home') body = renderHome();
    else if (view === 'learn') body = renderLearn();
    else if (view === 'shop') body = renderShop();
    else if (view === 'special') body = renderSpecial();
    else if (view === 'me') body = renderMe();
    box.innerHTML = '<div class="view-inner">' + body + '</div>';
    var tb = $('#topbarSlot');
    tb.innerHTML = topbar();
    var nav = $('#tabbarSlot');
    nav.innerHTML = tabbar();
    updateTimeBadge();
    try { document.title = wa(charName()) + ' 함께 — 무료 언어 학습'; } catch (e) { /* 무시 */ }
    window.scrollTo(0, 0);
  }

  /* 설정 화면에서 값을 바꿀 때는 스크롤 위치를 지켜요 */
  function renderKeep() {
    var y = 0;
    try {
      y = window.pageYOffset || (document.documentElement && document.documentElement.scrollTop) || 0;
    } catch (e) { /* 값을 못 읽으면 맨 위로 */ }
    render();
    try { window.scrollTo(0, y); } catch (e) { /* 무시 */ }
  }

  /* =========================================================
     레슨 엔진
     ========================================================= */
  var L = null;

  function findLesson(lang, unitId, lessonId) {
    var t = track(lang);
    for (var i = 0; i < t.units.length; i++) {
      if (t.units[i].id !== unitId) continue;
      for (var j = 0; j < t.units[i].lessons.length; j++) {
        if (t.units[i].lessons[j].id === lessonId) return t.units[i].lessons[j];
      }
    }
    return null;
  }

  function startLesson(lang, unitId, lessonId) {
    if (limitReached()) { showLimit(); return; }
    var lesson = findLesson(lang, unitId, lessonId);
    if (!lesson) { toast('레슨을 찾지 못했어요'); return; }
    stopRecog();
    if (window.Speech) { window.Speech.stop(); window.Speech.unlock(); }
    L = {
      lang: lang,
      unitId: unitId,
      lesson: lesson,
      qs: lesson.qs,
      i: 0,
      correct: 0,
      total: lesson.qs.length,
      phase: 'ask',
      picked: -1,
      built: [],
      bank: [],
      match: null,
      wrongPair: null,
      finished: false,
      gems: 0
    };
    prepareQuestion();
    $('#lesson').classList.remove('hidden');
    $('#lesson').classList.add('open');
    renderLesson();
  }

  function prepareQuestion() {
    var q = L.qs[L.i];
    stopRecog();
    if (window.Speech) window.Speech.stop();
    L.phase = 'ask';
    L.picked = -1;
    L.built = [];
    L.wrongPair = null;
    L.autoSaid = false;
    L.saidOnce = false;
    L.lastMsg = '';
    L.lastIcon = '';
    L.spk = { st: 'idle' };
    if (q.type === 'build') {
      L.bank = q.answer.map(function (w) { return w; }).concat(q.extra || []);
      L.bank = shuffleArr(L.bank);
    }
    if (q.type === 'match') {
      L.match = {
        left: q.pairs.map(function (p, i) { return { t: p[0], i: i, done: false }; }),
        right: shuffleArr(q.pairs.map(function (p, i) { return { t: p[1], i: i, done: false }; })),
        sel: -1
      };
    }
  }

  function shuffleArr(a) {
    var b = a.slice();
    for (var i = b.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = b[i]; b[i] = b[j]; b[j] = t;
    }
    return b;
  }

  /* 단어 카드: 중복 단어도 순서대로 "사용됨" 표시 */
  function bankUsage() {
    var counts = {};
    L.built.forEach(function (w) { counts[w] = (counts[w] || 0) + 1; });
    return L.bank.map(function (w) {
      if ((counts[w] || 0) > 0) { counts[w]--; return true; }
      return false;
    });
  }

  /* 화면 전체를 다시 그리지 않고 카드만 갱신 (탭이 항아리지 않게) */
  function refreshBuildDom() {
    var row = document.querySelector('.answer-row');
    if (row) {
      row.innerHTML = L.built.length
        ? L.built.map(function (w, i) {
          return '<button class="word in" data-q="built" data-i="' + i + '">' + esc(w) + '</button>';
        }).join('')
        : '<span class="answer-hint">단어를 눌러 문장을 만들어 보세요</span>';
    }
    var bankEl = document.querySelector('.bank');
    if (bankEl) {
      var flags = bankUsage();
      Array.prototype.forEach.call(bankEl.children, function (btn, i) {
        if (flags[i]) btn.classList.add('used'); else btn.classList.remove('used');
      });
    }
    var checkBtn = document.querySelector('[data-q="check"]');
    if (checkBtn) checkBtn.classList.toggle('dim', !L.built.length);
  }

  function refreshMatchDom() {
    var lefts = document.querySelectorAll('[data-q="ml"]');
    var rights = document.querySelectorAll('[data-q="mr"]');
    Array.prototype.forEach.call(lefts, function (el, i) {
      el.classList.toggle('done', !!(L.match && L.match.left[i] && L.match.left[i].done));
      el.classList.toggle('sel', !!(L.match && L.match.sel === i));
    });
    Array.prototype.forEach.call(rights, function (el, i) {
      el.classList.toggle('done', !!(L.match && L.match.right[i] && L.match.right[i].done));
    });
  }

  function lessonHeader() {
    var pct = Math.round((L.i / L.total) * 100);
    return '<div class="lesson-top">' +
      '<button class="icon-btn" data-q="close" aria-label="닫기">✕</button>' +
      '<div class="prog"><i class="prog-fill" style="width:' + pct + '%"></i></div>' +
      '<span class="prog-txt">' + Math.min(L.i + 1, L.total) + '/' + L.total + '</span>' +
      '</div>';
  }

  function charReaction(mood) {
    return '<div class="fb-char">' + charSvg(mood) + '</div>';
  }

  /* ---------------- 리스닝 카드 ---------------- */
  function listenZone(q) {
    if (!ttsOk()) {
      return '<div class="listen-zone fallback">' +
        '<p class="listen-warn">이 브라우저에서는 소리를 들려드릴 수 없어요.<br/>문장을 보고 답해 주세요.</p>' +
        '<p class="listen-reveal">“' + esc(q.audio) + '”</p>' +
        '</div>';
    }
    return '<div class="listen-zone">' +
      '<button class="listen-orb" data-q="say" data-t="' + esc(q.audio) + '" aria-label="다시 듣기">' +
      '<span class="orb-ico">🔊</span><span class="orb-txt">다시 듣기</span>' +
      '</button>' +
      '<button class="say-btn slow big" data-q="say" data-slow="1" data-t="' + esc(q.audio) + '">🐢 천천히 듣기</button>' +
      (L.phase === 'feedback' ? '<p class="listen-reveal">“' + esc(q.audio) + '”</p>' : '') +
      '</div>';
  }

  /* ---------------- 스피킹 카드 ---------------- */
  function speakTarget(q) {
    return '<div class="speak-target">' +
      '<p class="speak-ko">' + esc(q.ko || '') + '</p>' +
      '<p class="speak-foreign">' + esc(q.audio) + '</p>' +
      sayRow(q.audio, { cls: 'in-target' }) +
      '</div>';
  }

  function speakBody(q) {
    var st = L.spk || { st: 'idle' };
    var html = '<div class="q-body speak-body">';
    if (!sttOk()) {
      html += '<div class="speak-warn">' + esc(SPEAK_UNSUP) + '</div>' +
        '<p class="speak-status">소리 내어 따라 읽었다면 아래 버튼을 눌러 주세요.</p>' +
        '<button class="btn-primary btn-block" data-q="pass-speak">소리 내어 읽었어요 (통과)</button>';
    } else if (st.st === 'listening') {
      html += '<button class="mic-btn listening" data-q="mic-stop" aria-label="인식 멈추기">' +
        '<span class="mic-ico">🎤</span><span class="mic-txt">듣고 있어요…</span></button>' +
        '<div class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>' +
        '<p class="speak-status live">듣고 있어요…</p>';
    } else if (st.st === 'heard') {
      html += '<div class="heard-box"><span class="heard-label">이렇게 들렸어요</span>' +
        '<p class="heard-txt">“' + esc(st.heard || '') + '”</p></div>' +
        (st.msg ? '<p class="speak-status ' + (st.good ? 'good' : 'warn') + '">' + esc(st.msg) + '</p>' : '') +
        '<button class="mic-btn retry" data-q="mic"><span class="mic-ico">🎤</span><span class="mic-txt">다시 말하기</span></button>' +
        (!st.good ? '<button class="btn-soft btn-block pass-speak" data-q="pass-speak">이대로 넘어갈게요</button>' : '');
    } else if (st.st === 'error') {
      html += '<div class="speak-warn">' + esc(st.err || speakErrMsg('')) + '</div>' +
        '<button class="mic-btn retry" data-q="mic"><span class="mic-ico">🎤</span><span class="mic-txt">다시 해 보기</span></button>' +
        '<button class="btn-soft btn-block pass-speak" data-q="pass-speak">소리 내어 읽었어요 (통과)</button>';
    } else {
      html += '<button class="mic-btn" data-q="mic"><span class="mic-ico">🎤</span><span class="mic-txt">눌러서 말하기</span></button>' +
        '<p class="speak-status">' + (st.msg ? esc(st.msg) : '마이크를 누르고 문장을 따라 말해 보세요') + '</p>';
    }
    html += '</div>';
    return html;
  }

  function startSpeak() {
    if (!L || L.phase !== 'ask' || L.qs[L.i].type !== 'speak') return;
    var q = L.qs[L.i];
    if (!sttOk()) { L.spk = { st: 'error', err: SPEAK_UNSUP }; renderLesson(); return; }
    stopRecog();
    if (window.Speech) window.Speech.stop();
    L.spk = { st: 'listening' };
    renderLesson();
    recog = window.Speech.recognize({
      lang: ttsLang(L.lang),
      onResult: function (text) {
        if (!L || !L.spk || L.spk.st !== 'listening') return;
        var el = document.querySelector('.speak-status.live');
        if (el) el.textContent = text ? '“' + text + '”' : '듣고 있어요…';
      },
      onError: function (code) {
        if (!L || !L.spk) return;
        if (code && code !== 'aborted') L.spk.errCode = code;
      },
      onEnd: function (finalText, info) {
        recog = null;
        if (!L || L.phase !== 'ask' || L.qs[L.i].type !== 'speak') return;
        var code = (L.spk && L.spk.errCode) || (info && info.errored) || '';
        if (code === 'aborted') return;
        var heard = String(finalText || '').trim() || String((info && info.best) || '').trim();
        if (!heard) {
          L.spk = { st: 'error', err: speakErrMsg(code) };
          renderLesson();
          return;
        }
        var th = L.lang === 'ja' ? 0.55 : 0.7;
        var score = window.Speech.bestScore([heard, (info && info.best) || ''], q.audio);
        var good = score >= th;
        L.spk = {
          st: 'heard', heard: heard, score: score, good: good,
          msg: good ? pickMsg(praiseMsgs()) : pickMsg(closeMsgs)
        };
        if (good) {
          setTimeout(function () {
            if (L && L.spk && L.spk.st === 'heard' && L.spk.good) finishSpeak(true);
          }, 820);
        }
        renderLesson();
      }
    });
    if (!recog) { L.spk = { st: 'error', err: speakErrMsg('start-failed') }; renderLesson(); }
  }

  function finishSpeak(good) {
    if (!L) return;
    stopRecog();
    var q = L.qs[L.i];
    L.phase = 'feedback';
    L.lastOk = true;
    L.lastWhy = '“' + q.audio + '” — ' + (q.ko || '') + (good ? ' · 발음 좋아요!' : ' · 다음에 한 번 더 말해 봐요');
    L.lastMsg = good ? pickMsg(praiseMsgs()) : pickMsg(gentleMsgs);
    L.lastIcon = good ? '🎉' : '🌱';
    L.correct++;
    if (good) { L.gems++; sfx('ok'); } else { sfx('tap'); }
    renderLesson();
  }

  function skipSpeak() {
    if (!L) return;
    stopRecog();
    var q = L.qs[L.i];
    L.phase = 'feedback';
    L.lastOk = true;
    L.correct++;
    L.lastWhy = '“' + q.audio + '” — ' + (q.ko || '') + ' · 다음에 한 번 더 말해 봐요';
    L.lastMsg = '건너뛰었어요 — 다음에 한 번 더 말해 봐요 🌱';
    L.lastIcon = '🌱';
    sfx('tap');
    renderLesson();
  }

  function renderLesson() {
    if (L.finished) { renderResult(); return; }
    var q = L.qs[L.i];
    var body = '';
    var kicker = ({ choice: '뜻 고르기', build: '문장 만들기', match: '짝 맞추기', listen: '리스닝 · 듣기', speak: '스피킹 · 말하기' })[q.type] || '연습';
    var audioInline = (q.type === 'choice' && q.audio) ? sayRow(q.audio, { cls: 'in-prompt' }) : '';
    if (q.type === 'listen') audioInline = listenZone(q);

    if (q.type === 'choice' || q.type === 'listen') {
      body = '<div class="q-body">' + q.options.map(function (o, i) {
        var cls = 'opt';
        if (L.phase === 'feedback') {
          if (i === q.a) cls += ' correct';
          else if (i === L.picked) cls += ' wrong';
        }
        return '<button class="' + cls + '" data-q="opt" data-i="' + i + '">' +
          '<span class="opt-key">' + 'ABCD'.charAt(i) + '</span><span class="opt-txt">' + esc(o) + '</span>' +
          '<span class="opt-mark">' + (L.phase === 'feedback' && i === q.a ? '✓' : (i === L.picked && i !== q.a ? '✕' : '')) + '</span>' +
          '</button>';
      }).join('') + '</div>';
    } else if (q.type === 'build') {
      var usedFlags = bankUsage();
      body = '<div class="q-body">' +
        '<div class="answer-row">' +
        (L.built.length ? L.built.map(function (w, i) {
          return '<button class="word in" data-q="built" data-i="' + i + '">' + esc(w) + '</button>';
        }).join('') : '<span class="answer-hint">단어를 눌러 문장을 만들어 보세요</span>') +
        '</div>' +
        '<div class="bank">' + L.bank.map(function (w, i) {
          return '<button class="word' + (usedFlags[i] ? ' used' : '') + '" data-q="bank" data-i="' + i + '">' + esc(w) + '</button>';
        }).join('') + '</div>' +
        '</div>';
    } else if (q.type === 'match') {
      body = '<div class="q-body"><div class="match-grid">' +
        '<div class="m-col">' + L.match.left.map(function (m, i) {
          var cls = 'm-item' + (m.done ? ' done' : '') + (L.match.sel === i ? ' sel' : '');
          return '<button class="' + cls + '" data-q="ml" data-i="' + i + '">' + esc(m.t) + '</button>';
        }).join('') + '</div>' +
        '<div class="m-col">' + L.match.right.map(function (m, i) {
          var cls = 'm-item' + (m.done ? ' done' : '') + (L.wrongPair === i ? ' wrong' : '');
          return '<button class="' + cls + '" data-q="mr" data-i="' + i + '">' + esc(m.t) + '</button>';
        }).join('') + '</div>' +
        '</div></div>';
    } else if (q.type === 'speak') {
      if (L.phase !== 'feedback') {
        body = speakBody(q);
        audioInline = speakTarget(q);
      }
    }

    var prompt = '<div class="q-card">' +
      '<div class="q-top">' + charReaction(q.type === 'match' ? 'think' : (q.type === 'speak' ? 'cheer' : 'happy')) +
      '<div class="q-prompt"><span class="q-kicker">' + kicker + '</span>' +
      '<h2 class="q-text">' + esc(q.q) + '</h2></div></div>' +
      audioInline +
      (q.hint ? '<p class="q-hint">💡 ' + esc(q.hint) + '</p>' : '') +
      '</div>';

    var foot = '';
    if (L.phase === 'feedback') {
      var ok = L.lastOk;
      var fbIcon = L.lastIcon || (ok ? '🎉' : '🌱');
      var fbMsg = L.lastMsg || (ok ? pickMsg(okMsgs()) : pickMsg(noMsgs));
      foot = '<div class="feedback ' + (ok ? 'ok' : 'no') + '">' +
        '<div class="fb-inner">' +
        '<div class="fb-emoji">' + fbIcon + '</div>' +
        '<div class="fb-txt"><b>' + fbMsg + '</b>' +
        '<p>' + esc(L.lastWhy || '') + '</p></div>' +
        '</div>' +
        (q.audio ? sayRow(q.audio, { cls: 'fb-say', label: '문장 듣기' }) : '') +
        '<button class="btn-primary btn-block" data-q="cont">계속하기</button>' +
        '</div>';
    } else if (q.type === 'build') {
      foot = '<div class="lesson-foot"><button class="btn-primary btn-block' + (L.built.length ? '' : ' dim') + '" data-q="check">확인</button></div>';
    } else if (q.type === 'match') {
      foot = '<div class="lesson-foot">' +
        '<div class="say-row">' +
        '<button class="say-btn" data-q="say-sel">🔊 선택한 단어</button>' +
        '<button class="say-btn slow" data-q="say-sel" data-slow="1">🐢 천천히</button>' +
        '</div>' +
        '<span class="match-note">왼쪽 단어를 누르면 발음을 들려드려요 · 오른쪽과 짝을 지어 보세요</span></div>';
    } else if (q.type === 'speak') {
      foot = '<div class="lesson-foot">' +
        '<button class="btn-soft btn-block skip-speak" data-q="skip-speak">지금은 말하기 어려워요 (건너뛰기)</button>' +
        '</div>';
    } else {
      foot = '<div class="lesson-foot"><span class="match-note">정답을 고르면 바로 알려 줄게요</span></div>';
    }

    $('#lesson').innerHTML = '<div class="lesson-shell">' + lessonHeader() + prompt + body + foot + '</div>';

    /* 듣기·말하기 문제는 화면에 나오면 한 번 들려줍니다 */
    if (L.phase === 'ask' && S.sound && !L.autoSaid && (q.type === 'listen' || q.type === 'speak')) {
      L.autoSaid = true;
      var qq = q;
      setTimeout(function () {
        if (L && L.qs[L.i] === qq && L.phase === 'ask' && S.sound) doSay(qq.audio, false);
      }, q.type === 'speak' ? 260 : 340);
    }
  }

  function okMsgs() {
    return [
      '정답이에요! ' + ga(charName()) + ' 방방 뛰어요 🎉',
      '완벽해요! 오늘 감 좋은데요 ✨',
      '맞았어요! 이 표현은 이제 내 거예요 💛',
      '딩동댕! ' + ga(charName()) + ' 칭찬해요 👏'
    ];
  }
  var noMsgs = ['아쉬워요, 한 번 더 볼까요?', '괜찮아요! 틀리면서 늘어요 🌱', '거의 다 왔어요, 다음엔 맞힐 수 있어요!'];
  function pickMsg(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function answerChoice(i) {
    if (L.phase !== 'ask') return;
    var q = L.qs[L.i];
    L.picked = i;
    L.phase = 'feedback';
    L.lastOk = i === q.a;
    L.lastWhy = q.why || '';
    if (L.lastOk) { L.correct++; L.gems++; sfx('ok'); } else { sfx('no'); }
    renderLesson();
  }

  function answerBuild() {
    if (L.phase !== 'ask' || !L.built.length) return;
    var q = L.qs[L.i];
    var ok = L.built.length === q.answer.length && L.built.every(function (w, i) { return w === q.answer[i]; });
    L.phase = 'feedback';
    L.lastOk = ok;
    L.lastWhy = ok ? (q.why || '') : ('정답: ' + q.answer.join(' ') + (q.why ? ' — ' + q.why : ''));
    if (ok) { L.correct++; L.gems++; sfx('ok'); } else { sfx('no'); }
    renderLesson();
  }

  function checkMatch() {
    if (!L.match) return;
    var allDone = L.match.left.every(function (m) { return m.done; });
    if (!allDone) return;
    var q = L.qs[L.i];
    L.phase = 'feedback';
    L.lastOk = true;
    L.lastWhy = q.why || '';
    L.correct++; L.gems++;
    sfx('ok');
    renderLesson();
  }

  function nextQuestion() {
    if (L.i + 1 >= L.total) { finishLesson(); return; }
    L.i++;
    prepareQuestion();
    renderLesson();
  }

  function finishLesson() {
    L.finished = true;
    var xp = 10 + L.correct * 8;
    var lang = L.lang;

    if (!S.prog[lang]) S.prog[lang] = {};
    var prev = S.prog[lang][L.lesson.id];
    var firstTime = !prev;
    if (!prev || L.correct >= prev.correct) {
      S.prog[lang][L.lesson.id] = { correct: L.correct, total: L.total, xp: xp, at: Date.now() };
    } else if (prev) {
      prev.at = prev.at || Date.now();
    }
    S.xp += xp;
    ensureDaily();
    S.daily.lessons = (S.daily.lessons || 0) + 1;

    /* 연속 학습 */
    var t = todayStr();
    if (S.streak.last !== t) {
      S.streak.n = (S.streak.last === yesterdayStr()) ? (S.streak.n + 1) : 1;
      S.streak.last = t;
    }

    var justUnlocked = false;
    if (!S.daily.mission && S.daily.lessons >= 1) {
      S.daily.mission = true;
      S.daily.unlocked = true;
      justUnlocked = true;
    }
    L.xpGained = xp;
    L.justUnlocked = justUnlocked;

    /* 코인은 XP 와 따로 쌓여요 — 처음 푸는 레슨은 넉넉하게, 복습은 조금 */
    var gainCoins = firstTime ? (12 + L.correct * 3) : 6;
    if (justUnlocked) gainCoins += 10;
    addCoins(gainCoins);
    L.coinGained = gainCoins;

    save();
    sfx(justUnlocked ? 'win' : 'ok');
    renderResult();
  }

  function renderResult() {
    var acc = Math.round((L.correct / L.total) * 100);
    var msg = acc === 100 ? '완벽해요!' : acc >= 80 ? '아주 좋아요!' : acc >= 60 ? '잘하고 있어요!' : '한 번 더 해 볼까요?';
    $('#lesson').innerHTML = '<div class="lesson-shell result-shell">' +
      '<div class="result-chars">' + charSvg('celebrate') + '</div>' +
      '<h2 class="result-title">레슨 완료!</h2>' +
      '<p class="result-sub">' + esc(L.lesson.title) + ' · ' + msg + '</p>' +
      '<div class="result-stats">' +
      '  <div class="rs"><b>' + acc + '%</b><span>정답률</span></div>' +
      '  <div class="rs"><b>+' + L.xpGained + '</b><span>XP</span></div>' +
      '  <div class="rs"><b>+' + (L.coinGained || 0) + '</b><span>🪙 코인</span></div>' +
      '  <div class="rs"><b>' + S.streak.n + '</b><span>연속일</span></div>' +
      '</div>' +
      (L.justUnlocked
        ? '<div class="unlock-banner"><b>🎮 스페셜 스테이지 해금!</b><span>오늘의 레슨 1개를 마쳤어요. 오목·체스가 열렸어요!</span>' +
        '<button class="btn-primary btn-block" data-q="go-special">스페셜 스테이지 가기</button></div>'
        : '<div class="mission-mini">' + missionRow() + '</div>') +
      '<div class="result-actions">' +
      '  <button class="btn-soft" data-q="again">다시 풀기</button>' +
      '  <button class="btn-primary" data-q="home">홈으로</button>' +
      '</div>' +
      '</div>';
  }

  function closeLesson() {
    stopRecog();
    if (window.Speech) window.Speech.stop();
    $('#lesson').classList.add('hidden');
    $('#lesson').classList.remove('open');
    L = null;
    render();
  }

  /* =========================================================
     오늘의 학습 시간 완료 (40분 한도)
     ========================================================= */
  function showLimit() {
    var box = $('#limit');
    if (!box) { toast('오늘 40분을 모두 채웠어요. 내일 다시 만나요 🌙'); return; }
    box.classList.remove('hidden');
    box.classList.add('open');
    box.innerHTML = '<div class="limit-shell">' +
      '<div class="limit-chars">' + charSvg('sad') + '</div>' +
      '<h2 class="limit-title">오늘의 학습 시간 완료!</h2>' +
      '<p class="limit-sub">오늘 40분 동안 열심히 공부했어요!<br/>눈을 쉬게 해 주고 내일 다시 만나요 🌙</p>' +
      '<div class="limit-grid">' +
      '<div class="lg-box"><b>40:00</b><span>오늘 채운 시간</span></div>' +
      '<div class="lg-box"><b>00:00</b><span>내일 다시 열리는 때</span></div>' +
      '</div>' +
      '<p class="limit-note">내일 00:00에 40분이 새로 채워져요.<br/>지금은 상점에서 ' + esc(eul(charName())) + ' 꾸며 볼 수 있어요 🛍️</p>' +
      '<button class="btn-primary btn-block" data-limit="close">확인했어요</button>' +
      '<button class="btn-soft btn-block" data-limit="shop">🛍️ 상점 구경하기</button>' +
      '</div>';
  }

  function hideLimit() {
    var box = $('#limit');
    if (!box) return;
    box.classList.add('hidden');
    box.classList.remove('open');
  }

  /* =========================================================
     게임 화면
     ========================================================= */
  var gameApi = null;

  function openGame(kind) {
    if (limitReached()) { showLimit(); return; }
    if (!specialOpen()) { toast('오늘의 레슨을 마치면 열려요!'); return; }
    var root = $('#gameRoot');
    $('#game').classList.remove('hidden');
    $('#game').classList.add('open');
    root.innerHTML = '<div class="game-loading">' + charSvg('happy') + '<span>준비 중…</span></div>';
    var rival = rivalChar();
    var cfg = {
      names: [pname(), '친구'],
      chars: [charId(), rival],
      charNames: [charName(), window.Chars.name(rival)],
      mode: 'ai',
      onExit: closeGame,
      onResult: function (game, winner, aiMode) {
        var rec = S.game[game];
        rec.plays++;
        if (winner === 0) rec.wins++;
        var gain = winner === 0 ? 30 : 10;
        addCoins(gain);
        save();
        sfx('win');
        toast('🪙 +' + gain + ' 코인! 상점에서 써 보세요');
      }
    };
    var prevMode = (S.game[kind] && S.game[kind].mode) ? S.game[kind].mode : 'ai';
    cfg.mode = prevMode;
    setTimeout(function () {
      try {
        gameApi = kind === 'omok' ? window.OmokGame.open(root, cfg) : window.ChessGame.open(root, cfg);
      } catch (err) {
        root.innerHTML = '<div class="game-error">게임을 불러오지 못했어요.<br/>' + esc(err && err.message ? err.message : '') + '</div>';
      }
    }, 30);
  }

  function closeGame() {
    if (gameApi && gameApi.destroy) { try { gameApi.destroy(); } catch (e) { } }
    gameApi = null;
    $('#game').classList.add('hidden');
    $('#game').classList.remove('open');
    $('#gameRoot').innerHTML = '';
    render();
  }

  /* =========================================================
     이벤트
     ========================================================= */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!t) return;
    var a = t.getAttribute('data-action');

    if (a === 'nav') {
      view = t.getAttribute('data-view');
      sfx('tap');
      render();
    }
    else if (a === 'edit-profile') {
      view = 'me';
      sfx('tap');
      render();
      setTimeout(function () {
        var el = document.getElementById('secChar');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
    else if (a === 'stage') {
      var lg = t.getAttribute('data-lang') === 'ja' ? 'ja' : 'en';
      var age = parseInt(t.getAttribute('data-age'), 10);
      if (age >= 7 && age <= 12) {
        if (!S.age) S.age = { en: 7, ja: 7 };
        S.age[lg] = age;
        save();
        sfx('tap');
        render();
        var sm = stageMeta(lg, age);
        toast((sm ? sm.label : age + '세') + ' 단계' + (sm && sm.sub ? ' · ' + sm.sub : '') + ' 로 바꿨어요');
      }
    }
    else if (a === 'shop-cat') {
      shopCat = t.getAttribute('data-cat') || 'all';
      sfx('tap');
      render();
    }
    else if (a === 'shop-buy') {
      var buyId = t.getAttribute('data-id');
      var item = window.Shop && window.Shop.byId(buyId);
      if (!item) return;
      if (S.owned && S.owned[buyId]) { shopArm = null; equipItem(item); return; }
      if ((S.coins || 0) < item.price) {
        shopArm = null;
        sfx('no');
        render();
        toast('코인이 모자라요 🪙 ' + (item.price - (S.coins || 0)) + '개 더 필요해요. 레슨을 마치면 코인이 쌓여요!');
        return;
      }
      if (shopArm !== buyId) {
        shopArm = buyId;
        sfx('tap');
        render();
        toast('🪙 ' + item.price + ' 코인으로 살까요? 한 번 더 누르면 구매돼요');
        return;
      }
      shopArm = null;
      S.owned = S.owned || {};
      S.owned[buyId] = true;
      addCoins(-item.price);
      equipItem(item);
      save();
      sfx('win');
      toast(eul(item.name) + ' 샀어요! 바로 착용했어요 🎉');
    }
    else if (a === 'shop-equip') {
      var eqId = t.getAttribute('data-id');
      var eqItem = window.Shop && window.Shop.byId(eqId);
      if (eqItem && S.owned && S.owned[eqId]) { equipItem(eqItem); save(); }
    }
    else if (a === 'shop-unequip') {
      var unId = t.getAttribute('data-id');
      var unItem = window.Shop && window.Shop.byId(unId);
      if (unItem && S.equip) {
        S.equip[unItem.slot] = null;
        save();
        sfx('tap');
        render();
        toast(eul(unItem.name) + ' 벗었어요');
      }
    }
    else if (a === 'lang') {
      S.lang = t.getAttribute('data-lang'); save(); render();
    }
    else if (a === 'ob-lang') {
      S.lang = t.getAttribute('data-lang');
      var box = $('#obLang');
      if (box) {
        Array.prototype.forEach.call(box.querySelectorAll('.lang-btn'), function (b) {
          b.classList.toggle('on', b.getAttribute('data-lang') === S.lang);
        });
      }
    }
    else if (a === 'ob-start') {
      startApp();
    }
    else if (a === 'ob-pick') {
      obPickChar(t.getAttribute('data-char'));
    }
    else if (a === 'lesson') {
      startLesson(t.getAttribute('data-lang'), t.getAttribute('data-unit'), t.getAttribute('data-lesson'));
    }
    else if (a === 'mission-start') {
      if (missionDone()) { view = 'special'; render(); return; }
      var nl = nextLesson(S.lang);
      startLesson(S.lang, nl.unit.id, nl.lesson.id);
    }
    else if (a === 'toggle-sound') {
      S.sound = !S.sound; save(); renderKeep();
      if (S.sound) sfx('tap');
    }
    else if (a === 'demo') {
      S.demo = true; save(); sfx('win'); render();
      toast('데모 해금! 미션 없이 먼저 놀아 볼 수 있어요');
    }
    else if (a === 'demo-off') {
      S.demo = false; save(); render();
    }
    else if (a === 'play') {
      var g = t.getAttribute('data-game');
      S.game[g].plays = S.game[g].plays || 0;
      openGame(g);
    }
    else if (a === 'pick-char') {
      var ch = t.getAttribute('data-char');
      if (!window.Chars.has(ch)) return;
      var oldDefault = window.Chars.name(charId());
      /* 별명을 따로 정하지 않았다면 캐릭터 기본 이름을 따라가요 */
      if (charName() === oldDefault) S.charName = window.Chars.name(ch);
      S.char = ch;
      save(); sfx('tap'); renderKeep();
      toast(window.Chars.name(ch) + '로 바뀌었어요!');
    }
    else if (a === 'save-names') {
      var v0 = ($('#nm0') || {}).value;
      S.name = txt(v0) || DEFAULT_NAME;
      save(); sfx('ok'); toast('이름을 저장했어요!'); renderKeep();
    }
    else if (a === 'save-char-names') {
      var c0 = ($('#cn0') || {}).value;
      S.charName = txt(c0) || window.Chars.name(charId());
      save(); sfx('ok'); toast('캐릭터 별명을 저장했어요!'); renderKeep();
    }
    else if (a === 'reset-arm') {
      if (resetArmed) {
        var keep = {
          name: S.name, char: S.char, charName: S.charName, sound: S.sound,
          onboarded: true, lang: S.lang, age: S.age,
          coins: S.coins, owned: S.owned, equip: S.equip   /* 산 아이템은 그대로 */
        };
        var usedNow = usedSec();
        S = Object.assign(freshState(), keep);
        S.daily.date = todayStr();
        S.daily.usedSec = usedNow;   /* 오늘 쓴 시간은 초기화해도 그대로 */
        save(); resetArmed = false; renderKeep();
        toast('기록을 초기화했어요');
      } else {
        resetArmed = true;
        render();
        setTimeout(function () {
          if (resetArmed) { resetArmed = false; if (view === 'me') render(); }
        }, 8000);
      }
    }
  });

  /* 레슨 화면 클릭 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-q]') : null;
    if (!t || !$('#lesson') || $('#lesson').classList.contains('hidden')) return;
    var q = t.getAttribute('data-q');
    if (q === 'close') { closeLesson(); return; }
    if (!L) return;

    if (q === 'say') { doSay(t.getAttribute('data-t'), t.getAttribute('data-slow') === '1'); return; }
    if (q === 'say-sel') {
      if (L.match && L.match.sel >= 0 && L.match.left[L.match.sel]) doSay(L.match.left[L.match.sel].t, t.getAttribute('data-slow') === '1');
      else toast('먼저 왼쪽 단어를 골라 주세요');
      return;
    }
    if (q === 'mic') { startSpeak(); return; }
    if (q === 'mic-stop') {
      stopRecog();
      if (L.spk) L.spk = { st: 'idle', msg: '언제든 다시 말해 볼 수 있어요' };
      renderLesson();
      return;
    }
    if (q === 'skip-speak') { skipSpeak(); return; }
    if (q === 'pass-speak') { finishSpeak(false); return; }

    if (q === 'opt') { if (L.phase === 'ask') answerChoice(parseInt(t.getAttribute('data-i'), 10)); }
    else if (q === 'bank') {
      if (L.phase !== 'ask') return;
      var bi = parseInt(t.getAttribute('data-i'), 10);
      var w = L.bank[bi];
      if (t.classList.contains('used')) return;
      L.built.push(w);
      sfx('tap');
      refreshBuildDom();
    }
    else if (q === 'built') {
      if (L.phase !== 'ask') return;
      var bi2 = parseInt(t.getAttribute('data-i'), 10);
      L.built.splice(bi2, 1);
      sfx('tap');
      refreshBuildDom();
    }
    else if (q === 'check') { answerBuild(); }
    else if (q === 'ml') {
      if (L.phase !== 'ask') return;
      L.match.sel = parseInt(t.getAttribute('data-i'), 10);
      sfx('tap');
      refreshMatchDom();
      var picked = L.match.left[L.match.sel];
      if (S.sound && picked && !picked.done) doSay(picked.t, false);
    }
    else if (q === 'mr') {
      if (L.phase !== 'ask' || L.match.sel < 0) return;
      var ri = parseInt(t.getAttribute('data-i'), 10);
      var right = L.match.right[ri];
      var left = L.match.left[L.match.sel];
      if (right.done) return;
      if (right.i === left.i) {
        left.done = true; right.done = true;
        L.match.sel = -1; L.wrongPair = null;
        sfx('ok');
        refreshMatchDom();
        checkMatch();
      } else {
        sfx('no');
        t.classList.add('wrong');
        var wrongEl = t;
        setTimeout(function () {
          if (wrongEl && wrongEl.classList) wrongEl.classList.remove('wrong');
        }, 450);
      }
    }
    else if (q === 'cont') { nextQuestion(); }
    else if (q === 'again') {
      var lang = L.lang, unitId = L.unitId, lessonId = L.lesson.id;
      L = null;
      startLesson(lang, unitId, lessonId);
    }
    else if (q === 'home') { closeLesson(); view = 'home'; render(); }
    else if (q === 'go-special') { closeLesson(); view = 'special'; render(); }
  });

  /* 설정 입력창에서 엔터를 누르면 바로 저장 */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || !e.target.id) return;
    var id = e.target.id;
    var btn = null;
    if (id === 'nm0') btn = document.querySelector('[data-action="save-names"]');
    else if (id === 'cn0') btn = document.querySelector('[data-action="save-char-names"]');
    else if (id === 'obName1' || id === 'obNick1') {
      obSync();
      return;
    }
    if (btn) { e.preventDefault(); btn.click(); }
  });

  /* 【한도 안내】 닫기·상점 가기 */
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-limit]') : null;
    if (!t) return;
    var k = t.getAttribute('data-limit');
    if (k === 'close') { hideLimit(); return; }
    if (k === 'shop') { hideLimit(); view = 'shop'; render(); return; }
  });

  /* 처음 시작 */
  function boot() {
    load();
    ensureDaily();
    if (!S.onboarded) {
      $('#main').classList.add('hidden');
      renderOnboard();
    } else {
      $('#onboard').classList.add('hidden');
      $('#main').classList.remove('hidden');
      render();
    }
    startTimer();
    updateTimeBadge();

    /* 오늘 이미 40분을 다 쓴 상태로 다시 열면 한 번만 안내해요 */
    if (limitReached() && S.onboarded) {
      limitShown = true;
      showLimit();
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { ensureDaily(); updateTimeBadge(); }
      else save();
    });
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('pagehide', function () { save(); });
      window.addEventListener('beforeunload', function () { save(); });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
