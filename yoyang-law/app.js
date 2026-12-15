/* app.js — 요양법 노트 · 노인장기요양보험법 암기·퀴즈 앱
   점검용으로 window.__yl 에 상태와 함수를 열어 둡니다. */
(function () {
  'use strict';

  var LAW = window.YOYANG_LAW;
  var CARDS = window.YOYANG_CARDS;
  var QUIZ = window.YOYANG_QUIZ;
  var KEY = 'yoyanglaw_v1';
  var PASS_LINE = 60;      // 전과목 총점 기준(법률 단일 과목 연습에서는 합격선 표시용)
  var CUT_LINE = 40;       // 과목당 과락
  var GOAL_LINE = 90;

  var state = null;
  var ui = {
    tab: 'home', screen: 'tab', ch: 'c1', q: '', blanks: false,
    cardCat: 'all', cardIdx: 0, flip: false,
    oxSet: null, oxIdx: 0, oxPicked: null,
    exam: null, result: null, examId: 'A', wrongOpen: null
  };
  var mem = {};

  /* ---------------- 저장 ---------------- */
  function blankState() {
    return {
      v: 1, char: 'dami',
      days: {},            // 'YYYY-MM-DD': {ox: 0, oxOk: 0, exam: 0}
      seen: {},            // 카드 인덱스
      wrong: [],           // 오답노트
      exams: {},           // {A: {best, tries, last}}
      mockBest: 0
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blankState();
      var d = JSON.parse(raw);
      var b = blankState();
      Object.keys(b).forEach(function (k) { if (d[k] === undefined) d[k] = b[k]; });
      return d;
    } catch (e) { return blankState(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { mem.saved = false; }
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayKey(d) {
    var t = d || new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  }
  function dayRec() {
    var k = todayKey();
    if (!state.days[k]) state.days[k] = { ox: 0, oxOk: 0, exam: 0 };
    return state.days[k];
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function shuffled(a) {
    var r = a.slice();
    for (var i = r.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = r[i]; r[i] = r[j]; r[j] = t;
    }
    return r;
  }
  function toast(msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(mem.toastT);
    mem.toastT = setTimeout(function () { el.classList.remove('on'); }, 1900);
  }

  /* ---------------- 조문 찾기 ---------------- */
  function chapterByKey(k) {
    for (var i = 0; i < LAW.chapters.length; i++) if (LAW.chapters[i].key === k) return LAW.chapters[i];
    return LAW.chapters[0];
  }
  function allArticles() {
    var out = [];
    LAW.chapters.forEach(function (c) {
      c.articles.forEach(function (a) { out.push({ ch: c, art: a }); });
    });
    return out;
  }
  function findArticle(label) {
    var list = allArticles();
    for (var i = 0; i < list.length; i++) if (list[i].art.label === label) return list[i].art;
    return null;
  }

  /* ---------------- 빈칸 가리기 ---------------- */
  var BLANK_RE = new RegExp(
    '(\\d+분의\\s?\\d+)' +
    '|(\\d[\\d,]*(?:\\.\\d+)?\\s?(?:일|개월|년|인|명|회|원|시간|개))' +
    '|(장기요양급여심사위원회|장기요양재심사위원회|장기요양심사위원회|장기요양등급판정위원회|등급판정위원회|장기요양위원회|공표심의위원회)' +
    '|(보건복지부장관|보건복지부차관|보건복지부령|대통령령|지방자치단체)',
    'g');

  function blankify(text) {
    var safe = esc(text);
    return safe.replace(BLANK_RE, function (m) { return '<i class="bk">' + m + '</i>'; });
  }

  /* ---------------- HUD · 탭 ---------------- */
  var TABS = [
    { key: 'home', label: '홈', ico: '🏠' },
    { key: 'law', label: '조문', ico: '📖' },
    { key: 'cards', label: '암기카드', ico: '🔢' },
    { key: 'ox', label: 'OX 퀴즈', ico: '⭕' },
    { key: 'exam', label: '모의고사', ico: '⏱️' }
  ];

  function hudHTML() {
    var d = dayRec();
    return '<header class="hud">' +
      '<div class="hud-title"><b>📱 요양법 노트</b><span>노인장기요양보험법 · 시행 ' + esc(LAW.meta.enforced) + '</span></div>' +
      '<div class="hud-right">' +
      '<span class="pill mint">오늘 ' + (d.ox + d.exam) + '문제</span>' +
      (state.mockBest ? '<span class="pill gold">최고 ' + state.mockBest + '점</span>' : '') +
      '</div></header>';
  }

  function tabbarHTML() {
    return '<nav class="tabbar">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t.key && ui.screen === 'tab' ? ' on' : '') +
        '" data-act="tab" data-tab="' + t.key + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-label">' + t.label + '</span></button>';
    }).join('') + '</nav>';
  }

  /* ---------------- 홈 ---------------- */
  var FRESH = [
    { tag: '2024.1.2', t: '통합재가서비스 신설', s: '제23조③④ — 재가급여 전부·일부를 통합 제공' },
    { tag: '2024.1.2', t: '장기요양요원의 시정신청권', s: '제35조의4④ — 지정 지자체장에게 신청' },
    { tag: '2024.2.6', t: '장기요양급여심사위원회 신설', s: '제53조의2 — 공단, 10명 이하 / 심사위원회는 50명 이내' },
    { tag: '2024.12.20', t: '용구에 소프트웨어 포함 · 국·공립 확충', s: '제23조 기타재가급여 / 제4조④' },
    { tag: '2025.12.30', t: '부당이득 제2차 납부의무', s: '제43조의2 — 무한책임사원·과점주주' },
    { tag: '2026.5.26', t: '기본계획 항목 추가 · 국회 보고 · 보험료율 반올림', s: '제6조·제9조·제64조 (시행 2026.11.27.)' }
  ];

  function homeHTML() {
    var d = dayRec();
    var oxRate = d.ox ? Math.round(d.oxOk / d.ox * 100) : 0;
    var ch = window.characterById(state.char);
    var wrongN = state.wrong.length;
    return hudHTML() +
      '<div class="hero">' +
      '<div class="hero-ava">' + window.characterSVG({ id: state.char, size: 84 }) + '</div>' +
      '<div class="hero-txt"><b>' + esc(ch.name) + '와 오늘도 한 조문!</b>' +
      '<div class="say">' + esc(ch.line) + '</div>' +
      '<div class="who">' + esc(ch.role) + ' · 시행 ' + esc(LAW.meta.enforced) + ' 기준</div></div>' +
      '</div>' +

      '<div class="stat-grid">' +
      '<div class="stat pink"><i>오늘 푼 문제</i><b>' + (d.ox + d.exam) + '<em>문제</em></b></div>' +
      '<div class="stat mint"><i>OX 정답률</i><b>' + (d.ox ? oxRate : '-') + '<em>' + (d.ox ? '%' : '') + '</em></b></div>' +
      '<div class="stat gold"><i>모의고사 최고</i><b>' + (state.mockBest || '-') + '<em>' + (state.mockBest ? '점' : '') + '</em></b></div>' +
      '</div>' +

      '<div class="panel"><div class="panel-head"><h2>📌 오늘 할 일</h2>' +
      '<span class="chip mint">법률 본문 94조</span></div>' +
      '<div class="quick-grid">' +
      '<button class="quick" data-act="tab" data-tab="law"><span class="q-ico">📖</span><span><b>조문 암기</b><span>빈칸 가리며 읽기</span></span></button>' +
      '<button class="quick" data-act="tab" data-tab="cards"><span class="q-ico">🔢</span><span><b>암기카드</b><span>숫자·주체·위원회</span></span></button>' +
      '<button class="quick" data-act="tab" data-tab="ox"><span class="q-ico">⭕</span><span><b>OX 퀴즈</b><span>10문항씩 빠르게</span></span></button>' +
      '<button class="quick" data-act="tab" data-tab="exam"><span class="q-ico">⏱️</span><span><b>실전 모의고사</b><span>20문항 · 20분</span></span></button>' +
      '</div>' +
      '<div class="divider"></div>' +
      '<button class="btn btn-block btn-ghost" data-act="wrong-open">📕 오답노트 ' + (wrongN ? '(' + wrongN + ')' : '(비어 있어요)') + '</button>' +
      '</div>' +

      '<div class="panel"><div class="panel-head"><h2>✨ 최근 개정 하이라이트</h2><span class="chip fresh">출제 0순위</span></div>' +
      '<div class="fresh-list">' + FRESH.map(function (f) {
        return '<div class="fresh-item"><span class="fi-tag">' + esc(f.tag) + '</span>' +
          '<span><b>' + esc(f.t) + '</b><span>' + esc(f.s) + '</span></span></div>';
      }).join('') + '</div>' +
      '<button class="btn btn-sm btn-lav" style="margin-top:10px" data-act="tab" data-tab="cards" data-cat="new">개정 카드로 외우기 →</button>' +
      '</div>' +

      '<div class="panel tight"><div class="spread">' +
      '<span class="small muted">출처: ' + esc(LAW.meta.source) + '<br>' + esc(LAW.meta.law) + ' · 확인 ' + esc(LAW.meta.checked) + '</span>' +
      '<button class="btn btn-sm btn-ghost" data-act="about">앱 정보</button>' +
      '</div></div>';
  }

  /* ---------------- 조문 ---------------- */
  function lawHTML() {
    var c = chapterByKey(ui.ch);
    var arts = c.articles;
    if (ui.q) {
      var q = ui.q.replace(/\s+/g, '');
      arts = allArticles().filter(function (x) {
        var t = (x.art.label + x.art.title + x.art.lines.map(function (l) { return l.t; }).join('')).replace(/\s+/g, '');
        return t.indexOf(q) >= 0;
      }).map(function (x) { return x.art; });
    }
    return hudHTML() +
      '<div class="scroller">' + LAW.chapters.map(function (ch) {
        return '<button class="chbtn' + (ch.key === ui.ch && !ui.q ? ' on' : '') + '" data-act="ch" data-key="' + ch.key + '">' +
          esc(ch.title.split(' ')[0]) + '</button>';
      }).join('') + '</div>' +

      '<div class="panel tight">' +
      '<div class="search-box"><input id="law-q" type="search" placeholder="조문 검색 (예: 90일, 시정, 과징금)" value="' + esc(ui.q) + '" autocomplete="off">' +
      '<button class="btn btn-sm btn-ghost" data-act="law-clear">지우기</button></div>' +
      '</div>' +

      (!ui.q ? '<div class="ch-sum"><b>' + esc(c.title) + '</b><br>' + esc(c.summary) + '</div>' : '') +

      '<div class="spread" style="margin:12px 2px 6px">' +
      '<span class="small muted">' + (ui.q ? '검색 결과 ' + arts.length + '개 조문' : arts.length + '개 조문') + '</span>' +
      '<button class="blank-toggle' + (ui.blanks ? ' on' : '') + '" data-act="blanks">' +
      (ui.blanks ? '🙈 빈칸 가리는 중' : '👀 빈칸 가리기') + '</button>' +
      '</div>' +

      '<div id="law-list" class="' + (ui.blanks ? 'blanks-on' : '') + '">' +
      (arts.length ? arts.map(artHTML).join('') :
        '<div class="empty"><span class="em-ico">🔍</span>찾는 조문이 없어요.<br>다른 낱말로 검색해 보세요.</div>') +
      '</div>';
  }

  function artHTML(a) {
    var open = ui.openArt === a.label;
    return '<section class="art' + (open ? ' open' : '') + '">' +
      '<button class="art-head" data-act="art" data-label="' + a.label + '">' +
      '<span class="ah-no">' + esc(a.label) + '</span>' +
      '<span class="ah-title">' + esc(a.title || '(제목 없음)') + '</span>' +
      '<span class="ah-arrow">▶</span></button>' +
      ((a.hot || a.fresh) ? '<div class="art-tags">' +
        (a.hot ? '<span class="chip gold">🔥 빈출</span>' : '') +
        (a.fresh ? '<span class="chip fresh">✨ ' + esc(a.rev) + ' 개정</span>' : '') + '</div>' : '') +
      '<div class="art-body">' + a.lines.map(function (l) {
        return '<p class="ln ' + l.k + '">' + blankify(l.t) + '</p>';
      }).join('') + '</div></section>';
  }

  /* ---------------- 암기카드 ---------------- */
  function deck() {
    return CARDS.cards.filter(function (c) { return ui.cardCat === 'all' || c.cat === ui.cardCat; });
  }
  function cardsHTML() {
    var d = deck();
    if (!d.length) return hudHTML() + '<div class="empty">카드가 없어요.</div>';
    if (ui.cardIdx >= d.length) ui.cardIdx = 0;
    var c = d[ui.cardIdx];
    var cat = CARDS.cats.filter(function (x) { return x.key === c.cat; })[0];
    var seenN = d.filter(function (x) { return state.seen[x.q]; }).length;
    return hudHTML() +
      '<div class="cat-chips">' +
      '<button class="cat-chip' + (ui.cardCat === 'all' ? ' on' : '') + '" data-act="cat" data-key="all">전체 ' + CARDS.cards.length + '</button>' +
      CARDS.cats.map(function (x) {
        var n = CARDS.cards.filter(function (y) { return y.cat === x.key; }).length;
        return '<button class="cat-chip' + (ui.cardCat === x.key ? ' on' : '') + '" data-act="cat" data-key="' + x.key + '">' + x.emoji + ' ' + x.label + ' ' + n + '</button>';
      }).join('') + '</div>' +

      '<div class="panel tight">' +
      '<div class="spread"><span class="small muted">' + (cat ? cat.emoji + ' ' + cat.label : '') + ' · 외운 카드 ' + seenN + '/' + d.length + '</span>' +
      '<span class="bar" style="width:40%"><i style="width:' + Math.round(seenN / d.length * 100) + '%"></i></span></div>' +
      '</div>' +

      '<div class="card-stage">' +
      '<div class="flash' + (ui.flip ? ' flip' : '') + '" data-act="flip">' +
      '<div class="flash-face flash-front"' + (ui.flip ? ' aria-hidden="true"' : '') + '>' +
      '<span class="flash-cat">Q' + (ui.cardIdx + 1) + ' · ' + esc(cat ? cat.label : '') + '</span>' +
      '<div class="flash-q">' + esc(c.q) + '</div>' +
      '<div class="flash-hint">카드를 누르면 답이 보여요</div>' +
      '</div>' +
      '<div class="flash-face flash-back"' + (ui.flip ? '' : ' aria-hidden="true"') + '>' +
      '<span class="flash-cat">A' + (ui.cardIdx + 1) + '</span>' +
      '<div class="flash-a">' + esc(c.a) + '</div>' +
      '<div class="flash-note">근거 · ' + esc(c.note) + '</div>' +
      '</div></div></div>' +

      '<div class="card-nav">' +
      '<button class="btn btn-ghost" data-act="card-prev">← 이전</button>' +
      '<span class="card-count">' + (ui.cardIdx + 1) + ' / ' + d.length + '</span>' +
      '<button class="btn btn-pink" data-act="card-next">다음 →</button>' +
      '</div>' +

      '<div class="grid2" style="margin-top:10px">' +
      '<button class="btn btn-mint" data-act="card-known">🙆 외웠어요</button>' +
      '<button class="btn btn-ghost" data-act="card-more">🔀 섞어서 보기</button>' +
      '</div>' +

      '<div class="panel tight" style="margin-top:12px"><div class="small muted">' +
      '💡 카드를 넘기면 자동으로 "본 카드"로 기록돼요. 시험 전날에는 <b>' + '위원회</b>와 <b>숫자·기한</b> 카드만 다시 돌려 보세요.' +
      '</div></div>';
  }

  /* ---------------- OX ---------------- */
  function oxPool() {
    var cat = ui.oxCat || 'all';
    return QUIZ.ox.filter(function (x) { return cat === 'all' || x.ch === cat; });
  }
  function startOX() {
    var pool = shuffled(oxPool()).slice(0, 10);
    ui.oxSet = pool;
    ui.oxIdx = 0;
    ui.oxPicked = null;
  }
  function oxHTML() {
    var cats = [{ key: 'all', label: '전체' }].concat(
      LAW.chapters.map(function (c) { return { key: c.key, label: c.title.split(' ')[0] }; })
    );
    if (!ui.oxSet) {
      return hudHTML() +
        '<div class="panel"><div class="panel-head"><h2>⭕ OX 퀴즈</h2><span class="chip">' + QUIZ.ox.length + '문항</span></div>' +
        '<p class="small muted">장을 고르면 10문항(문항이 적은 장은 전체)이 무작위로 나와요. 틀린 문제는 오답노트에 자동으로 쌓입니다.</p>' +
        '<div class="cat-chips" style="margin-top:10px">' + cats.map(function (c) {
          return '<button class="cat-chip' + ((ui.oxCat || 'all') === c.key ? ' on' : '') + '" data-act="oxcat" data-key="' + c.key + '">' + esc(c.label) + '</button>';
        }).join('') + '</div>' +
        '<div class="divider"></div>' +
        '<button class="btn btn-block btn-mint" data-act="ox-start">' + Math.min(10, oxPool().length) + '문항 시작하기</button>' +
        '</div>' +
        wrongPreviewHTML();
    }
    var q = ui.oxSet[ui.oxIdx];
    var answered = ui.oxPicked !== null;
    var ok = answered && ui.oxPicked === q.a;
    return hudHTML() +
      '<div class="panel">' +
      '<div class="spread"><span class="ox-progress">' + (ui.oxIdx + 1) + ' / ' + ui.oxSet.length + '문항</span>' +
      '<button class="btn btn-sm btn-ghost" data-act="ox-quit">그만두기</button></div>' +
      '<span class="bar" style="margin:8px 0 14px"><i style="width:' + Math.round(ui.oxIdx / ui.oxSet.length * 100) + '%"></i></span>' +
      '<div class="ox-q">' + esc(q.q) + '</div>' +
      '<div class="ox-btns">' +
      '<button class="ox-btn o' + (answered && ui.oxPicked === true ? ' picked' : '') + '" data-act="ox-answer" data-v="true">⭕</button>' +
      '<button class="ox-btn x' + (answered && ui.oxPicked === false ? ' picked' : '') + '" data-act="ox-answer" data-v="false">❌</button>' +
      '</div>' +
      (answered ? '<div class="ox-result ' + (ok ? 'ok' : 'no') + '">' +
        '<b>' + (ok ? '정답이에요! 🎉' : '아쉬워요 · 정답은 ' + (q.a ? '⭕' : '❌')) + '</b>' +
        esc(q.why) + '<br><span class="chip gray" style="margin-top:6px">근거 ' + esc(q.ref) + '</span></div>' +
        '<button class="btn btn-block btn-pink" style="margin-top:12px" data-act="ox-next">' +
        (ui.oxIdx + 1 >= ui.oxSet.length ? '결과 보기 →' : '다음 문제 →') + '</button>' : '') +
      '</div>';
  }
  function wrongPreviewHTML() {
    return '<div class="panel tight"><div class="spread">' +
      '<span class="small muted">📕 오답노트 ' + state.wrong.length + '개</span>' +
      '<button class="btn btn-sm btn-ghost" data-act="wrong-open">열기</button></div></div>';
  }

  /* ---------------- 모의고사 ---------------- */
  function examListHTML() {
    return hudHTML() +
      '<div class="panel"><div class="panel-head"><h2>⏱️ 실전 모의고사</h2><span class="chip gold">20문항 · 20분</span></div>' +
      '<p class="small muted">실제 요양직 직무시험과 같은 문항 수·시간입니다. 과락 ' + CUT_LINE + '점, 합격선 ' + PASS_LINE + '점, 목표 ' + GOAL_LINE + '점.</p>' +
      QUIZ.exams.map(function (e) {
        var r = state.exams[e.id];
        return '<div class="exam-row" style="margin-top:10px">' +
          '<span class="er-ico">' + (e.id === 'A' ? '📝' : '📄') + '</span>' +
          '<span style="flex:1"><b>' + esc(e.title) + '</b><br><span>' + e.questions.length + '문항 · ' + e.minutes + '분' +
          (r ? ' · 최고 ' + r.best + '점 (' + r.tries + '회)' : ' · 아직 안 풀었어요') + '</span></span>' +
          '<button class="btn btn-sm btn-gold" data-act="exam-start" data-id="' + e.id + '">' + (r ? '다시' : '시작') + '</button>' +
          '</div>';
      }).join('') +
      '<div class="divider"></div>' +
      '<div class="small muted">✔ 실제 시험은 <b>과목당 40% 이상</b>이면서 <b>전과목 총점 60% 이상</b>이어야 필기 합격입니다. 법률에서 ' + CUT_LINE + '점 미만이면 다른 과목 점수와 상관없이 과락이에요.</div>' +
      '</div>' +
      wrongPreviewHTML();
  }

  function examRunHTML() {
    var e = ui.exam;
    var ex = QUIZ.exams.filter(function (x) { return x.id === e.id; })[0];
    var q = ex.questions[e.idx];
    var picked = e.answers[e.idx];
    var mm = Math.floor(e.left / 60), ss = e.left % 60;
    return hudHTML() +
      '<div class="timer' + (e.left <= 60 ? ' warn' : '') + '"><span class="small"><b>' + e.id + '회</b> · ' + (e.idx + 1) + '/' + ex.questions.length + '문항</span>' +
      '<b id="tm">⏳ ' + pad(mm) + ':' + pad(ss) + '</b></div>' +
      '<div class="panel">' +
      '<span class="q-num">Q' + (e.idx + 1) + '</span>' +
      '<div class="q-text">' + esc(q.q) + '</div>' +
      q.opts.map(function (o, i) {
        return '<button class="opt' + (picked === i ? ' picked' : '') + '" data-act="exam-pick" data-i="' + i + '">' +
          '<span class="o-no">' + (i + 1) + '</span><span>' + esc(o) + '</span></button>';
      }).join('') +
      '<div class="q-nav">' +
      '<button class="btn btn-ghost" data-act="exam-prev"' + (e.idx === 0 ? ' disabled' : '') + '>← 이전</button>' +
      (e.idx + 1 < ex.questions.length
        ? '<button class="btn btn-pink" data-act="exam-next">다음 →</button>'
        : '<button class="btn btn-mint" data-act="exam-submit">제출하기</button>') +
      '</div>' +
      '<div class="divider"></div>' +
      '<div class="spread"><span class="small muted">답한 문항 ' + e.answers.filter(function (x) { return x !== undefined && x !== null; }).length + '/' + ex.questions.length + '</span>' +
      '<button class="btn btn-sm btn-ghost" data-act="exam-submit">중간에 채점</button></div>' +
      '</div>';
  }

  function examResultHTML() {
    var r = ui.result;
    return hudHTML() +
      '<div class="panel center">' +
      '<div class="score-big">' + r.score + '<em>점</em></div>' +
      '<div style="margin-top:4px">' +
      (r.score >= GOAL_LINE ? '<span class="chip gold">🎯 목표 ' + GOAL_LINE + '점 달성!</span> ' : '') +
      (r.score >= PASS_LINE ? '<span class="chip mint">합격선 ' + PASS_LINE + '점 이상</span>' : '<span class="chip fresh">합격선 ' + PASS_LINE + '점 미만</span>') +
      (r.score < CUT_LINE ? ' <span class="chip gray">과락</span>' : '') +
      '</div>' +
      '<div class="score-row">' +
      '<div class="score-cell"><i>맞은 문항</i><b>' + r.correct + '</b></div>' +
      '<div class="score-cell"><i>틀린 문항</i><b>' + (r.total - r.correct) + '</b></div>' +
      '<div class="score-cell"><i>걸린 시간</i><b>' + r.usedText + '</b></div>' +
      '</div>' +
      '<button class="btn btn-block btn-gold" data-act="exam-again" data-id="' + r.id + '">같은 회차 다시 풀기</button>' +
      '<button class="btn btn-block btn-ghost" style="margin-top:8px" data-act="tab" data-tab="exam">모의고사 목록으로</button>' +
      '</div>' +

      '<div class="panel"><div class="panel-head"><h2>📋 문제별 해설</h2><span class="chip">' + r.total + '문항</span></div>' +
      r.items.map(function (it, i) {
        return '<div class="review-item">' +
          '<div class="ri-q">Q' + (i + 1) + '. ' + esc(it.q) + '</div>' +
          '<div class="ri-a">' +
          (it.ok ? '<span class="chip mint">정답</span> ' : '<span class="chip fresh">오답</span> ') +
          '내 답: ' + (it.picked === null ? '없음' : (it.picked + 1) + '번') + ' · <b>정답 ' + (it.a + 1) + '번</b><br>' +
          esc(it.why) + '<br><span class="chip gray" style="margin-top:5px">근거 ' + esc(it.ref) + '</span></div>' +
          '</div>';
      }).join('') +
      '</div>';
  }

  /* ---------------- 오답노트 ---------------- */
  function wrongHTML() {
    return '<div style="padding:12px">' +
      '<div class="spread" style="margin-bottom:10px">' +
      '<button class="btn btn-sm btn-ghost" data-act="wrong-close">← 뒤로</button>' +
      '<span class="chip">' + state.wrong.length + '개</span>' +
      (state.wrong.length ? '<button class="btn btn-sm btn-ghost" data-act="wrong-clear">전체 삭제</button>' : '<span></span>') +
      '</div>' +
      (state.wrong.length ? state.wrong.map(function (w, i) {
        return '<div class="wrong-item">' +
          '<div class="wi-q">' + esc(w.q) + '</div>' +
          '<div class="ri-a" style="font-size:12px;line-height:1.7;color:#6b5a5f;margin-top:5px">' +
          (w.answerText ? '<b>' + esc(w.answerText) + '</b><br>' : '') + esc(w.why) + '</div>' +
          '<div class="wi-meta"><span class="chip gray">' + esc(w.ref) + '</span>' +
          '<span class="small muted">' + esc(w.at) + '</span>' +
          '<button class="btn btn-sm btn-ghost" style="margin-left:auto" data-act="wrong-del" data-i="' + i + '">지우기</button></div>' +
          '</div>';
      }).join('') :
        '<div class="empty"><span class="em-ico">🍀</span>오답이 없어요.<br>OX 퀴즈나 모의고사를 풀면 틀린 문제가 모여요.</div>') +
      '</div>';
  }

  function addWrong(item) {
    var dup = state.wrong.filter(function (w) { return w.q === item.q && w.ref === item.ref; });
    if (dup.length) return;
    item.at = todayKey();
    state.wrong.unshift(item);
    if (state.wrong.length > 120) state.wrong.length = 120;
  }

  /* ---------------- 렌더 ---------------- */
  function render(keepScroll) {
    var y = window.scrollY;
    var view = document.getElementById('view');
    var html = '';
    if (ui.screen === 'wrong') html = wrongHTML();
    else if (ui.screen === 'exam-result') html = examResultHTML();
    else if (ui.screen === 'exam-run') html = examRunHTML();
    else if (ui.tab === 'home') html = homeHTML();
    else if (ui.tab === 'law') html = lawHTML();
    else if (ui.tab === 'cards') html = cardsHTML();
    else if (ui.tab === 'ox') html = oxHTML();
    else html = examListHTML();
    /* 화면 맨 앞의 HUD는 sticky 슬롯으로 옮겨 붙인다 */
    var hud = '';
    html = html.replace(/^\s*<header class="hud">[\s\S]*?<\/header>/, function (m) { hud = m; return ''; });
    document.getElementById('hud-slot').innerHTML = hud;
    view.innerHTML = html;
    document.getElementById('tab-slot').innerHTML = tabbarHTML();
    if (keepScroll) window.scrollTo(0, y);
    else window.scrollTo(0, 0);
    save();
  }

  /* ---------------- 이벤트 ---------------- */
  var EXAM_TIMER = null;

  function stopTimer() {
    if (EXAM_TIMER) { clearInterval(EXAM_TIMER); EXAM_TIMER = null; }
  }

  function startExam(id) {
    var ex = QUIZ.exams.filter(function (x) { return x.id === id; })[0];
    ui.exam = {
      id: id, idx: 0, left: ex.minutes * 60, total: ex.minutes * 60,
      answers: new Array(ex.questions.length).fill(null),
      order: ex.questions.map(function (_, i) { return i; }), startedAt: Date.now()
    };
    ui.screen = 'exam-run';
    render();
    stopTimer();
    EXAM_TIMER = setInterval(function () {
      if (!ui.exam) return stopTimer();
      ui.exam.left -= 1;
      if (ui.exam.left <= 0) { ui.exam.left = 0; stopTimer(); submitExam(true); return; }
      var t = document.querySelector('.timer');
      var tm = document.getElementById('tm');
      if (t && tm) {
        var mm = Math.floor(ui.exam.left / 60), ss = ui.exam.left % 60;
        tm.textContent = '⏳ ' + pad(mm) + ':' + pad(ss);
        if (ui.exam.left <= 60) t.classList.add('warn');
      }
    }, 1000);
  }

  function examQuestion() {
    var ex = QUIZ.exams.filter(function (x) { return x.id === ui.exam.id; })[0];
    return ex.questions[ui.exam.order[ui.exam.idx]];
  }

  function submitExam(auto) {
    stopTimer();
    var e = ui.exam;
    var ex = QUIZ.exams.filter(function (x) { return x.id === e.id; })[0];
    var correct = 0;
    var items = e.order.map(function (qi, i) {
      var q = ex.questions[qi];
      var picked = e.answers[i];
      var ok = picked === q.a;
      if (ok) correct += 1;
      if (!ok) {
        addWrong({
          q: q.q, answerText: '정답 ' + (q.a + 1) + '번 · ' + q.opts[q.a],
          why: q.why, ref: q.ref
        });
      }
      return { q: q.q, a: q.a, picked: picked, ok: ok, why: q.why, ref: q.ref };
    });
    var score = Math.round(correct / ex.questions.length * 100);
    var used = Math.max(0, Math.round((Date.now() - e.startedAt) / 1000));
    var prev = state.exams[e.id] || { best: 0, tries: 0 };
    state.exams[e.id] = { best: Math.max(prev.best, score), tries: prev.tries + 1, last: score };
    state.mockBest = Math.max(state.mockBest, score);
    ui.result = {
      id: e.id, score: score, correct: correct, total: ex.questions.length,
      usedText: Math.floor(used / 60) + '분 ' + (used % 60) + '초', items: items, auto: !!auto
    };
    ui.screen = 'exam-result';
    ui.exam = null;
    render();
    toast(auto ? '시간이 끝나 자동 채점했어요' : '채점 완료 · ' + score + '점');
  }

  function onAction(act, el) {
    var d = el.dataset;
    if (act === 'tab') {
      ui.screen = 'tab'; ui.tab = d.tab;
      if (d.cat) ui.cardCat = d.cat;
      if (d.tab === 'law' && ui.blanks === undefined) ui.blanks = false;
      render();
    } else if (act === 'about') {
      openSheet('<h3>📱 요양법 노트</h3>' +
        '<p class="small">' + esc(LAW.meta.name) + ' 법률 본문(시행령·시행규칙 제외)을 그대로 담았습니다.<br>' +
        '· ' + esc(LAW.meta.law) + '<br>· 시행 ' + esc(LAW.meta.enforced) + '<br>· 원문 확인: ' + esc(LAW.meta.source) + '<br>· 확인일 ' + esc(LAW.meta.checked) + '</p>' +
        '<p class="small muted" style="margin-top:8px">조문 본문은 국가법령정보센터의 시행본을 그대로 옮겼고, 2026.5.26. 개정분(제6조·제9조·제30조·제64조)을 반영했습니다. 공부 기록은 이 기기 브라우저에만 저장됩니다.</p>' +
        '<button class="btn btn-block btn-ghost" style="margin-top:12px" data-act="sheet-close">닫기</button>');
    } else if (act === 'sheet-close') {
      closeSheet();
    } else if (act === 'ch') {
      ui.ch = d.key; ui.q = ''; ui.openArt = null; render();
    } else if (act === 'law-clear') {
      ui.q = ''; render();
    } else if (act === 'blanks') {
      ui.blanks = !ui.blanks; render(true);
    } else if (act === 'art') {
      ui.openArt = (ui.openArt === d.label ? null : d.label);
      render(true);
    } else if (act === 'cat') {
      ui.cardCat = d.key; ui.cardIdx = 0; ui.flip = false; render();
    } else if (act === 'flip') {
      ui.flip = !ui.flip;
      var dd = deck(); var card = dd[ui.cardIdx];
      if (card) state.seen[card.q] = 1;
      render(true);
    } else if (act === 'card-prev') {
      var d1 = deck(); ui.cardIdx = (ui.cardIdx - 1 + d1.length) % d1.length; ui.flip = false; render(true);
    } else if (act === 'card-next') {
      var d2 = deck(); ui.cardIdx = (ui.cardIdx + 1) % d2.length; ui.flip = false; render(true);
    } else if (act === 'card-known') {
      var d3 = deck(); var c3 = d3[ui.cardIdx];
      state.seen[c3.q] = 1; ui.cardIdx = (ui.cardIdx + 1) % d3.length; ui.flip = false;
      render(true); toast('외운 카드로 표시했어요');
    } else if (act === 'card-more') {
      CARDS.cards = shuffled(CARDS.cards); ui.cardIdx = 0; ui.flip = false; render(); toast('카드를 섞었어요');
    } else if (act === 'oxcat') {
      ui.oxCat = d.key; render();
    } else if (act === 'ox-start') {
      startOX(); render();
    } else if (act === 'ox-answer') {
      if (ui.oxPicked !== null) return;
      var v = d.v === 'true';
      ui.oxPicked = v;
      var q = ui.oxSet[ui.oxIdx];
      dayRec().ox += 1;
      if (v === q.a) dayRec().oxOk += 1;
      else addWrong({ q: q.q, answerText: '정답 ' + (q.a ? '⭕' : '❌'), why: q.why, ref: q.ref });
      render(true);
    } else if (act === 'ox-next') {
      if (ui.oxIdx + 1 >= ui.oxSet.length) {
        var set = ui.oxSet;
        ui.oxSet = null; ui.oxPicked = null;
        render();
        openSheet('<h3>10문항 완료!</h3><p class="small">' + set.length + '문항을 풀었어요. 틀린 문제는 오답노트에 담겼습니다.</p>' +
          '<button class="btn btn-block btn-mint" style="margin-top:12px" data-act="ox-again">한 세트 더</button>' +
          '<button class="btn btn-block btn-ghost" style="margin-top:8px" data-act="wrong-open">오답노트 보기</button>');
        return;
      }
      ui.oxIdx += 1; ui.oxPicked = null; render();
    } else if (act === 'ox-again') {
      closeSheet(); startOX(); render();
    } else if (act === 'ox-quit') {
      ui.oxSet = null; ui.oxPicked = null; render();
    } else if (act === 'exam-start') {
      startExam(d.id);
    } else if (act === 'exam-pick') {
      ui.exam.answers[ui.exam.idx] = Number(d.i);
      render(true);
    } else if (act === 'exam-next') {
      ui.exam.idx += 1; render();
    } else if (act === 'exam-prev') {
      ui.exam.idx = Math.max(0, ui.exam.idx - 1); render();
    } else if (act === 'exam-submit') {
      var answered = ui.exam.answers.filter(function (x) { return x !== null; }).length;
      openSheet('<h3>제출할까요?</h3><p class="small">' + answered + '문항에 답했어요. 제출하면 바로 채점됩니다.</p>' +
        '<button class="btn btn-block btn-mint" style="margin-top:12px" data-act="exam-submit-yes">네, 채점하기</button>' +
        '<button class="btn btn-block btn-ghost" style="margin-top:8px" data-act="sheet-close">계속 풀기</button>');
    } else if (act === 'exam-submit-yes') {
      closeSheet(); submitExam(false);
    } else if (act === 'exam-again') {
      startExam(d.id);
    } else if (act === 'wrong-open') {
      closeSheet(); ui.screen = 'wrong'; render();
    } else if (act === 'wrong-close') {
      ui.screen = 'tab'; ui.tab = 'home'; render();
    } else if (act === 'wrong-del') {
      state.wrong.splice(Number(d.i), 1); render(true);
    } else if (act === 'wrong-clear') {
      openSheet('<h3>오답노트를 비울까요?</h3><p class="small">' + state.wrong.length + '개 기록이 지워집니다.</p>' +
        '<button class="btn btn-block btn-pink" style="margin-top:12px" data-act="wrong-clear-yes">비우기</button>' +
        '<button class="btn btn-block btn-ghost" style="margin-top:8px" data-act="sheet-close">취소</button>');
    } else if (act === 'wrong-clear-yes') {
      state.wrong = []; closeSheet(); ui.screen = 'tab'; ui.tab = 'home'; render(); toast('오답노트를 비웠어요');
    }
  }

  function openSheet(html) {
    var s = document.getElementById('sheet');
    s.innerHTML = '<div class="sheet-bg" data-act="sheet-close"></div><div class="sheet-box">' + html + '</div>';
    s.classList.add('on');
  }
  function closeSheet() {
    document.getElementById('sheet').classList.remove('on');
  }

  function bind() {
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-act]');
      if (!el) return;
      var act = el.dataset.act;
      if (act === 'sheet-close' && el.classList.contains('sheet-bg')) { closeSheet(); return; }
      e.preventDefault();
      onAction(act, el);
    });

    /* 빈칸 하나씩 열기 */
    document.getElementById('view').addEventListener('click', function (e) {
      var bk = e.target.closest('.bk');
      var list = document.getElementById('law-list');
      if (!bk || !list) return;
      if (!list.classList.contains('blanks-on')) return;
      e.stopPropagation();
      bk.classList.toggle('on');
    });

    /* 조문 검색 */
    var view = document.getElementById('view');
    view.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'law-q') {
        ui.q = e.target.value;
        var pos = e.target.selectionStart;
        render(true);
        var box = document.getElementById('law-q');
        if (box) { box.focus(); try { box.setSelectionRange(pos, pos); } catch (x) {} }
      }
    });
  }

  /* ---------------- 시작 ---------------- */
  function boot() {
    state = load();
    bind();
    var hash = (typeof location !== 'undefined' && location.hash ? location.hash : '').replace('#', '');
    if (hash && TABS.some(function (t) { return t.key === hash; })) ui.tab = hash;
    render();
    window.__yl = {
      state: state, ui: ui, LAW: LAW, CARDS: CARDS, QUIZ: QUIZ,
      render: render, startExam: startExam, submitExam: submitExam, startOX: startOX,
      blankify: blankify, findArticle: findArticle,
      act: function (name, data) { onAction(name, { dataset: data || {} }); },
      counts: function () {
        return {
          chapters: LAW.chapters.length,
          articles: allArticles().length,
          cards: CARDS.cards.length,
          ox: QUIZ.ox.length,
          exams: QUIZ.exams.reduce(function (n, e) { return n + e.questions.length; }, 0)
        };
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
