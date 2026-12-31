/* tools/verify.js — 아침 경제 브리핑 자체 점검
   tools/verify.py 가 dom-shim 위에서 이 파일을 실행합니다.
   결과는 __report 문자열로 돌려주고, 모두 통과하면 'RESULT OK' 가 들어갑니다. */
(function () {
  'use strict';

  var G = globalThis;
  var B = G.__brief;
  var D = G.BRIEFING_DATA;
  var OUT = [];
  var fails = 0;

  function ok(cond, msg) {
    OUT.push((cond ? 'PASS ' : 'FAIL ') + msg);
    if (!cond) fails++;
  }
  function html() { return G.__html('app'); }
  function count(hay, re) { return (String(hay).match(re) || []).length; }
  function isHttps(u) { return /^https:\/\/[^\s]+$/.test(String(u || '')); }
  function has(hay, needle) { return String(hay).indexOf(needle) !== -1; }
  function tab() { return B.state.tab; }

  /* ── 0. 기본 ─────────────────────────────────────── */
  ok(!!D, 'briefing_data.js 를 읽었습니다');
  ok(!!B, 'app.js 가 __brief 를 열어 두었습니다');
  ok(D && /^\d{4}-\d{2}-\d{2}$/.test(D.forDate), 'forDate 형식이 YYYY-MM-DD 입니다 (' + (D && D.forDate) + ')');
  ok(D && D.headline && D.headline.length > 10, '머리말(headline)이 있습니다');
  ok(D && (D.summary || []).length === 3, '요약이 3줄입니다');
  ok(D && D.disclaimer && D.disclaimer.length > 10, '투자 유의 문구가 있습니다');

  /* ── 0-2. 오늘의 글귀 (말한 이 포함) ──────────────── */
  var MQ = (D && D.morningQuote) || {};
  var QP = MQ.pool || [];
  ok(QP.length >= 12, '아침 글귀 풀이 12개 이상입니다 (' + QP.length + ')');
  ok(QP.every(function (q) { return q.quote && q.quote.length > 10 && q.who; }), '모든 글귀에 본문과 말한 이가 있습니다');
  ok(QP.some(function (q) { return String(q.who).indexOf('김진아') !== -1; }), '내 아침 다짐도 풀에 남아 있습니다');
  ok(QP.some(function (q) { return q.quote.indexOf('나대지 말자') !== -1; }), '개인 다짐 문장이 풀에 그대로 있습니다');
  var thinkers = ['쇼펜하우어', '니체', '정약용', '세네카', '아우렐리우스', '에픽테토스'];
  ok(thinkers.every(function (nm) { return QP.some(function (q) { return String(q.who).indexOf(nm) !== -1; }); }),
     '쇼펜하우어·니체·정약용·세네카·아우렐리우스·에픽테토스 글이 모두 있습니다');
  ok(QP.filter(function (q) { return String(q.who).indexOf('김진아') === -1; }).every(function (q) { return /『.+』/.test(String(q.work || '')); }),
     '위인 글귀에는 모두 작품 출처가 붙어 있습니다');
  var hq = html();
  ok(has(hq, 'class="mq-who"'), '화면에 말한 이(— 이름) 줄이 그려집니다');
  ok(has(hq, '— ') && (has(hq, '『') || has(hq, '김진아의 아침 다짐')), '화면에 말한 이와 출처가 함께 보입니다');

  /* ── 1. 핵심 지표 ────────────────────────────────── */
  var M = (D && D.metrics) || [];
  ok(M.length >= 11, '핵심 지표가 11개 이상입니다 (' + M.length + ')');
  var needMetric = ['kospi', 'kosdaq', 'usdkrw', 'bok', 'nasdaq', 'sp500', 'btc', 'gold'];
  var haveMetric = M.map(function (m) { return m.id; });
  ok(needMetric.every(function (k) { return haveMetric.indexOf(k) !== -1; }), '코스피·코스닥·환율·한은금리·나스닥·S&P500·비트코인·금이 모두 있습니다');
  ok(M.every(function (m) { return m.label && m.value && m.change && m.note; }), '모든 지표에 이름·값·등락·기준시각이 있습니다');
  ok(M.every(function (m) { return m.dir === 'up' || m.dir === 'down' || m.dir === 'flat'; }), '등락 방향 값이 up/down/flat 입니다');

  /* ── 2. 주요 이슈 ────────────────────────────────── */
  var I = (D && D.issues) || [];
  ok(I.length === 6, '주요 이슈가 6개입니다 (' + I.length + ')');
  ok(I.every(function (it) { return isHttps(it.primary && it.primary.url); }), '모든 이슈의 원문 링크가 https 입니다');
  ok(I.every(function (it) { return (it.sources || []).every(function (s) { return isHttps(s.url); }); }), '보조 출처 링크도 모두 https 입니다');
  ok(I.every(function (it) { return (it.points || []).length >= 3; }), '모든 이슈에 핵심 포인트가 3개 이상 있습니다');
  ok(I.every(function (it) { return it.why && it.why.length > 15; }), '모든 이슈에 "내 돈엔" 해설이 있습니다');
  var urls = [];
  I.forEach(function (it) {
    urls.push(it.primary.url);
    (it.sources || []).forEach(function (s) { urls.push(s.url); });
  });
  var uniq = {};
  urls.forEach(function (u) { uniq[u] = 1; });
  ok(Object.keys(uniq).length === urls.length, '같은 출처 링크가 중복되지 않습니다 (' + urls.length + '개)');

  var h0 = html();
  var h0plain = String(h0).replace(/&amp;/g, '&');
  ok(count(h0, /class="issue"/g) === 6, '화면에 이슈 카드가 6장 그려졌습니다');
  ok(count(h0, /기사 원문 보기/g) === 6, '"기사 원문 보기" 버튼이 6개입니다');
  ok(count(h0, /target="_blank"/g) >= 6 && count(h0, /rel="noopener noreferrer"/g) >= 6, '카드 링크가 새 창(target=_blank·noopener)으로 열립니다');
  ok(count(h0plain, new RegExp('href="' + I[0].primary.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"', 'g')) >= 1, '첫 이슈 카드에 실제 기사 URL 이 걸려 있습니다');
  ok(has(h0, 'class="panel on" id="panel-issues"'), '처음 열면 주요 이슈 탭이 보입니다');

  /* ── 3. 예상 흐름 ────────────────────────────────── */
  var O = (D && D.outlook) || {};
  ok((O.events || []).length >= 7, '예상 흐름 일정이 7개 이상입니다 (' + (O.events || []).length + ')');
  ok((O.forecasts || []).length >= 2, '증권가 전망이 2개 이상입니다');
  ok((O.risks || []).length >= 3, '체크할 위험이 3개 이상입니다');
  ok((O.events || []).every(function (e) { return e.when && e.title && e.detail && e.watch; }), '모든 일정에 날짜·제목·설명·볼 것이 있습니다');

  B.setTab('outlook');
  ok(tab() === 'outlook', '예상 흐름 탭으로 전환됩니다');
  var h1 = html();
  ok(has(h1, 'class="panel on" id="panel-outlook"'), '예상 흐름 패널이 활성화됩니다');
  ok(has(h1, 'data-panel="issues" hidden'), '주요 이슈 패널은 접힙니다');
  ok(count(h1, /class="tl-item"/g) === (O.events || []).length, '일정이 타임라인으로 모두 그려졌습니다');
  ok(has(h1, '증권가·기관 전망') && has(h1, '이번 주 체크할 위험'), '전망·위험 상자가 함께 그려졌습니다');

  /* ── 4. 자산별 전략 ──────────────────────────────── */
  var S = (D && D.strategies) || [];
  ok(S.length === 7, '자산별 전략이 7개입니다 (' + S.length + ')');
  var needAsset = ['예·적금', '연금·IRP', 'ETF', '주식', '금', '코인', '선물·환율'];
  ok(needAsset.every(function (k) { return S.some(function (s) { return s.name === k; }); }), '예·적금·연금·ETF·주식·금·코인·선물이 모두 있습니다');
  ok(S.every(function (s) { return (s.points || []).length >= 3; }), '모든 전략에 실행 포인트가 3개 이상 있습니다');
  ok(S.every(function (s) { return (s.sources || []).length >= 1 && (s.sources || []).every(function (x) { return isHttps(x.url); }); }), '모든 전략 카드에 관련 기사 링크가 있습니다');

  B.setTab('strategy');
  var h2 = html();
  ok(tab() === 'strategy' && has(h2, 'class="panel on" id="panel-strategy"'), '자산별 전략 탭으로 전환됩니다');
  ok(count(h2, /class="strategy"/g) === 7, '전략 카드가 7장 그려졌습니다');
  ok(count(h2, /class="src-row"/g) >= 7, '전략 카드마다 출처 줄이 있습니다');

  /* ── 5. 오늘 뭐 먹지? ────────────────────────────── */
  var ME = (D && D.meals) || {};
  var days = ME.days || [];
  ok(days.length === 7, '일주일 식단이 7일입니다 (' + days.length + ')');
  ok(days.map(function (d) { return d.dow; }).join('') === '월화수목금토일', '월요일부터 일요일까지 차례대로 있습니다');
  ok(days.every(function (d) { return /^\d{1,2}분$/.test(d.time); }), '조리시간이 "N분" 형식으로 적혀 있습니다');
  ok(days.every(function (d) { return parseInt(d.time, 10) <= 30; }), '모든 메뉴가 30분 이내입니다');
  ok(days.every(function (d) { return d.seasonal && d.fit && d.kid; }), '모든 날에 제철 포인트·아이 맞춤·소화 포인트가 있습니다');
  ok(days.every(function (d) { return (d.ingredients || []).length >= 1; }), '모든 날에 재료 묶음이 있습니다');
  var ingCounts = days.map(function (d) {
    return (d.ingredients || []).reduce(function (a, g) { return a + (g.items || []).length; }, 0);
  });
  ok(ingCounts.every(function (c) { return c >= 6; }), '모든 날 재료가 6가지 이상입니다 (' + ingCounts.join('/') + ')');
  ok(days.every(function (d) { return (d.steps || []).length >= 4 && (d.steps || []).length <= 5; }), '모든 날 만드는 법이 4~5단계입니다');
  ok(days.every(function (d) { return (d.steps || []).every(function (s) { return s.length >= 10; }); }), '모든 단계가 실제로 따라 할 수 있게 적혀 있습니다');
  ok((ME.seasonal || []).length >= 8, '제철 재료 안내가 8가지 이상입니다 (' + (ME.seasonal || []).length + ')');
  ok((ME.shopping || []).length >= 2, '이번 주 장보기 목록이 있습니다');

  B.setTab('meals');
  var h3 = html();
  ok(tab() === 'meals' && has(h3, 'class="panel on" id="panel-meals"'), '오늘 뭐 먹지 탭으로 전환됩니다');
  ok(count(h3, /id="tab-meals"/g) === 1 && has(h3, '🍽️'), '탭 이름이 오늘 뭐 먹지입니다');
  ok(count(h3, /class="meal[ "]/g) === 7, '요일별 식단 카드가 7장 그려졌습니다');
  ok(count(h3, /class="week-day/g) === 7, '요일 선택 버튼이 7개입니다');
  ok(has(h3, 'class="meal-today"'), '맨 위에 오늘의 추천 메뉴가 있습니다');
  ok(has(h3, '⏱️'), '조리시간이 아이콘과 함께 보입니다');
  ok(count(h3, /class="steps"/g) === 7, '7일 모두 만드는 법이 들어 있습니다');
  ok(count(h3, /data-meal-day="/g) >= 14, '요일을 눌러 펼칠 수 있는 버튼이 있습니다');
  var today = B.todayMeal();
  ok(!!today && today.id, '오늘 요일의 메뉴를 찾았습니다 (' + (today && today.label) + ')');
  ok(has(h3, 'id="meal-' + (today && today.id) + '"') && has(h3, 'class="meal open" id="meal-' + (today && today.id) + '"'), '오늘 메뉴가 펼쳐진 상태로 시작합니다');
  ok(has(h3, '오늘의 추천 메뉴 · ' + (today && today.label)), '추천 카드에 오늘 요일이 표시됩니다');

  B.setMealDay('mon', { scroll: false });
  var h4 = html();
  ok(has(h4, 'class="meal open" id="meal-mon"'), '월요일을 누르면 월요일 카드가 펼쳐집니다');
  ok(has(h4, 'id="meal-body-tue" hidden'), '다른 요일 카드는 접힙니다');
  ok(has(h4, 'id="meal-body-mon"') && !has(h4, 'id="meal-body-mon" hidden'), '월요일 재료·레시피가 보입니다');

  B.setMealDay('sun', { scroll: false });
  ok(has(html(), 'class="meal open" id="meal-sun"'), '일요일 카드도 펼쳐집니다');

  /* ── 6. 내 종목 분석 ────────────────────────────────── */
  ok(!(D && D.portfolio), '보유 종목은 브리핑 데이터(briefing_data.js) 밖에 따로 있습니다');
  ok(!!G.PORTFOLIO_DATA && (G.PORTFOLIO_DATA.holdings || []).length === 16, 'portfolio_data.js 를 따로 읽었습니다');
  var PF = (D && D.portfolio) || G.PORTFOLIO_DATA || {};
  var HS = PF.holdings || [];
  var PS = PF.summary || {};
  ok(!!PF && HS.length > 0, '포트폴리오 데이터가 있습니다');
  ok(HS.length === 16, '보유 카드가 16줄입니다 (' + HS.length + ')');
  var nm = {};
  HS.forEach(function (h) { nm[h.name] = 1; });
  ok(Object.keys(nm).length === 15, '종목 수는 15개입니다 (DB하이텍 CMA·ISA 합산, ' + Object.keys(nm).length + ')');
  ok(PS.invested === 26513355 && PS.value === 19834794 && PS.pnl === -6678561 && PS.returnPct === -25.19,
     '총매입·총평가·총손익·수익률이 잔고와 같습니다 (' + PS.value + ' / ' + PS.pnl + ')');
  ok(PS.invested === 19800525 + 6712830 && PS.value === 14595634 + 5239160 && PS.pnl === -5204891 + -1473670,
     '나무 12/31 잔고(매입 19,800,525 · 평가 14,595,634 · 손익 -5,204,891)와 삼성증권 잔고(6,712,830 · 5,239,160 · -1,473,670)가 그대로 더해졌습니다');
  ok(PS.count === 15 && PS.lineCount === 16, '머리말의 종목 15 · 보유 줄 16 이 요약과 맞습니다');
  ok(PS.netAssets === 20144528, '순자산 20,144,528원이 들어 있습니다(예수금 309,734원 포함)');
  var vSum = 0, pSum = 0;
  HS.forEach(function (h) { vSum += Number(h.value) || 0; pSum += Number(h.pnl) || 0; });
  ok(vSum === PS.value, '카드 평가금액 합이 총 평가금액과 같습니다 (' + vSum + ')');
  ok(pSum === PS.pnl, '카드 손익 합이 총 평가손익과 같습니다 (' + pSum + ')');
  ok(HS.every(function (h) { return h.id && h.name && h.ticker && h.flag && h.account && h.sector; }), '모든 카드에 이름·티커·국기·계좌·업종이 있습니다');
  ok(HS.every(function (h) { return typeof h.qty === 'number' && typeof h.avgPrice === 'number' && typeof h.price === 'number'
      && typeof h.value === 'number' && typeof h.pnl === 'number' && typeof h.returnPct === 'number'; }), '수량·단가·현재가·평가·손익·수익률이 모두 숫자입니다');
  ok(HS.every(function (h) { return ['cma-us', 'cma-kr', 'isa', 'samsung'].indexOf(h.account) !== -1; }), '계좌 구분이 cma-us/cma-kr/isa/samsung 중 하나입니다');
  ok(HS.every(function (h) { return ['us', 'kr', 'etf'].indexOf(h.asset) !== -1; }), '자산 구분이 us/kr/etf 중 하나입니다');
  ok(!HS.some(function (h) { return h.ticker === 'CME' || h.ticker === 'VRTX' || h.id === 'cme' || h.id === 'vrtx'; }), '매도한 CME 그룹·버텍스 파마슈티컬 카드는 빠졌습니다');
  ok(HS.some(function (h) { return h.id === 'naver' && h.qty === 25 && h.value === 3882500 && h.pnl === -1685000 && h.returnPct === -30.27; }), 'NAVER 25주 3,882,500원 -30.27% 카드가 있습니다');
  ok(HS.some(function (h) { return h.id === 'ita' && h.qty === 18 && h.value === 1789966 && h.returnPct === -11.39; }), 'ITA 18주 1,789,966원 -11.39% 카드가 있습니다');
  ok(HS.some(function (h) { return h.id === 'hanwha-aero' && h.qty === 2 && h.value === 1500000 && h.returnPct === -39.42; }), '한화에어로스페이스 2주 1,500,000원 -39.42% 카드가 있습니다');
  var DBH = HS.filter(function (h) { return h.name === 'DB하이텍'; });
  ok(DBH.length === 2 && DBH.some(function (h) { return h.qty === 14; }) && DBH.some(function (h) { return h.qty === 4; }), 'DB하이텍이 CMA 14주·ISA 4주로 나뉘어 있습니다');
  ok(DBH.reduce(function (a, h) { return a + h.qty; }, 0) === 18 && DBH.reduce(function (a, h) { return a + h.value; }, 0) === 1348200 && DBH.reduce(function (a, h) { return a + h.pnl; }, 0) === -1462600 && DBH.every(function (h) { return h.returnPct === -52.03 && h.price === 74900; }), 'DB하이텍 두 카드 합이 나무 화면의 합산(18주·1,348,200원·-1,462,600원·-52.03%)과 정확히 같습니다');
  ok(HS.some(function (h) { return h.id === 'smartsolutions' && h.value === 0; }), '거래정지 종목은 0원 카드로 들어 있습니다');
  var SAM = HS.filter(function (h) { return h.account === 'samsung'; });
  ok(SAM.length === 3, '삼성증권은 3종목입니다 (' + SAM.length + ')');
  ok(SAM.reduce(function (a, h) { return a + h.value; }, 0) === 5239160
     && SAM.reduce(function (a, h) { return a + h.pnl; }, 0) === -1473670, '삼성증권 3종목 합계가 계좌 평가·손익과 같습니다');
  ok(HS.some(function (h) { return h.id === 'kodex-ai-power' && h.ticker === '487230' && h.qty === 318 && h.returnPct === -13.72; }), 'KODEX 미국AI전력핵심인프라 318주 -13.72% 카드가 있습니다');
  ok(HS.some(function (h) { return h.id === 'koreanair' && h.ticker === '003490' && h.qty === 10 && h.returnPct === -6.09; }), '대한항공 10주 -6.09% 카드가 있습니다');
  ok(HS.some(function (h) { return h.id === 'kakao' && h.ticker === '035720' && h.qty === 6 && h.returnPct === -78.92; }), '카카오 6주 -78.92% 카드가 있습니다');

  var A = PF.allocation || [];
  ok(A.length === 3 && Math.abs(A.reduce(function (a, x) { return a + x.pct; }, 0) - 100) < 0.2,
     '자산 비중 3종의 합이 100%입니다 (' + A.map(function (x) { return x.pct; }).join('/') + ')');
  var vByAsset = { us: 0, kr: 0, etf: 0 };
  HS.forEach(function (h) { vByAsset[h.asset] += Number(h.value) || 0; });
  ok(A.every(function (x) { return Math.abs(x.value - vByAsset[x.id]) < 1 && Math.abs(x.pct - vByAsset[x.id] / PS.value * 100) < 0.1; }),
     '자산 비중이 카드 합계와 맞습니다');
  ok((PF.accounts || []).length === 4, '계좌별 비중 4개(CMA 해외·CMA 국내·ISA·삼성증권)가 있습니다');
  ok((PF.accounts || []).some(function (a) { return a.id === 'samsung' && a.value === 5239160; }), '삼성증권 계좌 5,239,160원이 계좌별 비중에 있습니다');
  ok(Math.abs((PF.accounts || []).reduce(function (a, x) { return a + x.value; }, 0) - PS.value) < 1, '계좌별 금액 합이 총 평가금액과 같습니다');
  ok((PF.accounts || []).every(function (a) { return Math.abs(a.pct - a.value / PS.value * 100) < 0.1; }), '계좌별 비중이 금액과 맞습니다');

  ok(HS.every(function (h) {
    var t = h.trendAnalysis || {};
    return t.trend && t.trend.length > 8 && t.news && t.news.length > 30 && t.strategy && t.strategy.length > 30;
  }), '모든 종목에 추세·뉴스·대응 전략이 있습니다');
  ok(HS.every(function (h) {
    var t = h.trendAnalysis || {};
    return (t.links || []).length >= 2 && t.links.every(function (l) { return isHttps(l.url) && l.label; });
  }), '모든 종목에 https 뉴스 링크가 2개 이상 있습니다 (' + HS.reduce(function (a, h) { return a + h.trendAnalysis.links.length; }, 0) + '개)');

  ok(B.tabs[1] === 'portfolio', '내 종목 분석 탭이 주요 이슈 바로 다음(2번째)입니다 (' + B.tabs.join(',') + ')');

  B.setTab('portfolio');
  var hp = html();
  ok(tab() === 'portfolio' && has(hp, 'class="panel on" id="panel-portfolio"'), '내 종목 분석 탭으로 전환됩니다');
  ok(has(hp, 'id="tab-portfolio"') && has(hp, '내 종목 분석'), '탭 이름이 내 종목 분석입니다');
  ok(count(hp, /class="pf-card"/g) === 16, '처음에는 종목 카드 16장이 모두 그려집니다');
  ok(count(hp, /class="pf-pill[ "]/g) === 7, '빠른 거르기 버튼이 7개입니다');
  ok(has(hp, '총 평가금액') && has(hp, '19,834,794원') && has(hp, '25.19%') && has(hp, '▼'), '요약에 총 평가금액과 수익률이 보입니다');
  ok(has(hp, '26,513,355원') && has(hp, '-6,678,561원') && has(hp, '20,144,528원'), '총매입·총손익·순자산이 보입니다');
  ok(count(hp, /class="pf-seg/g) === 3 && count(hp, /class="pf-dot/g) === 3, '자산 비중 막대와 범례가 그려집니다');
  ok(has(hp, 'CMA 해외') && has(hp, 'CMA 국내') && has(hp, 'ISA 절세') && has(hp, '삼성증권'), '계좌 배지·계좌별 비중이 보입니다');
  ok(count(hp, /class="pf-line trend"/g) === 16 && count(hp, /class="pf-line news"/g) === 16 && count(hp, /class="pf-line strat"/g) === 16,
     '카드마다 추세·뉴스·전략 상자가 있습니다');
  ok(has(hp, '📈') && has(hp, '추세 진단') && has(hp, '📰') && has(hp, '최근 뉴스·테마') && has(hp, '💡') && has(hp, '진아님 대응 전략'), '추세·뉴스·전략 제목이 화면에 보입니다');
  ok(count(hp, /class="pf-link"/g) === HS.reduce(function (a, h) { return a + h.trendAnalysis.links.length; }, 0), '뉴스 원문 링크가 모두 걸려 있습니다');
  ok(count(hp, /class="pf-ret up"/g) === 1 && count(hp, /class="pf-ret down"/g) === 14, '수익 1·손실 14 배지가 증시 관례대로 그려집니다(스마트솔루션즈는 0% 보합)');

  B.setPortfolioFilter('us');
  ok(count(html(), /class="pf-card"/g) === 2, '미국주식으로 거르면 2장입니다(마이크로소프트·엔비디아)');
  B.setPortfolioFilter('kr');
  var hk = html();
  ok(count(hk, /class="pf-card"/g) === 10, '국내주식으로 거르면 10장입니다');
  ok(has(hk, '삼성전자') && has(hk, 'NAVER') && has(hk, '대한항공') && has(hk, '카카오') && !has(hk, 'data-holding="cme"') && !has(hk, 'data-holding="vrtx"'), '국내주식 카드만 남습니다');
  B.setPortfolioFilter('etf');
  var he = html();
  ok(count(he, /class="pf-card"/g) === 4, 'ETF로 거르면 4장입니다');
  ok(has(he, 'KODEX 미국AI전력핵심인프라'), 'ETF 카드에 KODEX 미국AI전력핵심인프라가 들어 있습니다');
  ok(has(he, 'TIGER 미국S&amp;P500'), 'ETF 카드에 TIGER 미국S&P500 이 남아 있습니다');
  B.setPortfolioFilter('gain');
  ok(count(html(), /class="pf-card"/g) === 1, '수익 종목으로 거르면 1장입니다(마이크로소프트)');
  B.setPortfolioFilter('loss');
  ok(count(html(), /class="pf-card"/g) === 14, '손실 종목으로 거르면 14장입니다');
  B.setPortfolioFilter('acc');
  var ha = html();
  ok(count(ha, /class="pf-group"/g) === 4 && count(ha, /class="pf-card"/g) === 16, '계좌별로 보면 4묶음에 16장입니다');
  ok(has(ha, 'data-pf-group="isa"') && has(ha, 'data-pf-group="cma-us"') && has(ha, 'data-pf-group="samsung"'), '삼성증권·CMA 해외·ISA 묶음이 따로 있습니다');
  ok(has(ha, '삼성증권') && has(ha, '3종목'), '삼성증권 묶음에 3종목 표시가 있습니다');
  B.setPortfolioFilter('all');
  ok(count(html(), /class="pf-card"/g) === 16, '전체로 돌아오면 16장입니다');
  ok(B.state.pf === 'all', '거르기 상태가 all 로 돌아왔습니다');

  /* ── 7. 오류 없음 ────────────────────────────────── */
  ok((G.__errs || []).length === 0, '실행 중 자바스크립트 오류가 없습니다' + ((G.__errs || []).length ? ' → ' + G.__errs.join(' | ') : ''));

  var report = OUT.join('\n') + '\n\n' + (fails === 0 ? 'RESULT OK' : 'RESULT FAIL (' + fails + ')');
  G.__report = report;
})();
