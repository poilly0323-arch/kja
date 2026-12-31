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
    { id: 'portfolio', icon: '💼', label: '내 종목 분석' },
    { id: 'compare', icon: '📊', label: '코스피·나스닥' },
    { id: 'outlook', icon: '🔭', label: '예상 흐름' },
    { id: 'strategy', icon: '🧭', label: '자산별 전략' },
    { id: 'meals', icon: '🍽️', label: '오늘 뭐 먹지' }
  ];

  var state = { tab: 'issues', compareView: 'all', mealDay: null, quoteIdx: null, installed: false, pf: 'all' };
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

  /* ---------- 탭 1-B: 내 종목 분석 ---------- */
  var PF_ACC = { 'cma-us': 'CMA 해외', 'cma-kr': 'CMA 국내', 'isa': 'ISA 절세', 'samsung': '삼성증권' };
  var PF_ACC_ORDER = ['cma-us', 'cma-kr', 'isa', 'samsung'];
  var PF_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'us', label: '🇺🇸 미국주식' },
    { id: 'kr', label: '🇰🇷 국내주식' },
    { id: 'etf', label: 'ETF' },
    { id: 'gain', label: '수익 종목' },
    { id: 'loss', label: '손실 종목' },
    { id: 'acc', label: '계좌별' }
  ];

  function comma(v) {
    var neg = Number(v) < 0;
    var s = String(Math.round(Math.abs(Number(v) || 0)));
    s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (neg ? '-' : '') + s;
  }
  function won(v) { return comma(v) + '원'; }
  function wonSign(v) {
    var n = Number(v) || 0;
    return (n > 0 ? '+' : (n < 0 ? '-' : '')) + comma(Math.abs(n)) + '원';
  }
  function pfPct(v) {
    var n = Number(v) || 0;
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function pfDir(v) { return Number(v) > 0 ? 'up' : (Number(v) < 0 ? 'down' : 'flat'); }
  function manwon(v) {
    var n = Number(v) || 0;
    if (Math.abs(n) < 10000) return comma(Math.round(n)) + '원';
    return comma(Math.round(n / 10000)) + '만 원';
  }
  function pctLabel(p, v) {
    var n = Number(p) || 0;
    if ((Number(v) || 0) > 0 && n < 0.05) return '<0.1';
    return n.toFixed(1);
  }
  function qtyText(q) {
    var n = Number(q) || 0;
    if (Math.abs(n - Math.round(n)) < 1e-9) return comma(n) + '주';
    return String(n) + '주';
  }

  /* 보유 종목은 portfolio_data.js(window.PORTFOLIO_DATA)에 따로 있습니다.
     브리핑 데이터에 portfolio 가 들어 있으면 그것을 먼저 씁니다. */
  function pfData() {
    return (DATA && DATA.portfolio) || G.PORTFOLIO_DATA || {};
  }
  function pfHoldings() {
    return pfData().holdings || [];
  }
  function pfMatch(h, f) {
    if (f === 'us') return h.asset === 'us';
    if (f === 'kr') return h.asset === 'kr';
    if (f === 'etf') return h.asset === 'etf';
    if (f === 'gain') return Number(h.pnl) > 0;
    if (f === 'loss') return Number(h.pnl) < 0;
    return true;
  }
  function pfCount(f) {
    var list = pfHoldings();
    if (f === 'all' || f === 'acc' || f === 'gain' || f === 'loss') {
      if (f === 'gain' || f === 'loss') {
        return list.filter(function (h) { return pfMatch(h, f); }).length;
      }
      return list.length;
    }
    return list.filter(function (h) { return pfMatch(h, f); }).length;
  }
  function pfSort(list) {
    return list.slice().sort(function (a, b) { return (Number(b.value) || 0) - (Number(a.value) || 0); });
  }

  function renderPfCard(h) {
    var t = h.trendAnalysis || {};
    var dir = pfDir(h.pnl);
    var links = (t.links || []).map(function (l) {
      return '<a class="pf-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">'
        + '<span class="pf-link-label">' + esc(l.label) + '</span><span class="pf-link-arrow" aria-hidden="true">↗</span></a>';
    }).join('');
    return ''
      + '<article class="pf-card" data-holding="' + esc(h.id) + '">'
      +   '<div class="pf-top">'
      +     '<span class="pf-flag" aria-hidden="true">' + esc(h.flag) + '</span>'
      +     '<div class="pf-title">'
      +       '<h3>' + esc(h.name) + ' <span class="pf-ticker">' + esc(h.ticker) + '</span></h3>'
      +       '<p class="pf-meta"><span class="pf-acc ' + esc(h.account) + '">' + esc(PF_ACC[h.account] || h.account) + '</span>'
      +         '<span class="pf-sector">' + esc(h.sector) + '</span></p>'
      +     '</div>'
      +     '<span class="pf-ret ' + dir + '">' + esc(pfPct(h.returnPct)) + '</span>'
      +   '</div>'
      +   '<div class="pf-nums">'
      +     '<div class="pf-num"><span>보유 수량</span><b>' + esc(qtyText(h.qty)) + '</b></div>'
      +     '<div class="pf-num"><span>매입단가</span><b>' + esc(won(h.avgPrice)) + '</b></div>'
      +     '<div class="pf-num"><span>현재가</span><b>' + esc(won(h.price)) + '</b></div>'
      +     '<div class="pf-num"><span>평가금액</span><b>' + esc(won(h.value)) + '</b></div>'
      +   '</div>'
      +   '<p class="pf-pnl ' + dir + '">평가손익 <b>' + esc(wonSign(h.pnl)) + '</b></p>'
      +   '<div class="pf-trend">'
      +     '<p class="pf-line trend"><span class="pf-ico" aria-hidden="true">📈</span><b>추세 진단</b><span>' + esc(t.trend) + '</span></p>'
      +     '<p class="pf-line news"><span class="pf-ico" aria-hidden="true">📰</span><b>최근 뉴스·테마</b><span>' + esc(t.news) + '</span></p>'
      +     '<p class="pf-line strat"><span class="pf-ico" aria-hidden="true">💡</span><b>진아님 대응 전략</b><span>' + esc(t.strategy) + '</span></p>'
      +   '</div>'
      +   (links ? '<div class="pf-links"><span class="pf-links-label">🔗 관련 뉴스</span>' + links + '</div>' : '')
      + '</article>';
  }

  function renderPfSummary(P) {
    var S = P.summary || {};
    var alloc = P.allocation || [];
    var accs = P.accounts || [];
    var sdir = pfDir(S.pnl);
    var bar = alloc.map(function (a) {
      return '<span class="pf-seg ' + esc(a.id) + '" style="width:' + esc(a.pct) + '%" title="' + esc(a.label + ' ' + a.pct + '%') + '"></span>';
    }).join('');
    var legend = alloc.map(function (a) {
      return '<li><i class="pf-dot ' + esc(a.id) + '" aria-hidden="true"></i>'
        + '<span class="pf-lg-label">' + esc(a.label) + '</span>'
        + '<b>' + esc(pctLabel(a.pct, a.value)) + '%</b><em>' + esc(manwon(a.value)) + '</em></li>';
    }).join('');
    var accList = accs.map(function (a) {
      return '<li><span>' + esc(a.label) + '</span><b>' + esc(pctLabel(a.pct, a.value)) + '%</b><em>' + esc(manwon(a.value)) + '</em></li>';
    }).join('');
    return ''
      + '<section class="pf-sum" aria-label="포트폴리오 요약">'
      +   '<div class="pf-sum-top">'
      +     '<div class="pf-sum-main">'
      +       '<p class="pf-sum-label">총 평가금액</p>'
      +       '<p class="pf-sum-value">' + esc(won(S.value)) + '</p>'
      +       '<p class="pf-sum-asof">' + esc(P.asOf || '') + '</p>'
      +     '</div>'
      +     '<span class="pf-sum-badge ' + sdir + '">' + (sdir === 'up' ? '▲' : (sdir === 'down' ? '▼' : '·')) + ' ' + esc(Math.abs(Number(S.returnPct) || 0).toFixed(2) + '%') + '</span>'
      +   '</div>'
      +   '<div class="pf-sum-rows">'
      +     '<div class="pf-sum-row"><span>총 매입금액</span><b>' + esc(won(S.invested)) + '</b></div>'
      +     '<div class="pf-sum-row"><span>총 평가손익</span><b class="' + sdir + '">' + esc(wonSign(S.pnl)) + '</b></div>'
      +     '<div class="pf-sum-row"><span>순자산 <i>예수금 ' + esc(won(S.cash)) + ' 포함</i></span><b>' + esc(won(S.netAssets)) + '</b></div>'
      +   '</div>'
      +   '<div class="pf-alloc">'
      +     '<p class="pf-alloc-title">자산 비중 <span>평가금액 기준</span></p>'
      +     '<div class="pf-bar" role="img" aria-label="' + esc(alloc.map(function (a) { return a.label + ' ' + a.pct + '%'; }).join(', ')) + '">' + bar + '</div>'
      +     '<ul class="pf-legend">' + legend + '</ul>'
      +   '</div>'
      +   '<div class="pf-acc-box">'
      +     '<p class="pf-alloc-title">계좌별 <span>CMA 해외 · CMA 국내 · ISA · 삼성증권</span></p>'
      +     '<ul class="pf-acc-list">' + accList + '</ul>'
      +   '</div>'
      + '</section>';
  }

  function renderPortfolio() {
    var P = pfData();
    var on = state.tab === 'portfolio';
    var f = state.pf || 'all';
    var list = pfHoldings();
    var pills = PF_FILTERS.map(function (x) {
      return '<button type="button" class="pf-pill' + (f === x.id ? ' on' : '') + '" data-pf="' + esc(x.id) + '"'
        + ' aria-pressed="' + (f === x.id ? 'true' : 'false') + '">' + esc(x.label)
        + ' <span class="pf-pill-n">' + pfCount(x.id) + '</span></button>';
    }).join('');

    var body = '';
    if (f === 'acc') {
      body = PF_ACC_ORDER.map(function (acc) {
        var group = pfSort(list.filter(function (h) { return h.account === acc; }));
        if (!group.length) return '';
        var sum = group.reduce(function (a, h) { return a + (Number(h.value) || 0); }, 0);
        return '<div class="pf-group" data-pf-group="' + esc(acc) + '">'
          + '<p class="pf-group-head"><span>' + esc(PF_ACC[acc]) + '</span>'
          + '<b>' + esc(manwon(sum)) + '</b><em>' + group.length + '종목</em></p>'
          + '<div class="pf-cards">' + group.map(renderPfCard).join('') + '</div>'
          + '</div>';
      }).join('');
    } else {
      var shown = pfSort(list.filter(function (h) { return pfMatch(h, f); }));
      body = shown.length
        ? '<div class="pf-cards">' + shown.map(renderPfCard).join('') + '</div>'
        : '<p class="pf-empty">이 조건에 맞는 종목이 없습니다.</p>';
    }

    return ''
      + '<section class="panel' + (on ? ' on' : '') + '" id="panel-portfolio" role="tabpanel" aria-labelledby="tab-portfolio" data-panel="portfolio"'
      +   (on ? '' : ' hidden') + '>'
      +   '<div class="panel-head">'
      +     '<h2 class="section-title">' + esc(P.headline || '내 종목 분석') + '</h2>'
      +     '<p class="panel-sub">' + esc(P.lead || '') + '</p>'
      +   '</div>'
      +   renderPfSummary(P)
      +   '<div class="pf-pills" role="group" aria-label="종목 걸러 보기">' + pills + '</div>'
      +   '<p class="pf-note">종목 15개 · 계좌별 보유 줄 16개입니다. 12/31 NH투자증권(나무) 화면에서 CME 그룹·버텍스 파마슈티컬은 매도되어 빠졌고, DB하이텍은 CMA 14주와 ISA 4주로 두 계좌에 나뉘어 카드가 2장입니다(나무 화면의 합산 18주·평가 1,348,200원·손익 -1,462,600원을 14:4로 나눠 담아 합계가 정확히 맞습니다). 금액은 모두 원화 환산 값이고, 예수금 309,734원은 12/2 NH 화면 기준을 그대로 둔 것입니다(12/31 스크린샷에는 없음). 삼성증권 3종목은 12/2 종가 기록 그대로이고, 삼성증권 예수금은 순자산에 넣지 않았습니다.</p>'
      +   body
      +   '<p class="pf-caution">⚠️ 잔고는 2026-12-31 16:00:08 NH투자증권(나무) 잔고 스크린샷과 12/2 삼성증권(mPOP) 기록을 그대로 옮긴 참고용입니다. 추세·전략은 공개 기사와 공시를 정리한 의견이며 투자 권유가 아닙니다. 매매 판단과 결과는 진아님 몫입니다.</p>'
      + '</section>';
  }

  function setPortfolioFilter(id) {
    if (!PF_FILTERS.some(function (x) { return x.id === id; })) return;
    state.pf = id;
    render();
  }

  /* ---------- 탭 2-B: 코스피 · 나스닥 분리 & 유사점 공부 ---------- */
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
      +   renderPortfolio()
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
    var pfBtn = t.closest('[data-pf]');
    if (pfBtn) {
      e.preventDefault();
      setPortfolioFilter(pfBtn.getAttribute('data-pf'));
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
    setPortfolioFilter: setPortfolioFilter,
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
