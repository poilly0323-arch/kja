/* tools/verify.js — 면접 암기 노트 자체 점검 (quickjs)
   data.js, app.js 를 먼저 읽은 뒤 이 파일을 실행하면 globalThis.__report 가 채워집니다. */
(function () {
  'use strict';

  var G = globalThis;
  var IP = G.IP;
  var out = [];
  var fails = 0;

  function ok(cond, msg) {
    if (cond) { out.push('  ✔ ' + msg); }
    else { out.push('  ✘ ' + msg); fails++; }
  }
  function eq(a, b, msg) {
    var same = String(a) === String(b);
    if (same) { out.push('  ✔ ' + msg); }
    else {
      out.push('  ✘ ' + msg + '\n      기대: ' + String(b).slice(0, 120) + '\n      실제: ' + String(a).slice(0, 120));
      fails++;
    }
  }
  function sec(t) { out.push('\n[' + t + ']'); }
  function count(hay, needle) {
    var n = 0, i = 0;
    hay = String(hay || ''); needle = String(needle);
    while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
    return n;
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function unesc(s) {
    return String(s).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
  function unblank(html, byKey) {
    return unesc(String(html).replace(/<button[^>]*data-key="([^"]*)"[^>]*>[\s\S]*?<\/button>/g, function (all, key) {
      return (byKey && byKey[key]) ? byKey[key].ans : '';
    }).replace(/<[^>]+>/g, ''));
  }
  function byKeyOf(plan) {
    var m = {};
    for (var i = 0; i < plan.blanks.length; i++) { m[plan.blanks[i].key] = plan.blanks[i]; }
    return m;
  }

  /* ---------- 사진 원문 (손글씨 수정 반영) ---------- */
  var CANON = [
    ['안녕하세요. 노인복지관, 보훈지청, 사례관리 현장에서 다양한 경험을 쌓아 온 사회복지사 김진아입니다.',
      '저는 어르신들이 편안하게 마음을 여시도록 따뜻하게 대화하고 경청하는 스킬을 제 강점이라고 생각합니다. 올해 7월부터는 춘천시치매안심센터에서 조기검진 업무를 직접 수행해 왔습니다. 그래서 채용 즉시 검진 업무에 투입될 수 있습니다. 믿고 함께 일할 수 있는 직원으로 함께 해야할 일이 생기면 열린마음과 긍정적인 자세로 성실히 임하겠습니다. 감사합니다.'],
    ['민원 응대에서는 민원인의 욕구를 파악하고, 어려움에 공감하며, 필요한 정보를 정확하고 어르신들이 이해할 수 있도록 안내하는 것이 중요하다고 생각합니다.',
      '도움을 구하러 오신 분들이기 때문에 먼저 경청으로 요구를 확인하고, 업무 매뉴얼을 정확하게 숙지해 필요한 정보를 드리겠습니다. 제공할 수 없는 서비스를 요구하시거나 감정적인 호소가 길어지는 민원인께는 적절히 경청하고 공감해 드린 뒤, 관내에서 이용할 수 있는 서비스 기관을 폭넓게 확인해 안내하겠습니다.',
      '그래도 제가 해결할 수 없는 부분은 혼자 판단하지 않고, 부족한 점을 솔직히 말씀드린 뒤 선임에게 도움을 요청해 끝까지 책임 있게 처리하겠습니다.'],
    ['치매안심센터는 어르신과 가족이 지역사회 안에서 치매로부터 안전하게 살아갈 수 있도록 예방부터 돌봄까지 원스톱으로 지원하는 기관입니다.',
      '구체적으로는 만 60세 이상 춘천시민을 대상으로 조기검진을 실시하고, 진단 어르신께는 치료비·조호물품 지원과 함께 지문 등록 및 배회감지기 보급으로 실종을 예방합니다. 아울러 장기요양서비스 미이용 어르신을 위한 인지자극 쉼터 프로그램과, 돌봄 가족을 위한 \'헤아림\' 교실 및 자조모임을 운영하며 치매 중증화 방지와 가족의 돌봄 부담 경감에 힘쓰고 있습니다.'],
    ['치매 조기검진은 치매를 일찍 발견해 적절한 치료와 관리로 중증화를 늦추고, 삶의 질을 높이기 위해 진행합니다. 검진은 총 3단계로 이루어집니다.',
      '1단계는 인지선별검사로 약 15분 정도가 소요됩니다. 이 검사에서 인지저하 의심군으로 분류된 분들은 2단계 진단검사로 이어집니다. 약 1시간 30분 동안 신경인지검사를 통해 전문의 진찰을 진행합니다. 춘천시치매안심센터는 강원대학교병원, 한림대학교춘천성심병원의 신경과 전문의와 협진하고 있습니다. 3단계는 병원에서 정확한 원인을 파악하기 위해 감별검사를 추가로 진행합니다.'],
    ['조기검진 업무의 대표적인 애로사항은 치매에 대한 낙인감 때문에 검진을 거부하시는 경우와, 어르신이 설명이나 행정 절차를 이해하기 어려워하시는 경우라고 생각합니다.',
      '실제로 검진을 권해 드리면 치매 판정이 두려워 피하시는 분들이 종종 계셨고, 인지저하 의심군으로 안내받으면 먼저 부정부터 하시는 분들도 계셨습니다. 이럴 때는 치매를 찾아내는 검사가 아니라 "100세 시대를 대비해 뇌 건강을 미리 챙기는 검진"이라는 긍정적인 프레임으로 상담하는 것이 효과적이었습니다.',
      '또한 난청이 있는 어르신은 검사 결과 설명을 어려워하셔서, 증폭기와 큰 글씨 안내문 같은 시각 자료를 활용해 소통에 오해가 없도록 하겠습니다.',
      '마지막으로 업무 인계와 소통도 중요한 부분이라고 생각합니다. 상담 내용을 상담일지에 명료히 기록해, 다음 담당자가 업무를 무리없이 할 수 있도록 하겠습니다.']
  ];

  /* ---------- 0. 환경 ---------- */
  sec('0. 준비');
  ok(!!IP, 'app.js 가 IP 전역을 만들었다');
  if (!IP) {
    G.__report = out.join('\n') + '\n\nRESULT FAIL';
    return;
  }
  var QS = IP.DATA.questions;
  eq(QS.length, 15, '문항이 15개다');
  ok(G.__html('app').length > 0, '첫 화면이 그려졌다 (app.innerHTML 비어있지 않음)');

  /* ---------- 1. 원문 정확성 ---------- */
  sec('1. 사진 원문 · 손글씨 수정 반영');
  for (var i = 0; i < 5; i++) {
    eq(IP.textOf(i), CANON[i].join('\n'), 'Q' + (i + 1) + ' 본문이 사진과 한 글자도 다르지 않다');
  }
  var q2 = IP.textOf(1);
  ok(q2.indexOf('어르신들이 이해할 수 있도록 안내하는') !== -1, 'Q2: 손글씨 "어르신들이 이해할 수 있도록" 반영');
  ok(q2.indexOf('신속하게') === -1, 'Q2: 취소선 그은 "신속하게" 는 들어가지 않았다');
  ok(q2.indexOf('제 업무에 있어서는') === -1, 'Q2: 취소선 그은 "제 업무에 있어서는" 은 들어가지 않았다');
  ok(IP.textOf(0).indexOf('함께 해야할 일이 생기면 열린마음과 긍정적인 자세로') !== -1, 'Q1: "함께" 손글씨 반영');
  ok(IP.textOf(3).indexOf('약 1시간 30분') !== -1 && IP.textOf(3).indexOf('약 15분') !== -1, 'Q4: 15분 · 1시간 30분 숫자');
  ok(IP.textOf(2).indexOf('만 60세 이상') !== -1 && IP.textOf(2).indexOf('헤아림') !== -1, 'Q3: 만 60세 이상 · 헤아림');
  ok(IP.textOf(4).indexOf('100세 시대를 대비해 뇌 건강을 미리 챙기는 검진') !== -1, 'Q5: "100세 시대 ... 검진" 프레임');
  ok(IP.textOf(4).indexOf('증폭기와 큰 글씨 안내문') !== -1, 'Q5: 증폭기 · 큰 글씨 안내문');

  /* ---------- 2. 뼈대 ---------- */
  sec('2. 핵심 뼈대');
  for (var s = 0; s < 5; s++) {
    var sk = QS[s].skeleton;
    ok(sk.length >= 3 && sk.length <= 4, 'Q' + (s + 1) + ' 뼈대가 ' + sk.length + '단계 (3~4)');
    var allIn = true;
    for (var k = 0; k < sk.length; k++) { if (!sk[k].k || !sk[k].v) allIn = false; }
    ok(allIn, 'Q' + (s + 1) + ' 뼈대 항목에 키워드·설명이 모두 있다');
  }
  ok(IP.flowLine(0) === '경험 → 강점 → 즉시 투입 → 자세', 'Q1 흐름: ' + IP.flowLine(0));

  /* ---------- 3. 빈칸 ---------- */
  sec('3. 빈칸 뚫기 (2단계)');
  for (var q = 0; q < 5; q++) {
    var paras = IP.parasOf(q);
    for (var lv = 1; lv <= 2; lv++) {
      var plan = IP.renderBlanked(q, lv);
      ok(plan.total > 0, 'Q' + (q + 1) + ' L' + lv + ' 빈칸 ' + plan.total + '개 생성');
      // 되돌리면 원문과 같아야 한다 (겹침·누락 없음)
      var rebuilt = [];
      var byKey = byKeyOf(plan);
      for (var p = 0; p < plan.htmls.length; p++) { rebuilt.push(unblank(plan.htmls[p], byKey)); }
      eq(rebuilt.join('\n'), paras.join('\n'), 'Q' + (q + 1) + ' L' + lv + ' 빈칸을 되돌리면 원문과 같다');
      // 모든 빈칸의 답이 본문에 실제로 있다
      var missingAns = 0;
      for (var b = 0; b < plan.blanks.length; b++) {
        if (IP.textOf(q).indexOf(plan.blanks[b].ans) === -1) missingAns++;
      }
      eq(missingAns, 0, 'Q' + (q + 1) + ' L' + lv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    ok(IP.renderBlanked(q, 2).total > 0, 'Q' + (q + 1) + ' 2단계에 빈칸이 있다');
    var len = IP.textOf(q).replace(/\n/g, '').length;
    var c1 = 0, c2 = 0;
    IP.renderBlanked(q, 1).blanks.forEach(function (b) { c1 += b.len; });
    IP.renderBlanked(q, 2).blanks.forEach(function (b) { c2 += b.len; });
    ok(c2 / len >= 0.45 && c2 > c1 * 2,
      'Q' + (q + 1) + ' 2단계는 문장 절반 이상을 가린다 (' + Math.round(c1 / len * 100) + '% → ' + Math.round(c2 / len * 100) + '%)');
  }
  // 힌트 규칙
  ok(IP.chosung('노인복지관') === 'ㄴㅇㅂㅈㄱ', '초성 힌트: 노인복지관 → ' + IP.chosung('노인복지관'));
  ok(IP.chosung('15분') === '15ㅂ', '초성 힌트는 숫자를 살린다: 15분 → ' + IP.chosung('15분'));
  var p1 = IP.renderBlanked(0, 1);
  ok(p1.htmls.join('').indexOf('<span class="blank-hint">ㄴㅇㅂㅈㄱ</span>') !== -1, '1단계 칩은 초성 힌트를 보여준다');
  var p2 = IP.renderBlanked(0, 2);
  ok(p2.blanks[0].hint.indexOf('…') !== -1, '2단계 칩은 첫 단어 힌트 (예: ' + p2.blanks[0].hint + ')');

  /* ---------- 4. 화면 동작 ---------- */
  sec('4. 화면 · 홈');
  IP.goHome();
  var home = IP.html();
  eq(count(home, 'class="qcard-btn"'), 15, '홈에 문항 카드 15개');
  ok(home.indexOf('면접 <span>암기</span> 노트') !== -1, '홈 제목');
  ok(home.indexOf('외운 질문') !== -1, '홈 진행 표시');
  ok(home.indexOf('이렇게 외워요') !== -1, '홈 4단계 안내');
  for (var t = 0; t < 5; t++) { ok(home.indexOf(esc(QS[t].title)) !== -1, '홈에 "' + QS[t].title + '" 카드'); }

  sec('5. 1단계 읽기');
  IP.openQ(0);
  var read = IP.html();
  eq(IP.state.step, 1, '문항을 열면 1단계(읽기)');
  var rp = IP.parasOf(0);
  for (var r = 0; r < rp.length; r++) { ok(read.indexOf(esc(rp[r])) !== -1, '읽기 화면에 본문 문단 ' + (r + 1)); }
  ok(read.indexOf('핵심 뼈대') !== -1, '읽기 화면에 뼈대 카드');
  ok(read.indexOf('경험') !== -1 && read.indexOf('즉시 투입') !== -1, '뼈대 키워드가 화면에 보인다');
  ok(read.indexOf('1 / 15') !== -1, '문항 번호 표시');

  sec('6. 2단계 빈칸①');
  IP.setStep(2);
  var bl = IP.html();
  var plan1 = IP.renderBlanked(0, 1);
  eq(count(bl, '<button type="button" class="blank'), plan1.total, '빈칸 칩이 모두 그려졌다');
  ok(bl.indexOf('class="blank on"') === -1, '처음에는 모두 가려져 있다');
  ok(bl.indexOf(esc('노인복지관')) === -1, '가려진 답은 화면에 나오지 않는다');
  var k0 = plan1.blanks[0].key;
  IP.toggleBlank(k0);
  var bl2 = IP.html();
  ok(bl2.indexOf('class="blank on"') !== -1, '빈칸을 누르면 열린다');
  ok(bl2.indexOf(esc(plan1.blanks[0].ans)) !== -1, '연 칩에 정답이 보인다 (' + plan1.blanks[0].ans + ')');
  eq(IP.revealedCount(0, 1).open, 1, '확인한 빈칸 수 1');
  IP.toggleBlank(k0);
  eq(IP.revealedCount(0, 1).open, 0, '한 번 더 누르면 다시 가려진다');

  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, plan1.total, '"전체 보기" 로 모두 열린다');
  ok(IP.html().indexOf('class="blank on"') !== -1, '전체 보기 화면 반영');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '"전체 가리기" 로 모두 닫힌다');

  sec('7. 3단계 빈칸② (반쪽 가리기)');
  IP.setStep(3);
  var b2 = IP.html();
  eq(IP.state.step, 3, '3단계로 이동');
  var plan2 = IP.renderBlanked(0, 2);
  eq(count(b2, '<button type="button" class="blank'), plan2.total, '2단계 빈칸 칩 개수 일치');
  ok(b2.indexOf('문장 절반이 가려져 있어요') !== -1, '2단계 안내 문구');
  ok(b2.indexOf('…') !== -1, '첫 단어 힌트 표시');

  sec('8. 4단계 실전');
  IP.setStep(4);
  var sp = IP.html();
  eq(IP.state.step, 4, '4단계로 이동');
  ok(sp.indexOf(esc(QS[0].question)) !== -1, '면접 질문만 크게 보여준다');
  ok(sp.indexOf('0:00') !== -1, '타이머 0:00');
  ok(sp.indexOf('목표 1:00') !== -1, '목표 시간 표시');
  ok(sp.indexOf('0.85x 느리게') !== -1 && sp.indexOf('1.0x 보통') !== -1, 'TTS 속도 0.85x / 1.0x');
  ok(sp.indexOf('질문 듣기') !== -1 && sp.indexOf('모범답변 듣기') !== -1, 'TTS 질문·답변 듣기');
  ok(sp.indexOf('말해보기') !== -1, '음성인식 버튼');
  ok(sp.indexOf('외웠어요') !== -1, '숙달도 체크 버튼');
  ok(sp.indexOf('이 브라우저는 미지원') !== -1, '음성인식 미지원 환경에서도 안내만 하고 멈추지 않는다');
  ok(sp.indexOf(esc(CANON[0][1]).slice(0, 20)) === -1, '실전 화면에는 답변 전문이 노출되지 않는다');

  IP.doAct('hint');
  ok(IP.html().indexOf('뼈대 힌트 접기') !== -1, '뼈대 힌트 펼침');
  ok(IP.html().indexOf('즉시 투입') !== -1, '힌트에 뼈대 내용');
  IP.doAct('hint');
  ok(IP.html().indexOf('뼈대 힌트 보기') !== -1, '뼈대 힌트 접힘');

  /* ---------- 9. 타이머 ---------- */
  sec('9. 타이머');
  eq(IP.formatTime(0), '0:00', 'formatTime(0)');
  eq(IP.formatTime(75), '1:15', 'formatTime(75)');
  IP.doAct('timerToggle');
  ok(IP.state.timerOn === true, '타이머 시작');
  G.__tick(65);
  eq(IP.state.elapsed, 65, '65초 경과');
  ok(G.__el('timer').textContent === '1:05', '화면에 1:05 표시');
  IP.doAct('timerToggle');
  ok(IP.state.timerOn === false, '타이머 멈춤');
  eq(IP.store.best[QS[0].id], 65, '최근 기록 저장 (65초)');
  IP.doAct('timerReset');
  eq(IP.state.elapsed, 0, '초기화');

  /* ---------- 10. 문구 편집 ---------- */
  sec('10. 문구 편집 & 되돌리기');
  IP.setStep(1);
  IP.doAct('edit');
  ok(IP.html().indexOf('id="editBox"') !== -1, '편집 상자 열림');
  ok(IP.html().indexOf('원본') !== -1, '원본 배지');
  G.__el('editBox').value = '안녕하세요. 사회복지사 김진아입니다.\n저는 경청을 가장 큰 강점으로 생각합니다.';
  IP.doAct('saveEdit');
  eq(IP.textOf(0), '안녕하세요. 사회복지사 김진아입니다.\n저는 경청을 가장 큰 강점으로 생각합니다.', '고친 문구가 저장됐다');
  ok(IP.isEdited(0) === true, '편집됨 표시');
  ok(IP.html().indexOf('내가 고친 문구') !== -1, '편집 배지 표시');
  var raw = G.__store[IP.DATA.storageKey];
  ok(!!raw && raw.indexOf('사회복지사 김진아입니다') !== -1, 'localStorage 에 저장됐다');
  ok(IP.html().indexOf('원본으로 되돌리기') !== -1, '되돌리기 버튼 노출');
  IP.doAct('resetEdit');
  eq(IP.textOf(0), CANON[0].join('\n'), '원본으로 되돌아왔다');
  ok(IP.isEdited(0) === false, '편집 표시 해제');

  /* ---------- 11. 숙달도 ---------- */
  sec('11. 숙달도 체크');
  IP.openQ(2);
  IP.setStep(4);
  IP.doAct('mastered');
  ok(IP.isMastered(2) === true, 'Q3 외웠어요 체크');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 15') !== -1, '홈 진행 1 / 15');
  IP.openQ(2);
  IP.setStep(4);
  IP.doAct('mastered');
  ok(IP.isMastered(2) === false, '다시 누르면 체크 해제');

  /* ---------- 12. 말하기 점수 ---------- */
  sec('12. 말하기 점수');
  var target = IP.textOf(3);
  eq(IP.scoreSpeech(target, target), 100, '똑같이 말하면 100점');
  eq(IP.scoreSpeech('', target), 0, '아무 말도 안 하면 0점');
  var mid = IP.scoreSpeech('치매 조기검진은 일찍 발견해서 중증화를 늦추는 겁니다.', target);
  ok(mid > 10 && mid < 90, '일부만 말하면 중간 점수 (' + mid + '점)');
  var miss = IP.missingTerms('치매 조기검진은 일찍 발견해서 중증화를 늦추는 겁니다.', 3);
  ok(miss.indexOf('15분') !== -1, '빠진 낱말에 "15분" 이 잡힌다');
  var miss2 = IP.missingTerms(target, 3);
  eq(miss2.length, 0, '전부 말하면 빠진 낱말 없음');

  /* ---------- 13. 저장 복원 ---------- */
  sec('13. 다시 열었을 때 복원');
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({
    v: 1, edits: { q5: '내가 고친 5번 답변' }, mastered: { q2: true, q4: true }, best: { q1: 71 }, lastQi: 3
  }));
  IP.load();
  eq(IP.textOf(4), '내가 고친 5번 답변', '저장된 편집이 복원된다');
  ok(IP.isMastered(1) === true && IP.isMastered(3) === true, '숙달 표시가 복원된다');
  eq(IP.store.best.q1, 71, '기록이 복원된다');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>2</b> / 15') !== -1, '홈 진행 2 / 15 로 복원');
  // 원래대로
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({ v: 1, edits: {}, mastered: {}, best: {}, lastQi: 0 }));
  IP.load();

  /* ---------- 14. 오류 ---------- */
  sec('14. 자바스크립트 오류');
  eq((G.__errs || []).length, 0, 'JS 오류 0건' + ((G.__errs || []).length ? ' → ' + G.__errs.join(' | ') : ''));

  ok(fails === 0, '전체 점검 통과');
  out.push('\n통과 ' + (out.filter(function (l) { return l.indexOf('✔') !== -1; }).length) + '항목 · 실패 ' + fails + '항목');
  G.__report = out.join('\n') + '\n\nRESULT ' + (fails === 0 ? 'OK' : 'FAIL');
})();
