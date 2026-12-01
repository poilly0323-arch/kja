/* tools/verify.js — 컴활 하우스 자체 점검 (quickjs + tools/dom-shim.js)
   ① 학습 데이터 ② 모든 화면 렌더 ③ 암기 카드 → 단원 문제 → 통과/해금
   ④ 오답노트 수집·해결 ⑤ 모의고사 합격/과락 판정·3초 만남 ⑥ 상점·반려동물·미션 ⑦ 저장/복원 */
(function () {
  'use strict';

  var G = globalThis;
  var ch = G.__ch;
  var D = G.COMHWAL;
  var C = G.COMHWAL_CARDS;
  var OUT = [];
  var fails = 0;

  function ok(cond, msg) {
    OUT.push((cond ? 'PASS ' : 'FAIL ') + msg);
    if (!cond) fails += 1;
  }
  function count(html, needle) { return String(html).split(needle).length - 1; }
  function has(html, needle) { return String(html).indexOf(needle) >= 0; }
  function text(html) {
    return String(html).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  }
  function fresh(grade) {
    ch.resetAll();
    ch.state.onboarded = true;
    ch.state.grade = grade || 'g2';
    ch.clearQuiz();
    return ch.state;
  }
  function studyAllCards(unitKey) {
    ch.openNeukim(unitKey);
    var total = ch.cardTotal(unitKey);
    for (var i = 1; i < total; i++) ch.neukimGo(1);
    ch.closeNeukim();
  }
  function runUnit(unitKey, mode, pickFn) {
    var r = ch.startUnitQuiz(unitKey);
    if (!r.ok) return { ok: false, msg: r.msg };
    var q = ch.quiz;
    var n = q.questions.length;
    for (var i = 0; i < n; i++) {
      var cur = q.questions[q.idx];
      var ans = mode === 'right' ? cur.answer : (mode === 'wrong' ? (cur.answer + 1) % 4 : pickFn(cur, i));
      ch.answerQuiz(ans);
      ch.nextQuestion();
    }
    return { ok: true, result: q.result };
  }

  /* ================= ① 학습 데이터 ================= */
  ok(D.GRADES.length === 2, '급수 2종(2급·1급)');
  ok(D.GRADES[0].subjects.length === 2, '2급 필기 과목 2개');
  ok(D.GRADES[1].subjects.length === 3, '1급 필기 과목 3개');
  ok(Object.keys(D.SUBJECTS).length === 3, '과목 정의 3개(컴퓨터 일반·스프레드시트·데이터베이스)');

  var units = D.UNITS;
  ok(units.length >= 10, '단원 스테이지 10개 이상 (' + units.length + '개)');
  var unitKeys = {}, dupUnit = '';
  units.forEach(function (u) {
    if (unitKeys[u.key]) dupUnit = u.key;
    unitKeys[u.key] = 1;
    if (!D.SUBJECTS[u.subject]) OUT.push('FAIL ' + u.key + ' 과목 없음');
    if (!u.name || !u.intro) OUT.push('FAIL ' + u.key + ' 이름/소개 없음');
    if (!u.grades || !u.grades.length) OUT.push('FAIL ' + u.key + ' 대상 급수 없음');
  });
  ok(!dupUnit, '단원 키 중복 없음');

  var qAll = D.QUESTIONS;
  ok(qAll.length >= 100, '실전 문제 100문항 이상 (' + qAll.length + '문항)');
  var q2 = D.questionsForGrade('g2').length;
  var q1 = D.questionsForGrade('g1').length;
  ok(q2 >= 40, '2급 문제 40문항 이상 (' + q2 + '문항)');
  ok(q1 >= 60, '1급 문제 60문항 이상 (' + q1 + '문항)');
  ok(q1 > q2, '1급이 2급 범위를 포함해 더 많음');

  var badQ = [], ids = {}, dupQ = [];
  qAll.forEach(function (q) {
    if (ids[q.id]) dupQ.push(q.id);
    ids[q.id] = 1;
    if (!unitKeys[q.u]) badQ.push(q.id + ': 단원 없음');
    if (!q.q || q.q.length < 8) badQ.push(q.id + ': 질문이 짧음');
    if (!q.c || q.c.length !== 4) badQ.push(q.id + ': 보기 4개 아님');
    if (typeof q.a !== 'number' || q.a < 0 || q.a > 3) badQ.push(q.id + ': 정답 번호 오류');
    if (!q.e || q.e.length < 10) badQ.push(q.id + ': 해설 없음');
    var uniq = {};
    (q.c || []).forEach(function (c) {
      if (uniq[c]) badQ.push(q.id + ': 보기 중복 ' + c);
      uniq[c] = 1;
      if (!c || !String(c).trim()) badQ.push(q.id + ': 빈 보기');
    });
  });
  ok(!badQ.length, '모든 문제의 정답·보기 4개·해설 무결 (' + badQ.length + '건 문제)');
  if (badQ.length) badQ.slice(0, 8).forEach(function (b) { OUT.push('  ✗ ' + b); });
  ok(!dupQ.length, '문제 id 중복 없음');

  var thin = units.filter(function (u) { return D.unitQuestions(u.key).length < 5; });
  ok(!thin.length, '모든 단원 문제 5문항 이상' + (thin.length ? ' (부족: ' + thin.map(function (u) { return u.key; }).join(',') + ')' : ''));

  var cardProblems = [];
  units.forEach(function (u) {
    var cards = C.cardsFor(u.key);
    if (cards.length < 4) cardProblems.push(u.key + ': 카드 ' + cards.length + '장');
    cards.forEach(function (c, i) {
      if (!c.f || !c.b) cardProblems.push(u.key + ' 카드' + (i + 1) + ': 앞/뒤 없음');
      if (c.b && c.b.length < 8) cardProblems.push(u.key + ' 카드' + (i + 1) + ': 뒷면 짧음');
    });
  });
  ok(!cardProblems.length, '단원별 암기 카드 4장 이상 + 앞/뒤 무결');
  if (cardProblems.length) cardProblems.slice(0, 6).forEach(function (b) { OUT.push('  ✗ ' + b); });
  var cardTotalAll = 0;
  units.forEach(function (u) { cardTotalAll += C.cardCount(u.key); });
  ok(cardTotalAll >= 50, '전체 암기 카드 50장 이상 (' + cardTotalAll + '장)');

  var dex = C.DEX;
  var dexCats = {};
  C.DEX_CATS.forEach(function (c) { dexCats[c] = 1; });
  var badDex = dex.filter(function (e) { return !e.cat || !dexCats[e.cat] || !e.t || !e.b || e.b.length < 8; });
  ok(dex.length >= 60, '핵심 도감 60항목 이상 (' + dex.length + '개)');
  ok(!badDex.length, '도감 항목 분류·내용 무결');
  var catUse = {};
  dex.forEach(function (e) { catUse[e.cat] = (catUse[e.cat] || 0) + 1; });
  ok(Object.keys(catUse).length >= 5, '도감 분류 5종 이상 (' + Object.keys(catUse).join('·') + ')');

  /* 캐릭터·상점 데이터 */
  ok(G.CHARACTERS.length === 8, '오리지널 동물 친구 8명');
  var charIds = {};
  G.CHARACTERS.forEach(function (c) { charIds[c.id] = 1; });
  ok(Object.keys(charIds).length === 8, '캐릭터 id 중복 없음');
  ok(G.PETS.length === 8, '반려동물 8종');
  ok(G.FURNITURE.length === 10, '가구·소품 10종');
  ok(G.HOUSE_LEVELS.length === 6, '집 업그레이드 6단계');
  ok(G.WALLPAPERS.length === 6, '벽지 테마 6종');
  ok(G.SHOP_ITEMS.length === 8 + 10 + 5 + 5, '상점 아이템 ' + G.SHOP_ITEMS.length + '개');

  /* SVG 그림이 실제로 그려지는지 */
  var svgProblems = [];
  G.CHARACTERS.forEach(function (c) {
    var svg = G.characterSVG({ id: c.id, size: 60, mood: 'joy' });
    if (svg.indexOf('<svg') !== 0 || svg.length < 800) svgProblems.push(c.id + ' 캐릭터 그림');
    if (svg.indexOf('viewBox="0 0 120 140"') < 0) svgProblems.push(c.id + ' viewBox');
  });
  G.PETS.forEach(function (p) {
    var svg = G.petSVG({ id: p.id, size: 40 });
    if (svg.length < 400) svgProblems.push(p.id + ' 반려동물 그림');
  });
  G.FURNITURE.forEach(function (f) {
    if (G.furnitureSVG({ id: f.id }).length < 200) svgProblems.push(f.id + ' 가구 그림');
  });
  for (var lv = 1; lv <= 6; lv++) {
    if (G.houseSVG({ level: lv }).length < 1200) svgProblems.push('집 Lv.' + lv + ' 그림');
  }
  var room = G.roomSVG({ charId: 'popo', wallpaper: 'wall_cream', furniture: ['furn_rug', 'furn_shelf'], pets: ['pet_dog'] });
  if (room.length < 2000) svgProblems.push('방 그림');
  ok(!svgProblems.length, '캐릭터 8 · 반려동물 8 · 가구 10 · 집 6단계 · 방 SVG 렌더');
  if (svgProblems.length) svgProblems.slice(0, 6).forEach(function (s) { OUT.push('  ✗ ' + s); });

  /* ================= ② 화면 렌더 ================= */
  fresh('g2');
  var screens = {
    홈: ch.homeHTML(),
    공부: ch.studyHTML(),
    도감: (function () { ch.ui.tab = 'dex'; ch.ui.dexTab = 'dex'; return ch.dexHTML(); })(),
    오답노트: (function () { ch.ui.dexTab = 'wrong'; return ch.dexHTML(); })(),
    상점: ch.shopHTML(),
    내정보: ch.crewHTML()
  };
  Object.keys(screens).forEach(function (k) {
    var html = screens[k];
    ok(html.length > 500, k + ' 화면 렌더 (' + html.length + '자)');
    if (has(html, 'undefined') || has(html, 'NaN')) OUT.push('FAIL ' + k + ' 화면에 undefined/NaN');
  });
  ok(has(screens['홈'], '스페셜 모의고사'), '홈에 스페셜 모의고사 카드');
  ok(has(screens['홈'], '뇌새김'), '홈에 뇌새김 암기 카드');
  ok(screens['홈'].indexOf('study-hero') < screens['홈'].indexOf('mock-panel'), '홈 배치 — 공부가 모의고사보다 위');
  ok(screens['홈'].indexOf('mock-panel') < screens['홈'].indexOf('house-hero'), '홈 배치 — 공부·모의고사가 집보다 위');
  ok(has(screens['도감'], 'dexSearch'), '도감 검색 입력');
  ok(count(screens['도감'], 'dex-item') >= 60, '도감 항목 60개 이상 렌더');
  ok(has(screens['상점'], 'house_lv2'), '상점에 집 업그레이드');
  ok(has(screens['내정보'], '연습 모드'), '내 정보에 연습 모드');

  /* ================= ③ 암기 카드 → 단원 문제 ================= */
  fresh('g2');
  var firstUnit = D.unitsForGrade('g2')[0];
  ok(!ch.step1Done(firstUnit.key), '처음엔 STEP 1 미완료');
  var early = ch.startUnitQuiz(firstUnit.key);
  ok(!early.ok, '카드 보기 전 단원 문제 잠김 (' + early.msg + ')');
  ch.openNeukim(firstUnit.key);
  ok(ch.neukim.open, '암기 카드 전체화면 열림');
  ok(has(ch.neukimHTML(), 'nk-stage'), '암기 카드 화면 렌더');
  var t = ch.cardTotal(firstUnit.key);
  for (var i = 1; i < t; i++) ch.neukimGo(1);
  ch.closeNeukim();
  ok(ch.step1Done(firstUnit.key), '카드 ' + t + '장을 모두 보면 STEP 2 열림');
  ok(ch.seenCount(firstUnit.key) === t, '본 카드 수 기록');
  ok(ch.state.stats.cards >= t, '카드 학습 통계 기록');

  var r1 = runUnit(firstUnit.key, 'right');
  ok(r1.ok && r1.result && r1.result.pass && r1.result.score === 100, '단원 문제 전부 정답 → 100점 통과');
  ok(ch.unitCleared(firstUnit.key), '단원 통과 기록');
  ok(r1.result && r1.result.firstClear, '첫 통과 보너스');
  ok(ch.state.coins > ch.STARTER_COINS, '정답·통과로 동전 지급');
  var subjUnits = D.unitsForSubject('g2', firstUnit.subject);
  ok(ch.unitUnlocked(subjUnits[1].key), '다음 단원 해금');

  /* ================= ④ 오답노트 ================= */
  fresh('g2');
  studyAllCards(firstUnit.key);
  var rWrong = runUnit(firstUnit.key, 'wrong');
  ok(rWrong.ok && rWrong.result && !rWrong.result.pass, '모두 틀리면 통과 실패');
  var wrongN = ch.wrongList().length;
  ok(wrongN === rWrong.result.total, '틀린 문제가 오답노트에 자동 저장 (' + wrongN + '개)');
  ok(has(ch.wrongItemsHTML(), '정답 ·'), '오답노트에 정답·해설 표시');
  ch.clearQuiz();
  var wr = ch.startWrongQuiz();
  ok(wr.ok, '오답만 모아 다시 풀기 시작');
  var wq = ch.quiz;
  var guard = 0;
  while (!wq.result && guard < 50) {
    var cur = wq.questions[wq.idx];
    ch.answerQuiz(cur.answer);
    ch.nextQuestion();
    guard += 1;
  }
  ok(wq.result && wq.result.kind === 'wrong', '오답 다시 풀기 결과');
  ok(ch.wrongList().length === 0, '맞힌 문제는 오답노트에서 사라짐');
  ok(ch.state.stats.wrongSolved >= wrongN, '오답 해결 통계');
  ch.clearQuiz();
  var fixedRun = runUnit(firstUnit.key, 'right');
  ok(fixedRun.ok && fixedRun.result.pass, '오답을 고친 뒤 다시 풀면 통과');
  studyAllCards(subjUnits[1].key);
  var r2b = runUnit(subjUnits[1].key, 'wrong');
  ok(r2b.ok, '두 번째 단원 문제 진행');
  var wl = ch.wrongList();
  ok(wl.length > 0, '두 번째 단원 오답도 수집');
  var oneId = wl.length ? wl[0].id : '';
  ch.clearQuiz();
  var one = ch.startWrongQuiz([oneId]);
  ok(one.ok && ch.quiz.questions.length === 1, '오답 1문제만 다시 풀기');
  ch.clearQuiz();

  /* ================= ⑤ 모의고사 ================= */
  fresh('g2');
  var m1 = ch.startMock('g2');
  ok(m1.ok, '2급 모의고사 시작');
  var mq = ch.quiz;
  ok(mq.questions.length === 20, '2급 모의고사 20문항 (2과목 × 10)');
  ok(!has(ch.mockHTML(), 'feedback'), '모의고사 중에는 정답을 미리 알려 주지 않음');
  guard = 0;
  while (!mq.result && guard < 40) {
    ch.answerQuiz(mq.questions[mq.idx].answer);
    ch.nextQuestion();
    guard += 1;
  }
  ok(mq.result && mq.result.kind === 'mock', '모의고사 채점 결과');
  ok(mq.result.pass && mq.result.avg === 100, '전부 정답 → 평균 100점 합격');
  ok(mq.result.rows.length === 2 && mq.result.rows.every(function (r) { return r.score === 100 && !r.fail; }), '과목별 100점');
  ok(mq.result.guest && mq.result.guest.charId !== ch.state.charId, '합격하면 초대 손님이 정해짐 (' + (mq.result.guest ? mq.result.guest.name : '-') + ')');
  ok(has(ch.celebrationHTML(), '3초 만남'), '합격 3초 만남 연출');
  ok(has(ch.mockResultHTML(), '합격'), '합격 결과 화면');
  ok(ch.state.mock.passes === 1, '합격 횟수 1회');
  ok(ch.guestPassCount() === 1, '초대 손님 PASS 1명');
  ok(ch.nextGuest() && ch.nextGuest().charId !== mq.result.guest.charId, '다음 손님이 이어서 대기');
  G.__flushTimers();
  ok(!has(ch.celebrationHTML(), '3초 만남'), '3초 뒤 만남 연출이 끝남');

  /* 과락 판정 */
  fresh('g2');
  ch.startMock('g2');
  var mq2 = ch.quiz;
  guard = 0;
  while (!mq2.result && guard < 40) {
    var cq = mq2.questions[mq2.idx];
    var pick;
    if (cq.subject === 's1') pick = cq.answer;
    else {
      // 2과목은 3문항만 맞히고 나머지는 틀리게 → 과락 확인
      var prior = mq2.questions.slice(0, mq2.idx).filter(function (x) { return x.subject === 's2'; }).length;
      pick = prior < 3 ? cq.answer : (cq.answer + 1) % 4;
    }
    ch.answerQuiz(pick);
    ch.nextQuestion();
    guard += 1;
  }
  var res2 = mq2.result;
  ok(res2 && !res2.pass, '한 과목이 40점 미만이면 평균이 60점을 넘어도 불합격');
  ok(res2 && res2.avg >= 60 && res2.failed.length === 1 && res2.failed[0].key === 's2', '과락 과목 표시 (평균 ' + (res2 ? res2.avg : '-') + '점, 과락 ' + (res2 && res2.failed[0] ? res2.failed[0].name : '-') + ')');

  /* 1급 3과목 */
  fresh('g1');
  var m3 = ch.startMock('g1');
  ok(m3.ok && ch.quiz.questions.length === 30, '1급 모의고사 30문항 (3과목 × 10)');
  var subjSet = {};
  ch.quiz.questions.forEach(function (q) { subjSet[q.subject] = 1; });
  ok(Object.keys(subjSet).length === 3, '1급은 3과목 모두 출제');
  ch.clearQuiz();

  /* 1급 단원 (배열수식·VBA·데이터베이스) */
  fresh('g1');
  var g1units = D.unitsForGrade('g1');
  ok(g1units.length === 14, '1급 단원 14개');
  var u9 = D.unitByKey('u9'), u13 = D.unitByKey('u13');
  ok(ch.unitUnlocked('u9') === false, '1급 심화 단원은 순서대로 잠김');
  studyAllCards('u1');
  runUnit('u1', 'right');
  studyAllCards('u2');
  runUnit('u2', 'right');
  studyAllCards('u3');
  runUnit('u3', 'right');
  studyAllCards('u4');
  runUnit('u4', 'right');
  ok(ch.unitUnlocked('u9') === false, 'u9는 2과목 앞 단원을 통과해야 열림');
  ch.state.practice = true;
  ok(ch.unitUnlocked('u9'), '연습 모드에서는 모든 단원 열림');
  ch.state.practice = false;

  /* ================= ⑥ 상점 · 반려동물 · 미션 ================= */
  fresh('g2');
  ch.state.coins = 3000;
  var b1 = G.shopBuy(ch.state, 'furn_rug');
  ok(b1.ok && ch.state.placed.furn_rug, '가구 구매 → 방에 배치');
  var b2 = G.shopBuy(ch.state, 'house_lv2');
  ok(b2.ok && ch.state.houseLevel === 2, '집 Lv.2 업그레이드');
  var b3 = G.shopBuy(ch.state, 'house_lv4');
  ok(!b3.ok, '집은 한 단계씩만 업그레이드');
  var b4 = G.shopBuy(ch.state, 'wall_mint');
  ok(b4.ok && ch.state.wallpaper === 'wall_mint', '벽지 구매·적용');
  var b5 = G.shopBuy(ch.state, 'pet_dog');
  ok(b5.ok && ch.ownedPets().length === 1, '반려동물 맞이');
  var aff0 = ch.petAffection('pet_dog');
  var fed = ch.petFeed('pet_dog');
  ok(fed.ok && ch.petAffection('pet_dog') === aff0 + 12, '간식 주면 마음 +12');
  var pat = ch.petPat('pet_dog');
  ok(pat.ok && ch.petAffection('pet_dog') === aff0 + 16, '쓰다듬으면 마음 +4');
  ok(has(ch.petSheetHTML('pet_dog'), '단짝') || has(ch.petSheetHTML('pet_dog'), '마음'), '반려동물 돌보기 시트');
  ok(has(G.roomSVG({ charId: ch.state.charId, wallpaper: ch.state.wallpaper, furniture: ch.placedFurniture(), pets: ch.ownedPets() }), 'furn_rug'), '방에 산 가구 표시');
  ch.state.daily.answered = 20;
  var before = ch.state.coins;
  var cm = ch.claimMission('d_answer', true);
  ok(cm.ok && ch.state.coins === before + 15, '오늘의 미션 보상 수령');
  var cm2 = ch.claimMission('d_answer', true);
  ok(!cm2.ok, '같은 미션은 한 번만');

  /* ================= ⑦ 저장 · 복원 ================= */
  ch.save();
  var coins = ch.state.coins;
  var unitsCleared = ch.state.stats.units;
  ch.state.coins = 1;
  ch.load();
  ok(ch.state.coins === coins, '저장 후 다시 열어도 동전 유지');
  ok(ch.state.stats.units === unitsCleared, '단원 진행 유지');
  ok(ch.state.owned.furn_rug === 1 && ch.state.pets.pet_dog, '구매·반려동물 유지');

  /* 깨진 저장값 복구 */
  var broken = { coins: 'x', units: null, pets: { pet_dog: { affection: 999 } }, grade: 'zzz', houseLevel: 99 };
  var fixed = ch.normalize(broken);
  ok(typeof fixed.coins === 'number' && fixed.grade === 'g2' && fixed.houseLevel === 1, '깨진 저장값 정리');
  ok(fixed.pets.pet_dog.affection === 100, '반려동물 마음 100 상한');

  /* ================= 결과 ================= */
  OUT.push('');
  OUT.push(fails === 0 ? 'RESULT OK' : ('RESULT FAIL ' + fails + '건'));
  G.__report = OUT.join('\n');
})();
