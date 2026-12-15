/* tools/verify.js — 요양법 노트 자체 점검 (quickjs + tools/dom-shim.js)
   ① 법령 데이터(장·조·본문) ② 화면 렌더(홈·조문·카드·OX·모의고사) ③ 빈칸 가리기
   ④ OX 정답/오답 흐름과 오답노트 ⑤ 모의고사 채점·과락·최고점 ⑥ 저장·복원 */
(function () {
  'use strict';

  var G = globalThis;
  var YL = G.__yl;
  var LAW = G.YOYANG_LAW;
  var CARDS = G.YOYANG_CARDS;
  var QUIZ = G.YOYANG_QUIZ;
  var OUT = [];
  var fails = 0;

  function ok(cond, msg) {
    OUT.push((cond ? 'PASS ' : 'FAIL ') + msg);
    if (!cond) fails += 1;
  }
  function count(html, needle) { return String(html).split(needle).length - 1; }
  function has(html, needle) { return String(html).indexOf(needle) >= 0; }
  function text(html) {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  }
  function screen(tab) { YL.ui.screen = 'tab'; YL.ui.tab = tab; YL.render(); return G.__els.view.innerHTML; }
  function reset() {
    G.localStorage.removeItem('yoyanglaw_v1');
    YL.state.days = {};
    YL.state.wrong = [];
    YL.state.seen = {};
    YL.state.exams = {};
    YL.state.mockBest = 0;
  }

  /* ================= ① 법령 데이터 ================= */
  var arts = [];
  LAW.chapters.forEach(function (c) { c.articles.forEach(function (a) { arts.push(a); }); });
  ok(LAW.chapters.length === 13, '장 13개 (' + LAW.chapters.length + ')');
  ok(arts.length === 94, '조문 94개 (' + arts.length + ')');
  ok(LAW.meta.enforced.indexOf('2026. 11. 27') >= 0, '시행일 2026.11.27. 표기');

  var labels = {};
  var dup = 0, noTitle = 0, noBody = 0, emptyTitle = 0;
  arts.forEach(function (a) {
    if (labels[a.label]) dup += 1;
    labels[a.label] = 1;
    if (!a.title) noTitle += 1;
    if (!a.lines.length) noBody += 1;
    a.lines.forEach(function (l) { if (!l.t) emptyTitle += 1; });
  });
  ok(dup === 0, '조문 번호 중복 없음');
  ok(noBody === 0, '본문 없는 조문 없음');
  ok(noTitle <= 2, '제목 없는 조문 2개 이하 (제32조·제70조 삭제분) — ' + noTitle);

  /* 2024~2026 개정 핵심 조문이 실제로 들어 있는지 */
  function art(label) { return YL.findArticle(label); }
  function body(label) {
    var a = art(label);
    return a ? a.lines.map(function (l) { return l.t; }).join(' ') : '';
  }
  ok(/소프트웨어를 포함한다/.test(body('제23조')), '제23조: 기타재가급여 용구에 소프트웨어 포함');
  ok(/통합재가서비스/.test(body('제23조')), '제23조: 통합재가서비스 규정');
  ok(/통합재가서비스/.test(body('제23조')) && /제1항제1호가목에서 마목까지/.test(body('제23조')), '제23조: 통합재가서비스 범위(가목~마목)');
  ok(/국\s?·\s?공립 장기요양기관을 확충/.test(body('제4조')), '제4조: 국·공립 장기요양기관 확충');
  ok(/시정을 신청할 수 있다/.test(body('제35조의4')), '제35조의4: 장기요양요원 시정신청권');
  ok(/특별자치시장\s?·\s?특별자치도지사\s?·\s?시장\s?·\s?군수\s?·\s?구청장에게 그 시정을 신청/.test(body('제35조의4')), '제35조의4: 시정신청 상대는 지자체장');
  ok(/10명 이하/.test(body('제53조의2')), '제53조의2: 급여심사위원회 10명 이하');
  ok(/50명 이내/.test(body('제55조')), '제55조: 심사위원회 50명 이내');
  ok(/제2차 납부의무/.test(body('제43조의2')), '제43조의2: 제2차 납부의무');
  ok(/과점주주/.test(body('제43조의2')) && /무한책임사원/.test(body('제43조의2')), '제43조의2: 무한책임사원·과점주주');
  ok(/중장기 재정 전망 및 운영/.test(body('제6조')), '제6조: 중장기 재정 전망·운영 항목');
  ok(/보험료 부과체계에 관한 사항/.test(body('제6조')), '제6조: 보험료 부과체계 항목');
  ok(/국회 소관 상임위원회에 보고/.test(body('제6조')), '제6조: 국회 보고 의무');
  ok(/소수점 이하 다섯째자리에서 반올림/.test(body('제9조')), '제9조: 보험료율 비율 반올림');
  ok(/제91조의2/.test(body('제64조')), '제64조: 제91조의2 준용');
  ok(/1,000원 미만/.test(body('제66조의3')), '제66조의3: 소액 처리 1,000원');
  ok(/100분의 20/.test(body('제58조')), '제58조: 국가부담 100분의 20');

  /* 숫자 정확성 표본 점검 */
  var NUM = [
    ['제16조', '30일 이내'], ['제20조', '30일까지'], ['제32조의3', '6년'],
    ['제32조의4', '90일 전까지'], ['제33조의2', '60일 이상'], ['제36조', '30일까지'],
    ['제37조의2', '2억원 이하'], ['제40조', '100분의 60'], ['제55조', '90일 이내'],
    ['제56조', '90일 이내'], ['제19조', '최소 1년']
  ];
  NUM.forEach(function (pair) {
    var b = body(pair[0]).replace(/\s+/g, ' ');
    ok(b.indexOf(pair[1]) >= 0, pair[0] + ' 에 "' + pair[1] + '" 포함');
  });

  /* ================= ② 카드·퀴즈 데이터 ================= */
  ok(CARDS.cards.length >= 64, '암기카드 64장 이상 (' + CARDS.cards.length + ')');
  var cats = {};
  CARDS.cards.forEach(function (c) { cats[c.cat] = (cats[c.cat] || 0) + 1; });
  ok(Object.keys(cats).length === CARDS.cats.length, '카드 카테고리 5종 모두 사용');
  var cardBad = CARDS.cards.filter(function (c) { return !c.q || !c.a || !c.note; }).length;
  ok(cardBad === 0, '카드 질문·답·근거 누락 없음');

  ok(QUIZ.ox.length >= 50, 'OX 50문항 이상 (' + QUIZ.ox.length + ')');
  var oxBad = QUIZ.ox.filter(function (x) { return typeof x.a !== 'boolean' || !x.q || !x.why || !x.ref; }).length;
  ok(oxBad === 0, 'OX 정답형·해설·근거 누락 없음');
  var chKeys = {};
  LAW.chapters.forEach(function (c) { chKeys[c.key] = 1; });
  var oxChBad = QUIZ.ox.filter(function (x) { return !chKeys[x.ch]; }).length;
  ok(oxChBad === 0, 'OX 장 분류가 실제 장과 일치');

  var examTotal = QUIZ.exams.reduce(function (n, e) { return n + e.questions.length; }, 0);
  ok(QUIZ.exams.length === 2 && examTotal >= 40, '모의고사 2회분·40문항 이상 (' + examTotal + ')');
  QUIZ.exams.forEach(function (e) {
    ok(e.questions.length === 20, e.id + '회 20문항');
    var bad = e.questions.filter(function (q) {
      return q.opts.length !== 4 || q.a < 0 || q.a > 3 || !q.why || !q.ref ||
        new Set(q.opts).size !== 4;
    }).length;
    ok(bad === 0, e.id + '회 선택지 4개·정답·해설·보기 중복 없음');
  });

  /* ================= ③ 화면 렌더 ================= */
  reset();
  var HOME = screen('home');
  ok(has(G.__els['hud-slot'].innerHTML, '요양법 노트'), '상단 HUD: 제목');
  ok(has(HOME, '오늘도 한 조문'), '홈: 인사 카드');
  ok(has(HOME, '오늘 푼 문제') && has(HOME, 'OX 정답률') && has(HOME, '모의고사 최고'), '홈: 학습 현황 3종');
  ok(has(HOME, '최근 개정 하이라이트'), '홈: 최근 개정 배지');
  ok(has(HOME, '통합재가서비스') && has(HOME, '제2차 납부의무'), '홈: 개정 하이라이트 내용');

  var LAWC = screen('law');
  ok(has(LAWC, '빈칸 가리기'), '조문: 빈칸 토글');
  ok(has(LAWC, '제1장'), '조문: 장 선택 칩');
  YL.ui.ch = 'c4'; YL.ui.openArt = '제23조'; LAWC = screen('law');
  ok(has(LAWC, '통합재가서비스') && has(LAWC, '소프트웨어'), '조문: 펼친 조문 본문 렌더');

  YL.ui.ch = 'c6'; YL.ui.openArt = null; YL.ui.blanks = true; LAWC = screen('law');
  ok(has(LAWC, 'blanks-on'), '조문: 빈칸 모드 클래스');
  var bkCount = count(LAWC, 'class="bk"');
  ok(bkCount > 20, '조문: 가릴 빈칸 span 생성 (' + bkCount + ')');
  ok(has(YL.blankify('30일 이내에 100분의 20을 공단이'), '<i class="bk">30일</i>'), '빈칸: "30일" 마스킹');
  ok(has(YL.blankify('100분의 20'), '<i class="bk">100분의 20</i>'), '빈칸: "100분의 20" 마스킹');

  var search = YL.ui.q; YL.ui.q = '과징금'; LAWC = screen('law');
  ok(has(LAWC, '제37조의2'), '조문: 검색 "과징금" → 제37조의2');
  YL.ui.q = search;

  var CARDC = screen('cards');
  ok(has(CARDC, 'flash-front') && has(CARDC, '카드를 누르면'), '카드: 앞면 렌더');
  YL.act('flip'); CARDC = screen('cards');
  ok(has(CARDC, 'flash flip') || has(CARDC, 'flip'), '카드: 뒤집기');
  ok(Object.keys(YL.state.seen).length === 1, '카드: 본 카드 기록');
  YL.act('card-next');
  ok(YL.ui.cardIdx === 1, '카드: 다음 카드 이동');
  YL.ui.cardCat = 'com'; CARDC = screen('cards');
  ok(has(CARDC, '위원회'), '카드: 위원회 카테고리 필터');
  YL.ui.cardCat = 'all';

  var OXC = screen('ox');
  ok(has(OXC, '10문항 시작하기'), 'OX: 시작 화면');
  YL.act('oxcat', { key: 'all' });
  YL.act('ox-start');
  OXC = screen('ox');
  ok(has(OXC, '1 / 10문항'), 'OX: 10문항 세트 시작');
  ok(YL.ui.oxSet.length === 10, 'OX: 문제 10개 구성');
  YL.ui.oxSet = null; YL.act('oxcat', { key: 'c1' });
  var OXC1; YL.ui.oxSet = null; OXC1 = screen('ox');
  ok(has(OXC1, '문항 시작하기'), 'OX: 장별 시작 버튼');
  YL.act('ox-start');
  ok(YL.ui.oxSet.length <= 10, 'OX: 문항이 적은 장은 있는 만큼만 출제 (' + YL.ui.oxSet.length + ')');
  YL.ui.oxSet = null; YL.act('oxcat', { key: 'all' }); YL.act('ox-start');

  /* 정답 흐름 */
  var q0 = YL.ui.oxSet[0];
  YL.act('ox-answer', { v: String(q0.a) });
  var d0 = YL.state.days[Object.keys(YL.state.days)[0]];
  ok(d0.ox === 1 && d0.oxOk === 1, 'OX: 정답이면 오늘 기록 +1');
  ok(YL.state.wrong.length === 0, 'OX: 정답은 오답노트에 안 쌓임');
  YL.act('ox-next');
  ok(YL.ui.oxIdx === 1, 'OX: 다음 문제로 이동');

  /* 오답 흐름 */
  var q1 = YL.ui.oxSet[1];
  YL.act('ox-answer', { v: String(!q1.a) });
  ok(YL.state.wrong.length === 1, 'OX: 오답은 오답노트에 저장');
  ok(YL.state.wrong[0].ref === q1.ref, 'OX: 오답노트에 근거 조문 저장');
  var d1 = YL.state.days[Object.keys(YL.state.days)[0]];
  ok(d1.ox === 2 && d1.oxOk === 1, 'OX: 오답이면 정답률 분모만 증가');

  var WC = (function () { YL.ui.screen = 'wrong'; YL.render(); return G.__els.view.innerHTML; })();
  ok(has(WC, '오답노트') || has(WC, '지우기'), '오답노트: 화면 렌더');
  ok(has(WC, q1.ref), '오답노트: 근거 조문 표시');
  YL.act('wrong-del', { i: '0' });
  ok(YL.state.wrong.length === 0, '오답노트: 개별 삭제');
  YL.ui.screen = 'tab'; YL.ui.tab = 'home';

  /* ================= ④ 모의고사 ================= */
  reset();
  var EXC = screen('exam');
  ok(has(EXC, '실전 모의고사 1회') && has(EXC, '실전 모의고사 2회'), '모의고사: 2회분 목록');
  ok(has(EXC, '20문항 · 20분'), '모의고사: 20문항·20분 표기');

  /* 만점 */
  YL.startExam('A');
  ok(YL.ui.screen === 'exam-run', '모의고사: 응시 화면 진입');
  ok(YL.ui.exam.left === 20 * 60, '모의고사: 타이머 20분(1200초)');
  var exA = QUIZ.exams[0];
  var RUN = G.__els.view.innerHTML;
  ok(has(RUN, '⏳ 20:00'), '모의고사: 남은 시간 표시');
  ok(count(RUN, 'class="opt') === 4, '모의고사: 선택지 4개 렌더');
  exA.questions.forEach(function (q, i) { YL.ui.exam.answers[i] = q.a; });
  YL.submitExam(false);
  ok(YL.ui.screen === 'exam-result', '모의고사: 채점 후 결과 화면');
  ok(YL.ui.result.score === 100, '모의고사: 만점 100점 (' + YL.ui.result.score + ')');
  ok(YL.state.mockBest === 100, '모의고사: 최고점 갱신');
  ok(YL.state.wrong.length === 0, '모의고사: 만점이면 오답노트 없음');
  var RES = G.__els.view.innerHTML;
  ok(has(RES, '목표 90점 달성'), '모의고사: 목표 90점 배지');
  ok(count(RES, 'review-item') === 20, '모의고사: 20문항 해설');

  /* 과락 */
  YL.startExam('B');
  var exB = QUIZ.exams[1];
  exB.questions.forEach(function (q, i) { YL.ui.exam.answers[i] = (q.a + 1) % 4; });
  YL.submitExam(false);
  ok(YL.ui.result.score === 0, '모의고사: 전부 오답이면 0점');
  ok(YL.state.wrong.length === 20, '모의고사: 오답 20개 저장');
  var RES2 = G.__els.view.innerHTML;
  ok(has(RES2, '과락'), '모의고사: 과락 표시');
  ok(YL.state.mockBest === 100, '모의고사: 최고점은 유지');

  /* 절반 */
  reset();
  YL.startExam('A');
  exA.questions.forEach(function (q, i) { YL.ui.exam.answers[i] = i < 12 ? q.a : (q.a + 1) % 4; });
  YL.submitExam(false);
  ok(YL.ui.result.score === 60, '모의고사: 12/20 = 60점 (' + YL.ui.result.score + ')');
  ok(YL.state.wrong.length === 8, '모의고사: 틀린 8문항만 오답노트');

  /* ================= ⑤ 저장·복원 ================= */
  var raw = G.localStorage.getItem('yoyanglaw_v1');
  ok(!!raw, '저장: localStorage 기록');
  var parsed = JSON.parse(raw);
  ok(parsed.exams && parsed.exams.A && parsed.exams.A.tries >= 1, '저장: 응시 기록 포함');
  ok(parsed.wrong.length === 8, '저장: 오답노트 포함');

  /* ================= 결과 ================= */
  G.__VERIFY_RESULT = {
    fails: fails,
    pass: OUT.filter(function (l) { return l.indexOf('PASS') === 0; }).length,
    lines: OUT
  };
})();
