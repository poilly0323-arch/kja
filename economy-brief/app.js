/* app.js — 아침 경제 브리핑 (김진아님)
   화면: 머리말 → 오늘의 핵심 지표 → 탭(주요 이슈 / 예상 흐름 / 자산별 전략)
   내용은 briefing_data.js 만 읽어서 그립니다. 매일 아침 예약 작업은 그 파일만 갱신합니다. */
(function () {
  'use strict';

  var G = (typeof window !== 'undefined') ? window : globalThis;
  var DATA = G.BRIEFING_DATA;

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

  var TABS = [
    { id: 'issues', icon: '📰', label: '주요 이슈' },
    { id: 'compare', icon: '📊', label: '코스피·나스닥' },
    { id: 'outlook', icon: '🔭', label: '예상 흐름' },
    { id: 'strategy', icon: '🧭', label: '자산별 전략' },
    { id: 'meals', icon: '🍽️', label: '오늘 뭐 먹지' }
  ];

  var state = { tab: 'issues', compareView: 'all', mealDay: null, quoteIdx: null, installed: false };
  var PLEDGE_KEY = 'kja_brief_pledge_v1';

  function loadPledge() {
    try {
      if (!G.localStorage) return '';
      var raw = G.localStorage.getItem(PLEDGE_KEY);
      if (!raw) return '';
      var obj = JSON.parse(raw);
      return (obj && obj.date === (DATA.forDate || '')) ? (obj.text || '') : (obj && obj.lastText || '');
    } catch (e) { return ''; }
  }
  function savePledge(text) {
    try {
      if (!G.localStorage) return;
      G.localStorage.setItem(PLEDGE_KEY, JSON.stringify({
        date: DATA.forDate || '',
        text: text,
        lastText: text
      }));
    } catch (e) {}
  }

  /* ---------- 작은 도구들 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function n(v) { return (v != null && v !== '') ? v : 0; }
  function pad2(v) { return (v < 10 ? '0' : '') + v; }
  function dateLabel(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return String(iso || '');
    return m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일';
  }
  function timeLabel(iso) {
    var m = /T(\d{2}):(\d{2})/.exec(String(iso || ''));
    return m ? (m[1] + ':' + m[2]) : '';
  }
  function ext(href, cls, inner, label) {
    return '<a class="' + cls + '" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"'
      + (label ? ' aria-label="' + esc(label) + '"' : '') + '>' + inner + '</a>';
  }
  function srcChips(list) {
    if (!list || !list.length) return '';
    return '<div class="src-row"><span class="src-label">출처</span>'
      + list.map(function (s) {
          return ext(s.url, 'src-chip', '<span class="src-name">' + esc(s.label) + '</span><span class="src-arrow" aria-hidden="true">↗</span>');
        }).join('')
      + '</div>';
  }
  function arrow(dir) {
    if (dir === 'up') return '▲';
    if (dir === 'down') return '▼';
    return '·';
  }

  /* ---------- 맨 위: 미라클 모닝 · 마음 단련 글귀 ---------- */
  function quotePool() {
    var mq = DATA.morningQuote || {};
    if (mq.pool && mq.pool.length) return mq.pool;
    return [{ quote: mq.quote || '', sub: mq.sub || '', who: mq.who || '' }];
  }
  /* 날짜마다 다른 글귀에서 시작합니다 (같은 날은 늘 같은 글귀) */
  function quoteSeed(len) {
    var m = String(DATA.forDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    var s = 0;
    if (m) s = (+m[1]) * 372 + (+m[2]) * 31 + (+m[3]);
    return len ? ((s % len) + len) % len : 0;
  }
  function renderMorningBanner() {
    var mq = DATA.morningQuote || {};
    var pool = quotePool();
    if (state.quoteIdx == null) state.quoteIdx = quoteSeed(pool.length);
    var cur = pool[((state.quoteIdx % pool.length) + pool.length) % pool.length] || pool[0];
    var pledge = loadPledge();
    return ''
      + '<section class="morning-banner" aria-label="오늘의 미라클 모닝 마음 단련">'
      +   '<div class="mq-top">'
      +     '<span class="mq-badge">' + esc(mq.badge || '🌅 오늘의 미라클 모닝 · 마음 단련') + '</span>'
      +     '<button type="button" class="mq-flip" data-mq-next="1">다른 글귀 ↻</button>'
      +   '</div>'
      +   '<blockquote class="mq-quote">' + esc(cur.quote) + '</blockquote>'
      +   (cur.who ? '<p class="mq-who">— ' + esc(cur.who) + (cur.work ? ' <span class="mq-work">· ' + esc(cur.work) + '</span>' : '') + '</p>' : '')
      +   (cur.sub ? '<p class="mq-sub">' + esc(cur.sub) + '</p>' : '')
      +   '<div class="mq-write">'
      +     '<label class="mq-label" for="pledgeInput">✍️ 오늘 내 마음 다짐 적기</label>'
      +     '<div class="mq-row">'
      +       '<input id="pledgeInput" class="mq-input" type="text" maxlength="120" value="' + esc(pledge) + '" placeholder="예: 서두르지 않고 친절하게, 오늘 운동하고 집밥 챙기기">'
      +       '<button type="button" class="mq-save" data-mq-save="1">저장</button>'
      +     '</div>'
      +   '</div>'
      + '</section>';
  }

  /* ---------- 머리말 ---------- */
  function renderHeader() {
    var d = DATA;
    return ''
      + '<header class="hero" id="top">'
      +   '<div class="hero-top">'
      +     '<div class="brand">'
      +       '<span class="brand-mark" aria-hidden="true">📈</span>'
      +       '<div class="brand-text">'
      +         '<p class="eyebrow">MORNING BRIEF</p>'
      +         '<h1>아침 경제 브리핑</h1>'
      +       '</div>'
      +     '</div>'
      +     '<button class="ghost-btn" type="button" data-action="refresh" aria-label="최신 브리핑 새로 불러오기">새로고침</button>'
      +   '</div>'
      +   '<div class="dateline">'
      +     '<span class="dot" aria-hidden="true"></span>'
      +     '<span>' + esc(dateLabel(d.forDate)) + ' ' + esc(d.forWeekday) + '요일</span>'
      +     '<span class="sep" aria-hidden="true">·</span>'
      +     '<span>' + esc(d.schedule) + ' 업데이트</span>'
      +   '</div>'
      +   '<h2 class="headline">' + esc(d.headline) + '</h2>'
      +   '<p class="one-line">' + esc(d.oneLine) + '</p>'
      +   '<ul class="summary">'
      +     (d.summary || []).map(function (s) {
          return '<li><span class="sum-dot" aria-hidden="true"></span><span>' + esc(s) + '</span></li>';
        }).join('')
      +   '</ul>'
      + '</header>';
  }

  /* ---------- 핵심 지표 칩 ---------- */
  function renderMetrics() {
    var list = DATA.metrics || [];
    return ''
      + '<section class="metrics" aria-label="오늘의 핵심 지표">'
      +   '<div class="metrics-head">'
      +     '<h2 class="section-title">오늘의 핵심 지표</h2>'
      +     '<span class="metrics-hint">좌우로 넘겨 보세요</span>'
      +   '</div>'
      +   '<div class="chip-rail" role="list">'
      +     list.map(function (m) {
          var dir = (m.dir === 'up' || m.dir === 'down') ? m.dir : 'flat';
          return '<div class="chip" role="listitem" data-metric="' + esc(m.id) + '">'
            + '<p class="chip-label">' + esc(m.label) + '</p>'
            + '<p class="chip-value">' + esc(m.value) + '</p>'
            + '<p class="chip-change ' + dir + '">' + arrow(dir) + ' ' + esc(m.change) + '</p>'
            + '<p class="chip-note">' + esc(m.note) + '</p>'
            + '</div>';
        }).join('')
      +   '</div>'
      + '</section>';
  }

  /* ---------- 탭 ---------- */
  function renderTabs() {
    return ''
      + '<nav class="tabs" role="tablist" aria-label="브리핑 항목">'
      +   TABS.map(function (t) {
          var on = t.id === state.tab;
          return '<button class="tab' + (on ? ' on' : '') + '" type="button" role="tab" id="tab-' + t.id + '"'
            + ' data-tab="' + t.id + '" aria-selected="' + (on ? 'true' : 'false') + '"'
            + ' aria-controls="panel-' + t.id + '" tabindex="' + (on ? '0' : '-1') + '">'
            + '<span class="tab-icon" aria-hidden="true">' + t.icon + '</span>'
            + '<span class="tab-label">' + t.label + '</span>'
            + '</button>';
        }).join('')
      + '</nav>';
  }

  /* ---------- 탭 1: 주요 이슈 ---------- */
  function renderIssue(it) {
    var primary = it.primary || { url: '', label: '기사 원문' };
    var points = (it.points || []).map(function (p) {
      return '<li>' + esc(p) + '</li>';
    }).join('');
    return ''
      + '<article class="issue" data-issue="' + esc(it.id) + '">'
      +   '<div class="issue-tape" aria-hidden="true"></div>'
      +   ext(primary.url, 'issue-hit',
          '<div class="issue-head">'
          +   '<span class="rank">' + esc(it.rank) + '</span>'
          +   '<span class="issue-tag">' + esc(it.tag) + '</span>'
          +   '<span class="issue-date">' + esc(it.date) + '</span>'
          + '</div>'
          + '<h3 class="issue-title">' + esc(it.title) + '</h3>'
          + '<p class="issue-line">' + esc(it.line) + '</p>'
          + '<p class="issue-summary">' + esc(it.summary) + '</p>'
          + (points ? '<ul class="issue-points">' + points + '</ul>' : '')
          + (it.why ? '<p class="issue-why"><span class="why-tag">내 돈엔</span>' + esc(it.why) + '</p>' : '')
          + '<span class="issue-cta">기사 원문 보기 <span class="cta-arrow" aria-hidden="true">↗</span></span>',
          primary.label || it.title)
      +   srcChips(it.sources)
      + '</article>';
  }

  function renderIssues() {
    var list = DATA.issues || [];
    return ''
      + '<section class="panel' + (state.tab === 'issues' ? ' on' : '') + '" id="panel-issues" role="tabpanel" aria-labelledby="tab-issues" data-panel="issues"'
      + (state.tab === 'issues' ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">' + esc(DATA.kicker) + '</h2>'
      +     '<p class="panel-sub">카드를 누르면 확인한 원문 기사가 새 창에서 열립니다.</p>'
      +   '</div>'
      +   '<div class="issue-list">' + list.map(renderIssue).join('') + '</div>'
      + '</section>';
  }

  /* ---------- 탭 1-B: 코스피 · 나스닥 분리 & 유사점 공부 ---------- */
  function renderMarketBox(m, cls) {
    if (!m) return '';
    return '<article class="cmp-card ' + cls + '">'
      + '<div class="cmp-head"><h3>' + esc(m.title) + '</h3>'
      + '<div class="cmp-num"><b>' + esc(m.value) + '</b><span class="cmp-chg ' + esc(m.dir || 'flat') + '">' + esc(m.change) + '</span></div></div>'
      + '<p class="cmp-stance">' + esc(m.stance) + '</p>'
      + '<ul class="cmp-points">' + (m.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'
      + srcChips(m.sources)
      + '</article>';
  }

  function renderCompare() {
    var c = DATA.marketCompare || {};
    var on = state.tab === 'compare';
    var v = state.compareView || 'all';
    var btns = [
      { id: 'all', label: '전체 비교' },
      { id: 'kospi', label: '🇰🇷 코스피만' },
      { id: 'nasdaq', label: '🇺🇸 나스닥만' },
      { id: 'sim', label: '🔗 유사점 공부' }
    ].map(function (b) {
      return '<button type="button" class="cmp-pill' + (v === b.id ? ' on' : '') + '" data-cmp="' + b.id + '">' + esc(b.label) + '</button>';
    }).join('');
    var showKospi = v === 'all' || v === 'kospi';
    var showNasdaq = v === 'all' || v === 'nasdaq';
    var showSim = v === 'all' || v === 'sim';
    var sims = (c.similarities || []).map(function (s) {
      return '<div class="sim-item">'
        + '<h4>' + esc(s.title) + '</h4>'
        + '<p>' + esc(s.desc) + '</p>'
        + '<p class="sim-study">💡 ' + esc(s.study) + '</p>'
        + '</div>';
    }).join('');
    return ''
      + '<section class="panel' + (on ? ' on' : '') + '" id="panel-compare" role="tabpanel" aria-labelledby="tab-compare" data-panel="compare"'
      +   (on ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">' + esc(c.headline || '코스피 · 나스닥 비교') + '</h2>'
      +     '<p class="panel-sub">' + esc(c.lead || '') + '</p>'
      +   '</div>'
      +   '<div class="cmp-pills" role="group" aria-label="시장 보기 선택">' + btns + '</div>'
      +   ((showKospi || showNasdaq) ? '<div class="cmp-grid">'
          + (showKospi ? renderMarketBox(c.kospi, 'kr') : '')
          + (showNasdaq ? renderMarketBox(c.nasdaq, 'us') : '')
          + '</div>' : '')
      +   (showSim ? '<div class="sim-box"><h3 class="mini-title">🔗 코스피 · 나스닥 유사점 & 연관성 공부</h3><div class="sim-list">' + sims + '</div></div>' : '')
      + '</section>';
  }

  /* ---------- 탭 2: 예상 흐름 ---------- */
  function renderEvent(ev) {
    var tagCls = ev.tag === '미국' ? 'us' : (ev.tag === '내 돈' ? 'money' : 'kr');
    return ''
      + '<li class="tl-item">'
      +   '<div class="tl-when"><b>' + esc(ev.when) + '</b><span>' + esc(ev.dow) + '</span></div>'
      +   '<div class="tl-body">'
      +     '<div class="tl-top"><span class="tl-tag ' + tagCls + '">' + esc(ev.tag) + '</span></div>'
      +     '<h3 class="tl-title">' + esc(ev.title) + '</h3>'
      +     '<p class="tl-detail">' + esc(ev.detail) + '</p>'
      +     (ev.watch ? '<p class="tl-watch"><span aria-hidden="true">👀</span> 볼 것: ' + esc(ev.watch) + '</p>' : '')
      +   '</div>'
      + '</li>';
  }

  function renderUsMarket() {
    var u = DATA.usMarket;
    if (!u) return '';
    var ms = (u.metrics || []).map(function (m) {
      return '<div class="us-m ' + esc(m.dir || 'flat') + '">'
        + '<span class="us-ml">' + esc(m.label) + '</span>'
        + '<b class="us-mv">' + esc(m.value) + '</b>'
        + '<span class="us-mn">' + esc(m.note) + '</span>'
        + '</div>';
    }).join('');
    var ps = (u.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('');
    return '<div class="us-box">'
      + '<div class="us-head"><h3 class="mini-title">' + esc(u.headline || '🇺🇸 미국 시장 · 나스닥 분석') + '</h3>'
      + '<p class="us-stance">' + esc(u.stance || '') + '</p></div>'
      + (ms ? '<div class="us-metrics">' + ms + '</div>' : '')
      + (ps ? '<ul class="us-points">' + ps + '</ul>' : '')
      + srcChips(u.sources)
      + '</div>';
  }

  function renderOutlook() {
    var o = DATA.outlook || {};
    var events = o.events || [];
    var forecasts = o.forecasts || [];
    var risks = o.risks || [];
    var on = state.tab === 'outlook';
    return ''
      + '<section class="panel' + (on ? ' on' : '') + '" id="panel-outlook" role="tabpanel" aria-labelledby="tab-outlook" data-panel="outlook"'
      +   (on ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">' + esc(o.headline || '예상 흐름') + '</h2>'
      +     '<p class="panel-sub">' + esc(o.lead || '') + '</p>'
      +   '</div>'
      +   renderUsMarket()
      +   '<ol class="timeline">' + events.map(renderEvent).join('') + '</ol>'
      +   (forecasts.length
          ? '<div class="forecast-box">'
            + '<h3 class="mini-title">증권가·기관 전망</h3>'
            + '<ul class="forecast-list">'
            + forecasts.map(function (f) {
                return '<li><p class="fc-who">' + esc(f.who) + '</p>'
                  + '<p class="fc-what">' + esc(f.what) + '</p>'
                  + '<p class="fc-detail">' + esc(f.detail) + '</p></li>';
              }).join('')
            + '</ul></div>'
          : '')
      +   (risks.length
          ? '<div class="risk-box">'
            + '<h3 class="mini-title">이번 주 체크할 위험</h3>'
            + '<ul class="risk-list">' + risks.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('') + '</ul>'
            + '</div>'
          : '')
      +   srcChips(o.sources)
      + '</section>';
  }

  /* ---------- 탭 3: 자산별 전략 ---------- */
  function renderStrategyCard(s) {
    return ''
      + '<article class="strategy" data-strategy="' + esc(s.id) + '">'
      +   '<div class="st-head">'
      +     '<span class="st-emoji" aria-hidden="true">' + esc(s.emoji) + '</span>'
      +     '<div><h3 class="st-name">' + esc(s.name) + '</h3>'
      +     '<p class="st-stance">' + esc(s.stance) + '</p></div>'
      +   '</div>'
      +   '<ul class="st-points">' + (s.points || []).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>'
      +   (s.caution ? '<p class="st-caution"><span class="caution-tag">주의</span>' + esc(s.caution) + '</p>' : '')
      +   srcChips(s.sources)
      + '</article>';
  }

  function renderStrategies() {
    var list = DATA.strategies || [];
    var on = state.tab === 'strategy';
    return ''
      + '<section class="panel' + (on ? ' on' : '') + '" id="panel-strategy" role="tabpanel" aria-labelledby="tab-strategy" data-panel="strategy"'
      +   (on ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">자산별 전략</h2>'
      +     '<p class="panel-sub">지금 금리·증시 상황에서 자산마다 볼 점을 정리했습니다. 관련 기사도 함께 있습니다.</p>'
      +   '</div>'
      +   '<div class="strategy-grid">' + list.map(renderStrategyCard).join('') + '</div>'
      + '</section>';
  }

  /* ---------- 탭 4: 오늘 뭐 먹지? ---------- */
  function todayDowIndex() {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(DATA.forDate || ''));
    if (!m) return -1;
    var d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    return (d.getUTCDay() + 6) % 7;   /* 0 = 월요일 */
  }

  function mealDays() { return (DATA.meals && DATA.meals.days) || []; }

  function todayMeal() {
    var days = mealDays();
    if (!days.length) return null;
    var i = todayDowIndex();
    if (i < 0 || i >= days.length) i = 0;
    return days[i];
  }

  function mealBody(d) {
    var ings = (d.ingredients || []).map(function (g) {
      return '<div class="ing-group"><h4>' + esc(g.group) + '</h4><ul>'
        + (g.items || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('')
        + '</ul></div>';
    }).join('');
    return ''
      + '<div class="meal-body" id="meal-body-' + esc(d.id) + '"'
      +   (state.mealDay === d.id ? '' : ' hidden') + '>'
      +   '<p class="meal-fit">' + esc(d.fit) + '</p>'
      +   (d.kid ? '<p class="meal-kid"><span class="kid-tag">아이</span>' + esc(d.kid) + '</p>' : '')
      +   '<h4 class="meal-sub">재료 <span>2~3인분 · 아이+어른</span></h4>'
      +   '<div class="ing-grid">' + ings + '</div>'
      +   '<h4 class="meal-sub">만드는 법 <span>' + esc(d.time) + '</span></h4>'
      +   '<ol class="steps">' + (d.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>'
      +   (d.tip ? '<p class="meal-tip"><span aria-hidden="true">💡</span>' + esc(d.tip) + '</p>' : '')
      + '</div>';
  }

  function renderMealDay(d) {
    var open = state.mealDay === d.id;
    return ''
      + '<article class="meal' + (open ? ' open' : '') + '" id="meal-' + esc(d.id) + '" data-meal="' + esc(d.id) + '">'
      +   '<button class="meal-head" type="button" data-meal-day="' + esc(d.id) + '"'
      +     ' aria-expanded="' + (open ? 'true' : 'false') + '" aria-controls="meal-body-' + esc(d.id) + '">'
      +     '<span class="meal-dow">' + esc(d.dow) + '</span>'
      +     '<span class="meal-sum">'
      +       '<span class="meal-name">' + esc(d.short || d.menu) + '</span>'
      +       '<span class="meal-meta"><b>⏱️ ' + esc(d.time) + '</b><span class="meta-sep">·</span>' + esc(d.seasonal) + '</span>'
      +     '</span>'
      +     '<span class="meal-caret" aria-hidden="true">' + (open ? '−' : '+') + '</span>'
      +   '</button>'
      +   mealBody(d)
      + '</article>';
  }

  function renderMeals() {
    var M = DATA.meals || {};
    var days = M.days || [];
    var today = todayMeal();
    var on = state.tab === 'meals';
    var strip = days.map(function (d) {
      var sel = state.mealDay === d.id;
      return '<button class="week-day' + (sel ? ' sel' : '') + (today && today.id === d.id ? ' today' : '') + '"'
        + ' type="button" data-meal-day="' + esc(d.id) + '" aria-label="' + esc(d.label + ' ' + d.menu) + '">'
        + '<span class="wd-dow">' + esc(d.dow) + '</span>'
        + '<span class="wd-time">' + esc(d.time) + '</span>'
        + (today && today.id === d.id ? '<span class="wd-today">오늘</span>' : '')
        + '</button>';
    }).join('');
    return ''
      + '<section class="panel' + (on ? ' on' : '') + '" id="panel-meals" role="tabpanel" aria-labelledby="tab-meals" data-panel="meals"'
      +   (on ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">' + esc(M.headline || '오늘 뭐 먹지?') + '</h2>'
      +     '<p class="panel-sub">' + esc(M.lead || '') + '</p>'
      +   '</div>'
      +   (today
          ? '<div class="meal-today">'
            + '<span class="mt-deco" aria-hidden="true">🍲</span>'
            + '<p class="mt-kicker">오늘의 추천 메뉴 · ' + esc(today.label) + '</p>'
            + '<h3 class="mt-menu">' + esc(today.menu) + '</h3>'
            + '<div class="mt-chips">'
            +   '<span class="mt-chip time">⏱️ ' + esc(today.time) + '</span>'
            +   '<span class="mt-chip">🌱 ' + esc(today.seasonal) + '</span>'
            +   '<span class="mt-chip">👨‍👩‍👦 아이·어른 같이</span>'
            + '</div>'
            + '<p class="mt-fit">' + esc(today.fit) + '</p>'
            + '<button class="mt-btn" type="button" data-meal-open="' + esc(today.id) + '">재료와 레시피 보기</button>'
            + '</div>'
          : '')
      +   '<ul class="meal-guides">' + (M.guides || []).map(function (g) { return '<li>' + esc(g) + '</li>'; }).join('') + '</ul>'
      +   '<div class="week-strip" role="group" aria-label="요일별 식단 고르기">' + strip + '</div>'
      +   '<div class="meal-days">' + days.map(renderMealDay).join('') + '</div>'
      +   ((M.seasonal || []).length
          ? '<div class="season-box">'
            + '<h3 class="mini-title">' + esc(M.season || '제철 재료') + ' — 이걸 사 두세요</h3>'
            + '<ul class="season-list">'
            + (M.seasonal || []).map(function (s) {
                return '<li><b>' + esc(s.name) + '</b><span>' + esc(s.note) + '</span></li>';
              }).join('')
            + '</ul></div>'
          : '')
      +   ((M.shopping || []).length
          ? '<div class="shop-box">'
            + '<h3 class="mini-title">이번 주 장보기</h3>'
            + (M.shopping || []).map(function (g) {
                return '<p class="shop-row"><span class="shop-group">' + esc(g.group) + '</span>' + esc(g.items) + '</p>';
              }).join('')
            + '</div>'
          : '')
      +   (M.allergy ? '<p class="meal-allergy">⚠️ ' + esc(M.allergy) + '</p>' : '')
      + '</section>';
  }

  /* ---------- 바닥 ---------- */
  function renderFooter() {
    return ''
      + '<footer class="foot">'
      +   '<p class="foot-time">기준 시각 ' + esc(timeLabel(DATA.publishedAt)) + ' · ' + esc(dateLabel(DATA.forDate)) + '</p>'
      +   '<p class="foot-note">' + esc(DATA.dataNote || '') + '</p>'
      +   '<p class="foot-disclaimer">' + esc(DATA.disclaimer || '') + '</p>'
      +   '<p class="foot-mark">매일 아침 9:40 · 김진아님의 경제 브리핑</p>'
      + '</footer>';
  }

  /* ---------- 그리기 ---------- */
  function render() {
    var app = G.document.getElementById('app');
    if (!app) return;
    app.innerHTML = ''
      + renderMorningBanner()
      + renderHeader()
      + renderMetrics()
      + renderTabs()
      + '<main class="panels">'
      +   renderIssues()
      +   renderCompare()
      +   renderOutlook()
      +   renderStrategies()
      +   renderMeals()
      + '</main>'
      + renderFooter();
  }

  function setMealDay(id, opts) {
    var days = mealDays();
    var found = days.some(function (d) { return d.id === id; });
    if (!found) return;
    var same = state.mealDay === id;
    state.mealDay = (same && opts && opts.toggle) ? null : id;
    render();
    if (opts && opts.scroll !== false) {
      var card = G.document.getElementById('meal-' + id);
      if (card && typeof card.scrollIntoView === 'function') {
        try { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { try { card.scrollIntoView(); } catch (e2) {} }
      }
    }
  }

  function setTab(id, opts) {
    var ok = TABS.some(function (t) { return t.id === id; });
    if (!ok) return;
    state.tab = id;
    render();
    if (opts && opts.hash && G.history && G.history.replaceState) {
      try { G.history.replaceState(null, '', '#' + id); } catch (e) {}
    }
    if (opts && opts.scroll !== false && typeof G.scrollTo === 'function') {
      var app = G.document.getElementById('app');
      var tabBar = G.document.querySelector ? G.document.querySelector('.tabs') : null;
      var y = 0;
      if (tabBar && typeof tabBar.getBoundingClientRect === 'function') {
        try { y = Math.max(0, tabBar.getBoundingClientRect().top + (G.pageYOffset || 0) - 12); } catch (e) {}
      }
      try { G.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { try { G.scrollTo(0, y); } catch (e2) {} }
    }
  }

  /* ---------- 동작 ---------- */
  function onAppClick(e) {
    var t = e && e.target;
    if (!t || typeof t.closest !== 'function') return;
    var mqNext = t.closest('[data-mq-next]');
    if (mqNext) {
      e.preventDefault();
      var pool = quotePool();
      if (pool.length) state.quoteIdx = (((state.quoteIdx == null ? -1 : state.quoteIdx) + 1) % pool.length);
      render();
      return;
    }
    var mqSave = t.closest('[data-mq-save]');
    if (mqSave) {
      e.preventDefault();
      var inp = G.document && G.document.getElementById('pledgeInput');
      var val = inp ? String(inp.value || '').trim() : '';
      savePledge(val);
      toast(val ? '오늘의 마음 다짐을 저장했어요 ✨' : '다짐 칸을 비웠어요');
      return;
    }
    var tabBtn = t.closest('[data-tab]');
    if (tabBtn) {
      e.preventDefault();
      setTab(tabBtn.getAttribute('data-tab'), { hash: true });
      return;
    }
    var cmpBtn = t.closest('[data-cmp]');
    if (cmpBtn) {
      e.preventDefault();
      state.compareView = cmpBtn.getAttribute('data-cmp') || 'all';
      render();
      return;
    }
    var mealBtn = t.closest('[data-meal-day]');
    if (mealBtn) {
      e.preventDefault();
      setMealDay(mealBtn.getAttribute('data-meal-day'), { toggle: true });
      return;
    }
    var mealOpen = t.closest('[data-meal-open]');
    if (mealOpen) {
      e.preventDefault();
      setMealDay(mealOpen.getAttribute('data-meal-open'), { toggle: false });
      return;
    }
    var act = t.closest('[data-action]');
    if (act) {
      var a = act.getAttribute('data-action');
      if (a === 'refresh') {
        e.preventDefault();
        toast('최신 브리핑을 다시 불러오는 중…');
        try { G.location.reload(); } catch (err) {}
      }
    }
  }

  /* 탭 키보드 이동 (←/→) */
  function onKeydown(e) {
    if (!e || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    var t = e.target;
    if (!t || typeof t.closest !== 'function' || !t.closest('[data-tab]')) return;
    var i = TABS.map(function (x) { return x.id; }).indexOf(state.tab);
    if (i < 0) i = 0;
    var next = (e.key === 'ArrowRight') ? (i + 1) % TABS.length : (i + TABS.length - 1) % TABS.length;
    setTab(TABS[next].id, { hash: true, scroll: false });
    var btn = G.document.getElementById('tab-' + TABS[next].id);
    if (btn && typeof btn.focus === 'function') btn.focus();
  }

  function toast(msg) {
    var el = G.document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.className = 'toast show';
    if (typeof G.setTimeout === 'function') {
      G.setTimeout(function () { el.className = 'toast'; }, 1800);
    }
  }

  /* ---------- 처음 열 때 ---------- */
  function initialTab() {
    var h = '';
    try { h = String(G.location && G.location.hash || '').replace('#', ''); } catch (e) {}
    return TABS.some(function (t) { return t.id === h; }) ? h : 'issues';
  }

  function boot() {
    if (!DATA) {
      G.__errs.push('data: BRIEFING_DATA missing');
      var app = G.document.getElementById('app');
      if (app) app.innerHTML = '<div class="fatal">브리핑 데이터를 불러오지 못했습니다. 새로고침해 주세요.</div>';
      return;
    }
    if (!DATA.issues || !DATA.issues.length) G.__errs.push('data: issues empty');
    state.tab = initialTab();
    var firstMeal = todayMeal();
    state.mealDay = firstMeal ? firstMeal.id : null;
    render();

    var app = G.document.getElementById('app');
    if (app && typeof app.addEventListener === 'function') app.addEventListener('click', onAppClick);
    if (typeof G.document.addEventListener === 'function') G.document.addEventListener('keydown', onKeydown);

    /* 서비스 워커 (오프라인에서도 열리도록) */
    if (G.navigator && 'serviceWorker' in G.navigator) {
      G.addEventListener('load', function () {
        G.navigator.serviceWorker.register('sw.js').catch(function (err) {
          G.__errs.push('sw: ' + (err && err.message));
        });
      });
    }
  }

  /* 검증 스크립트가 쓸 수 있게 열어 둡니다 */
  G.__brief = {
    setTab: setTab,
    setMealDay: setMealDay,
    todayMeal: todayMeal,
    render: render,
    state: state,
    data: DATA,
    tabs: TABS.map(function (t) { return t.id; })
  };

  if (G.document && G.document.readyState === 'loading' && typeof G.document.addEventListener === 'function') {
    G.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
