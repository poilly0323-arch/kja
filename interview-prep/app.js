/* app.js — 면접 암기 노트 (김진아님)
   화면: 홈(세트 메뉴 + 요약 가이드 + 문항 목록) → 문항별 4단계 (읽기 · 빈칸① · 빈칸② · 실전)
   세트는 「치매안심센터」(15문항) · 「인력개발원」(10문항) · 「광역치매센터」(10문항) · 「🤖 AI·인성」(8문항) 네 가지이고,
   모든 상태는 예전 그대로 localStorage(kja_interview_prep_v1) 한 곳에 저장됩니다.
   (세트마다 문항 id가 달라 숙달도·고친 문구가 서로 섞이지 않습니다.)
   세트에 guide 가 있으면 홈 위쪽에 요약 가이드 카드(일정·팁)를 그립니다. */
(function () {
  'use strict';

  var DATA = (typeof INTERVIEW_DATA !== 'undefined') ? INTERVIEW_DATA : null;
  if (!DATA) { throw new Error('INTERVIEW_DATA missing'); }

  /* 세트(메뉴) 목록 — data.js 의 sets 를 씁니다. */
  var SETS = (DATA.sets && DATA.sets.length) ? DATA.sets : [{
    id: 'default',
    name: DATA.title || '면접',
    subtitle: DATA.subtitle || '',
    homeSub: '',
    questions: DATA.questions || []
  }];

  var QS = SETS[0].questions;
  var KEY = DATA.storageKey;
  var G = (typeof window !== 'undefined') ? window : globalThis;

  /* ---------- 오류 수집 (검증용) ---------- */
  G.__errs = G.__errs || [];
  if (typeof G.addEventListener === 'function') {
    G.addEventListener('error', function (e) {
      G.__errs.push('error: ' + ((e && (e.message || e.error)) || 'unknown'));
    });
    G.addEventListener('unhandledrejection', function (e) {
      G.__errs.push('reject: ' + ((e && e.reason) || ''));
    });
  }

  /* ---------- 상태 ---------- */
  function emptyStore() {
    return { v: 1, set: SETS[0].id, edits: {}, mastered: {}, best: {}, lastQi: 0 };
  }

  var store = emptyStore();

  var S = {
    set: 0,           /* 지금 보고 있는 세트 번호 (0 = 치매안심센터) */
    screen: 'home',
    qi: 0,
    step: 1,          /* 1 읽기 · 2 빈칸① · 3 빈칸② · 4 실전 */
    revealed: {},     /* 'qi|lv|idx' -> true */
    edit: false,
    hint: false,
    rate: 1.0,
    elapsed: 0,
    timerOn: false,
    timerId: 0,
    speaking: false,
    listening: false,
    transcript: '',
    score: -1,
    missing: [],
    rec: null
  };

  function setIndexById(id) {
    for (var n = 0; n < SETS.length; n++) { if (SETS[n].id === id) return n; }
    return -1;
  }

  function curSet() { return SETS[S.set] || SETS[0]; }

  /* 세트를 바꾸면 QS(지금 세트의 문항 배열)도 함께 바뀝니다. */
  function useSet(n) {
    S.set = (n >= 0 && n < SETS.length) ? n : 0;
    QS = curSet().questions;
    return S.set;
  }

  function emptySetGuard() {
    if (!QS || !QS.length) { useSet(0); }
  }

  function load() {
    try {
      var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(KEY) : null;
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var fresh = emptyStore();
          for (var k in fresh) { fresh[k] = (o[k] !== undefined) ? o[k] : fresh[k]; }
          for (var k2 in store) { delete store[k2]; }
          for (var k3 in fresh) { store[k3] = fresh[k3]; }
        }
      }
    } catch (err) {
      G.__errs.push('load: ' + (err && err.message));
    }
    useSet(setIndexById(store.set));
    emptySetGuard();
    store.lastQi = Math.max(0, Math.min(QS.length - 1, Number(store.lastQi) || 0));
    return store;
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); }
    catch (err) { /* 저장 실패는 조용히 넘어갑니다 */ }
  }

  /* ---------- 도우미 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var CHOSEONG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

  function chosung(str) {
    var out = '';
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      var c = s.charCodeAt(i);
      if (c >= 0xAC00 && c <= 0xD7A3) out += CHOSEONG[Math.floor((c - 0xAC00) / 588)];
      else if (/[0-9A-Za-z]/.test(ch)) out += ch;
      else out += ' ';
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  function firstWord(str) {
    var w = String(str || '').split(' ')[0] || '';
    return w + '…';
  }

  function formatTime(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' + r : r);
  }

  function textOf(i) {
    var q = QS[i];
    return (store.edits && store.edits[q.id] != null) ? String(store.edits[q.id]) : q.paragraphs.join('\n');
  }

  function parasOf(i) {
    return textOf(i).split('\n').map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; });
  }

  function isEdited(i) { return store.edits && store.edits[QS[i].id] != null; }
  function isMastered(i) { return !!(store.mastered && store.mastered[QS[i].id]); }

  function blankKey(qi, lv, idx) { return qi + '|' + lv + '|' + idx; }

  /* ---------- 빈칸 만들기 ---------- */
  function renderBlanked(i, level) {
    var paras = parasOf(i);
    var phrases = (QS[i].blanks[level] || []).slice();
    var htmls = [];
    var blanks = [];
    var idx = 0;

    for (var pi = 0; pi < paras.length; pi++) {
      var pt = paras[pi];
      var ordered = phrases.slice().sort(function (a, b) { return b.length - a.length; });
      var taken = [];
      for (var k = 0; k < ordered.length; k++) {
        var ph = ordered[k];
        if (!ph) continue;
        var from = 0, at;
        while ((at = pt.indexOf(ph, from)) !== -1) {
          var s = at, e = at + ph.length, clash = false;
          for (var t = 0; t < taken.length; t++) {
            if (s < taken[t].e && e > taken[t].s) { clash = true; break; }
          }
          if (!clash) taken.push({ s: s, e: e, phrase: ph });
          from = e;
        }
      }
      taken.sort(function (a, b) { return a.s - b.s; });

      var html = '', cur = 0;
      for (var t2 = 0; t2 < taken.length; t2++) {
        var m = taken[t2];
        html += esc(pt.slice(cur, m.s));
        var b = {
          i: idx,
          ans: m.phrase,
          level: level,
          len: m.phrase.length,
          hint: (level === 1) ? chosung(m.phrase) : firstWord(m.phrase),
          key: blankKey(i, level, idx)
        };
        blanks.push(b);
        html += blankChipHTML(b);
        cur = m.e;
        idx++;
      }
      html += esc(pt.slice(cur));
      htmls.push(html);
    }
    return { htmls: htmls, blanks: blanks, total: idx };
  }

  function blankChipHTML(b) {
    var open = !!S.revealed[b.key];
    var hint = open ? b.ans : b.hint;
    var inner = open
      ? '<span class="blank-ans">' + esc(b.ans) + '</span>'
      : '<span class="blank-hint">' + esc(b.hint) + '</span>';
    return '<button type="button" class="blank' + (open ? ' on' : '') + '"' +
      ' data-act="blank" data-key="' + esc(b.key) + '"' +
      ' aria-pressed="' + (open ? 'true' : 'false') + '"' +
      ' aria-label="' + (open ? '정답 ' : '빈칸 ') + esc(hint) + '"' +
      ' style="--n:' + Math.min(8, Math.max(2, String(hint).length)) + '">' +
      inner +
      '</button>';
  }

  function revealedCount(i, level) {
    var plan = renderBlanked(i, level);
    var n = 0;
    for (var k = 0; k < plan.blanks.length; k++) { if (S.revealed[plan.blanks[k].key]) n++; }
    return { open: n, total: plan.total };
  }

  /* ---------- 화면 조각 ---------- */
  function menuHTML(slim) {
    /* 세트 수만큼 한 줄에 균등 배치 — 390px 에서도 3단이 넘치지 않게 --cols 로 알려 줍니다. */
    var cols = Math.max(1, Math.min(4, SETS.length));
    var h = '<nav class="menu' + (slim ? ' slim' : '') + '" role="tablist" aria-label="면접 노트 고르기"' +
      ' data-cols="' + cols + '" style="--cols:' + cols + '">';
    for (var n = 0; n < SETS.length; n++) {
      var st = SETS[n];
      var on = (n === S.set);
      var qs = st.questions || [];
      var mdone = 0;
      for (var k = 0; k < qs.length; k++) { if (store.mastered && store.mastered[qs[k].id]) mdone++; }
      h += '<button type="button" role="tab" class="menu-b' + (on ? ' on' : '') + '"' +
        ' aria-selected="' + (on ? 'true' : 'false') + '"' +
        ' data-act="menu" data-set="' + esc(st.id) + '">' +
        '<b>' + esc(st.name) + '</b>' +
        '<span>' + qs.length + '문항' + (mdone ? ' · 외운 ' + mdone : '') + '</span>' +
        '</button>';
    }
    h += '</nav>';
    return h;
  }

  function headerHTML(i) {
    var q = QS[i];
    return '<header class="topbar">' +
      '<button type="button" class="ghost-btn" data-act="home">‹ 노트</button>' +
      '<div class="topbar-mid"><span class="qnum">' + q.num + '</span><span class="qtitle">' + esc(q.title) + '</span></div>' +
      '<span class="pager">' + (i + 1) + ' / ' + QS.length + '</span>' +
      '</header>';
  }

  function stepsHTML(i) {
    var labels = ['읽기', '빈칸①', '반쪽', '실전'];
    var h = '<nav class="steps" role="tablist" aria-label="학습 단계">';
    for (var n = 1; n <= 4; n++) {
      h += '<button type="button" role="tab" class="step' + (S.step === n ? ' on' : '') + '"' +
        ' aria-selected="' + (S.step === n ? 'true' : 'false') + '"' +
        ' data-act="step" data-step="' + n + '">' +
        '<i>' + n + '</i><span>' + labels[n - 1] + '</span></button>';
    }
    h += '</nav>';
    return h;
  }

  function skeletonHTML(i, compact) {
    var q = QS[i];
    var h = '<section class="card skel' + (compact ? ' compact' : '') + '">' +
      '<h3 class="card-h">🦴 핵심 뼈대</h3><ol class="skel-list">';
    for (var n = 0; n < q.skeleton.length; n++) {
      var it = q.skeleton[n];
      h += '<li><b>' + esc(it.k) + '</b><span>' + esc(it.v) + '</span></li>';
      if (n < q.skeleton.length - 1) h += '<li class="arrow" aria-hidden="true">↓</li>';
    }
    h += '</ol></section>';
    return h;
  }

  function flowLine(i) {
    return QS[i].skeleton.map(function (x) { return x.k; }).join(' → ');
  }

  /* 세트별 상단 요약 가이드 카드 (data.js 의 set.guide) */
  function guideHTML() {
    var g = curSet().guide;
    if (!g) return '';
    var h = '<section class="card guide">';
    if (g.title) h += '<h3 class="card-h guide-title">' + esc(g.title) + '</h3>';
    var secs = g.sections || [];
    for (var n = 0; n < secs.length; n++) {
      var s = secs[n];
      h += '<div class="guide-sec">';
      if (s.h) h += '<h4>' + esc(s.h) + '</h4>';
      if (s.rows && s.rows.length) {
        h += '<dl class="guide-rows">';
        for (var r = 0; r < s.rows.length; r++) {
          h += '<div class="guide-row"><dt>' + esc(s.rows[r].k) + '</dt><dd>' + esc(s.rows[r].v) + '</dd></div>';
        }
        h += '</dl>';
      }
      if (s.text) h += '<p class="guide-text">' + esc(s.text) + '</p>';
      if (s.list && s.list.length) {
        h += '<ul class="guide-list">';
        for (var l = 0; l < s.list.length; l++) h += '<li>' + esc(s.list[l]) + '</li>';
        h += '</ul>';
      }
      h += '</div>';
    }
    h += '</section>';
    return h;
  }

  function readHTML(i) {
    var q = QS[i];
    var h = '';
    h += '<section class="card paper">';
    h += '<div class="paper-head"><h2>답변 전문</h2>' +
      (isEdited(i) ? '<span class="badge edit">내가 고친 문구</span>' : '<span class="badge">원본</span>') + '</div>';

    if (S.edit) {
      h += '<p class="hint-line">문장을 고쳐 쓰고 <b>저장</b>을 눌러 주세요. 줄바꿈으로 문단을 나눌 수 있어요.</p>';
      h += '<textarea id="editBox" class="edit-box" spellcheck="false">' + esc(textOf(i)) + '</textarea>';
      h += '<div class="row">' +
        '<button type="button" class="btn primary" data-act="saveEdit">저장</button>' +
        '<button type="button" class="btn" data-act="cancelEdit">취소</button>' +
        '</div>';
    } else {
      var paras = parasOf(i);
      for (var p = 0; p < paras.length; p++) {
        h += '<p class="read-p">' + esc(paras[p]) + '</p>';
      }
      h += '<div class="row wrap">' +
        '<button type="button" class="btn soft" data-act="speakAnswer">🔊 전체 듣기</button>' +
        '<button type="button" class="btn soft" data-act="edit">✏️ 문구 편집</button>' +
        (isEdited(i) ? '<button type="button" class="btn tiny" data-act="resetEdit">원본으로 되돌리기</button>' : '') +
        '</div>';
    }
    h += '</section>';
    h += skeletonHTML(i, false);
    h += '<div class="cta-row"><button type="button" class="btn primary wide" data-act="step" data-step="2">빈칸으로 외우기 →</button></div>';
    return h;
  }

  function blankHTML(i, level) {
    var plan = renderBlanked(i, level);
    var cnt = revealedCount(i, level);
    var h = '';
    h += '<section class="card paper">';
    h += '<div class="paper-head"><h2>' + (level === 1 ? '핵심 단어 빈칸' : '반쪽 가리기') + '</h2>' +
      '<span class="badge" id="blankCount">' + cnt.open + ' / ' + cnt.total + ' 확인</span></div>';
    h += '<p class="hint-line">' + (level === 1
      ? '숫자·기관명·핵심 낱말이 가려져 있어요. 빈칸을 누르면 답이 보여요.'
      : '문장 절반이 가려져 있어요. 첫 단어 힌트만 보고 말해 본 뒤 빈칸을 눌러 확인하세요.') + '</p>';

    if (plan.total === 0) {
      h += '<p class="hint-line warn">지금 문구에서는 가릴 핵심 표현을 찾지 못했어요. 읽기 단계에서 <b>원본으로 되돌리기</b>를 누르면 빈칸 연습을 할 수 있어요.</p>';
      for (var p0 = 0; p0 < plan.htmls.length; p0++) {
        h += '<p class="read-p blanked">' + plan.htmls[p0] + '</p>';
      }
      h += '</section>';
      h += '<div class="cta-row"><button type="button" class="btn soft wide" data-act="step" data-step="1">← 읽기로 돌아가기</button></div>';
      return h;
    }

    for (var p = 0; p < plan.htmls.length; p++) {
      h += '<p class="read-p blanked">' + plan.htmls[p] + '</p>';
    }
    h += '<div class="row wrap">' +
      '<button type="button" class="btn soft" data-act="revealAll">전체 보기</button>' +
      '<button type="button" class="btn soft" data-act="hideAll">전체 가리기</button>' +
      '</div>';
    h += '</section>';
    h += '<div class="tip">💡 ' + (level === 1
      ? '다 확인했으면 <b>반쪽</b> 단계로 — 문장 흐름까지 외워집니다.'
      : '여기까지 되면 <b>실전</b>에서 질문만 보고 말해 보세요.') + '</div>';
    h += '<div class="cta-row">' +
      '<button type="button" class="btn primary wide" data-act="step" data-step="' + (level === 1 ? 3 : 4) + '">' +
      (level === 1 ? '반쪽 가리기 →' : '실전 면접 →') + '</button></div>';
    return h;
  }

  function speakHTML(i) {
    var q = QS[i];
    var h = '';
    h += '<section class="card qcard">';
    h += '<span class="qtag">면접관 질문</span>';
    h += '<p class="qtext">“' + esc(q.question) + '”</p>';
    h += '<div class="row wrap">' +
      '<button type="button" class="btn soft" data-act="speakQuestion">🔊 질문 듣기</button>' +
      '<button type="button" class="btn soft" data-act="speakAnswer">🔊 모범답변 듣기</button>' +
      '<button type="button" class="btn tiny" data-act="stopSpeak">■ 멈춤</button>' +
      '</div>';
    h += '<div class="rate-row"><span>말하기 속도</span>' +
      '<div class="seg">' +
      '<button type="button" class="seg-b' + (S.rate < 1 ? ' on' : '') + '" data-act="rate" data-rate="0.85">0.85x 느리게</button>' +
      '<button type="button" class="seg-b' + (S.rate >= 1 ? ' on' : '') + '" data-act="rate" data-rate="1">1.0x 보통</button>' +
      '</div></div>';
    h += '</section>';

    h += '<section class="card timer-card">';
    h += '<div class="timer-top"><span class="card-h">⏱️ 답변 타이머</span>' +
      '<span class="timer-target">목표 ' + formatTime(q.targetSec) + '</span></div>';
    h += '<div id="timer" class="timer">' + formatTime(S.elapsed) + '</div>';
    h += '<div class="bar"><i id="timerBar" style="width:' + timerPct(i) + '%"></i></div>';
    h += '<div class="row wrap">' +
      '<button type="button" class="btn ' + (S.timerOn ? 'warn' : 'primary') + '" data-act="timerToggle">' +
      (S.timerOn ? '⏸ 멈춤' : '▶ 시작') + '</button>' +
      '<button type="button" class="btn soft" data-act="timerReset">↺ 초기화</button>' +
      (store.best && store.best[q.id] ? '<span class="best">최근 기록 ' + formatTime(store.best[q.id]) + '</span>' : '') +
      '</div>';
    h += '</section>';

    h += '<section class="card mic-card">';
    h += '<div class="timer-top"><span class="card-h">🎤 말해보기</span>' +
      (micSupported() ? '' : '<span class="badge">이 브라우저는 미지원</span>') + '</div>';
    h += '<p class="hint-line">' + (micSupported()
      ? '버튼을 누르고 실제 면접처럼 소리 내어 답해 보세요. 다 말한 뒤 다시 누르면 점수를 알려 드려요.'
      : '음성인식은 크롬에서 지원돼요. 듣기·타이머로도 충분히 연습됩니다.') + '</p>';
    h += '<div class="row wrap">' +
      '<button type="button" class="btn ' + (S.listening ? 'warn' : 'primary') + '" data-act="mic">' +
      (S.listening ? '● 듣는 중… (눌러서 끝내기)' : '🎤 말해보기 시작') + '</button>' +
      '</div>';
    if (S.transcript) {
      h += '<div class="transcript"><b>내가 한 말</b><p>' + esc(S.transcript) + '</p></div>';
    }
    if (S.score >= 0) {
      h += '<div class="score"><span class="score-num">' + S.score + '점</span>' +
        '<span class="score-lbl">' + scoreLabel(S.score) + '</span></div>';
      if (S.missing.length) {
        h += '<p class="missing">빠진 낱말: ' + S.missing.map(function (m) { return '<b>' + esc(m) + '</b>'; }).join(' · ') + '</p>';
      } else if (S.transcript) {
        h += '<p class="missing good">핵심 낱말을 모두 말했어요! 👏</p>';
      }
    }
    h += '</section>';

    h += '<section class="card hint-card">';
    h += '<button type="button" class="hint-toggle" data-act="hint">' +
      (S.hint ? '▾ 뼈대 힌트 접기' : '▸ 뼈대 힌트 보기') + '</button>';
    if (S.hint) { h += '<ol class="skel-list small">'; 
      for (var n = 0; n < q.skeleton.length; n++) {
        h += '<li><b>' + esc(q.skeleton[n].k) + '</b><span>' + esc(q.skeleton[n].v) + '</span></li>';
      }
      h += '</ol>'; }
    h += '</section>';

    h += '<div class="cta-row">' +
      '<button type="button" class="btn ' + (isMastered(i) ? 'done' : 'primary') + ' wide" data-act="mastered">' +
      (isMastered(i) ? '✅ 외웠어요! (다시 누르면 취소)' : '외웠어요! (숙달도 체크)') + '</button></div>';

    var nav = '<div class="pager-row">';
    if (i > 0) nav += '<button type="button" class="btn soft" data-act="open" data-qi="' + (i - 1) + '">← ' + QS[i - 1].title + '</button>';
    if (i < QS.length - 1) nav += '<button type="button" class="btn soft" data-act="open" data-qi="' + (i + 1) + '">' + QS[i + 1].title + ' →</button>';
    nav += '</div>';
    h += nav;
    return h;
  }

  function timerPct(i) {
    var target = QS[i].targetSec || 60;
    var pct = Math.round((S.elapsed / target) * 100);
    return Math.max(0, Math.min(100, pct));
  }

  function scoreLabel(n) {
    if (n >= 85) return '거의 다 말했어요!';
    if (n >= 65) return '좋아요, 조금만 더 다듬어요';
    if (n >= 40) return '흐름은 잡혔어요';
    return '다시 한 번 천천히';
  }

  function questionHTML(i) {
    var h = '<div class="screen">' + headerHTML(i) + menuHTML(true) + stepsHTML(i);
    if (S.step === 1) h += readHTML(i);
    else if (S.step === 2) h += blankHTML(i, 1);
    else if (S.step === 3) h += blankHTML(i, 2);
    else h += speakHTML(i);
    h += '<footer class="foot">' + esc(curSet().subtitle) + '</footer></div>';
    return h;
  }

  function homeHTML() {
    var done = 0;
    for (var i = 0; i < QS.length; i++) { if (isMastered(i)) done++; }
    var pct = Math.round((done / QS.length) * 100);
    var h = '<div class="screen home">';
    h += menuHTML(false);
    h += '<section class="hero">';
    h += '<p class="hero-kicker">' + esc(curSet().subtitle) + '</p>';
    h += '<h1>면접 <span>암기</span> 노트</h1>';
    h += '<p class="hero-sub">' +
      (curSet().homeSub || '사진 속 답변 그대로, 외워서 말할 수 있게<br>4단계로 나눠 담았어요.') + '</p>';
    h += '<div class="prog"><div class="prog-bar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="prog-txt">외운 질문 <b>' + done + '</b> / ' + QS.length + '</span></div>';
    h += '</section>';

    h += guideHTML();

    h += '<ol class="qlist">';
    for (var n = 0; n < QS.length; n++) {
      var q = QS[n];
      h += '<li>';
      h += '<button type="button" class="qcard-btn" data-act="open" data-qi="' + n + '">';
      h += '<span class="qbadge">' + q.num + '</span>';
      h += '<span class="qbody"><b>' + esc(q.title) + '</b><em>' + esc(flowLine(n)) + '</em></span>';
      h += '<span class="qmeta">' + (isMastered(n) ? '<span class="chk">✅</span>' : '<span class="chk off">○</span>') + '</span>';
      h += '</button></li>';
    }
    h += '</ol>';

    h += '<section class="howto">';
    h += '<h3>이렇게 외워요</h3>';
    h += '<ol>';
    h += '<li><b>읽기</b> — 전문을 한 번 읽고 핵심 뼈대(4줄)로 흐름을 잡아요.</li>';
    h += '<li><b>빈칸①</b> — 숫자·기관명 같은 핵심 낱말만 가려서 확인해요.</li>';
    h += '<li><b>반쪽</b> — 문장 절반을 가리고 첫 단어 힌트만 보고 말해요.</li>';
    h += '<li><b>실전</b> — 질문만 보고 타이머를 켜서 말한 뒤, 외웠어요! 체크.</li>';
    h += '</ol></section>';
    h += '<p class="install-tip">📱 휴대폰 홈 화면에 추가하면 앱처럼 열려요 (크롬 ⋮ → 홈 화면에 추가)</p>';
    h += '</div>';
    return h;
  }

  /* ---------- 렌더 ---------- */
  function appEl() {
    if (typeof document === 'undefined') return null;
    return document.getElementById('app');
  }
  function byId(id) {
    if (typeof document === 'undefined') return null;
    return document.getElementById(id);
  }

  function build() {
    var el = appEl();
    if (!el) return '';
    var html = (S.screen === 'home') ? homeHTML() : questionHTML(S.qi);
    el.innerHTML = html;
    if (typeof G.scrollTo === 'function') { try { G.scrollTo(0, 0); } catch (e) {} }
    return html;
  }

  function toast(msg) {
    var t = byId('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast on';
    if (typeof setTimeout === 'function') {
      setTimeout(function () { t.className = 'toast'; }, 2200);
    }
  }

  /* ---------- 화면 이동 ---------- */
  function goHome() { stopTimer(); S.screen = 'home'; S.edit = false; build(); }

  /* ---------- 세트(메뉴) 전환 ---------- */
  function switchSet(id) {
    var n = setIndexById(id);
    if (n < 0) return false;
    if (n === S.set) {
      if (S.screen !== 'home') goHome();
      return true;
    }
    useSet(n);
    emptySetGuard();
    store.set = curSet().id;
    store.lastQi = 0;
    S.screen = 'home';
    S.qi = 0;
    S.step = 1;
    S.edit = false;
    S.hint = false;
    S.transcript = '';
    S.score = -1;
    S.missing = [];
    S.elapsed = 0;
    S.revealed = {};
    stopTimer();
    stopSpeak();
    save();
    build();
    toast('「' + curSet().name + '」 ' + QS.length + '문항을 열었어요.');
    return true;
  }

  function openQ(i) {
    i = Math.max(0, Math.min(QS.length - 1, Number(i) || 0));
    S.screen = 'question';
    S.qi = i;
    S.step = 1;
    S.edit = false;
    S.hint = false;
    S.transcript = '';
    S.score = -1;
    S.missing = [];
    S.elapsed = 0;
    stopTimer();
    store.lastQi = i;
    save();
    build();
  }

  function setStep(n) {
    n = Number(n) || 1;
    if (n < 1) n = 1;
    if (n > 4) n = 4;
    if (n !== 4) stopTimer();
    S.step = n;
    S.edit = false;
    if (n === 4) { S.transcript = ''; S.score = -1; S.missing = []; }
    build();
  }

  function currentLevel() { return (S.step === 3) ? 2 : 1; }

  /* 빈칸만 다시 칠합니다 — 화면 전체를 다시 그리면 읽던 위치로 돌아가 버리니까요. */
  function paintBlanks() {
    var level = currentLevel();
    var plan = renderBlanked(S.qi, level);
    var map = {};
    for (var b = 0; b < plan.blanks.length; b++) map[plan.blanks[b].key] = plan.blanks[b];

    var nodes = null;
    try {
      if (typeof document !== 'undefined' && document.querySelectorAll) nodes = document.querySelectorAll('.blank');
    } catch (e) { nodes = null; }

    if (!nodes || !nodes.length) { build(); return false; }

    for (var n = 0; n < nodes.length; n++) {
      var el = nodes[n];
      var key = el.getAttribute ? el.getAttribute('data-key') : null;
      var it = map[key];
      if (!it) continue;
      var open = !!S.revealed[key];
      el.className = 'blank' + (open ? ' on' : '');
      el.setAttribute('aria-pressed', open ? 'true' : 'false');
      el.setAttribute('aria-label', (open ? '정답 ' : '빈칸 ') + it[open ? 'ans' : 'hint']);
      el.innerHTML = open
        ? '<span class="blank-ans">' + esc(it.ans) + '</span>'
        : '<span class="blank-hint">' + esc(it.hint) + '</span>';
    }
    var badge = byId('blankCount');
    if (badge) badge.textContent = revealedCount(S.qi, level).open + ' / ' + plan.total + ' 확인';
    return true;
  }

  /* ---------- 빈칸 ---------- */
  function toggleBlank(key) {
    if (!key) return;
    if (S.revealed[key]) delete S.revealed[key];
    else S.revealed[key] = true;
    paintBlanks();
  }

  function setAllBlanks(i, level, on) {
    var plan = renderBlanked(i, level);
    for (var k = 0; k < plan.blanks.length; k++) {
      var key = plan.blanks[k].key;
      if (on) S.revealed[key] = true;
      else delete S.revealed[key];
    }
    paintBlanks();
  }

  /* ---------- 편집 ---------- */
  function startEdit() { S.edit = true; build(); }

  function saveEdit() {
    var i = S.qi;
    var box = byId('editBox');
    var text = (box && typeof box.value === 'string' && box.value !== '') ? box.value : null;
    if (text == null) { toast('바뀐 내용이 없어요.'); S.edit = false; build(); return false; }
    text = text.replace(/\r\n/g, '\n').split('\n').map(function (s) { return s.trim(); })
      .filter(function (s) { return s !== ''; }).join('\n');
    if (!text) { toast('내용이 비어 저장할 수 없어요.'); return false; }

    store.edits[QS[i].id] = text;
    var prefix = i + '|';
    for (var k in S.revealed) { if (k.indexOf(prefix) === 0) delete S.revealed[k]; }
    save();
    S.edit = false;
    build();
    toast('내 문구로 저장했어요.');
    return true;
  }

  function resetEdit() {
    var i = S.qi;
    delete store.edits[QS[i].id];
    save();
    S.edit = false;
    build();
    toast('원본으로 되돌렸어요.');
    return true;
  }

  /* ---------- 숙달도 ---------- */
  function toggleMastered() {
    var id = QS[S.qi].id;
    if (store.mastered[id]) { delete store.mastered[id]; toast('숙달 체크를 풀었어요.'); }
    else { store.mastered[id] = true; toast('외웠어요! 👏'); }
    save();
    build();
    return !!store.mastered[id];
  }

  /* ---------- 타이머 ---------- */
  function paintTimer() {
    var t = byId('timer');
    if (t) t.textContent = formatTime(S.elapsed);
    var b = byId('timerBar');
    if (b) b.style.width = timerPct(S.qi) + '%';
  }

  function startTimer() {
    if (S.timerOn) return;
    S.timerOn = true;
    if (typeof setInterval === 'function') {
      S.timerId = setInterval(function () { S.elapsed++; paintTimer(); }, 1000);
    }
    build();
  }

  function stopTimer() {
    S.timerOn = false;
    if (S.timerId && typeof clearInterval === 'function') { clearInterval(S.timerId); }
    S.timerId = 0;
  }

  function toggleTimer() {
    if (S.timerOn) {
      stopTimer();
      var id = QS[S.qi].id;
      if (S.elapsed > 0) store.best[id] = S.elapsed;
      save();
      build();
      toast('기록 ' + formatTime(S.elapsed) + ' 저장했어요.');
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    stopTimer();
    S.elapsed = 0;
    build();
  }

  /* ---------- 소리(TTS) ---------- 
     무음 모드, 음성 미설치 등으로 실패해도 앱은 그대로 동작합니다. */
  function koreanVoice() {
    try {
      if (!G.speechSynthesis || !G.speechSynthesis.getVoices) return null;
      var vs = G.speechSynthesis.getVoices() || [];
      for (var i = 0; i < vs.length; i++) {
        var lang = String(vs[i].lang || '');
        if (/^ko/i.test(lang) || /Korean/i.test(vs[i].name || '')) return vs[i];
      }
    } catch (e) {}
    return null;
  }

  function speak(text) {
    if (!G.speechSynthesis || typeof G.SpeechSynthesisUtterance !== 'function') {
      toast('이 브라우저에서는 듣기를 지원하지 않아요.');
      return false;
    }
    try {
      G.speechSynthesis.cancel();
      var u = new G.SpeechSynthesisUtterance(text);
      u.lang = 'ko-KR';
      u.rate = S.rate;
      u.pitch = 1;
      var v = koreanVoice();
      if (v) u.voice = v;
      u.onend = function () { S.speaking = false; };
      u.onerror = function () { S.speaking = false; };
      G.speechSynthesis.speak(u);
      S.speaking = true;
      toast('한국어 음성 ' + (S.rate < 1 ? '0.85x' : '1.0x') + '로 읽어 드려요');
      return true;
    } catch (e) {
      G.__errs.push('tts: ' + (e && e.message));
      toast('소리를 재생할 수 없어요.');
      return false;
    }
  }

  function stopSpeak() {
    try { if (G.speechSynthesis) G.speechSynthesis.cancel(); } catch (e) {}
    S.speaking = false;
  }

  /* ---------- 음성인식 ---------- */
  function SRClass() { return G.SpeechRecognition || G.webkitSpeechRecognition || null; }
  function micSupported() { return !!SRClass(); }

  function startMic() {
    var SR = SRClass();
    if (!SR) {
      toast('음성인식은 크롬에서 지원해요.');
      return false;
    }
    try {
      var rec = new SR();
      rec.lang = 'ko-KR';
      rec.interimResults = true;
      rec.continuous = true;
      rec.onresult = function (e) {
        var text = '';
        for (var i = 0; i < e.results.length; i++) {
          text += e.results[i][0].transcript + ' ';
        }
        S.transcript = text.trim();
        var box = byId('transcriptLive');
        if (box) box.textContent = S.transcript;
      };
      rec.onerror = function (ev) {
        S.listening = false;
        S.rec = null;
        if (ev && ev.error === 'not-allowed') toast('마이크 사용을 허용해 주셔야 말해보기를 쓸 수 있어요.');
        else if (ev && ev.error === 'no-speech') toast('소리가 잘 들리지 않았어요. 다시 해 볼까요?');
        else if (ev && ev.error !== 'aborted') toast('음성인식이 멈췄어요. 한 번 더 눌러 주세요.');
        build();
      };
      rec.onend = function () {
        S.listening = false;
        finishMic();
      };
      S.rec = rec;
      rec.start();
      S.listening = true;
      build();
      return true;
    } catch (err) {
      G.__errs.push('mic: ' + (err && err.message));
      S.listening = false;
      toast('마이크를 열 수 없어요. 권한을 확인해 주세요.');
      return false;
    }
  }

  function stopMicUI() { try { if (S.rec) S.rec.stop(); } catch (e) {} }

  function stopMic() {
    if (S.rec) { try { S.rec.stop(); } catch (e) {} }
    S.listening = false;
    finishMic();
  }

  function finishMic() {
    if (S.transcript) {
      S.score = scoreSpeech(S.transcript, textOf(S.qi));
      S.missing = missingTerms(S.transcript, S.qi);
    }
    build();
  }
  function normalize(s) {
    return String(s || '').replace(/[^0-9A-Za-z가-힣ㄱ-ㅎ]/g, '');
  }

  function scoreSpeech(said, target) {
    var a = normalize(said), b = normalize(target);
    if (!a || !b) return 0;
    var set = {}, i;
    for (i = 0; i < a.length - 1; i++) set[a.substr(i, 2)] = 1;
    var hit = 0, total = 0;
    for (i = 0; i < b.length - 1; i++) { total++; if (set[b.substr(i, 2)]) hit++; }
    var cov = total ? hit / total : 0;
    var len = Math.min(1, a.length / b.length);
    return Math.round(Math.min(100, cov * 85 + len * 15));
  }

  function missingTerms(said, i) {
    var a = normalize(said);
    return (QS[i].blanks[1] || []).filter(function (t) { return a.indexOf(normalize(t)) === -1; });
  }

  /* ---------- 동작 실행 ---------- */
  function doAct(act, ds) {
    ds = ds || {};
    switch (act) {
      case 'home': goHome(); return true;
      case 'menu': return switchSet(ds.set);
      case 'open': openQ(ds.qi); return true;
      case 'step': setStep(ds.step); return true;
      case 'blank': toggleBlank(ds.key || blankKey(S.qi, S.step === 3 ? 2 : 1, ds.i)); return true;
      case 'revealAll': setAllBlanks(S.qi, S.step === 3 ? 2 : 1, true); return true;
      case 'hideAll': setAllBlanks(S.qi, S.step === 3 ? 2 : 1, false); return true;
      case 'edit': startEdit(); return true;
      case 'cancelEdit': S.edit = false; build(); return true;
      case 'saveEdit': return saveEdit();
      case 'resetEdit': return resetEdit();
      case 'mastered': return toggleMastered();
      case 'speakQuestion': return speak(QS[S.qi].question);
      case 'speakAnswer': return speak(parasOf(S.qi).join(' '));
      case 'stopSpeak': stopSpeak(); return true;
      case 'rate': S.rate = (Number(ds.rate) === 1) ? 1 : 0.85; build(); return true;
      case 'timerToggle': toggleTimer(); return true;
      case 'timerReset': resetTimer(); return true;
      case 'mic': if (S.listening) { stopMic(); } else { startMic(); } return true;
      case 'hint': S.hint = !S.hint; build(); return true;
      default: return false;
    }
  }

  /* ---------- 이벤트 ---------- */
  function findAct(el) {
    var node = el;
    var guard = 0;
    while (node && guard++ < 20) {
      if (node.getAttribute) {
        var a = node.getAttribute('data-act');
        if (a) return node;
      }
      node = node.parentNode;
    }
    return null;
  }

  function onClick(ev) {
    var node = findAct(ev && ev.target);
    if (!node) return;
    ev.preventDefault && ev.preventDefault();
    var act = node.getAttribute('data-act');
    var ds = {
      qi: node.getAttribute('data-qi'),
      step: node.getAttribute('data-step'),
      key: node.getAttribute('data-key'),
      i: node.getAttribute('data-i'),
      set: node.getAttribute('data-set'),
      rate: node.getAttribute('data-rate')
    };
    doAct(act, ds);
  }

  function wire() {
    if (typeof document === 'undefined') return;
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', function (ev) {
      if (ev && ev.key === 'Escape' && S.screen === 'question') { goHome(); }
    });
    if (G.speechSynthesis && typeof G.speechSynthesis.addEventListener === 'function') {
      try { G.speechSynthesis.addEventListener('voiceschanged', function () {}); } catch (e) {}
    }
    if ('serviceWorker' in (G.navigator || {}) ) {
      try {
        G.navigator.serviceWorker.register('sw.js', { scope: './' })['catch'](function () {});
      } catch (e) {}
    }
  }

  function boot() {
    load();
    if (typeof document !== 'undefined' && document.getElementById('app')) {
      S.screen = 'home';
      build();
    }
    wire();
  }

  /* ---------- 공개 (검증 스크립트용) ---------- */
  var IP = {
    DATA: DATA, SETS: SETS, state: S, store: store,
    load: load, save: save, boot: boot, build: build,
    goHome: goHome, openQ: openQ, setStep: setStep,
    curSet: curSet, useSet: useSet, setIndexById: setIndexById, switchSet: switchSet,
    menuHTML: menuHTML, questions: function () { return QS; },
    toggleBlank: toggleBlank, setAllBlanks: setAllBlanks,
    startEdit: startEdit, saveEdit: saveEdit, resetEdit: resetEdit,
    toggleMastered: toggleMastered,
    toggleTimer: toggleTimer, resetTimer: resetTimer,
    doAct: doAct, act: doAct,
    speak: speak, stopSpeak: stopSpeak,
    scoreSpeech: scoreSpeech, missingTerms: missingTerms,
    renderBlanked: renderBlanked, revealedCount: revealedCount,
    textOf: textOf, parasOf: parasOf, isMastered: isMastered, isEdited: isEdited,
    homeHTML: homeHTML, questionHTML: questionHTML,
    html: function () { var el = appEl(); return el ? (el.innerHTML || '') : ''; },
    byId: byId,
    chosung: chosung, formatTime: formatTime,
    timerPct: timerPct, flowLine: flowLine
  };
  G.IP = IP;
  if (typeof module !== 'undefined' && module.exports) { module.exports = IP; }

  /* 브라우저에서만 자동 시작 */
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})();
