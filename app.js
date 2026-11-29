/* =========================================================
   app.js — 모찌 & 코코: 커플 언어여행
   상태 저장(localStorage) · 홈/학습/스페셜/우리 화면 · 레슨 엔진
   ========================================================= */
(function () {
  'use strict';

  var DATA = window.LESSON_DATA;
  var KEY = 'mochicoco_v1';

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
      v: 1,
      onboarded: false,
      names: ['진아', '파트너'],
      chars: ['mochi', 'coco'],
      charNames: ['모찌', '코코'],
      active: 0,
      lang: 'en',
      xp: [0, 0],
      streak: { n: 0, last: null },
      prog: { en: [{}, {}], ja: [{}, {}] },
      daily: { date: todayStr(), lessons: [0, 0], mission: false, unlocked: false },
      demo: false,
      together: false,
      sound: true,
      game: {
        omok: { wins: [0, 0], plays: 0 },
        chess: { wins: [0, 0], plays: 0 }
      }
    };
  }

  var S = freshState();

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      S = Object.assign(freshState(), saved);
      if (!S.prog || !S.prog.en) S.prog = { en: [{}, {}], ja: [{}, {}] };
      if (!S.prog.ja) S.prog.ja = [{}, {}];
      if (!S.daily) S.daily = { date: todayStr(), lessons: [0, 0], mission: false, unlocked: false };
      if (!S.game) S.game = { omok: { wins: [0, 0], plays: 0 }, chess: { wins: [0, 0], plays: 0 } };
      if (!Array.isArray(S.xp)) S.xp = [0, 0];
      if (!Array.isArray(S.names) || S.names.length < 2) S.names = ['진아', '파트너'];
      var ids = (window.Chars && window.Chars.ids) || ['mochi', 'coco'];
      if (!Array.isArray(S.chars) || S.chars.length < 2) S.chars = ['mochi', 'coco'];
      S.chars = [
        ids.indexOf(S.chars[0]) >= 0 ? S.chars[0] : 'mochi',
        ids.indexOf(S.chars[1]) >= 0 ? S.chars[1] : 'coco'
      ];
      if (!Array.isArray(S.charNames) || S.charNames.length < 2) {
        S.charNames = [window.Chars.name(S.chars[0]), window.Chars.name(S.chars[1])];
      } else {
        S.charNames = [
          String(S.charNames[0] || '').trim() || window.Chars.name(S.chars[0]),
          String(S.charNames[1] || '').trim() || window.Chars.name(S.chars[1])
        ];
      }
    } catch (e) { /* 저장된 값이 깨져 있으면 새로 시작 */ }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장 공간이 없어도 앱은 계속 */ }
  }

  function ensureDaily() {
    var t = todayStr();
    if (!S.daily || S.daily.date !== t) {
      S.daily = { date: t, lessons: [0, 0], mission: false, unlocked: false };
      save();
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
  function charId(idx) {
    var ids = (window.Chars && window.Chars.ids) || ['mochi', 'coco'];
    var want = S.chars && S.chars[idx];
    return ids.indexOf(want) >= 0 ? want : (idx === 0 ? 'mochi' : 'coco');
  }
  function charName(idx) {
    var v = S.charNames && S.charNames[idx];
    return (v && String(v).trim()) || window.Chars.name(charId(idx));
  }
  function charSvg(idx, mood) { return window.Chars.svg(charId(idx), mood); }
  function pname(idx) { return String(S.names[idx] || '').trim() || (idx === 0 ? '진아' : '파트너'); }
  /* 받침에 맞춰 '가/이' 붙이기 */
  function ga(name) {
    var s = String(name || '');
    if (!s) return s;
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) return s + ((c - 0xAC00) % 28 > 0 ? '이' : '가');
    return s + '가';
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
      '발음 좋아요! ' + ga(charName(1)) + ' 박수 쳐요 👏',
      '잘 들려요! 이 표현은 이제 내 거예요 💛',
      '완벽해요! ' + ga(charName(0)) + ' 방방 뛰어요 🎉'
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
  function isDone(lang, p, id) { return !!(S.prog[lang] && S.prog[lang][p] && S.prog[lang][p][id]); }
  function doneCount(lang, p) {
    return allLessons(lang).filter(function (x) { return isDone(lang, p, x.lesson.id); }).length;
  }
  function nextLesson(lang, p) {
    var all = allLessons(lang);
    for (var i = 0; i < all.length; i++) if (!isDone(lang, p, all[i].lesson.id)) return all[i];
    return all[0];
  }
  function missionProgress() {
    var a = S.daily.lessons[0] >= 1 ? 1 : 0;
    var b = S.daily.lessons[1] >= 1 ? 1 : 0;
    return { a: a, b: b, done: a + b, total: 2 };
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

  /* ---------------- 초대 코드 ---------------- */
  function encCode(obj) {
    try {
      return btoa(encodeURIComponent(JSON.stringify(obj)).replace(/%([0-9A-F]{2})/g, function (m, p) {
        return String.fromCharCode(parseInt(p, 16));
      }));
    } catch (e) { return ''; }
  }
  function decCode(str) {
    try {
      var s = decodeURIComponent(Array.prototype.map.call(atob(str), function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(s);
    } catch (e) { return null; }
  }
  function inviteLink() {
    var code = encCode({
      n: [pname(0), pname(1)],
      c: [charId(0), charId(1)],
      cn: [charName(0), charName(1)],
      l: S.lang,
      t: todayStr()
    });
    return location.origin + location.pathname + '#c=' + code;
  }
  function readHashInvite() {
    var m = location.hash.match(/[#&]c=([A-Za-z0-9+/=]+)/);
    if (!m) return null;
    var obj = decCode(m[1]);
    if (!obj || !obj.n || !Array.isArray(obj.n) || obj.n.length < 2) return null;
    /* 예전 링크(이름만 있는 코드)도 그대로 읽히도록 */
    var ids = (window.Chars && window.Chars.ids) || ['mochi', 'coco'];
    if (Array.isArray(obj.c) && obj.c.length >= 2 && ids.indexOf(obj.c[0]) >= 0 && ids.indexOf(obj.c[1]) >= 0) {
      obj.c = [obj.c[0], obj.c[1]];
    } else {
      obj.c = null;
    }
    if (Array.isArray(obj.cn) && obj.cn.length >= 2) {
      obj.cn = [String(obj.cn[0] || '').trim(), String(obj.cn[1] || '').trim()];
    } else {
      obj.cn = null;
    }
    return obj;
  }

  /* ---------------- 화면 상태 ---------------- */
  var view = 'home';
  var pendingInvite = null;

  /* ---------------- 온보딩 ---------------- */
  var ob = null; /* 온보딩 중 임시 선택 (이름·캐릭터·별명) */

  function obSeedName(idx) {
    var v = S.names[idx] || '';
    if (idx === 1 && v === '파트너') return '';
    return v;
  }

  function obInit() {
    var inv = pendingInvite;
    var chars = (inv && inv.c) ? [inv.c[0], inv.c[1]] : [charId(0), charId(1)];
    ob = {
      chars: chars,
      names: [inv ? String(inv.n[0] || '') : obSeedName(0), inv ? String(inv.n[1] || '') : obSeedName(1)],
      nicks: [
        (inv && inv.cn && inv.cn[0]) || window.Chars.name(chars[0]),
        (inv && inv.cn && inv.cn[1]) || window.Chars.name(chars[1])
      ]
    };
  }

  function obVal(id) { var el = document.getElementById(id); return el ? el.value : ''; }

  function obSync() {
    if (!ob) return;
    ob.names = [obVal('obName1'), obVal('obName2')];
    ob.nicks = [obVal('obNick1'), obVal('obNick2')];
  }

  function obPickChar(p, id) {
    if (!ob || !window.Chars.has(id)) return;
    obSync();
    var oldDefault = window.Chars.name(ob.chars[p]);
    var wasDefault = !String(ob.nicks[p] || '').trim() || String(ob.nicks[p]).trim() === oldDefault;
    ob.chars[p] = id;
    if (wasDefault) ob.nicks[p] = window.Chars.name(id);
    sfx('tap');
    renderOnboard();
  }

  function chCards(p) {
    return window.Chars.list().map(function (ch) {
      var on = ob.chars[p] === ch.id;
      return '<button class="ch-card' + (on ? ' on' : '') + '" data-action="ob-pick" data-p="' + p + '" data-char="' + ch.id + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + ch.defaultName + ' ' + ch.tag + '">' +
        '<i class="cc-check">✓</i>' +
        '<span class="cc-ava">' + window.Chars.svg(ch.id, 'happy') + '</span>' +
        '<b>' + ch.defaultName + '</b><span>' + ch.tag + '</span></button>';
    }).join('');
  }

  function obPerson(p) {
    var dflt = window.Chars.name(ob.chars[p]);
    return '' +
      '<div class="ob-person">' +
      '  <div class="ob-row">' +
      '    <span class="ob-ava">' + window.Chars.svg(ob.chars[p], 'happy') + '</span>' +
      '    <input id="obName' + (p + 1) + '" class="ob-input" maxlength="8" value="' + esc(ob.names[p]) + '" placeholder="' + (p === 0 ? '내 이름' : '파트너 이름') + '" />' +
      '  </div>' +
      '  <p class="ob-mini">캐릭터 고르기 · 별명</p>' +
      '  <div class="ch-strip">' + chCards(p) + '</div>' +
      '  <div class="nick-row">' +
      '    <label for="obNick' + (p + 1) + '">별명</label>' +
      '    <input id="obNick' + (p + 1) + '" class="ob-input" maxlength="8" value="' + esc(ob.nicks[p]) + '" placeholder="' + esc(dflt) + '" />' +
      '  </div>' +
      '</div>';
  }

  function renderOnboard() {
    if (!ob) obInit();
    var box = $('#onboard');
    box.classList.remove('hidden');
    var same = ob.chars[0] === ob.chars[1];
    box.innerHTML = '' +
      '<div class="onboard-inner">' +
      '  <div class="onboard-chars">' +
      '    <div class="ob-char ob-a">' + window.Chars.svg(ob.chars[0], 'cheer') + '</div>' +
      '    <div class="ob-heart">💗</div>' +
      '    <div class="ob-char ob-b">' + window.Chars.svg(ob.chars[1], 'happy') + '</div>' +
      '  </div>' +
      '  <h1 class="onboard-title">' + esc(ob.nicks[0] || window.Chars.name(ob.chars[0])) + ' &amp; ' + esc(ob.nicks[1] || window.Chars.name(ob.chars[1])) + '</h1>' +
      '  <p class="onboard-sub">둘이 함께하는 <b>무료</b> 언어 학습<br/>매일 미션을 깨면 <b>오목 · 체스</b>가 열려요</p>' +
      '  <div class="onboard-card">' +
      '    <label class="ob-label">두 사람의 이름과 캐릭터</label>' +
      obPerson(0) + obPerson(1) +
      (same ? '<p class="same-note">같은 캐릭터를 골랐어요. 별명을 다르게 하면 더 잘 구분돼요 😊</p>' : '') +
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
    var n1 = ob ? ob.names[0] : '';
    var n2 = ob ? ob.names[1] : '';
    S.names = [ (n1 && n1.trim()) || '진아', (n2 && n2.trim()) || '파트너' ];
    S.chars = [
      window.Chars.has(ob && ob.chars[0]) ? ob.chars[0] : 'mochi',
      window.Chars.has(ob && ob.chars[1]) ? ob.chars[1] : 'coco'
    ];
    S.charNames = [
      (ob && ob.nicks[0] && ob.nicks[0].trim()) || window.Chars.name(S.chars[0]),
      (ob && ob.nicks[1] && ob.nicks[1].trim()) || window.Chars.name(S.chars[1])
    ];
    ob = null;
    S.onboarded = true;
    save();
    $('#onboard').classList.add('hidden');
    $('#main').classList.remove('hidden');
    view = 'home';
    render();
    sfx('win');
    if (pendingInvite) toast('초대 코드의 이름과 캐릭터를 불러왔어요 💌');
  }

  /* ---------------- 공통 조각 ---------------- */
  function tabbar() {
    var tabs = [
      { id: 'home', ico: '🏠', label: '홈' },
      { id: 'learn', ico: '📚', label: '학습' },
      { id: 'special', ico: '🎮', label: '스페셜' },
      { id: 'us', ico: '💞', label: '우리' }
    ];
    return '<nav class="tabbar">' + tabs.map(function (t) {
      var badge = (t.id === 'special' && specialOpen()) ? '<i class="tab-dot"></i>' : '';
      return '<button class="tab' + (view === t.id ? ' on' : '') + '" data-action="nav" data-view="' + t.id + '">' +
        '<span class="tab-ico">' + t.ico + badge + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  function topbar() {
    var p = S.active;
    return '<header class="topbar">' +
      '<div class="brand"><span class="brand-mark">🐾</span><span class="brand-txt">' + esc(charName(0)) + '<span class="amp">&amp;</span>' + esc(charName(1)) + '</span></div>' +
      '<div class="top-stats">' +
      '<span class="pill-stat fire" title="연속 학습">🔥 <b>' + S.streak.n + '</b></span>' +
      '<span class="pill-stat star" title="내 XP">⭐ <b>' + S.xp[p] + '</b></span>' +
      '</div>' +
      '<button class="who-chip" data-action="switch-player" title="차례 바꾸기">' +
      '<span class="who-ava">' + charSvg(p, 'happy') + '</span>' +
      '<span class="who-name">' + esc(pname(p)) + '</span>' +
      '</button>' +
      '</header>';
  }

  function missionCard() {
    var mp = missionProgress();
    var pct = Math.round((mp.done / mp.total) * 100);
    var done = mp.done >= 2;
    return '<section class="card mission-card' + (done ? ' done' : '') + '">' +
      '<div class="card-head">' +
      '<div><h2 class="card-title">커플 일일 미션</h2>' +
      '<p class="card-sub">' + (done ? '오늘 미션 완료! 스페셜 스테이지가 열렸어요 🎉' : '두 사람이 각자 1레슨씩 완료하기') + '</p></div>' +
      '<div class="mission-emoji">' + (done ? '🏆' : '🎯') + '</div>' +
      '</div>' +
      '<div class="bar"><i class="bar-fill" style="width:' + pct + '%"></i></div>' +
      '<div class="mission-rows">' +
      missionRow(0) + missionRow(1) +
      '</div>' +
      '<div class="mission-foot">' +
      '<button class="btn-primary btn-block" data-action="mission-start">' +
      (done ? '스페셜 스테이지 가기' : '레슨 시작하기') + '</button>' +
      '</div>' +
      '</section>';
  }

  function missionRow(p) {
    var ok = S.daily.lessons[p] >= 1;
    return '<div class="mission-row' + (ok ? ' ok' : '') + '">' +
      '<span class="mr-ava">' + charSvg(p, ok ? 'celebrate' : 'idle') + '</span>' +
      '<span class="mr-name">' + esc(pname(p)) + '</span>' +
      '<span class="mr-count">' + Math.min(S.daily.lessons[p], 1) + '/1 레슨</span>' +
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

  /* ---------------- 홈 ---------------- */
  function renderHome() {
    ensureDaily();
    var p = S.active;
    var nl = nextLesson(S.lang, p);
    var total = allLessons(S.lang).length;
    var done = doneCount(S.lang, p);
    var mp = missionProgress();
    var open = specialOpen();

    return '' +
      '<section class="hero card">' +
      '  <div class="hero-chars">' +
      '    <div class="hero-char hc-a">' + charSvg(0, 'happy') + '</div>' +
      '    <div class="hero-char hc-b">' + charSvg(1, 'cheer') + '</div>' +
      '  </div>' +
      '  <div class="hero-copy">' +
      '    <span class="hero-hi">안녕, ' + esc(pname(p)) + '! 🌷</span>' +
      '    <h1 class="hero-title">오늘도 한 입만<br/><span class="hl">같이 배워 볼까요?</span></h1>' +
      '    <p class="hero-sub">' + esc(track(S.lang).name) + ' · ' + esc(nl.unit.title) + ' · ' + esc(nl.lesson.title) + '</p>' +
      '    <button class="hero-edit" data-action="edit-profile">✏️ 캐릭터·이름 바꾸기</button>' +
      '  </div>' +
      '</section>' +
      '<div class="free-badge"><span>♾️ 하트 무제한</span><span>🚫 광고 없음</span><span>💛 100% 무료</span></div>' +
      langSwitch() +
      missionCard() +
      '<section class="card quick">' +
      '  <div class="quick-top">' +
      '    <div class="quick-ava">' + charSvg(p, 'think') + '</div>' +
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
      '    <p class="st-sub">' + (open ? '오목 · 체스로 한 판 어때요?' : '미션 ' + mp.done + '/2 · 미리 체험도 가능해요') + '</p>' +
      '  </div>' +
      '  <div class="st-games">' +
      '    <div class="st-game"><span class="mini-omok">' + miniOmok() + '</span><b>오목</b><i>15×15</i></div>' +
      '    <div class="st-game"><span class="mini-chess">' + miniChess() + '</span><b>체스</b><i>8×8</i></div>' +
      '  </div>' +
      '  <button class="btn-soft btn-block" data-action="nav" data-view="special">' + (open ? '지금 플레이' : '스테이지 보기') + ' →</button>' +
      '</section>' +
      '<section class="card together-card">' +
      '  <div class="tg-row">' +
      '    <div><h3 class="tg-title">함께 풀기 모드</h3><p class="tg-sub">한 레슨을 둘이 같이 풀면 두 사람 모두 미션 인정!</p></div>' +
      '    <button class="switch' + (S.together ? ' on' : '') + '" data-action="toggle-together" aria-label="함께 풀기 모드" aria-pressed="' + (S.together ? 'true' : 'false') + '"><i></i></button>' +
      '  </div>' +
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
    var p = S.active;
    var total = allLessons(S.lang).length;
    var done = doneCount(S.lang, p);
    return '' +
      '<section class="page-head">' +
      '  <h1 class="page-title">' + esc(t.name) + ' 학습</h1>' +
      '  <p class="page-sub">' + esc(pname(p)) + ' · ' + done + '/' + total + ' 레슨 완료</p>' +
      '</section>' +
      langSwitch() +
      '<div class="unit-list">' + t.units.map(function (u, ui) {
        var ud = u.lessons.filter(function (l) { return isDone(S.lang, p, l.id); }).length;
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
            var d = isDone(S.lang, p, l.id);
            var rec = d ? S.prog[S.lang][p][l.id] : null;
            return '<button class="lesson-item' + (d ? ' done' : '') + '" data-action="lesson" data-lang="' + S.lang + '" data-unit="' + u.id + '" data-lesson="' + l.id + '">' +
              '<span class="li-ico">' + (d ? '✓' : l.icon) + '</span>' +
              '<span class="li-txt"><b>' + (li + 1) + '. ' + esc(l.title) + '</b>' +
              '<i>' + (d ? (rec ? rec.correct + '/' + rec.total + ' 정답 · +' + rec.xp + ' XP' : '완료') : l.qs.length + '문제 · 약 1분') + '</i></span>' +
              '<span class="li-go">' + (d ? '↻' : '▶') + '</span>' +
              '</button>';
          }).join('') + '</div>' +
          '</section>';
      }).join('') + '</div>' +
      '<p class="foot-note">레슨마다 🎧 리스닝 · 🎤 스피킹 문제가 들어 있어요. 언제든 다시 풀 수 있고, 틀려도 하트가 줄지 않아요 💛</p>';
  }

  /* ---------------- 스페셜 ---------------- */
  function renderSpecial() {
    ensureDaily();
    var mp = missionProgress();
    var open = specialOpen();
    var pct = Math.round((mp.done / mp.total) * 100);
    var wins = S.game;

    var head = '<section class="page-head">' +
      '<h1 class="page-title">🎮 스페셜 스테이지</h1>' +
      '<p class="page-sub">오늘의 미션을 깨면 열리는 둘만의 놀이터</p>' +
      '</section>';

    if (!open) {
      return head +
        '<section class="card lock-card">' +
        '  <div class="lock-art"><span class="lock-ico">🔒</span>' +
        '    <div class="lock-chars">' + charSvg(0, 'think') + charSvg(1, 'think') + '</div>' +
        '  </div>' +
        '  <h2 class="lock-title">아직 잠겨 있어요</h2>' +
        '  <p class="lock-sub">두 사람이 각자 1레슨씩 마치면 오목과 체스가 열려요.<br/>1분이면 충분해요!</p>' +
        '  <div class="bar"><i class="bar-fill" style="width:' + pct + '%"></i></div>' +
        '  <div class="mission-rows">' + missionRow(0) + missionRow(1) + '</div>' +
        '  <button class="btn-primary btn-block" data-action="mission-start">미션 깨러 가기</button>' +
        '  <button class="btn-line btn-block" data-action="demo">미리 체험하기 (데모 해금)</button>' +
        '</section>' +
        '<section class="card demo-note">' +
        '<b>데모 해금이 뭐예요?</b>' +
        '<p>오늘 미션을 못 채워도 게임을 먼저 구경할 수 있는 스위치예요. 미션을 완료하면 매일 진짜 보상으로 열려요.</p>' +
        '</section>';
    }

    return head +
      '<section class="card open-banner">' +
      '  <div class="ob-chars">' + charSvg(0, 'celebrate') + charSvg(1, 'celebrate') + '</div>' +
      '  <div class="ob-txt"><b>' + (S.daily.mission ? '오늘의 미션 완료!' : '데모 모드 ON') + '</b>' +
      '  <span>' + (S.daily.mission ? '스페셜 스테이지가 활짝 열렸어요 🎉' : '미션을 완료하면 내일도 열려요') + '</span></div>' +
      '</section>' +
      '<div class="game-cards">' +
      gameCard('omok', '오목', '다섯 알을 먼저 이어 보세요', wins.omok) +
      gameCard('chess', '체스', '체크메이트를 노려 보세요', wins.chess) +
      '</div>' +
      '<section class="card how-card">' +
      '  <h3 class="how-title">이렇게 놀아요</h3>' +
      '  <ul class="how-list">' +
      '    <li><b>2인 대결</b> — 한 폰을 번갈아 가며 둬요</li>' +
      '    <li><b>' + esc(charName(1)) + ' AI</b> — 귀여운 AI와 연습 대결</li>' +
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
      '<span>' + esc(pname(0)) + ' ' + rec.wins[0] + '승</span>' +
      '<span>' + esc(pname(1)) + ' ' + rec.wins[1] + '승</span>' +
      '</div>' +
      '</div>' +
      '<span class="gc-go">▶</span>' +
      '</button>';
  }

  /* ---------------- 우리 ---------------- */
  function charMeta(id) {
    var arr = window.Chars.list();
    for (var i = 0; i < arr.length; i++) { if (arr[i].id === id) return arr[i]; }
    return arr[0];
  }

  function nmRow(idx) {
    return '<div class="nm-row">' +
      '  <span class="nm-ava">' + charSvg(idx, 'happy') + '</span>' +
      '  <span class="nm-tag">' + esc(charName(idx)) + '</span>' +
      '  <input id="nm' + idx + '" class="ob-input" maxlength="8" value="' + esc(pname(idx)) + '" placeholder="' + (idx === 0 ? '내 이름' : '파트너 이름') + '" />' +
      '</div>';
  }

  function pickBlock(idx) {
    var meta = charMeta(charId(idx));
    return '<div class="pick-block">' +
      '  <div class="pick-head"><span class="pick-who">' + esc(pname(idx)) + '의 캐릭터</span>' +
      '  <span class="pick-note">' + esc(meta.desc) + '</span></div>' +
      '  <div class="ch-grid">' + window.Chars.list().map(function (ch) {
        var on = charId(idx) === ch.id;
        return '<button class="ch-card' + (on ? ' on' : '') + '" data-action="pick-char" data-p="' + idx + '" data-char="' + ch.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<i class="cc-check">✓</i>' +
          '<span class="cc-ava">' + window.Chars.svg(ch.id, 'happy') + '</span>' +
          '<b>' + ch.defaultName + '</b><span>' + ch.tag + '</span></button>';
      }).join('') + '</div>' +
      '  <div class="nick-row">' +
      '    <label for="cn' + idx + '">별명</label>' +
      '    <input id="cn' + idx + '" class="ob-input" maxlength="8" value="' + esc(charName(idx)) + '" placeholder="' + esc(meta.defaultName) + '" />' +
      '  </div>' +
      '</div>';
  }

  function renderUs() {
    var p = S.active;
    var same = charId(0) === charId(1);
    return '' +
      '<section class="page-head">' +
      '  <h1 class="page-title">💞 우리</h1>' +
      '  <p class="page-sub">이름과 캐릭터, 기록을 관리해요</p>' +
      '</section>' +

      '<section class="card set-card name-card" id="secName">' +
      '  <div class="set-head"><h3 class="set-title">이름 설정</h3><span class="set-badge">바로 반영</span></div>' +
      '  <p class="set-sub">레슨·미션·게임 어디에나 이 이름으로 불러요. (각 8자까지)</p>' +
      nmRow(0) + nmRow(1) +
      '  <div class="set-save"><button class="btn-primary btn-save" data-action="save-names">이름 저장</button></div>' +
      '</section>' +

      '<section class="card set-card" id="secChar">' +
      '  <div class="set-head"><h3 class="set-title">캐릭터 설정</h3><span class="set-badge">6종</span></div>' +
      '  <p class="set-sub">마음에 드는 캐릭터를 터치하면 바로 바뀌어요. 별명도 정해 보세요.</p>' +
      '  <div class="ch-preview">' +
      '    <div class="chp"><div class="chp-ava">' + charSvg(0, 'happy') + '</div><b>' + esc(pname(0)) + '</b><span>' + esc(charName(0)) + '</span></div>' +
      '    <div class="chp-heart">💗</div>' +
      '    <div class="chp"><div class="chp-ava">' + charSvg(1, 'happy') + '</div><b>' + esc(pname(1)) + '</b><span>' + esc(charName(1)) + '</span></div>' +
      '  </div>' +
      pickBlock(0) + pickBlock(1) +
      (same ? '<p class="same-note">같은 캐릭터를 골랐어요. 별명을 다르게 하면 더 잘 구분돼요 😊</p>' : '') +
      '  <div class="set-save"><button class="btn-soft" data-action="save-char-names">별명 저장</button></div>' +
      '</section>' +

      '<section class="card couple-card">' +
      '  <h3 class="how-title">함께 쓰는 설정</h3>' +
      '  <div class="couple-avatars">' +
      '    <div class="cp' + (S.active === 0 ? ' on' : '') + '">' +
      '      <div class="cp-ava">' + charSvg(0, 'happy') + '</div>' +
      '      <b>' + esc(pname(0)) + '</b><span>' + S.xp[0] + ' XP · ' + doneCount(S.lang, 0) + '레슨</span>' +
      '    </div>' +
      '    <div class="cp-heart">💗</div>' +
      '    <div class="cp' + (S.active === 1 ? ' on' : '') + '">' +
      '      <div class="cp-ava">' + charSvg(1, 'happy') + '</div>' +
      '      <b>' + esc(pname(1)) + '</b><span>' + S.xp[1] + ' XP · ' + doneCount(S.lang, 1) + '레슨</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="tg-row">' +
      '    <div><b>내 차례: ' + esc(pname(p)) + '</b><p class="tg-sub">레슨을 풀 사람을 바꿔요</p></div>' +
      '    <button class="switch' + (p === 1 ? ' on' : '') + '" data-action="switch-player" aria-label="차례 바꾸기" aria-pressed="' + (p === 1 ? 'true' : 'false') + '"><i></i></button>' +
      '  </div>' +
      '  <div class="tg-row">' +
      '    <div><b>함께 풀기 모드</b><p class="tg-sub">둘이 함께 풀면 두 사람 모두 인정</p></div>' +
      '    <button class="switch' + (S.together ? ' on' : '') + '" data-action="toggle-together" aria-label="함께 풀기" aria-pressed="' + (S.together ? 'true' : 'false') + '"><i></i></button>' +
      '  </div>' +
      '  <div class="tg-row">' +
      '    <div><b>효과음</b><p class="tg-sub">정답·돌 놓는 소리</p></div>' +
      '    <button class="switch' + (S.sound ? ' on' : '') + '" data-action="toggle-sound" aria-label="효과음" aria-pressed="' + (S.sound ? 'true' : 'false') + '"><i></i></button>' +
      '  </div>' +
      '</section>' +

      '<section class="card stats-card">' +
      '  <h3 class="how-title">우리 기록</h3>' +
      '  <div class="stat-grid">' +
      '    <div class="stat"><b>' + S.streak.n + '</b><span>연속 학습일</span></div>' +
      '    <div class="stat"><b>' + (S.xp[0] + S.xp[1]) + '</b><span>함께 모은 XP</span></div>' +
      '    <div class="stat"><b>' + doneCount(S.lang, 0) + ' / ' + doneCount(S.lang, 1) + '</b><span>완료 레슨</span></div>' +
      '    <div class="stat"><b>' + (S.game.omok.wins[0] + S.game.omok.wins[1] + S.game.chess.wins[0] + S.game.chess.wins[1]) + '</b><span>게임 승리</span></div>' +
      '  </div>' +
      '</section>' +

      '<section class="card invite-card">' +
      '  <h3 class="how-title">다른 폰에서 함께하기</h3>' +
      '  <p class="share-sub">초대 링크를 보내면 상대 폰에 같은 커플 이름·캐릭터로 시작할 수 있어요. 진도는 각자 폰에 따로 저장돼요.</p>' +
      '  <div class="share-row">' +
      '    <input id="shareLink" class="ob-input" readonly value="' + esc(inviteLink()) + '" />' +
      '    <button class="btn-soft" data-action="copy-invite">복사</button>' +
      '  </div>' +
      (pendingInvite
        ? '<div class="invite-found"><b>초대 코드 발견!</b><span>' + esc(pendingInvite.n[0]) + ' &amp; ' + esc(pendingInvite.n[1]) + '</span>' +
        '<button class="btn-soft" data-action="apply-invite">이 커플로 설정</button></div>'
        : '') +
      '</section>' +

      '<section class="card danger-card">' +
      '  <h3 class="how-title">기록 초기화</h3>' +
      '  <p class="share-sub">XP, 레슨 기록, 오늘 미션이 모두 사라져요. 되돌릴 수 없어요.</p>' +
      '  <button class="btn-line btn-block" data-action="reset-arm">' + (resetArmed ? '정말 초기화할까요? 한 번 더 누르세요' : '기록 초기화') + '</button>' +
      '</section>' +
      '<p class="foot-note">모찌·코코·냥이·도리·퐁이·삐요 v1.1 · 이 앱의 캐릭터·문장은 모두 오리지널이며 특정 작품과 무관해요.</p>';
  }

  var resetArmed = false;

  /* ---------------- 렌더 ---------------- */
  function render() {
    ensureDaily();
    var box = $('#view');
    var body = '';
    if (view === 'home') body = renderHome();
    else if (view === 'learn') body = renderLearn();
    else if (view === 'special') body = renderSpecial();
    else if (view === 'us') body = renderUs();
    box.innerHTML = '<div class="view-inner">' + body + '</div>';
    var tb = $('#topbarSlot');
    tb.innerHTML = topbar();
    var nav = $('#tabbarSlot');
    nav.innerHTML = tabbar();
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
    return '<div class="fb-char">' + charSvg(S.active === 1 ? 1 : 0, mood) + '</div>';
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
      '정답이에요! ' + ga(charName(0)) + ' 방방 뛰어요 🎉',
      '완벽해요! ' + ga(charName(1)) + ' 박수 쳐요 👏',
      '맞았어요! 오늘 감 좋은데요 ✨',
      '딩동댕! 이 표현은 이제 내 거예요 💛'
    ];
  }
  var noMsgs = ['아쉬워요, 다 같이 한 번 더 볼까요?', '괜찮아요! 틀리면서 늘어요 🌱', '거의 다 왔어요, 다음엔 맞힐 수 있어요!'];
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
    var p = S.active;
    var xp = 10 + L.correct * 8;
    var lang = L.lang;

    /* 진도 저장 (한 사람 또는 두 사람) */
    var players = S.together ? [0, 1] : [p];
    players.forEach(function (pl) {
      if (!S.prog[lang][pl]) S.prog[lang][pl] = {};
      var prev = S.prog[lang][pl][L.lesson.id];
      var best = prev && prev.correct >= L.correct ? prev.correct : L.correct;
      if (!prev || L.correct >= prev.correct) {
        S.prog[lang][pl][L.lesson.id] = { correct: L.correct, total: L.total, xp: xp, at: Date.now() };
      } else {
        prev.at = prev.at || Date.now();
      }
      S.xp[pl] += xp;
      S.daily.lessons[pl] = (S.daily.lessons[pl] || 0) + 1;
    });

    /* 연속 학습 */
    var t = todayStr();
    if (S.streak.last !== t) {
      S.streak.n = (S.streak.last === yesterdayStr()) ? (S.streak.n + 1) : 1;
      S.streak.last = t;
    }

    var justUnlocked = false;
    if (S.daily.lessons[0] >= 1 && S.daily.lessons[1] >= 1 && !S.daily.mission) {
      S.daily.mission = true;
      S.daily.unlocked = true;
      justUnlocked = true;
    }
    L.xpGained = xp;
    L.justUnlocked = justUnlocked;
    L.savedTogether = players.length > 1;
    save();
    sfx(justUnlocked ? 'win' : 'ok');
    renderResult();
  }

  function renderResult() {
    var p = S.active;
    var acc = Math.round((L.correct / L.total) * 100);
    var msg = acc === 100 ? '완벽해요!' : acc >= 80 ? '아주 좋아요!' : acc >= 60 ? '잘하고 있어요!' : '한 번 더 해 볼까요?';
    $('#lesson').innerHTML = '<div class="lesson-shell result-shell">' +
      '<div class="result-chars">' + charSvg(S.active, 'celebrate') + charSvg(S.active === 0 ? 1 : 0, 'cheer') + '</div>' +
      '<h2 class="result-title">레슨 완료!</h2>' +
      '<p class="result-sub">' + esc(L.lesson.title) + ' · ' + msg + '</p>' +
      '<div class="result-stats">' +
      '  <div class="rs"><b>' + acc + '%</b><span>정답률</span></div>' +
      '  <div class="rs"><b>+' + L.xpGained + '</b><span>XP</span></div>' +
      '  <div class="rs"><b>' + S.streak.n + '</b><span>연속일</span></div>' +
      '</div>' +
      (L.savedTogether ? '<p class="result-note">👫 함께 풀기 모드 — 두 사람 모두에게 기록됐어요</p>' : '') +
      (L.justUnlocked
        ? '<div class="unlock-banner"><b>🎮 스페셜 스테이지 해금!</b><span>오늘의 커플 미션을 완료했어요. 오목·체스가 열렸어요!</span>' +
        '<button class="btn-primary btn-block" data-q="go-special">스페셜 스테이지 가기</button></div>'
        : '<div class="mission-mini">' + missionRow(0) + missionRow(1) + '</div>') +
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
     게임 화면
     ========================================================= */
  var gameApi = null;

  function openGame(kind) {
    if (!specialOpen()) { toast('오늘의 미션을 완료하면 열려요!'); return; }
    var root = $('#gameRoot');
    $('#game').classList.remove('hidden');
    $('#game').classList.add('open');
    root.innerHTML = '<div class="game-loading">' + charSvg(0, 'happy') + '<span>준비 중…</span></div>';
    var cfg = {
      names: [pname(0), pname(1)],
      chars: [charId(0), charId(1)],
      charNames: [charName(0), charName(1)],
      mode: 'duo',
      onExit: closeGame,
      onResult: function (game, winner, aiMode) {
        var rec = S.game[game];
        rec.plays++;
        if (winner === 0 || winner === 1) rec.wins[winner]++;
        save();
        sfx('win');
      }
    };
    var prevMode = (S.game[kind] && S.game[kind].mode) ? S.game[kind].mode : 'duo';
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
      view = 'us';
      sfx('tap');
      render();
      setTimeout(function () {
        var el = document.getElementById('secChar');
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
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
      obPickChar(parseInt(t.getAttribute('data-p'), 10), t.getAttribute('data-char'));
    }
    else if (a === 'lesson') {
      startLesson(t.getAttribute('data-lang'), t.getAttribute('data-unit'), t.getAttribute('data-lesson'));
    }
    else if (a === 'mission-start') {
      var mp = missionProgress();
      if (mp.done >= 2) { view = 'special'; render(); return; }
      var pl = S.active;
      if (S.daily.lessons[pl] >= 1) pl = pl === 0 ? 1 : 0;
      var nl = nextLesson(S.lang, pl);
      S.active = pl;
      save();
      startLesson(S.lang, nl.unit.id, nl.lesson.id);
    }
    else if (a === 'switch-player') {
      S.active = S.active === 0 ? 1 : 0; save(); sfx('tap'); renderKeep();
      toast('이제 ' + pname(S.active) + ' 차례예요');
    }
    else if (a === 'toggle-together') {
      S.together = !S.together; save(); sfx('tap'); renderKeep();
      toast(S.together ? '함께 풀기 ON — 두 사람 모두 인정!' : '함께 풀기 OFF');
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
      S.game[t.getAttribute('data-game')].plays = S.game[t.getAttribute('data-game')].plays || 0;
      openGame(t.getAttribute('data-game'));
    }
    else if (a === 'pick-char') {
      var pi = parseInt(t.getAttribute('data-p'), 10);
      var ch = t.getAttribute('data-char');
      if (!window.Chars.has(ch)) return;
      var oldDefault = window.Chars.name(charId(pi));
      /* 별명을 따로 정하지 않았다면 캐릭터 기본 이름을 따라가요 */
      if (charName(pi) === oldDefault) S.charNames[pi] = window.Chars.name(ch);
      S.chars[pi] = ch;
      save(); sfx('tap'); renderKeep();
      toast(window.Chars.name(ch) + '로 바뀌었어요!' + (charId(0) === charId(1) ? ' 별명으로 구분해 보세요 😊' : ''));
    }
    else if (a === 'save-names') {
      var v0 = ($('#nm0') || {}).value, v1 = ($('#nm1') || {}).value;
      S.names = [ (v0 && v0.trim()) || '진아', (v1 && v1.trim()) || '파트너' ];
      save(); sfx('ok'); toast('이름을 저장했어요!'); renderKeep();
    }
    else if (a === 'save-char-names') {
      var c0 = ($('#cn0') || {}).value, c1 = ($('#cn1') || {}).value;
      S.charNames = [
        (c0 && c0.trim()) || window.Chars.name(charId(0)),
        (c1 && c1.trim()) || window.Chars.name(charId(1))
      ];
      save(); sfx('ok'); toast('캐릭터 별명을 저장했어요!'); renderKeep();
    }
    else if (a === 'copy-invite') {
      var link = inviteLink();
      var done = function () { toast('초대 링크를 복사했어요! 상대에게 보내 주세요 💌'); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(done).catch(function () { fallbackCopy(link, done); });
      } else fallbackCopy(link, done);
    }
    else if (a === 'apply-invite') {
      if (pendingInvite) {
        S.names = [pendingInvite.n[0], pendingInvite.n[1]];
        if (pendingInvite.c) {
          S.chars = [pendingInvite.c[0], pendingInvite.c[1]];
          S.charNames = [
            (pendingInvite.cn && pendingInvite.cn[0]) || window.Chars.name(S.chars[0]),
            (pendingInvite.cn && pendingInvite.cn[1]) || window.Chars.name(S.chars[1])
          ];
        }
        save(); toast('커플 이름과 캐릭터를 불러왔어요'); renderKeep();
      }
    }
    else if (a === 'reset-arm') {
      if (resetArmed) {
        var keep = { names: S.names, chars: S.chars, charNames: S.charNames, sound: S.sound, onboarded: true };
        S = Object.assign(freshState(), keep);
        save(); resetArmed = false; renderKeep();
        toast('기록을 초기화했어요');
      } else {
        resetArmed = true;
        render();
        setTimeout(function () {
          if (resetArmed) { resetArmed = false; if (view === 'us') render(); }
        }, 8000);
      }
    }
  });

  function fallbackCopy(text, done) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      done();
    } catch (e) { toast('복사가 안 되면 링크를 길게 눌러 복사해 주세요'); }
  }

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
    if (id === 'nm0' || id === 'nm1') btn = document.querySelector('[data-action="save-names"]');
    else if (id === 'cn0' || id === 'cn1') btn = document.querySelector('[data-action="save-char-names"]');
    else if (id === 'obName1' || id === 'obName2' || id === 'obNick1' || id === 'obNick2') {
      obSync();
      return;
    }
    if (btn) { e.preventDefault(); btn.click(); }
  });

  /* 처음 시작 */
  function boot() {
    load();
    ensureDaily();
    pendingInvite = readHashInvite();
    if (pendingInvite && !S.onboarded) {
      S.names = [pendingInvite.n[0], pendingInvite.n[1]];
      if (pendingInvite.c) {
        S.chars = [pendingInvite.c[0], pendingInvite.c[1]];
        S.charNames = [
          (pendingInvite.cn && pendingInvite.cn[0]) || window.Chars.name(S.chars[0]),
          (pendingInvite.cn && pendingInvite.cn[1]) || window.Chars.name(S.chars[1])
        ];
      }
    }
    if (!S.onboarded) {
      $('#main').classList.add('hidden');
      renderOnboard();
    } else {
      $('#onboard').classList.add('hidden');
      $('#main').classList.remove('hidden');
      render();
      if (pendingInvite) toast('초대 코드를 확인했어요. "우리" 탭에서 적용할 수 있어요');
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) ensureDaily(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
