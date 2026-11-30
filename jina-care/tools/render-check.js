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
  function text(s) { return String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); }
  var T = app.today;

  /* ── 첫 화면 ── */
  ok(Array.isArray(window.__errs) && window.__errs.length === 0, 'window.__errs === [] (그리는 중 오류 없음)', window.__errs);

  var order = ['#sec-fortune', '#sec-duck', '#sec-health', '#sec-weather', '#sec-schedule', '#sec-kids'];
  var orderOk = order.every(function (s) { return html(s).length > 100; });
  ok(orderOk, '여섯 구역이 모두 내용으로 그려짐', order.map(function (s) { return s + ':' + html(s).length; }).join(' '));

  ok(text(html('#sec-fortune')).indexOf('오늘의 운세') >= 0, '1) 운세 구역: 오늘의 운세');
  ok(text(html('#sec-fortune')).indexOf('戊申') >= 0, '1) 운세 구역: 오늘 일진 戊申');
  ok(text(html('#sec-fortune')).indexOf('내 사주 명식 보기') >= 0, '1) 운세 구역: 내 사주 명식 보기 버튼이 있음');
  ok(text(html('#sec-fortune')).indexOf('1986.3.23') < 0, '1) 운세 구역: 기본 화면에서는 사주 명식이 숨겨져 있음');
  shim.click('toggle-natal');
  var natHtml = text(html('#sec-fortune'));
  ok(natHtml.indexOf('내 사주 명식') >= 0, '버튼 클릭 시 사주 명식 카드 열림');
  ok(natHtml.indexOf('壬辰') >= 0 && natHtml.indexOf('편관') >= 0 && natHtml.indexOf('식신') >= 0,
     '명식에 시주 壬辰 · 편관 · 식신이 그대로 보임');
  ok(['丙','寅','辛','卯','壬','辰'].every(function (c) { return natHtml.indexOf(c) >= 0; }), '명식에 丙寅·辛卯·壬辰 글자가 모두 있음');
  shim.click('toggle-natal');
  ok(text(html('#sec-fortune')).indexOf('1986.3.23') < 0, '다시 누르면 사주 명식 닫힘');
  ok(text(html('#sec-duck')).indexOf('자기객관화 질문') >= 0, '2) 덕담 구역: 자기객관화 질문');
  ok(text(html('#sec-duck')).indexOf('사실 1줄') >= 0, '2) 덕담 구역: 사실/마음 기록');
  ok(text(html('#sec-duck')).indexOf('10분 멈춤') >= 0, '2) 덕담 구역: 10분 멈춤');
  var duckTop = text(html('#sec-duck'));
  ok(duckTop.indexOf('오늘의 위인 명언') >= 0, '2) 덕담 구역: 오늘의 위인 명언 카드');
  ok(duckTop.indexOf('— ') >= 0 && duckTop.indexOf('『') >= 0, '2) 덕담 구역: 말한 이와 작품명이 함께 보임');
  var qBefore = app.state.quoteIdx, qHtmlBefore = text(html('#sec-duck'));
  shim.click('quote-next');
  ok(app.state.quoteIdx !== qBefore && text(html('#sec-duck')) !== qHtmlBefore, '다른 명언 보기 ↻ 로 다음 명언으로 넘어감', [qBefore, app.state.quoteIdx]);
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
  ok(html('#sec-schedule').indexOf('class="evt"') >= 0, '스케줄: 개인 일정 이름이 달력 칸에 표시');
  ok(html('#sec-schedule').indexOf('12월 5일 (토)') >= 0 || cal.indexOf('12월 5일') >= 0, '스케줄: 다음 생리 12/5 요약');
  ok(cal.indexOf('D-5') >= 0, '스케줄: D-5 카운트');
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
  shim.click('check', { 'data-id': 'water' });
  ok(app.store().checks[T].indexOf('water') >= 0, '건강 체크 저장');
  shim.input('[data-sym="gas"]', '3', { sym: 'gas' });
  ok(app.store().sym[T].gas === 3, '증상 기록 저장', app.store().sym[T].gas);
  shim.input('#obj-fact', '연락이 오지 않았다');
  shim.input('#obj-feel', '서운했다');
  shim.click('obj-save');
  ok(app.store().obj[T].fact === '연락이 오지 않았다' && app.store().obj[T].feel === '서운했다', '사실/마음 기록 저장');
  shim.click('pause-step', { 'data-id': 'fact' });
  ok((app.store().pause[T].steps || []).indexOf('fact') >= 0, '10분 멈춤 단계 저장');
  shim.click('view', { 'data-v': 'week' });
  ok(text(html('#sec-fortune')).indexOf('금주') >= 0, '금주 운세 전환');
  shim.click('view', { 'data-v': 'month' });
  ok(text(html('#sec-fortune')).indexOf('己亥') >= 0, '월 운세 전환 (己亥月)');
  shim.click('view', { 'data-v': 'day' });

  /* ── localStorage 저장/복원 ── */
  var raw = localStorage.getItem('jinacare.v1');
  ok(!!raw && raw.indexOf('지금 알림 확인용') >= 0, 'localStorage에 저장됨');
  var parsed = JSON.parse(raw);
  ok(parsed.period && parsed.period.records.length === 6, '생리 기록 6건이 함께 저장됨', parsed.period && parsed.period.records.length);

  ok(window.__errs.length === 0, '마지막까지 window.__errs === []', window.__errs);

  return out.join('\n') + '\n__RESULT__' + JSON.stringify({ fails: fails });
})();
