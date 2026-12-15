/* tools/verify.js — 면접 암기 노트 자체 점검 (quickjs)
   data.js, app.js 를 먼저 읽은 뒤 이 파일을 실행하면 globalThis.__report 가 채워집니다.
   v8 — 「치매안심센터」·「인력개발원」 두 메뉴를 모두 점검합니다. */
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
  /* 지금 선택 표시(on)가 붙은 메뉴 버튼의 data-set 값 */
  function activeMenuSet(html) {
    var i = String(html).indexOf('class="menu-b on"');
    if (i < 0) return '';
    var mm = String(html).slice(i, i + 220).match(/data-set="([^"]+)"/);
    return mm ? mm[1] : '';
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

  /* ---------- 인력개발원 10문항에서 반드시 남아야 하는 문구 ---------- */
  var JOBS_KEYS = [
    ['강원지역본부의 사업 운영이 끊김 없이', '하나센터 도비 보조사업 실무', '수행기관과 어르신의 활동비 지급'],
    ["'사회 참여와 역량 발휘'로 연결하는 핵심 공공기관", '노인역량활용사업, 공동체사업단, 취업알선형', '디지털 접근성을 돕고 지역사회 통합돌봄'],
    ["'당일 대조와 체크리스트'로 행정 오류", 'G20 집행대장 합계와 월말 증빙 금액', '잔액과 누락 증빙 목록을 먼저 정리'],
    ["'눈높이에 맞춘 한 번 더 확인'", '큰 글씨 안내문을 함께 보며 한 단계씩', '가능한 대안과 필요한 보완 서류'],
    ['담당자분께서 일일이 설명하시는 수고를 가장 빨리', '영수증 대조, 공문 발송까지 늘 직접 손으로', '든든한 지원군이 되겠습니다'],
    ['수행기관과 어르신을 잇기 위해 얼마나 촘촘하게', '귀한 자리를 주셔서 감사합니다', '밝은 태도와 꼼꼼한 기록으로 강원지역본부'],
    ['기관의 기존 기준을 따르는 게 맞다고', '여쭤봐도 될까요?', '맡은 실행을 정확히 해내는 데 집중'],
    ['정해진 틀 안에서 차분하게 숫자와 서류', '하루씩 밀리지 않고 깔끔하게 맞춰졌을 때의 개운함', '체크리스트와 엑셀 서식을 다듬어 정확도'],
    ['사업 기간이나 계약 단위 프로젝트', '계약 기간 동안에는 맡은 업무를 끝까지 책임', '노인일자리 사업에 보탬이 되는 사람'],
    ["'마감 기한'과 '후속 지급이 걸린 일'", '엑셀의 필터와 정렬, SUM·COUNTIF', '진행 상황을 중간중간 공유해 실수를 막겠습니다']
  ];

  /* ---------- 0. 환경 ---------- */
  sec('0. 준비');
  ok(!!IP, 'app.js 가 IP 전역을 만들었다');
  if (!IP) {
    G.__report = out.join('\n') + '\n\nRESULT FAIL';
    return;
  }
  var QS = IP.DATA.questions;
  eq(QS.length, 15, '기본 세트(치매안심센터) 문항이 15개다');
  ok(G.__html('app').length > 0, '첫 화면이 그려졌다 (app.innerHTML 비어있지 않음)');
  eq(IP.SETS.length, 2, '세트가 2개다 (치매안심센터 · 인력개발원)');
  eq(IP.SETS[0].id + '/' + IP.SETS[1].id, 'dementia/jobs', '세트 id: dementia · jobs');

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

  /* ---------- 4. 화면 ---------- */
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
  ok(IP.html().indexOf('15문항 · 외운 1') !== -1, '메뉴 탭에 세트별 외운 수 표시');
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

  /* ================= 메뉴 전환 ================= */
  sec('13. 메뉴 — 두 세트 전환');
  IP.goHome();
  var mh = IP.html();
  eq(count(mh, 'class="menu-b'), 2, '홈 위쪽에 메뉴 버튼 2개 (치매안심센터 · 인력개발원)');
  ok(mh.indexOf('data-act="menu" data-set="dementia"') !== -1, '치매안심센터 탭이 있다');
  ok(mh.indexOf('data-act="menu" data-set="jobs"') !== -1, '인력개발원 탭이 있다');
  ok(count(mh, 'class="menu-b on"') === 1, '선택된 탭은 하나뿐');
  eq(activeMenuSet(mh), 'dementia', '처음에는 치매안심센터 탭이 선택돼 있다');
  eq(IP.state.set, 0, '처음 세트는 치매안심센터(0)');

  IP.doAct('menu', { set: 'jobs' });
  eq(IP.state.set, 1, '탭을 누르면 인력개발원으로 바뀐다');
  eq(IP.store.set, 'jobs', '마지막으로 본 세트가 저장된다');
  eq(IP.DATA.storageKey, 'kja_interview_prep_v1', '저장 키는 예전 그대로 (진행도 호환)');
  eq(IP.questions().length, 10, '인력개발원 문항은 10개');
  var jh = IP.html();
  eq(count(jh, 'class="qcard-btn"'), 10, '인력개발원 홈에 문항 카드 10개');
  ok(jh.indexOf('한국노인인력개발원 · 사무보조원') !== -1, '홈 위쪽에 인력개발원 이름');
  ok(jh.indexOf('외운 질문 <b>0</b> / 10') !== -1, '인력개발원 진행도는 따로 0 / 10');
  ok(count(jh, 'class="menu-b on"') === 1, '선택된 탭은 하나뿐 (인력개발원)');
  eq(activeMenuSet(jh), 'jobs', '인력개발원 탭이 선택 표시된다');
  ok(IP.html().indexOf('치매안심센터') !== -1, '다른 메뉴로 돌아갈 탭도 그대로 보인다');

  sec('14. 인력개발원 10문항');
  var JQ = IP.questions();
  for (var jn = 0; jn < JQ.length; jn++) {
    ok(!!JQ[jn].id && !!JQ[jn].title && !!JQ[jn].question, 'J' + (jn + 1) + ' 제목·질문 있음 (' + JQ[jn].title + ')');
    var jtext = IP.textOf(jn);
    for (var jk = 0; jk < JOBS_KEYS[jn].length; jk++) {
      ok(jtext.indexOf(JOBS_KEYS[jn][jk]) !== -1, 'J' + (jn + 1) + ' 원문 문구 유지: ' + JOBS_KEYS[jn][jk].slice(0, 22) + '…');
    }
    var jsk = JQ[jn].skeleton;
    ok(jsk.length >= 3 && jsk.length <= 4, 'J' + (jn + 1) + ' 뼈대 ' + jsk.length + '단계 (3~4)');
    var jskok = true;
    for (var jj = 0; jj < jsk.length; jj++) { if (!jsk[jj].k || !jsk[jj].v) jskok = false; }
    ok(jskok, 'J' + (jn + 1) + ' 뼈대 항목 완비');
    ok(JQ[jn].targetSec > 0, 'J' + (jn + 1) + ' 목표 시간 ' + IP.formatTime(JQ[jn].targetSec));
    for (var jlv = 1; jlv <= 2; jlv++) {
      var jp = IP.renderBlanked(jn, jlv);
      ok(jp.total > 0, 'J' + (jn + 1) + ' L' + jlv + ' 빈칸 ' + jp.total + '개 생성');
      var jbk = byKeyOf(jp), jreb = [];
      for (var jpp = 0; jpp < jp.htmls.length; jpp++) { jreb.push(unblank(jp.htmls[jpp], jbk)); }
      eq(jreb.join('\n'), IP.parasOf(jn).join('\n'), 'J' + (jn + 1) + ' L' + jlv + ' 빈칸을 되돌리면 원문과 같다');
      var jmiss = 0;
      for (var jb = 0; jb < jp.blanks.length; jb++) {
        if (jtext.indexOf(jp.blanks[jb].ans) === -1) jmiss++;
      }
      eq(jmiss, 0, 'J' + (jn + 1) + ' L' + jlv + ' 빈칸 답이 모두 본문 안에 있다');
    }
    var jlen = jtext.replace(/\n/g, '').length;
    var jc1 = 0, jc2 = 0;
    IP.renderBlanked(jn, 1).blanks.forEach(function (b) { jc1 += b.len; });
    IP.renderBlanked(jn, 2).blanks.forEach(function (b) { jc2 += b.len; });
    ok(jc2 / jlen >= 0.45 && jc2 > jc1 * 2,
      'J' + (jn + 1) + ' 반쪽 가리기가 절반 이상 (' + Math.round(jc1 / jlen * 100) + '% → ' + Math.round(jc2 / jlen * 100) + '%)');
  }
  ok(JQ[0].id === 'j1' && JQ[9].id === 'j10', '인력개발원 id 는 j1~j10 (치매 q1~q15 와 겹치지 않음)');

  sec('15. 인력개발원 4단계 화면');
  IP.openQ(0);
  var jread = IP.html();
  eq(IP.state.step, 1, '인력개발원 문항도 읽기부터 시작');
  ok(jread.indexOf(esc(IP.parasOf(0)[0])) !== -1, '읽기 화면에 답변 문단');
  ok(jread.indexOf('1 / 10') !== -1, '문항 번호 1 / 10');
  ok(jread.indexOf('class="menu slim"') !== -1, '문항 화면에도 메뉴 전환 줄이 있다');
  IP.setStep(2);
  var jbl = IP.html();
  var jplan1 = IP.renderBlanked(0, 1);
  eq(count(jbl, '<button type="button" class="blank'), jplan1.total, '인력개발원 빈칸① 칩 모두 그려짐');
  ok(jbl.indexOf('class="blank on"') === -1, '인력개발원도 처음엔 모두 가려짐');
  var jk0 = jplan1.blanks[0].key;
  IP.toggleBlank(jk0);
  ok(IP.html().indexOf(esc(jplan1.blanks[0].ans)) !== -1, '인력개발원 빈칸이 눌러서 열린다 (' + jplan1.blanks[0].ans + ')');
  ok(IP.html().indexOf('class="blank on"') !== -1, '열린 칩 표시');
  IP.toggleBlank(jk0);
  IP.doAct('revealAll');
  eq(IP.revealedCount(0, 1).open, jplan1.total, '인력개발원 전체 보기');
  IP.doAct('hideAll');
  eq(IP.revealedCount(0, 1).open, 0, '인력개발원 전체 가리기');
  IP.setStep(3);
  var jb2 = IP.html();
  eq(count(jb2, '<button type="button" class="blank'), IP.renderBlanked(0, 2).total, '인력개발원 반쪽 가리기 칩 개수 일치');
  ok(jb2.indexOf('문장 절반이 가려져 있어요') !== -1, '인력개발원 반쪽 안내 문구');
  IP.setStep(4);
  var jsp = IP.html();
  ok(jsp.indexOf(esc(JQ[0].question)) !== -1, '인력개발원 실전 화면에 질문');
  ok(jsp.indexOf('목표 1:15') !== -1, '인력개발원 목표 시간 표시 (1:15)');
  ok(jsp.indexOf('외웠어요') !== -1, '인력개발원도 숙달 체크 버튼');
  IP.doAct('timerToggle');
  G.__tick(40);
  IP.doAct('timerToggle');
  eq(IP.store.best.j1, 40, '인력개발원 타이머 기록 저장');
  IP.doAct('timerReset');
  IP.doAct('mastered');
  ok(IP.isMastered(0) === true, '인력개발원 J1 외웠어요');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>1</b> / 10') !== -1, '인력개발원 홈 진행 1 / 10');
  IP.openQ(0); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(0) === false, '인력개발원 숙달 체크 해제');

  sec('16. 두 세트 진행도가 섞이지 않는다');
  IP.openQ(4);            // 인력개발원 J5
  IP.setStep(1);
  IP.doAct('edit');
  G.__el('editBox').value = '인력개발원 5번 — 내가 고친 문구';
  IP.doAct('saveEdit');
  eq(IP.textOf(4), '인력개발원 5번 — 내가 고친 문구', '인력개발원 문구 저장');
  IP.openQ(4); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(4) === true, '인력개발원 J5 숙달 체크');

  IP.doAct('menu', { set: 'dementia' });
  eq(IP.state.set, 0, '치매안심센터로 돌아온다');
  eq(IP.questions().length, 15, '치매안심센터 문항 15개 그대로');
  eq(IP.textOf(0), CANON[0].join('\n'), '치매안심센터 1번은 고친 문구가 없다 (섞이지 않음)');
  eq(IP.textOf(4), CANON[4].join('\n'), '치매안심센터 5번도 원문 그대로');
  ok(IP.isMastered(4) === false, '인력개발원 숙달이 치매안심센터로 넘어오지 않는다');
  ok(IP.html().indexOf('외운 질문 <b>0</b> / 15') !== -1, '치매안심센터 진행도 그대로 0 / 15');
  ok(IP.html().indexOf('10문항 · 외운 1') !== -1, '메뉴 탭에는 인력개발원 진행도(1)가 보인다');

  IP.doAct('menu', { set: 'jobs' });
  eq(IP.textOf(4), '인력개발원 5번 — 내가 고친 문구', '인력개발원으로 돌아오면 고친 문구가 남아 있다');
  ok(IP.isMastered(4) === true, '인력개발원 숙달도 남아 있다');
  IP.openQ(4); IP.setStep(1); IP.doAct('resetEdit');
  eq(IP.textOf(4), IP.DATA.sets[1].questions[4].paragraphs.join('\n'), '되돌리면 인력개발원 원문');
  IP.openQ(4); IP.setStep(4); IP.doAct('mastered');
  ok(IP.isMastered(4) === false, '점검 뒤 숙달 해제');

  sec('17. 메뉴 선택이 다시 열어도 유지된다');
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({
    v: 1, set: 'jobs', edits: {}, mastered: {}, best: {}, lastQi: 0
  }));
  IP.load();
  eq(IP.state.set, 1, '저장된 세트(인력개발원)로 열린다');
  eq(IP.questions().length, 10, '인력개발원 10문항으로 열린다');

  /* ---------- 18. 예전 저장값 복원 ---------- */
  sec('18. 예전 저장값(메뉴 이전 버전) 복원');
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({
    v: 1, edits: { q5: '내가 고친 5번 답변' }, mastered: { q2: true, q4: true }, best: { q1: 71 }, lastQi: 3
  }));
  IP.load();
  eq(IP.state.set, 0, 'set 이 없던 예전 저장값은 치매안심센터로 열린다');
  eq(IP.textOf(4), '내가 고친 5번 답변', '예전 편집이 그대로 복원된다');
  ok(IP.isMastered(1) === true && IP.isMastered(3) === true, '예전 숙달 표시가 그대로 복원된다');
  eq(IP.store.best.q1, 71, '예전 기록이 그대로 복원된다');
  IP.goHome();
  ok(IP.html().indexOf('외운 질문 <b>2</b> / 15') !== -1, '홈 진행 2 / 15 로 복원');
  // 원래대로
  G.localStorage.setItem(IP.DATA.storageKey, JSON.stringify({ v: 1, edits: {}, mastered: {}, best: {}, lastQi: 0 }));
  IP.load();

  /* ---------- 19. 오류 ---------- */
  sec('19. 자바스크립트 오류');
  eq((G.__errs || []).length, 0, 'JS 오류 0건' + ((G.__errs || []).length ? ' → ' + G.__errs.join(' | ') : ''));

  ok(fails === 0, '전체 점검 통과');
  out.push('\n통과 ' + (out.filter(function (l) { return l.indexOf('✔') !== -1; }).length) + '항목 · 실패 ' + fails + '항목');
  G.__report = out.join('\n') + '\n\nRESULT ' + (fails === 0 ? 'OK' : 'FAIL');
})();
