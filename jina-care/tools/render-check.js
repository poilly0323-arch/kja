/* tools/render-check.js — dom-shim 위에서 app.js를 실제로 돌려 보는 점검
   (verify.py가 quickjs로 실행하고, PASS/FAIL 줄을 읽습니다) */
(function () {
  'use strict';

  var out = [], fails = 0;
  function ok(cond, msg, detail) {
    out.push((cond ? 'PASS ' : 'FAIL ') + msg + (cond ? '' : ('  → ' + String(detail))));
    if (!cond) fails++;
  }
  var shim = window.__shim, app = window.__app;
  if (!app) { out.push('FAIL app.js가 시작되지 않았습니다'); return 'FAIL boot\n__RESULT__' + JSON.stringify({ fails: 1 }); }

  function html(sel) { return shim.el(sel).innerHTML || ''; }
  function iRaw(s, needle) { return String(s).indexOf(needle); }
  function sliceId(s, id, endId) {
    var a = iRaw(s, 'id="' + id + '"');
    if (a < 0) return '';
    var b = endId ? iRaw(s, endId) : -1;
    return s.slice(a, b > a ? b : a + 2400);
  }
  function text(s) { return String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  var T = app.today;

  /* ── 메뉴(탭) 전환 ── */
  var TAB_IDS = ['sec-fortune', 'sec-duck', 'sec-health', 'sec-weather', 'sec-schedule', 'sec-kids', 'sec-study'];
  var navEls = TAB_IDS.map(function (id) { var e = shim.makeEl('a'); e.setAttribute('data-tab', id); return e; });
  shim.setList('.jump a', navEls);
  function navOn() { return navEls.map(function (e) { return e.classList.contains('on') ? 1 : 0; }).join(''); }
  function shown(id) { return shim.el('#' + id).getAttribute('hidden') === null; }
  function shownTabs() { return TAB_IDS.filter(shown); }
  function wantOn(i) { return TAB_IDS.map(function (_, j) { return j === i ? 1 : 0; }).join(''); }

  app.showTab('sec-fortune', { scroll: false, url: false });
  ok(app.state.tab === 'sec-fortune' && app.normTab('') === 'sec-fortune' && app.normTab('#sec-nope') === 'sec-fortune',
     '처음 화면의 기본 메뉴는 오늘의 운세 (모르는 주소는 운세로)', [app.state.tab, app.normTab(''), app.normTab('#sec-nope')]);
  ok(shownTabs().join(',') === 'sec-fortune', '처음엔 운세만 보이고 나머지 여섯 구역은 숨김', shownTabs());
  ok(navOn() === wantOn(0), '메뉴에서 운세 단추만 켜짐', navOn());
  ok(navEls[0].getAttribute('aria-current') === 'page' && navEls[1].getAttribute('aria-current') === null,
     '고른 메뉴에만 aria-current="page"', navEls[0].getAttribute('aria-current'));
  ok(app.normTab('#sec-duck') === 'sec-duck' && app.normTab('sec-kids') === 'sec-kids' && app.normTab('#sec-study') === 'sec-study', '주소의 해시로도 그 메뉴를 연다');

  var badTab = [], route = [];
  TAB_IDS.forEach(function (id, i) {
    shim.clickTab(id);
    var vis = shownTabs();
    if (vis.length !== 1 || vis[0] !== id) badTab.push(id + '→' + vis.join('|'));
    if (navOn() !== wantOn(i)) badTab.push('nav:' + id + '=' + navOn());
    route.push(id.replace('sec-', '') + (vis[0] === id ? '✓' : '✗'));
  });
  ok(badTab.length === 0, '메뉴 단추를 누르면 그 구역만 보이고 단추 표시도 따라감', badTab.join(' '));
  ok(route.length === 7, '일곱 메뉴를 차례로 돌아 봄: ' + route.join(' '), route.join(' '));

  /* 아이랑에서 날짜 없는 행사를 담으면 스케줄 메뉴로 넘어감 */
  shim.click('kd-add', { 'data-id': 'cc-craft' });
  ok(app.state.tab === 'sec-schedule', '아이랑에서 날짜 없는 행사를 담으면 스케줄 메뉴로 전환', app.state.tab);
  ok(String(app.state.form2.title).indexOf('공예명작전') >= 0, '스케줄 폼에 행사 이름이 미리 채워짐', app.state.form2.title);
  app.state.form2 = { type: 'me', date: T, title: '', shift: '', time: '', note: '', remind: '30' };
  shim.clickTab('sec-fortune');
  ok(app.state.tab === 'sec-fortune' && text(html('#sec-fortune')).indexOf('오늘의 운세') >= 0, '다시 운세 메뉴로 돌아옴');
  ok(shim.el('#sec-fortune').getAttribute('hidden') === null && shim.el('#sec-duck').getAttribute('hidden') !== null,
     '운세로 돌아오면 덕담는 다시 숨는다');

  /* ── 첫 화면 ── */
  ok(Array.isArray(window.__errs) && window.__errs.length === 0, 'window.__errs === [] (그리는 중 오류 없음)', window.__errs);

  var order = ['#sec-fortune', '#sec-duck', '#sec-health', '#sec-weather', '#sec-schedule', '#sec-kids', '#sec-study'];
  var orderOk = order.every(function (s) { return html(s).length > 100; });
  ok(orderOk, '일곱 구역이 모두 내용으로 그려짐', order.map(function (s) { return s + ':' + html(s).length; }).join(' '));

  ok(text(html('#sec-fortune')).indexOf('오늘의 운세') >= 0, '1) 운세 구역: 오늘의 운세');
  var tp = window.Fortune.parseISO(T);
  var tdp = window.Saju.dayPillar(tp.y, tp.m, tp.d);
  ok(text(html('#sec-fortune')).indexOf(tdp.text) >= 0, '1) 운세 구역: 오늘 일진 ' + tdp.text);
  ok(text(html('#sec-fortune')).indexOf('내 사주 명식 보기') >= 0, '1) 운세 구역: 내 사주 명식 보기 버튼이 있음');
  ok(html('#sec-fortune').indexOf('f-rel') < 0, '1) 운세(오늘) 카드에서 관계 한 줄 상자(f-rel)를 지움');
  ok(text(html('#sec-fortune')).indexOf('1986.3.23') < 0, '1) 운세 구역: 기본 화면에서는 사주 명식이 숨겨져 있음');
  shim.click('toggle-natal');
  var natHtml = text(html('#sec-fortune'));
  ok(natHtml.indexOf('내 사주 명식') >= 0, '버튼 클릭 시 사주 명식 카드 열림');
  ok(natHtml.indexOf('壬辰') >= 0 && natHtml.indexOf('편관') >= 0 && natHtml.indexOf('식신') >= 0,
     '명식에 시주 壬辰 · 편관 · 식신이 그대로 보임');
  ok(['丙','寅','辛','卯','壬','辰'].every(function (c) { return natHtml.indexOf(c) >= 0; }), '명식에 丙寅·辛卯·壬辰 글자가 모두 있음');
  shim.click('toggle-natal');
  ok(text(html('#sec-fortune')).indexOf('1986.3.23') < 0, '다시 누르면 사주 명식 닫힘');

  /* ── ✨ 오늘의 긍정 확언 ── */
  var fh = html('#sec-fortune'), ft = text(fh);
  ok(ft.indexOf('오늘의 긍정 확언') >= 0, '1) 운세 맨 위에 오늘의 긍정 확언');
  ok(fh.indexOf('id="affirm-card"') >= 0 && fh.indexOf('id="affirm-card"') < fh.indexOf('class="seg"'),
     '1) 확언 카드가 오늘/금주/월 전환 단추보다 위에 있음');
  var exp = Content.affirmOf(Fortune.daily(app.natal, T).seed).text;
  ok(ft.indexOf(exp) >= 0, '1) 오늘 날짜로 고른 확언이 그대로 나옴', exp);
  ok(ft.indexOf('소리 내어 읽어') >= 0, '1) 확언 카드에 읽기 안내 한 줄');
  var seeds = [];
  for (var di = 0; di < 5; di++) {
    var iso = Fortune.isoOf(new Date(2026, 10, 30 + di));
    seeds.push(Content.affirmOf(Fortune.daily(app.natal, iso).seed).index);
  }
  ok(seeds.filter(function (v, i) { return seeds.indexOf(v) === i; }).length >= 4,
     '1) 날짜가 바뀌면 확언도 바뀜 (5일 중 4가지 이상)', seeds);
  ok(text(html('#sec-duck')).indexOf('자기객관화 질문') >= 0, '2) 덕담 구역: 자기객관화 질문');
  ok(text(html('#sec-duck')).indexOf('사실 1줄') >= 0, '2) 덕담 구역: 사실/마음 기록');
  ok(text(html('#sec-duck')).indexOf('10분 멈춤') >= 0, '2) 덕담 구역: 10분 멈춤');
  var duckTop = text(html('#sec-duck'));
  ok(duckTop.indexOf('오늘의 위인 명언') >= 0, '2) 덕담 구역: 오늘의 위인 명언 카드');
  ok(duckTop.indexOf('— ') >= 0 && duckTop.indexOf('『') >= 0, '2) 덕담 구역: 말한 이와 작품명이 함께 보임');
  var qBefore = app.state.quoteIdx, qHtmlBefore = text(html('#sec-duck'));
  shim.click('quote-next');
  ok(app.state.quoteIdx !== qBefore && text(html('#sec-duck')) !== qHtmlBefore, '다른 명언 보기 ↻ 로 다음 명언으로 넘어감', [qBefore, app.state.quoteIdx]);

  /* ── 덕담 순서: ① 위인명언 → ② 자기객관화 질문(사실·마음·뽀삐 상담) → ③ 마음 근육 → ④ 10분 멈춤 ── */
  var dRaw = html('#sec-duck'), dTxt = text(dRaw);
  var iQuote = dTxt.indexOf('오늘의 위인 명언');
  var iQ = dTxt.indexOf('자기객관화 질문');
  var iMuscle = dTxt.indexOf('오늘의 마음 근육');
  var iPause = dTxt.indexOf('10분 멈춤');
  ok(iQuote >= 0 && iQuote < iQ && iQ < iMuscle && iMuscle < iPause,
     '덕담 순서 = 위인명언 → 자기객관화 질문 → 마음 근육 → 10분 멈춤', [iQuote, iQ, iMuscle, iPause]);
  ok(dTxt.indexOf('사실 1줄') > iQ && dTxt.indexOf('사실 1줄') < iMuscle, '② 자기객관화 질문 바로 뒤에 사실/마음 기록');
  ok(dRaw.indexOf('id="poppi-counsel"') > iRaw(dRaw, 'id="obj-feel"') && dRaw.indexOf('id="poppi-counsel"') < iRaw(dRaw, 'id="muscle-copy"'),
     '② 사실/마음 아래에 뽀삐의 마음 상담, 그 뒤에 ③ 마음 근육');
  /* 오늘의 위인 명언 태그가 '일희일비'인 날에는 본문 첫 '일희일비'가 명언 카드에 먼저 나오므로,
     짧은 카드(.shorts) 자체가 마음 근육의 따라 쓰기 뒤 · 10분 멈춤 앞에 있는지로 확인한다 */
  var iShorts = dRaw.indexOf('class="shorts"'), iPauseRaw = dRaw.indexOf('<h4>⏸ 10분 멈춤</h4>');
  var shortsHtml = (iShorts >= 0 && iPauseRaw > iShorts) ? dRaw.slice(iShorts, iPauseRaw) : '';
  ok(iShorts > dRaw.indexOf('id="muscle-copy"') && shortsHtml.indexOf('<b>일희일비</b>') >= 0 &&
     shortsHtml.indexOf('<b>유혹</b>') >= 0 && shortsHtml.indexOf('<b>인정욕구</b>') >= 0,
     '③ 마음 근육 뒤에 세 줄(일희일비·유혹·인정욕구) 짧은 카드', [iShorts, iPauseRaw]);

  /* ── 오늘의 마음 근육: 위인명언 따라 쓰기 빈칸 ── */
  ok(dRaw.indexOf('id="muscle-copy"') > iRaw(dRaw, '오늘의 실천') && dRaw.indexOf('id="muscle-copy"') < iRaw(dRaw, '10분 멈춤'),
     '마음 근육 카드의 오늘의 실천 아래에 따라 쓰기 빈칸');
  ok(dRaw.indexOf('오늘의 위인 명언 따라 쓰기') >= 0 && dRaw.indexOf('class="note-area short"') >= 0, '따라 쓰기 라벨과 적는 칸');
  var curQuote = Content.QUOTES[((app.state.quoteIdx % Content.QUOTES.length) + Content.QUOTES.length) % Content.QUOTES.length];
  var refBlock = dRaw.slice(iRaw(dRaw, 'mc-ref'), iRaw(dRaw, 'id="muscle-copy"'));
  ok(iRaw(dRaw, 'mc-ref') >= 0 && text(refBlock).indexOf(curQuote.quote.slice(0, 12)) >= 0,
     '따라 쓸 명언이 카드의 명언과 같은 문장으로 참고 표시됨', curQuote.who);
  shim.input('#muscle-copy', '명예는 객관적으로 보면 남의 의견이다');
  ok(String((app.store().quoteCopy || {})[T] || '').indexOf('명예는') === 0, '적는 순간 오늘 칸에 저장(quoteCopy)', (app.store().quoteCopy || {})[T]);
  shim.click('muscle-copy-save');
  ok(shim.el('#muscle-copy-status').textContent.indexOf('저장됨') >= 0, '저장 단추를 누르면 저장됨 ✓ 표시', shim.el('#muscle-copy-status').textContent);
  app.rerender();
  ok(shim.el('#muscle-copy').value === '명예는 객관적으로 보면 남의 의견이다' &&
     html('#sec-duck').indexOf('명예는 객관적으로 보면 남의 의견이다') >= 0,
     '다시 그려도 따라 쓴 글이 그대로 남음', shim.el('#muscle-copy').value);

  /* ── 10분 멈춤: 지금 느낌 빈칸 + 뽀삐의 유머러스한 감정 수용법 ── */
  var pRaw = html('#sec-duck');
  ok(pRaw.indexOf('data-id="name"') < pRaw.indexOf('id="pause-feel"') && pRaw.indexOf('id="pause-feel"') < pRaw.indexOf('data-id="fact"'),
     '1단계(느낌 이름 붙이기) 바로 아래에 감정 적는 칸');
  var hu0 = text(sliceId(pRaw, 'pause-humor', 'pause-time'));
  ok(pRaw.indexOf('id="pause-humor"') >= 0 && hu0.indexOf('뽀삐의 유머러스한 감정 수용법') >= 0,
     '느낌 칸 아래에 뽀삐의 유머러스한 감정 수용법 상자', hu0.slice(0, 60));
  ok(hu0.indexOf('이름을 붙여서 적어 보세요') >= 0, '비어 있을 때는 이름 붙이기를 권하는 문장', hu0.slice(0, 50));
  shim.input('#pause-feel', '서운함');
  ok((app.store().pause[T] || {}).feeling === '서운함', '적은 느낌이 오늘 멈춤 기록에 저장', (app.store().pause[T] || {}).feeling);
  app.paintHumor();
  var hu = text(html('#pause-humor'));
  ok(hu.indexOf('서운함') >= 0 && hu.indexOf('🐾') >= 0 && hu.indexOf('이름을 붙여서 적어 보세요') < 0, '느낌을 적으면 그 감정 이름으로 유머 수용법이 바뀜', hu.slice(0, 80));
  ok(hu.indexOf('수용법') >= 0 && hu.length > 150, '수용법 문장이 충분히 채워짐', hu.length);
  ok(shim.el('#pause-feel').value === '서운함', '상자를 다시 그려도 입력칸 글은 그대로');
  shim.input('#pause-feel', '');
  app.paintHumor();
  ok(text(html('#pause-humor')).indexOf('이름을 붙여서 적어 보세요') >= 0, '느낌을 지우면 다시 권유 문장으로 돌아감');
  shim.input('#pause-feel', '무기력');
  shim.click('pause-step', { 'data-id': 'name' });
  var pRaw2 = html('#sec-duck');
  ok((app.store().pause[T] || {}).feeling === '무기력' && pRaw2.indexOf('value="무기력"') >= 0 &&
     text(sliceId(pRaw2, 'pause-humor', 'pause-time')).indexOf('무기력') >= 0,
     '단계를 눌러 다시 그려도 느낌과 수용법이 유지됨', (app.store().pause[T] || {}).feeling);

  /* ── 뽀삐의 마음 상담 ── */
  var duck0 = html('#sec-duck'), c0 = text(duck0.slice(Math.max(0, duck0.indexOf('id="poppi-counsel"') - 20)));
  ok(duck0.indexOf('id="poppi-counsel"') >= 0 && duck0.indexOf('내 마음</label>') < duck0.indexOf('id="poppi-counsel"'),
     '2) 덕담: 내 마음 1줄 아래에 뽀삐의 마음 상담 상자가 있음');
  ok(c0.indexOf('뽀삐의 마음 상담') >= 0 && c0.indexOf('🐾') >= 0 && c0.indexOf('한 줄 적어') >= 0,
     '상담 상자 첫 화면은 적기를 권하는 문장', c0.slice(0, 70));
  shim.input('#obj-feel', '연락이 없어서 서운하고 조급했다');
  app.paintCounsel();
  var c1 = text(html('#poppi-counsel'));
  ok(c1.indexOf('서운함') >= 0, '마음을 적으면 그 결을 이름으로 짚어 줌', c1.slice(0, 90));
  ok(['먼저, 그 마음은 이상하지 않아요', '사실과 마음 나누기', '지금의 한 걸음'].every(function (k) { return c1.indexOf(k) >= 0; }),
     '공감 → 사실과 마음 나누기 → 지금의 한 걸음 세 단', c1.slice(0, 130));
  ok(c1.indexOf('undefined') < 0 && c1.length > 120, '상담 문장이 비지 않고 undefined 없음', c1.length);
  shim.input('#obj-fact', '오늘 10시에 연락이 오지 않았다');
  app.paintCounsel();
  var c2 = text(html('#poppi-counsel'));
  ok(c2.indexOf('오늘 10시에 연락이 오지 않았다') >= 0 && c2.indexOf('사실 ·') >= 0, '사실 1줄도 같이 짚어 줌', c2.slice(0, 90));
  ok(shim.el('#obj-feel').value === '연락이 없어서 서운하고 조급했다', '상담을 다시 그려도 입력칸에 적은 글이 그대로');
  ok(html('#sec-duck').indexOf('class="chips"') < 0 && html('#sec-duck').indexOf('data-act="chip"') < 0,
     '2) 덕담: 민트색 빠른 낱말 상자를 지움');
  shim.input('#obj-feel', '');
  shim.input('#obj-fact', '');
  app.paintCounsel();
  ok(text(html('#poppi-counsel')).indexOf('한 줄 적어') >= 0, '마음을 지우면 다시 권유 문장으로 돌아감');
  ok(text(html('#sec-health')).indexOf('1분 스트레칭') >= 0, '3) 건강 구역: 스트레칭 타이머');
  ok(html('#sec-weather').length > 0, '4) 날씨 구역이 그려졌음');
  ok(text(html('#sec-schedule')).indexOf('통합 스케줄표') >= 0 || text(html('#sec-schedule')).indexOf('스케줄') >= 0, '5) 스케줄 구역');
  ok(text(html('#sec-kids')).indexOf('아이랑 데이트') >= 0, '6) 아이랑 데이트 구역');
  ok(text(html('#sec-kids')).indexOf('춘천·강원') >= 0 && text(html('#sec-kids')).indexOf('서울·경기') >= 0 && text(html('#sec-kids')).indexOf('전국') >= 0, '아이랑: 지역 필터 4개');
  ok(html('#sec-kids').indexOf('https://') >= 0, '아이랑: 공식 링크 표시');
  ok(text(html('#sec-kids')).indexOf('대상') >= 0 && text(html('#sec-kids')).indexOf('신청') >= 0 && text(html('#sec-kids')).indexOf('장소') >= 0, '아이랑: 대상·신청·시간·장소 표기');
  shim.click('kids-filter', { 'data-v': 'chuncheon' });
  var kc = text(html('#sec-kids'));
  ok(kc.indexOf('국립춘천박물관') >= 0 && kc.indexOf('국립중앙과학관') < 0, '아이랑 필터: 춘천·강원만');
  shim.click('kids-filter', { 'data-v': 'all' });
  shim.click('kd-add', { 'data-id': 'cc-museum-sat' });
  var added = app.store().sched.events.filter(function (e) { return String(e.title).indexOf('토요일의 박물관') >= 0; })[0];
  ok(!!added && added.date === '2026-12-05' && added.remind, '아이랑 → 스케줄표에 담기(12/5, 알림)', added && [added.date, added.remind]);
  ok(window.__errs.length === 0, '아이랑 담은 뒤에도 오류 없음', window.__errs);

  /* 날씨는 비동기라 기본값으로 채워 다시 그림 */
  app.state.weather = Weather.fallback(T);
  app.state.weatherState = 'ready';
  app.state.scY = 2026; app.state.scM = 11; app.state.selDate = T;
  app.state.form2.date = T;
  app.rerender();
  ok(text(html('#sec-weather')).indexOf('춘천') >= 0, '4) 날씨: 춘천 표시');
  ok(text(html('#sec-weather')).indexOf('옷차림') >= 0, '4) 날씨: 옷차림 카드');
  ok(text(html('#sec-weather')).indexOf('경량 패딩') >= 0, '4) 날씨: 아침 3도 기준 겉옷 추천');

  /* ── 통합 달력 ── */
  var cal = text(html('#sec-schedule'));
  ok(cal.indexOf('🩸 생리·가임기') >= 0, '스케줄: 생리 필터 칩');
  ok(cal.indexOf('👩 개인 일정') >= 0 && cal.indexOf('🧑 신랑 근무') >= 0, '스케줄: 개인/신랑 필터 칩');
  ok(cal.indexOf('🧾 국비 수업') < 0 && html('#sec-schedule').indexOf('data-v="class"') < 0, '스케줄: 뺀 국비 수업 필터 칩 없음');
  ok(html('#sec-schedule').indexOf('class="evt"') >= 0, '스케줄: 개인 일정 이름이 달력 칸에 표시');
  ok(html('#sec-schedule').indexOf('12월 5일 (토)') >= 0 || cal.indexOf('12월 5일') >= 0, '스케줄: 다음 생리 12/5 요약');
  var expD = window.Period.analyze(app.store().period.records, T).dDay;
  var expTxt = expD > 0 ? 'D-' + expD : expD === 0 ? 'D-DAY' : 'D+' + Math.abs(expD);
  ok(cal.indexOf(expTxt) >= 0,
     '스케줄: 생리 ' + expTxt + ' 카운트', expD);
  ok(cal.indexOf('12/14') >= 0 && cal.indexOf('12/19') >= 0, '스케줄: 가임기·배란 요약');

  shim.click('scal', { 'data-v': '1' });   /* 12월로 */
  var dec = html('#sec-schedule');
  ok(dec.indexOf('predicted') >= 0, '12월 달력: 생리 예상일 칠해짐', dec.length);
  ok(dec.indexOf('ovu') >= 0, '12월 달력: 배란 예정일 ★');
  ok(dec.indexOf('fertile') >= 0, '12월 달력: 가임기 표시');
  shim.click('scal', { 'data-v': '-1' });

  /* ── 개인 일정 추가 ── */
  shim.input('#sc-date', '2026-12-08');
  shim.input('#sc-title', '병원 정기검진');
  shim.input('#sc-time', '14:00');
  shim.click('sched-remind', { 'data-v': '30' });
  shim.click('sched-save');
  var evs = app.store().sched.events;
  var mine = evs.filter(function (e) { return e.title === '병원 정기검진'; })[0];
  ok(!!mine, '개인 일정 추가됨', evs.length);
  ok(mine && mine.date === '2026-12-08' && mine.time === '14:00' && mine.remind === '30', '추가한 개인 일정 값', mine && [mine.date, mine.time, mine.remind]);
  ok(html('#sec-schedule').indexOf('병원 정기검진') >= 0, '추가한 일정이 화면에 보임');
  ok(html('#sec-schedule').indexOf('🔔 30분 전') >= 0, '추가한 일정에 알림 배지');

  /* ── 신랑 근무 추가 ── */
  shim.click('sched-type', { 'data-v': 'husband' });
  shim.input('#sc-date', '2026-12-09');
  shim.click('sched-shift', { 'data-v': '야' });
  shim.click('sched-save');
  var hub = app.store().sched.events.filter(function (e) { return e.type === 'husband'; })[0];
  ok(!!hub && hub.shift === '야', '신랑 근무 프리셋(야)으로 추가', hub && hub.shift);
  shim.click('scal', { 'data-v': '1' });   /* 12월 */
  var decCal = html('#sec-schedule');
  ok(decCal.indexOf('s-ya') >= 0, '신랑 근무가 달력에 야간 배지로');
  shim.click('scal', { 'data-v': '-1' });

  /* ── 필터 ── */
  shim.click('sched-filter', { 'data-v': 'husband' });
  var hubView = html('#sec-schedule');
  ok(hubView.indexOf('병원 정기검진') < 0 && hubView.indexOf('야간 근무') >= 0, '신랑 필터: 개인 일정 숨김, 근무만', '');
  ok(hubView.indexOf('predicted') < 0, '신랑 필터: 생리 예상 표시 숨김');
  shim.click('sched-filter', { 'data-v': 'period' });
  var pView = html('#sec-schedule');
  ok(pView.indexOf('predicted') >= 0 || pView.indexOf('가임기') >= 0, '생리 필터: 생리·가임기 표시');
  ok(pView.indexOf('ev-row husband') < 0, '생리 필터: 근무 숨김');
  ok(pView.indexOf('ev-row me') < 0, '생리 필터: 개인 일정도 숨김');
  shim.click('sched-filter', { 'data-v': 'all' });

  /* ── 🧾 2027년 1~2월 국비 세무회계 수업 뺌 (v45 — 고용24 확인 결과 신청 안 됨) ── */
  function clsOn(iso) { return app.eventsOn(iso).filter(function (e) { return e.type === 'class'; }).length; }
  ok(clsOn('2027-01-04') === 0, '1/4 국비 세무회계 수업 일정 없음', clsOn('2027-01-04'));
  var clsCnt = 0;
  for (var ds = 0; ds <= 60; ds++) {
    var diso = window.Period.addDays('2027-01-04', ds);
    if (clsOn(diso) > 0) clsCnt++;
  }
  ok(clsCnt === 0, '2027-01-04~02-23 기간에 국비 수업(type class) 일정 0일', clsCnt);
  ok(app.eventsOn('2027-01-04').some(function (e) { return e.id === 'fix-kordi-20270104' && e.time === '16:00'; }),
     '1/4에는 국비 수업이 빠지고 개발원 링크 발송 일정만 남음', app.eventsOn('2027-01-04').map(function (e) { return e.id + '@' + e.time; }));
  ok(app.eventsOn('2027-02-23').filter(function (e) { return e.type === 'me'; }).length === 0,
     '2/23 마지막 수업일에도 개인 일정 없음(국비 수업 빠짐)', app.eventsOn('2027-02-23').map(function (e) { return e.id; }));
  app.state.selDate = '2027-01-04'; app.state.scY = 2027; app.state.scM = 1;
  app.rerender();
  var janHtml = html('#sec-schedule'), janTxt = text(janHtml);
  ok(janHtml.indexOf('ev-row class') < 0 && janTxt.indexOf('국비 과정') < 0 && janTxt.indexOf('세무회계 국비') < 0,
     '1월 달력·선택한 날 패널에 국비 수업 표시 없음', janTxt.slice(0, 80));
  ok(janHtml.indexOf('국비 수업') < 0 && janTxt.indexOf('넥스텝') < 0,
     '1월 스케줄표 범례·패널에 국비 수업·넥스텝 없음');
  ok(janHtml.indexOf('fix-kordi-20270104') >= 0 && janHtml.indexOf('링크발송') >= 0, '1/4 개발원 링크 발송 일정은 그대로 보임');
  ok(app.buildICS().indexOf('[국비]') < 0 && app.buildICS().indexOf('jina-care-class-') < 0 &&
     app.buildICS().indexOf('넥스텝') < 0, '.ics 내보내기에 국비 수업 일정 빠짐');
  app.state.selDate = T; app.state.scY = 2026; app.state.scM = 11;
  app.rerender();

  /* ── 고치기 / 지우기 ── */
  shim.click('sched-edit', { 'data-id': mine.id });
  ok(app.state.editing === mine.id, '일정 고치기 모드 진입');
  shim.input('#sc-title', '병원 검진 (오전)');
  shim.click('sched-save');
  var edited = app.store().sched.events.filter(function (e) { return e.id === mine.id; })[0];
  ok(edited.title === '병원 검진 (오전)', '일정 제목 수정 저장', edited.title);
  shim.click('sched-del', { 'data-id': hub.id });
  ok(app.store().sched.events.filter(function (e) { return e.id === hub.id; }).length === 0, '신랑 근무 삭제');

  /* ── 신랑 4일 순환 (주→야→휴→일) ── */
  var MAP = {
    '2026-11-29': '휴', '2026-11-30': '일', '2026-12-01': '주', '2026-12-02': '야',
    '2026-12-03': '휴', '2026-12-04': '일', '2026-12-05': '주', '2026-12-06': '야',
    '2026-12-07': '휴', '2026-12-08': '일', '2026-12-09': '주', '2026-12-10': '야',
    '2026-12-11': '휴', '2026-12-12': '일', '2026-12-13': '주', '2026-12-14': '야',
    '2026-12-15': '휴', '2026-12-16': '일', '2026-12-17': '주', '2026-12-18': '야',
    '2026-12-19': '휴', '2026-12-20': '일', '2026-12-21': '주', '2026-12-22': '야',
    '2026-12-23': '휴', '2026-12-24': '일', '2026-12-25': '주', '2026-12-26': '야',
    '2026-12-27': '휴', '2026-12-28': '일', '2026-12-29': '주', '2026-12-30': '야',
    '2026-12-31': '휴', '2027-01-01': '일', '2027-01-02': '주'
  };
  var wrong = [];
  Object.keys(MAP).forEach(function (iso) {
    var h = app.husbandOn(iso);
    if (!h || h.shift !== MAP[iso]) wrong.push(iso + '=' + (h && h.shift));
  });
  ok(wrong.length === 0, '신랑 4일 순환 35일 모두 일치', wrong.slice(0, 8).join(' '));

  /* 2027년까지 자동으로 이어짐 */
  ok((app.husbandOn('2027-03-01') || {}).shift === '휴', '순환이 다음 해까지 자동 연장 (2027-03-01 = 휴)', (app.husbandOn('2027-03-01') || {}).shift);

  /* 12월 달력에 네 가지 배지가 모두 보임 */
  shim.click('scal', { 'data-v': '1' });
  var decHtml = html('#sec-schedule');
  ok(['s-ju', 's-ya', 's-hyu', 's-il'].every(function (k) { return decHtml.indexOf(k) >= 0; }), '12월 달력에 주/야/휴/일 배지 모두 표시');
  ok(text(decHtml).indexOf('12월 5일 (토)') >= 0 && decHtml.indexOf('predicted') >= 0, '12월 달력에 생리 예상(12/5~)');
  ok(decHtml.indexOf('fertile') >= 0 && decHtml.indexOf('ovu') >= 0, '12월 달력에 가임기·배란');
  ok(text(decHtml).indexOf('한림대') >= 0 && text(decHtml).indexOf('정수기') >= 0, '12월 달력/목록에 한림대·정수기 일정');
  shim.click('scal', { 'data-v': '-1' });

  /* 개인 약속 값 */
  var lim = app.store().sched.events.filter(function (e) { return e.title === '한림대'; })[0];
  var pur = app.store().sched.events.filter(function (e) { return e.title === '정수기'; })[0];
  ok(lim && lim.date === '2026-12-02' && lim.time === '14:02' && lim.remind, '12/2 14:02 한림대 (알림 켬)', lim && [lim.date, lim.time, lim.remind]);
  ok(pur && pur.date === '2026-12-18' && pur.time === '15:20' && pur.remind, '12/18 15:20 정수기 (알림 켬)', pur && [pur.date, pur.time, pur.remind]);

  /* 순환 끄고 켜기 */
  shim.click('cycle-toggle');
  ok(app.store().sched.cycle.on === false, '4일 순환 자동 끄기');
  ok(app.husbandOn('2026-12-10') === null, '자동이 꺼지면 근무 표시 없음');
  shim.click('cycle-toggle');
  ok(app.store().sched.cycle.on === true, '4일 순환 자동 다시 켜기');

  /* 하루만 덮어쓰기 */
  shim.click('sched-edit', { 'data-id': 'cycle-2026-12-10' });
  ok(app.state.form2.type === 'husband' && app.state.form2.date === '2026-12-10', '순환 근무 고치기 폼 열림');
  shim.click('sched-shift', { 'data-v': '휴' });
  shim.click('sched-save');
  var ov = app.husbandOn('2026-12-10');
  ok(ov && ov.override && ov.shift === '휴', '그날만 휴로 덮어쓰기', ov && ov.shift);
  ok(app.husbandOn('2026-12-11').shift === '휴', '덮어쓴 다음 날은 다시 순환대로');
  var ovEv = app.store().sched.events.filter(function (e) { return e.date === '2026-12-10' && e.type === 'husband'; })[0];
  shim.click('sched-del', { 'data-id': ovEv.id });
  ok(app.husbandOn('2026-12-10').shift === '야', '덮어쓰기 지우면 순환으로 복귀', app.husbandOn('2026-12-10').shift);

  /* ── 알림 계산 ── */
  var now = new Date();
  var hh = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
  shim.click('sched-type', { 'data-v': 'me' });
  shim.input('#sc-date', T);
  shim.input('#sc-title', '지금 알림 확인용');
  shim.input('#sc-time', hh);
  shim.click('sched-remind', { 'data-v': '0' });
  shim.click('sched-save');
  var due = app.dueReminders(new Date());
  ok(due.length > 0, '지금 시각 일정이 알림 목록에 잡힘', due.length);
  ok(due.some(function (r) { return r.e.title === '지금 알림 확인용'; }), '알림 대상에 방금 넣은 일정');
  ok(text(html('#sec-duck')).length > 0 && window.__errs.length === 0, '알림 계산 후에도 오류 없음', window.__errs);

  /* ── .ics ── */
  var ics = app.buildICS();
  ok(ics.indexOf('BEGIN:VCALENDAR') >= 0 && ics.indexOf('END:VCALENDAR') >= 0, '.ics 파일 형식');
  ok(ics.indexOf('SUMMARY:지금 알림 확인용') >= 0, '.ics에 개인 일정 포함');
  ok(ics.indexOf('SUMMARY:생리 예상') >= 0, '.ics에 생리 예상 포함');

  /* ── 건강·덕담 상호작용 ── */
  shim.click('check', { 'data-id': 'wake-stretch' });
  ok(app.store().checks[T].indexOf('wake-stretch') >= 0, '건강 체크 저장 (기상 후 스트레칭)');
  shim.input('[data-sym="gas"]', '3', { sym: 'gas' });
  ok(app.store().sym[T].gas === 3, '증상 기록 저장', app.store().sym[T].gas);

  /* ── 하루 체크리스트 (v14: 7개, 아침→밤, 걸음수는 맨 마지막) ── */
  var ck = html('#hk-checks');
  var CNT = (ck.match(/data-act="check" data-id=/g) || []).length;
  ok(CNT === 7, '건강 체크리스트는 7개', CNT);
  var TITLES = ['기상 후 스트레칭', '기상 후 500번 제자리뛰기', '커피 안 마시기', '유제품·밀가루 안 먹기',
                '헬스장 가기', '자기 전 스트레칭', '하루 6,000보 이상 걷기'];
  var POS = TITLES.map(function (t) { return ck.indexOf(t); });
  ok(POS.every(function (p, i) { return p > 0 && (i === 0 || p > POS[i - 1]); }),
     '아침 → 하루 → 낮·저녁 → 밤 → 걸음수 순서로 늘어섬', POS);
  ok(ck.indexOf('data-id="steps"') > ck.indexOf('data-id="night-stretch"'), '걸음수 항목이 맨 마지막');
  ok(ck.indexOf('<span class="when">아침</span>') >= 0 && ck.indexOf('<span class="when">마무리</span>') >= 0,
     '항목마다 아침·하루·낮·저녁·밤·마무리 시간대 표시');

  /* 걸음수 칸 */
  ok(ck.indexOf('id="step-input"') >= 0 && ck.indexOf('id="hk-steps-fill"') >= 0,
     '걸음수 입력칸과 달성 막대가 걸음수 항목 안에 있음');
  ok(ck.indexOf('+500보') >= 0 && ck.indexOf('+1,000보') >= 0 && ck.indexOf('+2,000보') >= 0,
     '빠른 더하기 +500 · +1,000 · +2,000보');
  ok(ck.indexOf('href="supertoss://"') >= 0 && ck.indexOf('href="kakaotalk://"') >= 0 &&
     ck.indexOf('토스 만보기 열기') >= 0 && ck.indexOf('카카오톡 열기') >= 0,
     '토스·카카오톡 바로 열기 단추 (supertoss:// · kakaotalk://)');
  ok(ck.indexOf('웹앱에서는 폰 걸음수 자동 연동·앱 내 자동 포인트 수령이 안 되어') >= 0,
     '걸음수 자동 연동·자동 포인트 수령이 안 된다는 안내를 그대로 적음');
  ok(text(ck).indexOf('0 / 6,000보') >= 0 && text(ck).indexOf('0%') >= 0, '처음엔 0 / 6,000보 (0%)', text(ck).slice(0, 80));

  /* 6,000보 전에는 수동 체크도 막고, 채우면 저절로 체크 */
  shim.click('check', { 'data-id': 'steps' });
  ok(app.store().checks[T].indexOf('steps') < 0, '걸음수가 모자르면 걸음수 칸을 눌러도 체크되지 않음');
  shim.click('step-add', { 'data-v': '2000' });
  ok(app.stepsOf(T) === 2000 && app.store().checks[T].indexOf('steps') < 0, '2,000보만으로는 아직 체크 전', app.stepsOf(T));
  shim.click('step-add', { 'data-v': '2000' });
  ok(app.stepsOf(T) === 4000 && html('#hk-checks').indexOf('4,000') >= 0, '2,000보 두 번 → 4,000보', app.stepsOf(T));
  shim.click('step-add', { 'data-v': '2000' });
  ok(app.stepsOf(T) === 6000, '6,000보를 채움', app.stepsOf(T));
  ok(app.store().checks[T].indexOf('steps') >= 0, '6,000보를 채우면 걸음수 항목이 저절로 체크됨');
  ok(html('#hk-checks').indexOf('100% 달성!') >= 0 && html('#hk-checks').indexOf('6,000보 달성!') >= 0,
     '채우면 100% 달성! 표시', html('#hk-checks').match(/\d+%[^<]*/g));
  ok(shim.el('#hk-count').textContent === '2/7', '진행 표시는 2/7 (스트레칭 + 걸음수)', shim.el('#hk-count').textContent);

  /* 직접 입력 · 기록 단추 · 초과 달성 */
  shim.input('#step-input', '7000');
  ok(app.stepsOf(T) === 7000, '입력칸에 직접 쓴 숫자도 바로 기록', app.stepsOf(T));
  shim.click('step-save');
  ok(app.stepsOf(T) === 7000 && html('#hk-checks').indexOf('>7,000<') >= 0, '기록 단추로 7,000보 저장', app.stepsOf(T));
  ok(html('#hk-checks').indexOf('117% 달성!') >= 0, '막대는 100%에서 멈추고 117% 달성 표시');
  ok(html('#hk-checks').indexOf('width:100%') >= 0, '막대 폭은 100%를 넘지 않음');
  shim.click('step-add', { 'data-v': '500' });
  ok(app.stepsOf(T) === 7500 && html('#hk-checks').indexOf('7,500') >= 0, '+500보를 더하면 7,500보');

  /* 낮추면 체크도 함께 풀림 */
  shim.input('#step-input', '3000');
  ok(app.stepsOf(T) === 3000 && app.store().checks[T].indexOf('steps') < 0, '걸음수를 낮추면 걸음수 체크도 함께 풀림', app.stepsOf(T));
  shim.click('step-save');
  ok(html('#hk-checks').indexOf('50%') >= 0 && html('#hk-checks').indexOf('3,000보 남았습니다') >= 0, '3,000 / 6,000 = 50%, 3,000보 남음');

  /* 예전 목록 id가 남아 있어도 7개 기준으로 셈 */
  app.store().checks[T] = ['water', 'tea', 'stretch', 'wake-stretch'];
  app.rerender();
  ok(shim.el('#hk-count').textContent === '1/7', '예전 체크 id는 빼고 1/7로 셈', shim.el('#hk-count').textContent);
  app.store().checks[T] = ['wake-stretch'];
  app.applySteps(6400, { rerender: true });
  ok(app.stepsOf(T) === 6400 && app.store().checks[T].indexOf('steps') >= 0, '다시 6,000보를 넣으면 다시 체크됨', [app.stepsOf(T), app.store().checks[T]]);
  ok(shim.el('#hk-count').textContent === '2/7', '6,400보면 2/7', shim.el('#hk-count').textContent);
  ok(/class="check on" data-act="check" data-id="steps"/.test(html('#hk-checks')), '걸음수 항목이 채워지면 체크 표시(on)가 붙음');

  /* ── 🍽️ 오늘 먹은 음식 기록 (v11) ── */
  shim.input('[data-sym="gas"]', '0', { sym: 'gas' });
  shim.input('[data-sym="cold"]', '0', { sym: 'cold' });
  var mh = html('#sec-health');
  ok(mh.indexOf('오늘 먹은 음식 기록') >= 0, '건강: 음식 기록 칸이 있음');
  ok(mh.indexOf('사진만으로 자동 판별이 필요하면 뽀삐 채팅에 사진을 보내 주세요') >= 0, '건강: 사진 자동 판별은 안 된다는 안내를 그대로 적음');
  ok(mh.indexOf('accept="image/*"') >= 0 && mh.indexOf('capture="environment"') >= 0, '건강: 사진 찍기·첨부 입력(image/*, capture)');
  ok(mh.indexOf('id="ml-q"') >= 0, '건강: 음식 메뉴 검색칸');
  ok((mh.match(/data-act="meal-pick"/g) || []).length >= 12, '건강: 빠른 선택 음식 단추 12개 이상', (mh.match(/data-act="meal-pick"/g) || []).length);
  ok(text(mh).indexOf('아침') >= 0 && text(mh).indexOf('간식') >= 0, '건강: 아침·점심·저녁·간식 고르기');

  shim.input('#ml-q', '미역국');
  ok(app.state.meal.pickId === 'miyeokguk', '이름을 치면 그 메뉴가 바로 골라짐', app.state.meal.pickId);
  var f0 = app.mealFitNow();
  ok(f0 && f0.score >= 4, '미역국은 소음인에게 4점 이상', f0 && f0.score);
  ok(f0 && f0.reason.indexOf('따뜻한 국물') >= 0, '미역국 이유에 따뜻한 국물', f0 && f0.reason);
  var pk = text(html('#ml-pick'));
  ok(pk.indexOf('120 kcal') >= 0 && /\d\/5/.test(pk), '고른 메뉴의 칼로리와 5점이 보임', pk.slice(0, 70));

  shim.click('meal-portion', { 'data-v': '1.5' });
  ok(text(html('#ml-pick')).indexOf('180 kcal') >= 0, '1.5인분을 고르면 칼로리가 180kcal', text(html('#ml-pick')).slice(0, 60));

  shim.input('#ml-q', '김치찌개');
  var kg0 = app.mealFitNow().score;
  shim.input('[data-sym="gas"]', '4', { sym: 'gas' });
  var kg4 = app.mealFitNow().score;
  ok(kg4 < kg0, '아랫배 가스가 심한 날엔 김치찌개 점수가 내려감', [kg0, kg4]);
  ok(text(html('#ml-pick')).indexOf('가스') >= 0, '음식 칸이 오늘 가스 기록을 반영해 다시 그려짐', text(html('#ml-pick')).slice(0, 60));

  shim.input('[data-sym="gas"]', '0', { sym: 'gas' });
  shim.input('#ml-q', '아이스 아메리카노');
  shim.input('[data-sym="cold"]', '0', { sym: 'cold' });
  var cc0 = app.mealFitNow().score;
  shim.input('[data-sym="cold"]', '3', { sym: 'cold' });
  var cc3 = app.mealFitNow().score;
  ok(cc3 < cc0 && cc3 <= 2, '손발이 찬 날엔 아이스 아메리카노 점수가 더 내려감', [cc0, cc3]);

  shim.input('[data-sym="gas"]', '0', { sym: 'gas' });
  shim.input('[data-sym="cold"]', '0', { sym: 'cold' });
  shim.input('#ml-q', '미역국');
  shim.click('meal-portion', { 'data-v': '1' });
  shim.click('meal-type', { 'data-v': 'lunch' });
  shim.click('meal-save');
  var mlist = app.mealsOf(T);
  ok(mlist.length === 1 && mlist[0].name === '미역국', '음식 기록이 저장됨', mlist.length);
  ok(mlist[0].kcal === 120 && mlist[0].score >= 4 && mlist[0].mealType === 'lunch' && mlist[0].time,
     '저장된 칼로리·점수·끼니·시각', mlist[0] && [mlist[0].kcal, mlist[0].score, mlist[0].mealType, mlist[0].time]);
  ok(String(mlist[0].reason).indexOf('따뜻한 국물') >= 0, '저장된 이유가 함께 남음', mlist[0].reason);
  var card1 = text(shim.el('#meal-card').innerHTML);
  ok(card1.indexOf('120 kcal') >= 0, '오늘 총 섭취 칼로리와 평균 점수 표시', card1.slice(-70));
  ok(card1.indexOf('미역국') >= 0 && card1.indexOf('점심') >= 0, '오늘 기록 목록에 남음');
  ok(app.state.meal.pickId === null && app.state.meal.photo === null, '담은 뒤에는 고른 메뉴가 비워짐', app.state.meal.pickId);

  shim.click('meal-del', { 'data-id': mlist[0].id });
  ok(app.mealsOf(T).length === 0, '음식 기록 삭제');
  ok(text(shim.el('#meal-card').innerHTML).indexOf('아직 없습니다') >= 0, '지우면 오늘 합계도 비워짐');

  shim.input('#ml-q', '엄마표 잡곡밥');
  ok(app.state.meal.pickId === null, '모르는 이름은 바로 고르지 않음', app.state.meal.pickId);
  shim.click('meal-custom');
  var cf = app.pickFood();
  ok(cf && cf.custom && cf.name === '엄마표 잡곡밥' && cf.kcal === 300, '직접 입력은 이름 + 기본 300kcal', cf && [cf.name, cf.kcal]);
  shim.input('#ml-kcal', '450');
  shim.click('meal-save');
  var cl = app.mealsOf(T);
  ok(cl.length === 1 && cl[0].kcal === 450 && cl[0].score >= 1, '직접 적은 칼로리로 저장', cl[0] && cl[0].kcal);
  ok(window.__errs.length === 0, '음식 기록을 다루는 동안 오류 없음', window.__errs);

  /* ── 🧘‍♀️ 따라 하면 좋은 교정운동 (v23, 건강 맨 아래) ── */
  var rh = html('#sec-health'), rtxt = text(rh);
  ok(rtxt.indexOf('따라 하면 좋은 교정운동') >= 0, '건강 맨 아래: 따라 하면 좋은 교정운동 카드');
  ok(rh.indexOf('id="rehab-card"') > rh.indexOf('id="meal-card"') &&
     rh.indexOf('id="rehab-card"') > rh.indexOf('소음인 · 장 편안한 식단'),
     '교정운동 카드가 음식 기록·식단 카드보다 아래(맨 마지막)에 있음');
  ok(rtxt.indexOf('발(무지외반·강직증) → 골반(전방경사·전만) → 척추(측만) → 목(거북목) 순서 · 하루 15분') >= 0,
     '순서 요약(발→골반→척추→목 · 하루 15분)이 그대로 보임');
  var i1 = rtxt.indexOf('1단계 · 발 아치'), i2 = rtxt.indexOf('2단계 · 골반 전방경사'), i3 = rtxt.indexOf('3단계 · 거북목');
  ok(i1 >= 0 && i1 < i2 && i2 < i3, '1단계 → 2단계 → 3단계 순서', [i1, i2, i3]);
  ok(rtxt.indexOf('3분') >= 0 && rtxt.indexOf('8분') >= 0 && rtxt.indexOf('4분') >= 0, '단계별 시간(3분·8분·4분)');
  ok(rtxt.indexOf('발가락 5개 펴고 벌리기') >= 0 && rtxt.indexOf('수건 쥐어당기기') >= 0 &&
     rtxt.indexOf('마사지볼로 발바닥 근막 풀기') >= 0, '1단계 발 동작 세 가지');
  ok(rtxt.indexOf('장요근·앞허벅지 늘리기') >= 0 && rtxt.indexOf('브릿지') >= 0 &&
     rtxt.indexOf('캣카우') >= 0 && rtxt.indexOf('버드독') >= 0, '2단계 골반·척추 동작');
  ok(rtxt.indexOf('턱 당기기') >= 0 && rtxt.indexOf('벽에 등·뒤통수 대고 흉추 펴기') >= 0, '3단계 거북목 동작');
  ok(rtxt.indexOf('왼발 무지강직증 주의') >= 0 && rtxt.indexOf('억지로 꺾어 올리') >= 0,
     '왼발 무지강직증 주의 문구(억지로 꺾지 않기)');
  ok((rh.match(/data-rehab-link="1"/g) || []).length === 4, '유튜브 링크 4개', (rh.match(/data-rehab-link="1"/g) || []).length);
  var RB = ['cMTLWmm8MBk', 'GaaZN0j8yrI', 'B72DGwCZm0E', 'odnhyx9EUcs'];
  ok(RB.every(function (id) { return rh.indexOf('https://www.youtube.com/watch?v=' + id) >= 0; }),
     '유튜브 주소 4개가 모두 걸려 있음');
  ok((rh.match(/target="_blank" rel="noopener noreferrer"/g) || []).length >= 4, '유튜브 링크는 새 창 + noopener noreferrer');
  ok(rtxt.indexOf('모스틱 자세연구소') >= 0 && rtxt.indexOf('라이프에이드') >= 0 &&
     rtxt.indexOf('부산성모병원') >= 0 && rtxt.indexOf('김범수') >= 0, '링크마다 채널·전문가 이름 표시');
  shim.input('#obj-fact', '연락이 오지 않았다');
  shim.input('#obj-feel', '서운했다');
  shim.click('obj-save');
  ok(app.store().obj[T].fact === '연락이 오지 않았다' && app.store().obj[T].feel === '서운했다', '사실/마음 기록 저장');
  shim.click('pause-step', { 'data-id': 'fact' });
  ok((app.store().pause[T].steps || []).indexOf('fact') >= 0, '10분 멈춤 단계 저장');
  shim.click('view', { 'data-v': 'week' });
  ok(text(html('#sec-fortune')).indexOf('금주') >= 0, '금주 운세 전환');
  shim.click('view', { 'data-v': 'month' });
  var mp = (function () { try { var n = Saju.pillarsAt(1986, 3, 23, 9, 0); return Fortune.monthly(n, T).pillarText; } catch (e) { return ''; } })();
  ok(mp.length >= 2 && text(html('#sec-fortune')).indexOf(mp) >= 0, '월 운세 전환 (' + mp + '月 · 오늘 기준)');
  shim.click('view', { 'data-v': 'day' });

  /* ── localStorage 저장/복원 ── */
  var raw = localStorage.getItem('jinacare.v1');
  ok(!!raw && raw.indexOf('지금 알림 확인용') >= 0, 'localStorage에 저장됨');
  var parsed = JSON.parse(raw);
  ok(parsed.period && parsed.period.records.length === 6, '생리 기록 6건이 함께 저장됨', parsed.period && parsed.period.records.length);
  ok(parsed.quoteCopy && parsed.quoteCopy[T] === '명예는 객관적으로 보면 남의 의견이다',
     '따라 쓴 명언이 localStorage에도 남음', parsed.quoteCopy && parsed.quoteCopy[T]);
  ok(parsed.pause && parsed.pause[T] && parsed.pause[T].feeling === '무기력',
     '10분 멈춤의 느낌도 함께 저장됨', parsed.pause && parsed.pause[T] && parsed.pause[T].feeling);
  ok(parsed.steps && parsed.steps[T] === 6400, '오늘 걸음수도 localStorage에 남음', parsed.steps && parsed.steps[T]);
  ok(parsed.checks && parsed.checks[T] && parsed.checks[T].indexOf('steps') >= 0, '걸음수 체크도 함께 저장됨', parsed.checks && parsed.checks[T]);

  /* ── 📚 공부·취업 (v16) ── */
  shim.clickTab('sec-study');
  var sjTxt = text(html('#sec-study'));
  ok(app.state.tab === 'sec-study' && sjTxt.indexOf('공부·취업') >= 0, '7) 공부·취업 구역이 열림', app.state.tab);
  ok((html('#sec-study').match(/data-act="study-view"/g) || []).length === 3, '공부·취업: 세 갈래(공부/채용/로드맵) 단추');
  ok(app.state.studyView === 'jobs', '공부·취업 기본 화면은 "모집 중 채용"', app.state.studyView);
  ok(sjTxt.indexOf('가장 급한 마감') >= 0 && /D-\d|오늘 마감/.test(sjTxt), '요약 줄에 가장 급한 마감 D-day', sjTxt.slice(0, 90));
  ok(sjTxt.indexOf('한국노인인력개발원') >= 0 && sjTxt.indexOf('춘천남부노인복지관') >= 0, '채용 목록에 실제 공고가 보임');
  ok(html('#sec-study').indexOf('D-') >= 0 && html('#sec-study').indexOf('https://') >= 0, '공고마다 D-day와 원문 링크');
  ok(sjTxt.indexOf('undefined') < 0 && sjTxt.indexOf('NaN') < 0 && sjTxt.indexOf('null') < 0, '공부·취업 화면에 빈값 없음', sjTxt.slice(-120));
  var sjMissing = StudyJobs.jobs.filter(function (j) {
    return !j.id || !j.org || !j.title || !j.deadline || !j.pay || !j.qual || !j.link;
  }).map(function (j) { return j.id || j.org; });
  ok(sjMissing.length === 0, '공고마다 필수 항목(기관·직무·마감·보수·자격·원문 링크) 채워짐', sjMissing);

  shim.click('study-view', { 'data-v': 'fields' });
  var sfTxt = text(html('#sec-study'));
  ok(sfTxt.indexOf('노인심리상담') >= 0 && sfTxt.indexOf('요양보호사') >= 0 && sfTxt.indexOf('2027 평생교육') >= 0,
     '공부 6분야 + 2027 평생교육 접수 일정', sfTxt.slice(0, 80));
  ok(html('#sec-study').indexOf('tel:0332516091') >= 0, '전화로 확인할 곳에 바로 걸기(tel:) 링크');

  /* ── 🧾 2027년 1~2월 세무회계 국비 수업 카드 뺌 (v45) ── */
  var crsHtml = html('#sec-study'), crsTxt = text(crsHtml);
  ok(crsHtml.indexOf('id="study-course"') < 0 && crsTxt.indexOf('전산세무회계(전산회계1급') < 0,
     '공부·취업에 뺀 세무회계 국비 과정 카드 없음');
  ok(crsTxt.indexOf('넥스텝컴퓨터아카데미학원') < 0 && crsTxt.indexOf('413,280원') < 0 && crsTxt.indexOf('918,400원') < 0,
     '국비 카드의 기관·비용 표시 없음');
  ok(crsHtml.indexOf('class="crs-w"') < 0 && crsHtml.indexOf('data-act="course-open"') < 0 &&
     crsHtml.indexOf('tracseId=AIG20260000574657') < 0, '국비 카드 시간표·버튼·고용24 링크 없음');
  ok(crsTxt.indexOf('전산회계 1·2급') >= 0 && crsTxt.indexOf('GSEEK') >= 0 && crsTxt.indexOf('춘천직업전문학교') >= 0,
     '전산회계 공부 분야 다른 무료 과정 안내는 그대로');
  ok(crsTxt.indexOf('undefined') < 0 && crsTxt.indexOf('NaN') < 0, '공부·취업 화면에 빈값 없음');
  ok(html('#sec-study').indexOf('K-MOOC') >= 0 && sfTxt.indexOf('무료') >= 0, '무료 과정·금액이 그대로 보임');

  shim.click('study-view', { 'data-v': 'roadmap' });
  var srmTxt = text(html('#sec-study'));
  ok(srmTxt.indexOf('국민건강보험공단') >= 0 && srmTxt.indexOf('근로복지공단') >= 0 && srmTxt.indexOf('스펙 준비 순서') >= 0,
     '2027 공단 로드맵과 스펙 준비 순서', srmTxt.slice(0, 80));
  ok(srmTxt.indexOf('만 34세 이하') >= 0, '연령 제한(만 34세 이하) 주의를 적음');

  var evBefore = app.store().sched.events.length;
  var openJob = (window.StudyJobs.jobs || []).filter(function (j) { return app.ddayOf(j.deadline) >= 0; })
    .sort(function (a, b) { return app.ddayOf(a.deadline) - app.ddayOf(b.deadline); })[0];
  shim.click('job-add', { 'data-id': openJob.id });
  var jobEv = app.store().sched.events.filter(function (e) { return String(e.title).indexOf(openJob.org) >= 0 && String(e.title).indexOf(' 마감') > 0; })[0];
  ok(app.store().sched.events.length === evBefore + 1 && !!jobEv && jobEv.remind === 'prev21',
     '공고를 통합 스케줄표에 마감 일정으로 담음', jobEv && [jobEv.date, jobEv.time, jobEv.remind]);
  shim.click('job-add', { 'data-id': openJob.id });
  ok(app.store().sched.events.length === evBefore + 1, '같은 공고를 두 번 담지 않음', app.store().sched.events.length);

  /* ── ✅ 지원 완료 · 12/21 발표 (v25) ── */
  shim.clickTab('sec-study');
  var apTxt = text(html('#sec-study'));
  ok(apTxt.indexOf('지원 완료') >= 0 && apTxt.indexOf('12/6') >= 0, '공부·취업 위에 지원 완료(12/6) 표시', apTxt.slice(0, 90));
  ok(apTxt.indexOf('한국노인인력개발원') >= 0 && apTxt.indexOf('서류 합격자 발표') >= 0, '지원한 공고와 서류 합격자 발표가 보임');
  ok(apTxt.indexOf('12월 21일') >= 0 || (apTxt.indexOf('12/21') >= 0 && apTxt.indexOf('지남') >= 0),
     '발표 날짜 12월 21일(지난 날은 12/21 · 지남으로 표시)', apTxt.slice(0, 160));
  ok(apTxt.indexOf('12/24') >= 0 && apTxt.indexOf('1/6') >= 0 && apTxt.indexOf('14:00') >= 0 &&
     apTxt.indexOf('온라인 인성검사') >= 0 && apTxt.indexOf('서울 본면접') >= 0,
     '12/24 증빙 · 1/6 인성·AI · 1/11~15 본면접까지 한 줄씩', apTxt.slice(0, 200));
  ok(apTxt.indexOf('합격 시') >= 0, '합격 뒤 일정에 "합격 시" 표시');
  ok(apTxt.indexOf('합격 뒤 일정도 스케줄표에 담기') < 0, '확정 일정이 이미 스케줄표에 담겨 "합격 뒤 일정 담기" 단추는 사라짐');
  ok((html('#sec-study').match(/스케줄에 담김/g) || []).length === 4, '공고 단계 4개 모두 스케줄에 담김으로 표시', (html('#sec-study').match(/스케줄에 담김/g) || []).length);
  ok(html('#sec-study').indexOf('sj-applied') >= 0 && html('#sec-study').indexOf('sj-applied') < html('#sec-study').indexOf('sj-seg'),
     '지원 현황 카드가 공부/채용/로드맵 단추보다 위에 있음');

  /* ── 📅 한국노인인력개발원 [제2027-2호] 확정 전형 일정 (v42) ── */
  var schedEvs = app.store().sched.events;
  function evx(id) { return schedEvs.filter(function (e) { return e.id === id; })[0]; }
  var k21 = evx('fix-kordi-20261221');
  ok(!!k21 && k21.date === '2026-12-21' && k21.type === 'me' && k21.done === true &&
     k21.title === '📌 개발원 서류전형 합격' && k21.short === '서류합격' && k21.remind === '',
     '12/21 개발원 서류전형 합격이 완료 표시로 담김', k21 && [k21.date, k21.title, k21.done, k21.remind]);
  ok(schedEvs.filter(function (e) { return e.date === '2026-12-21'; }).length === 1 &&
     !schedEvs.some(function (e) { return e.id === 'step-kordi-20261221'; }),
     '12/21에 옛 공고 단계(step-kordi-20261221)는 남지 않고 한 건만', schedEvs.filter(function (e) { return e.date === '2026-12-21'; }).map(function (e) { return e.id; }));
  ok(app.store().seeded.indexOf('fix-kordi-20261221') >= 0 && app.store().seeded.indexOf('step-kordi-20261221') < 0,
     'seeded에는 새 고정 일정 id만 기록', app.store().seeded);
  var k22 = evx('fix-kordi-20261222');
  ok(!!k22 && k22.date === '2026-12-22' && k22.done === true && k22.title === '📌 개발원 증빙서류 등록 완료' &&
     k22.note.indexOf('12/24(목) 14:00') >= 0, '12/22 증빙서류 등록 완료(마감 12/24 14:00)를 완료로 담음', k22 && [k22.date, k22.title, k22.note]);
  var k04 = evx('fix-kordi-20270104'), k05 = evx('fix-kordi-20270105'), k06 = evx('fix-kordi-20270106');
  var k13 = evx('fix-kordi-20270113'), k22b = evx('fix-kordi-20270122'), k28 = evx('fix-kordi-20270128');
  ok(!!k04 && k04.date === '2027-01-04' && k04.time === '16:00' && k04.remind === '0' &&
     k04.title.indexOf('링크 발송') >= 0 && k04.note.indexOf('16:00 이후') >= 0 && k04.short === '링크발송',
     '1/4 16:00 온라인 인성·AI면접 링크 발송 (정시 알림)', k04 && [k04.date, k04.time, k04.remind]);
  ok(!!k05 && k05.date === '2027-01-05' && k05.title.indexOf('응시 시작') >= 0 && k05.remind === 'prev21' && k05.short === 'AI면접',
     '1/5 온라인 인성·AI면접 응시 시작', k05 && [k05.date, k05.title]);
  ok(!!k06 && k06.date === '2027-01-06' && k06.time === '14:00' && k06.title.indexOf('응시 마감') >= 0 &&
     k06.note.indexOf('1/5(화)~1/6(수)') >= 0 && k06.note.indexOf('자동 불합격') >= 0,
     '1/6 14:00 온라인 인성·AI면접 응시 마감', k06 && [k06.date, k06.time, k06.note]);
  ok(!!k13 && k13.date === '2027-01-13' && k13.time === '16:30' && k13.title.indexOf('서울 대면 면접') >= 0 &&
     k13.note.indexOf('그레이츠숭례 19층') >= 0 && k13.note.indexOf('세종대로 17') >= 0 && k13.short === '대면면접',
     '1/13 16:30 서울 대면 면접 · 그레이츠숭례 19층', k13 && [k13.date, k13.time, k13.note]);
  ok(!!k22b && k22b.date === '2027-01-22' && k22b.title.indexOf('최종 합격 발표') >= 0 && k22b.short === '최종발표', '1/22 최종 합격 발표', k22b && [k22b.date, k22b.title]);
  ok(!!k28 && k28.date === '2027-01-28' && k28.title.indexOf('임용 예정') >= 0 && k28.short === '임용예정', '1/28 임용 예정', k28 && [k28.date, k28.title]);

  ok(app.dueReminders(new Date(2027, 0, 4, 16, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270104'; }),
     '1/4 16:00에 링크 발송 알림');
  ok(app.dueReminders(new Date(2027, 0, 4, 21, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270105'; }),
     '1/4 21:00에 응시 시작 알림');
  ok(app.dueReminders(new Date(2027, 0, 5, 21, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270106'; }),
     '1/5 21:00에 응시 마감 알림');
  ok(app.dueReminders(new Date(2027, 0, 12, 21, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270113'; }),
     '1/12 21:00에 서울 대면 면접 알림');
  ok(app.dueReminders(new Date(2027, 0, 21, 21, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270122'; }),
     '1/21 21:00에 최종 합격 발표 알림');
  ok(app.dueReminders(new Date(2027, 0, 27, 21, 5)).some(function (r) { return r.e.id === 'fix-kordi-20270128'; }),
     '1/27 21:00에 임용 예정 알림');
  ok(app.dueReminders(new Date(2026, 11, 21, 21, 5)).every(function (r) { return r.e.id !== 'fix-kordi-20261221'; }),
     '이미 끝난 12/21 합격 일정은 알림을 울리지 않음');

  /* 합격 뒤 일정 담기 단추를 눌러도 옛 공고 단계를 다시 담지 않음 */
  shim.clickTab('sec-study');
  var evB = app.store().sched.events.length;
  shim.click('job-steps', { 'data-id': 'kordi' });
  ok(app.store().sched.events.length === evB, '옛 공고 단계는 확정 일정이 대신하므로 다시 담기지 않음', app.store().sched.events.length);

  /* 옛 폰: 자동으로 담겨 있던 step-kordi-20261221 → fix-kordi-20261221로 그 자리에서 바뀜 */
  var kOldStore = {
    sched: { events: [{ id: 'step-kordi-20261221', date: '2026-12-21', type: 'me', shift: '', time: '',
      title: '📌 서류 합격자 발표', short: '서류발표', note: '한국노인인력개발원 · 합격자는 홈페이지 공고·개별 안내',
      remind: 'prev21', done: false, step: true }] },
    seeded: ['step-kordi-20261221']
  };
  ok(app.migrateFixedEvents(kOldStore) === true, '폰에 담겨 있던 옛 공고 단계를 옮길 것이 있다고 알려 줌');
  ok(kOldStore.sched.events.length === 1 && kOldStore.sched.events[0].id === 'fix-kordi-20261221' &&
     kOldStore.sched.events[0].date === '2026-12-21' && kOldStore.sched.events[0].title === '📌 개발원 서류전형 합격' &&
     kOldStore.sched.events[0].done === true && kOldStore.sched.events[0].step === undefined,
     '옛 12/21 단계가 확정 일정으로 바뀌고 완료 표시', kOldStore.sched.events[0] && [kOldStore.sched.events[0].id, kOldStore.sched.events[0].title, kOldStore.sched.events[0].done]);
  ok(kOldStore.seeded.indexOf('fix-kordi-20261221') >= 0 && kOldStore.seeded.indexOf('step-kordi-20261221') >= 0,
     'seeded에 새 id를 더하고 옛 auto id는 남겨 다시 담기지 않게 함', kOldStore.seeded);
  ok(app.migrateFixedEvents(kOldStore) === false, '한 번 옮긴 뒤에는 다시 옮기지 않음');
  app.seedFixedEvents(kOldStore);
  ok(kOldStore.sched.events.filter(function (e) { return e.date === '2026-12-21'; }).length === 1,
     '옮긴 뒤 다시 담아도 12/21은 한 건', kOldStore.sched.events.filter(function (e) { return e.date === '2026-12-21'; }).length);

  /* 옛 폰: 버튼으로 담아 둔 12/24·1/6·1/11~15 단계 → 확정 일정 3개로 바뀜 (중복 없음) */
  var kOldSteps = {
    sched: { events: [
      { id: 'step-kordi-20261224', date: '2026-12-24', type: 'me', shift: '', time: '14:00', title: '📌 서면 증빙 서류 제출 마감', short: '증빙제출', note: '한국노인인력개발원 · 경력증명서 등 증빙 원본 제출', remind: 'prev21', done: false, step: true },
      { id: 'step-kordi-20270106', date: '2027-01-06', type: 'me', shift: '', time: '14:00', title: '📌 온라인 인성검사·AI면접 마감', short: '인성검사', note: '한국노인인력개발원 · 정해진 기간 안에 온라인으로 응시', remind: 'prev21', done: false, step: true },
      { id: 'step-kordi-20270111', date: '2027-01-11', type: 'me', shift: '', time: '', title: '📌 서울 본면접 (예정)', short: '본면접', note: '한국노인인력개발원 · 1/11~1/15 중 하루 · 서울', remind: 'prev21', done: true, step: true }
    ] },
    seeded: ['step-kordi-20261221']
  };
  app.migrateFixedEvents(kOldSteps);
  var osEv = kOldSteps.sched.events;
  ok(osEv.length === 3 && osEv[0].id === 'fix-kordi-20261222' && osEv[0].date === '2026-12-22' && osEv[0].done === true,
     '옛 12/24 증빙 마감 단계가 12/22 등록 완료로 바뀜', osEv[0] && [osEv[0].id, osEv[0].date, osEv[0].done]);
  ok(osEv[1].id === 'fix-kordi-20270106' && osEv[1].date === '2027-01-06' && osEv[1].title.indexOf('응시 마감') >= 0,
     '옛 1/6 인성검사 단계가 온라인 인성·AI면접 응시 마감으로 바뀜', osEv[1] && [osEv[1].id, osEv[1].title]);
  ok(osEv[2].id === 'fix-kordi-20270113' && osEv[2].date === '2027-01-13' && osEv[2].time === '16:30' && osEv[2].done === true,
     '옛 1/11~15 본면접(예정) 단계가 1/13 16:30 서울 대면 면접으로 바뀜 (체크해 둔 완료 표시 유지)', osEv[2] && [osEv[2].id, osEv[2].date, osEv[2].done]);
  ok(osEv.filter(function (e) { return e.id.indexOf('step-kordi-') === 0; }).length === 0, '옛 단계 id는 남지 않음');

  /* 12월 달력·12/21 선택 화면 */
  app.state.schedFilter = 'all';
  app.state.selDate = '2026-12-21'; app.state.scY = 2026; app.state.scM = 12;
  app.rerender();
  var decD = html('#sec-schedule'), decDT = text(decD);
  ok(decD.indexOf('data-iso="2026-12-21"') >= 0 && decD.indexOf('서류합격') >= 0, '12월 달력 12/21 칸에 서류합격 표시');
  ok(decD.indexOf('data-iso="2026-12-22"') >= 0 && decD.indexOf('증빙완료') >= 0, '12월 달력 12/22 칸에 증빙완료 표시');
  ok(decDT.indexOf('개발원 서류전형 합격') >= 0 && decDT.indexOf('한국노인인력개발원 [제2027-2호]') >= 0,
     '스케줄에서 12/21을 고르면 개발원 서류전형 합격이 보임');
  ok(app.buildICS().indexOf('SUMMARY:📌 개발원 서류전형 합격') >= 0 &&
     app.buildICS().indexOf('SUMMARY:📌 개발원 서울 대면 면접') >= 0 &&
     app.buildICS().indexOf('SUMMARY:📌 개발원 임용 예정') >= 0, '.ics에도 개발원 전형 일정 포함');

  /* 1월 달력에 1/4·1/5·1/6·1/13·1/22·1/28 표시 */
  app.state.selDate = '2027-01-13'; app.state.scY = 2027; app.state.scM = 1;
  app.rerender();
  var jan = html('#sec-schedule'), janT = text(jan);
  ok(jan.indexOf('2027년 1월') >= 0 && jan.indexOf('data-iso="2027-01-13"') >= 0, '1월 달력이 그려짐');
  [['2027-01-04', '링크발송'], ['2027-01-05', 'AI면접'], ['2027-01-06', 'AI면접'], ['2027-01-13', '대면면접'], ['2027-01-22', '최종발표'], ['2027-01-28', '임용예정']].forEach(function (x) {
    var cell = jan.slice(jan.indexOf('data-iso="' + x[0] + '"'));
    cell = cell.slice(0, cell.indexOf('</button>'));
    ok(cell.indexOf(x[1]) >= 0, '1월 달력 ' + x[0] + ' 칸에 ' + x[1] + ' 표시', cell.slice(0, 160));
  });
  ok(janT.indexOf('개발원 서울 대면 면접') >= 0 && janT.indexOf('16:30') >= 0 && janT.indexOf('그레이츠숭례 19층') >= 0 && janT.indexOf('세종대로 17') >= 0,
     '1/13을 고르면 서울 대면 면접 · 16:30 · 그레이츠숭례 19층이 그대로 보임');
  app.state.selDate = '2027-01-06'; app.rerender();
  var jan6T = text(html('#sec-schedule'));
  ok(jan6T.indexOf('개발원 온라인 인성·AI면접 응시 마감') >= 0 && jan6T.indexOf('14:00') >= 0 && jan6T.indexOf('1/5(화)~1/6(수)') >= 0,
     '1/6을 고르면 온라인 인성·AI면접 응시 마감(14:00 마감)이 보임', jan6T.slice(0, 160));
  app.state.selDate = '2027-01-04'; app.rerender();
  var jan4T = text(html('#sec-schedule'));
  ok(jan4T.indexOf('개발원 온라인 인성·AI면접 링크 발송') >= 0 && jan4T.indexOf('16:00 이후') >= 0,
     '1/4를 고르면 링크 발송(16:00 이후)이 보임');

  /* ── 📅 12/31 09:00 연세 레하 재활운동센터 · 이대형 선생님 (v37, 12/30→12/31 변경) ── */
  var rehab = app.store().sched.events.filter(function (e) { return e.id === 'fix-rehab-20261231'; })[0];
  ok(!!rehab && rehab.date === '2026-12-31' && rehab.time === '09:00' && rehab.type === 'me' && !rehab.done,
     '12/31 09:00 재활운동센터 일정이 개인 일정으로 들어 있음', rehab && [rehab.date, rehab.time, rehab.type]);
  ok(rehab && rehab.title.indexOf('연세 레하 재활운동센터') === 0 && rehab.title.indexOf('이대형 선생님') > 0,
     '제목 = 연세 레하 재활운동센터 · 이대형 선생님', rehab && rehab.title);
  ok(rehab && rehab.note.indexOf('재활상담') >= 0 && rehab.note.indexOf('운동체험') >= 0,
     '메모에 어떤 예약인지(재활상담 & 운동체험) 남음', rehab && rehab.note);
  ok(rehab && rehab.note.indexOf('1432011544') >= 0 && rehab.note.indexOf('연락') >= 0,
     '메모에 예약번호 1432011544와 미리 연락 안내', rehab && rehab.note);
  ok(rehab && rehab.remind === 'prev21', '알림은 전날 21:00', rehab && rehab.remind);
  ok(app.store().seeded.indexOf('fix-rehab-20261231') >= 0, '한 번만 담기도록 seeded에 기록', app.store().seeded);
  ok(app.store().sched.events.filter(function (e) { return e.id === 'fix-rehab-20261230'; }).length === 0,
     '옛 12/30 예약(fix-rehab-20261230)은 스케줄표에 남지 않음', app.store().sched.events.map(function (e) { return e.id; }));
  ok(app.eventsOn('2026-12-31').some(function (e) { return e.id === 'fix-rehab-20261231'; }), '12/31 일정 목록에 나옴');
  ok(app.eventsOn('2026-12-30').filter(function (e) { return e.short === '재활센터'; }).length === 0, '12/30에는 재활센터 일정이 없음');
  ok((app.dueReminders(new Date(2026, 11, 30, 21, 5)) || []).some(function (r) { return r.e.id === 'fix-rehab-20261231'; }),
     '12/30 21:00에 재활운동센터 알림이 울릴 시간으로 잡힘');

  /* 옛 12/30 예약이 저장된 폰 → 그 자리에서 12/31로 옮겨짐 (완료 표시는 유지) */
  var otherFixed = app.fixedMe.map(function (x) { return x.id; }).filter(function (id) { return id !== 'fix-rehab-20261231'; });
  var oldStore = {
    sched: { events: [{
      id: 'fix-rehab-20261230', date: '2026-12-30', time: '09:00', type: 'me', shift: '',
      title: '연세 레하 재활운동센터 · 재활상담 & 운동체험', short: '재활센터',
      note: '예약번호 1432011544 · 지각/변경 시 센터에 미리 연락', remind: 'prev21', done: true
    }] },
    seeded: ['fix-rehab-20261230'].concat(otherFixed)
  };
  ok(app.migrateFixedEvents(oldStore) === true, '저장소에 옛 12/30 예약이 있으면 옮길 것이 있다고 알려 줌');
  var movedEv = oldStore.sched.events[0];
  ok(oldStore.sched.events.length === 1 && movedEv.id === 'fix-rehab-20261231' && movedEv.date === '2026-12-31' &&
     movedEv.time === '09:00' && movedEv.title.indexOf('이대형 선생님') > 0,
     '옛 예약이 12/31 09:00 · 이대형 선생님으로 옮겨짐 (중복 생기지 않음)', [oldStore.sched.events.length, movedEv.date, movedEv.title]);
  ok(movedEv.done === true, '진아님이 체크해 둔 완료 표시는 그대로 둠', movedEv.done);
  ok(oldStore.seeded.indexOf('fix-rehab-20261230') < 0 && oldStore.seeded.indexOf('fix-rehab-20261231') >= 0,
     'seeded도 새 id로 갈아 탐', oldStore.seeded);
  app.seedFixedEvents(oldStore);
  ok(oldStore.sched.events.length === 1, '옮긴 뒤 다시 담아도 한 건', oldStore.sched.events.length);

  /* 옛 예약을 지워 둔 폰 → 새 12/31 일정이 한 번 담김 */
  var cutStore = { sched: { events: [] }, seeded: ['fix-rehab-20261230'].concat(otherFixed) };
  app.migrateFixedEvents(cutStore);
  app.seedFixedEvents(cutStore);
  ok(cutStore.sched.events.length === 1 && cutStore.sched.events[0].date === '2026-12-31'
     && cutStore.sched.events[0].id === 'fix-rehab-20261231',
     '옛 예약을 지워 둔 폰에는 12/31 일정이 한 번 담김', cutStore.sched.events.map(function (e) { return [e.id, e.date]; }));

  app.state.schedFilter = 'all';
  app.state.selDate = '2026-12-31'; app.state.scY = 2026; app.state.scM = 12;
  app.rerender();
  var decR = html('#sec-schedule'), decRT = text(decR);
  ok(decR.indexOf('data-iso="2026-12-31"') >= 0 && decR.indexOf('재활센터') >= 0, '12월 달력 12/31 칸에 재활센터 표시');
  ok(decRT.indexOf('연세 레하 재활운동센터 · 이대형 선생님') >= 0 &&
     decRT.indexOf('운동체험') >= 0 && decRT.indexOf('예약번호 1432011544') >= 0 && decRT.indexOf('09:00') >= 0,
     '12/31을 고르면 제목·담당·예약번호·시간이 그대로 보임');
  /* 오늘이 12/31을 지나면 그 일정은 '앞으로 30일'에서 빠지는 게 맞습니다 (날짜가 흘러 생긴 실패 방지) */
  var upHtml = decR, upIdx = upHtml.indexOf('앞으로 30일');
  var rehabPast = String(T) > '2026-12-31';
  ok(upIdx >= 0 && (text(upHtml.slice(upIdx)).indexOf('연세 레하 재활운동센터 · 이대형 선생님') >= 0
     || (rehabPast && text(upHtml.slice(upIdx)).indexOf('연세 레하 재활운동센터') < 0)),
     '앞으로 30일 목록에도 12/31 재활운동센터가 보임' + (rehabPast ? ' (12/31이 지나면 지난 일정이라 빠짐)' : ''), T);
  ok(app.buildICS().indexOf('SUMMARY:연세 레하 재활운동센터') >= 0 && app.buildICS().indexOf('1432011544') >= 0,
     '.ics에 재활운동센터 일정(제목·예약번호) 포함');
  var decLabels = (decR.match(/<span class="evt">[^<]*<\/span>/g) || []).filter(function (s) { return s.indexOf('재활센터') >= 0; });
  ok(decLabels.length === 1, '12월 달력에 재활센터 칸은 한 칸만', decLabels.length);
  app.state.selDate = T; app.state.scY = 2026; app.state.scM = 11;
  app.rerender();
  shim.clickTab('sec-fortune');

  ok(window.__errs.length === 0, '마지막까지 window.__errs === []', window.__errs);

  return out.join('\n') + '\n__RESULT__' + JSON.stringify({ fails: fails });
})();
