/* tools/verify.js — hanja-pokemon 자체 점검 (quickjs + dom-shim 에서 실행)
   __report 문자열에 결과를 모읍니다. verify.py 가 이 보고를 읽습니다. */
(function () {
  'use strict';

  var lines = [];
  var fails = [];
  var G = globalThis;

  function log(s) { lines.push(s); }
  function ok(name, extra) { lines.push('  ✓ ' + name + (extra ? ' — ' + extra : '')); }
  function bad(name, why) { fails.push(name + ': ' + why); lines.push('  ✗ ' + name + ' — ' + why); }

  function hasText(s) { return typeof s === 'string' && s.length > 0; }
  function clean(s) {
    if (typeof s !== 'string') return false;
    if (s.indexOf('undefined') >= 0) return false;
    if (s.indexOf('NaN') >= 0) return false;
    if (s.indexOf('[object') >= 0) return false;
    return true;
  }
  function svgOK(svg, where) {
    if (!hasText(svg)) { bad(where, '빈 SVG'); return false; }
    if (svg.indexOf('<svg') !== 0) { bad(where, '<svg 로 시작하지 않음'); return false; }
    if (svg.indexOf('</svg>') < 0) { bad(where, '</svg> 없음'); return false; }
    if (!clean(svg)) { bad(where, 'undefined/NaN 포함'); return false; }
    return true;
  }
  function tagBalance(html, where) {
    var tags = ['div', 'section', 'article', 'button', 'span', 'ul', 'li'];
    var problems = [];
    for (var i = 0; i < tags.length; i++) {
      var t = tags[i];
      var open = (html.match(new RegExp('<' + t + '(\\s|>)', 'g')) || []).length;
      var close = (html.match(new RegExp('</' + t + '>', 'g')) || []).length;
      if (open !== close) problems.push(t + ' ' + open + '/' + close);
    }
    if (problems.length) { bad(where, '태그 짝 안 맞음 (' + problems.join(', ') + ')'); return false; }
    return true;
  }
  function screen(name, html) {
    if (!hasText(html)) { bad(name, '비어 있음'); return false; }
    if (!clean(html)) { bad(name, 'undefined/NaN 포함'); return false; }
    if (!tagBalance(html, name)) return false;
    ok(name, html.length + '자');
    return true;
  }

  var HM = G.__hm;
  if (!HM) { G.__report = 'RESULT FAIL\n__hm 없음'; return; }
  var S = HM.state;
  S.onboarded = true;
  HM.save();

  log('=== 한자몬 트레이너 · 자체 점검 ===');

  /* ---------------- 1. 오리지널 몬스터 8종 ---------------- */
  log('\n[1] 오리지널 몬스터 8종 (3단계 진화)');
  var wantNames = ['파이토', '푸링', '리피', '피코', '하루', '돌콩', '서리', '루나'];
  var wantAttr = ['불', '물', '풀', '전기', '바람', '바위', '얼음', '별'];
  var monsters = G.MONSTERS || [];
  if (monsters.length !== 8) bad('몬스터 수', monsters.length); else ok('몬스터 수', '8종');
  var seenId = {}, seenName = {}, marks = {};
  var broken = 0;
  monsters.forEach(function (m, i) {
    if (seenId[m.id]) bad('몬스터 id 중복', m.id);
    seenId[m.id] = 1;
    if (seenName[m.name]) bad('몬스터 이름 중복', m.name);
    seenName[m.name] = 1;
    if (wantNames.indexOf(m.name) < 0) bad('몬스터 이름', m.name + ' (요청 목록에 없음)');
    if (wantAttr.indexOf(m.attr) < 0) bad('속성', m.attr);
    if (!m.skill || !m.tag || !m.desc) bad(m.name + ' 정보', '기술/설명 없음');
    if (!m.names || m.names.length !== 3) bad(m.name + ' 진화', '3단계 이름 없음');
    else {
      var uniq = {};
      m.names.forEach(function (n) { uniq[n] = 1; });
      if (Object.keys(uniq).length !== 3) bad(m.name + ' 진화 이름', '겹침');
    }
    for (var st = 1; st <= 3; st++) {
      var svg = G.monsterSVG({ id: m.id, stage: st, size: 90 });
      if (!svgOK(svg, m.name + ' ' + st + '단계')) broken += 1;
      if (st === 2) marks[m.id] = svg;
    }
    ['happy', 'joy', 'love', 'sleep', 'wink', 'battle'].forEach(function (mood) {
      if (!svgOK(G.monsterSVG({ id: m.id, size: 70, mood: mood }), m.name + ' ' + mood)) broken += 1;
    });
  });
  wantNames.forEach(function (n) { if (!seenName[n]) bad('빠진 몬스터', n); });
  var unique = {};
  for (var k in marks) unique[marks[k].slice(0, 420)] = 1;
  if (Object.keys(unique).length !== monsters.length) bad('몬스터 그림 구별', Object.keys(unique).length + '/' + monsters.length);
  else ok('몬스터 그림 구별', monsters.length + '종 모두 다름');
  if (!broken) ok('몬스터 SVG', '8종 × 3단계 × 6표정 정상');
  if (G.monsterStageName('pyto', 2) === '파이룬' && G.monsterStageName('pyto', 3) === '이그니토') ok('진화 이름', '파이토 → 파이룬 → 이그니토');
  else bad('진화 이름', G.monsterStageName('pyto', 2) + '/' + G.monsterStageName('pyto', 3));

  /* ---------------- 2. 캡슐볼 · 배지 · 체육관 관장 · 캠프 ---------------- */
  log('\n[2] 캡슐볼 · 배지 · 관장 6명 · 캠프 6단계');
  ['red', 'blue', 'gold'].forEach(function (tone) {
    if (!svgOK(G.ballSVG({ tone: tone, size: 60 }), '캡슐볼 ' + tone)) bad('캡슐볼', tone);
  });
  if (!svgOK(G.ballSVG({ open: true }), '열린 캡슐볼')) bad('열린 캡슐볼', '오류');
  if (G.ballSVG({ shake: 2 }).indexOf('shake2') < 0) bad('캡슐볼 흔들림', 'shake 클래스 없음');
  else ok('캡슐볼', '빨강·파랑·골드 · 열림 · 흔들림 연출');

  var shapes = ['leaf', 'feather', 'drop', 'rock', 'snow', 'star'];
  var badgeMarks = {};
  shapes.forEach(function (sh) {
    var b = G.badgeSVG({ shape: sh, color: '#6fcb7d', size: 64 });
    if (svgOK(b, '배지 ' + sh)) badgeMarks[sh] = b;
  });
  if (Object.keys(badgeMarks).length === 6) ok('배지 6종', '새싹·꽃바람·물방울·바위·눈송이·무지개');

  var gyms = G.GYMS || [];
  if (gyms.length !== 6) bad('체육관 수', gyms.length); else ok('체육관 관장', '6명');
  gyms.forEach(function (g, i) {
    if (g.stage !== i + 1) bad('체육관 단계', g.name);
    if (G.HANJA_GRADES[i].key !== g.grade) bad('체육관 급수 순서', g.name + ' ' + g.grade);
    if (!g.badge || !g.taunt || !g.cheer) bad('체육관 정보', g.name);
    if (!svgOK(G.trainerBustSVG({ stage: g.stage, size: 60 }), g.name + ' 관장')) bad('관장 그림', g.name);
    if (!G.monsterById(g.monsterId)) bad('관장 몬스터', g.name);
  });
  ok('관장 이름', gyms.map(function (g) { return g.name; }).join(', '));

  if (G.TRAINER_RANKS.length !== 6) bad('트레이너 등급', G.TRAINER_RANKS.length); else ok('트레이너 등급', 'Lv.1~6');
  var camps = {};
  for (var lv = 1; lv <= 6; lv++) {
    var cs = G.campSVG({ level: lv });
    if (!svgOK(cs, '캠프 Lv.' + lv)) bad('캠프 Lv.' + lv, '그림 오류');
    camps[lv] = cs;
  }
  var campUnique = {};
  for (var lv2 in camps) campUnique[camps[lv2]] = 1;
  if (Object.keys(campUnique).length === 6) ok('캠프 외관 6단계', '단계마다 그림이 다름');
  else bad('캠프 외관', '단계별 그림이 겹침');
  if (G.CAMP_THEMES.length < 6) bad('캠프 테마', G.CAMP_THEMES.length); else ok('캠프 테마', G.CAMP_THEMES.length + '종');
  if (G.CAMP_DECOR.length < 10) bad('캠프 장식', G.CAMP_DECOR.length); else ok('캠프 장식', G.CAMP_DECOR.length + '종');
  G.CAMP_DECOR.forEach(function (d) {
    if (!(d.price > 0)) bad('장식 가격', d.name);
  });
  var scene = G.campSceneSVG({ theme: 'theme_night', partners: ['pyto', 'purin'], stages: { pyto: 2, purin: 1 }, decor: ['decor_tent', 'decor_fire'] });
  if (svgOK(scene, '캠프 장면')) ok('캠프 장면', '테마·파트너·장식 합성');

  /* ---------------- 3. 한자 120자 · 상형 그림 · 붓 획순 ---------------- */
  log('\n[3] 한자 120자 · 상형 그림 · 붓 획순');
  var total = 0, noPic = [], noStroke = [], noWords = [], badQuiz = 0;
  G.HANJA_GRADES.forEach(function (g) {
    if (g.hanja.length !== 20) bad(g.label + ' 글자 수', g.hanja.length);
    g.hanja.forEach(function (h) {
      total += 1;
      if (!h.pic || h.pic.indexOf('<svg') < 0) noPic.push(h.c);
      if (!h.origin) noPic.push(h.c + '(유래)');
      if (!h.w || h.w.length < 2) noWords.push(h.c);
      if (!G.HANJA_STROKES[h.c]) noStroke.push(h.c);
      var plan = HM.brushPlan(h.c);
      if (!plan || !plan.n || !(plan.total > 0)) noStroke.push(h.c + '(계획)');
    });
  });
  if (total !== 120) bad('전체 글자 수', total); else ok('한자 데이터', '6급수 × 20자 = 120자');
  if (noPic.length) bad('상형 그림', noPic.join(',') + ' 없음'); else ok('상형 그림', '120자 모두 있음');
  if (noWords.length) bad('대표 단어', noWords.join(',') + ' 부족'); else ok('대표 한자어', '120자 모두 2개 이상');
  if (noStroke.length) bad('붓 획순', noStroke.slice(0, 8).join(',') + ' 없음'); else ok('붓 획순 데이터', '120자 모두 있음');

  var q1 = HM.makeQuiz('g8', 10, 12345);
  if (q1.length !== 10) bad('퀴즈 길이', q1.length);
  q1.forEach(function (q) {
    if (!q.choices || q.choices.length !== 4) badQuiz += 1;
    if (q.answer < 0 || q.answer >= 4) badQuiz += 1;
    if (!q.prompt || !q.sub || !q.explain) badQuiz += 1;
    if (q.choices && q.choices[q.answer] !== q.correctText) badQuiz += 1;
    if (q.grade !== 'g8') badQuiz += 1;
  });
  if (badQuiz) bad('4지선다 퀴즈', badQuiz + '건'); else ok('4지선다 퀴즈', '10문제 · 보기 4개 · 정답 포함');

  /* ---------------- 4. 도감 · 뇌새김 ---------------- */
  log('\n[4] 도감 · 뇌새김(상형·붓 획순)');
  HM.setStudyGrade('g8');
  HM.setStudyMode('cards');
  var learnHtml = HM.studyHTML();
  if (learnHtml.indexOf('htile') < 0) bad('도감 카드', '한자 타일 없음'); else ok('도감 카드', '8급 20자 타일');
  var beforeLearn = S.stats.learnedTotal;
  HM.setStudyMode('blink');
  var blinkHtml = HM.blinkHTML();
  screen('깜빡이 공부 화면', blinkHtml);
  if (blinkHtml.indexOf('blink-stage') < 0 || blinkHtml.indexOf('brush-box') < 0) bad('깜빡이 구성', '그림·한자·붓 단계 없음');
  else ok('깜빡이 구성', '그림 → 한자 → 붓 획순 3단계');
  var bl = HM.blinkLearn();
  if (!bl.ok) bad('깜빡이 외우기', bl.msg);
  else if (S.stats.learnedTotal !== beforeLearn + 1) bad('학습 기록', S.stats.learnedTotal);
  else ok('깜빡이 외우기', '도감 등록 +1 · +3🪙');
  var nk = HM.neukimHTML();
  if (nk.indexOf('nk-card') < 0 || nk.indexOf('nk-hanja') < 0) bad('전체화면 뇌새김', '구성 없음');
  else ok('전체화면 뇌새김', '상형·한자·붓 획순 · 단어');
  HM.setStudyMode('cards');

  /* ---------------- 5. 트레이너 캠프 (등급·테마·장식) ---------------- */
  log('\n[5] 트레이너 캠프 — 등급 · 테마 · 장식');
  S.coins = 5000;
  S.rank = 1;
  if (!HM.nextRankItem() || HM.nextRankItem().id !== 'rank_2') bad('다음 등급', 'rank_2 아님');
  else ok('다음 등급', 'Lv.2 ' + HM.nextRankItem().name);
  var skip = G.shopBuy(S, 'rank_3');
  if (skip.ok) bad('등급 건너뛰기', 'Lv.3 를 바로 삼');
  else ok('등급 순서', 'Lv.2 먼저 — ' + skip.msg);
  var c0 = S.coins;
  var up = G.shopBuy(S, 'rank_2');
  if (!up.ok || S.rank !== 2) bad('등급 승급', up.msg);
  else ok('등급 승급', 'Lv.2 ' + HM.rankTitle() + ' · −' + (c0 - S.coins) + '🪙');
  if (!HM.themeOwned('theme_night')) {
    if (HM.setTheme('theme_night').ok) bad('테마 잠금', '사지 않은 테마 적용');
    else ok('테마 잠금', '상점에서 먼저 구매');
  }
  var th = G.shopBuy(S, 'theme_night');
  if (!th.ok) bad('테마 구매', th.msg);
  else if (S.theme !== 'theme_night') bad('테마 적용', S.theme);
  else ok('테마 구매·적용', '별밤 초원');
  var dc = G.shopBuy(S, 'decor_tent');
  if (!dc.ok || !S.placed.decor_tent) bad('장식 구매', dc.msg);
  else ok('장식 구매', '미니 텐트가 캠프에 놓임');
  var tg = HM.toggleDecor('decor_tent');
  if (!tg.ok || S.placed.decor_tent) bad('장식 빼기', tg.msg);
  else ok('장식 넣고 빼기', '캠프에서 뺌');
  HM.toggleDecor('decor_tent');
  if (HM.sceneHTML().indexOf('<svg') < 0) bad('캠프 장면 렌더', 'SVG 없음'); else ok('캠프 장면 렌더', '테마·파트너·장식');

  /* ---------------- 6. 파트너 키우기 · 진화 ---------------- */
  log('\n[6] 파트너 키우기 · 진화');
  S.onboarded = true;
  var firstId = HM.activePartnerId();
  if (!S.partners[firstId]) bad('시작 파트너', '없음');
  var a0 = HM.partnerAffinity(firstId);
  var cf = S.coins;
  var fd = HM.partnerFeed(firstId);
  if (!fd.ok) bad('간식 주기', fd.msg);
  else if (HM.partnerAffinity(firstId) !== Math.min(100, a0 + HM.SNACK_GAIN)) bad('간식 친밀도', HM.partnerAffinity(firstId));
  else if (S.coins !== cf - HM.SNACK_COST) bad('간식 동전', S.coins);
  else ok('간식 주기', '친밀도 +' + HM.SNACK_GAIN + ' · −' + HM.SNACK_COST + '🪙');
  var p0 = HM.partnerAffinity(firstId);
  var pt = HM.partnerPat(firstId);
  if (!pt.ok || HM.partnerAffinity(firstId) !== Math.min(100, p0 + HM.PAT_GAIN)) bad('쓰다듬기', pt.msg);
  else ok('쓰다듬기', '친밀도 +' + HM.PAT_GAIN);
  S.partners[firstId].affinity = 39;
  var ev = HM.partnerFeed(firstId);
  if (HM.partnerStage(HM.partnerAffinity(firstId)) !== 2) bad('2단계 진화', '친밀도 40인데 ' + HM.partnerStage(HM.partnerAffinity(firstId)));
  else ok('2단계 진화', '친밀도 40 → ' + HM.partnerName(firstId));
  S.partners[firstId].affinity = 80;
  if (HM.partnerStage(80) !== 3) bad('3단계 진화', '80');
  else ok('3단계 진화', '친밀도 80 → ' + HM.partnerName(firstId));
  S.coins = 3000;
  var adopt = G.shopBuy(S, 'mon_purin');
  if (!adopt.ok) bad('파트너 영입', adopt.msg);
  else if (!S.partners.purin) bad('파트너 영입 기록', '없음');
  else ok('파트너 영입', '푸링 · 앞에 나옴');
  var lead = HM.partnerSetActive(firstId);
  if (!lead.ok || S.activePartner !== firstId) bad('파트너 교대', lead.msg); else ok('파트너 교대', HM.partnerName(firstId) + ' 앞으로');
  var sheet = HM.partnerSheetHTML(firstId);
  screen('파트너 돌보기 시트', sheet);
  if (sheet.indexOf('evo-row') < 0) bad('진화 미리보기', '없음'); else ok('진화 미리보기', '아기 → 성장 → 진화');

  /* ---------------- 7. 포획 배틀 ---------------- */
  log('\n[7] 포획 배틀 — 캡슐볼 흔들림 · HP');
  S.testMode = false;
  S.learned = {};
  S.grades = {};
  S.wrongBook = {};
  S.coins = 1000;
  HM.setStudyGrade('g8');
  var noReady = HM.startQuiz('g8');
  if (noReady.ok) bad('STEP 1 잠금', '공부 없이 배틀 시작');
  else ok('STEP 1 잠금', noReady.msg);
  G.HANJA_BY_KEY.g8.hanja.slice(0, 10).forEach(function (h) { HM.learnHanja('g8', h.c); });
  if (!HM.examReady('g8')) bad('STEP 2 열림', '10자 등록 후에도 잠김'); else ok('STEP 2 열림', '도감 10자 등록');
  var st = HM.startQuiz('g8', { seed: 7 });
  if (!st.ok || !HM.quiz) bad('포획 배틀 시작', st.msg);
  else {
    var qz = HM.quiz;
    if (qz.wildHp !== HM.WILD_HP) bad('야생 HP', qz.wildHp);
    else ok('포획 배틀 시작', 'HP ' + qz.wildHp + ' · ' + qz.questions.length + '문제');
    var hp0 = qz.wildHp, coin0 = S.coins;
    var ans = HM.answerQuiz(qz.questions[0].answer);
    if (!ans.ok) bad('정답 처리', '정답인데 실패');
    else if (qz.wildHp !== hp0 - HM.HIT) bad('HP 감소', qz.wildHp);
    else if (S.coins !== coin0 + HM.COIN_PER_CORRECT) bad('정답 동전', S.coins);
    else ok('캡슐볼 명중', 'HP −' + HM.HIT + ' · +' + HM.COIN_PER_CORRECT + '🪙');
    var html = HM.captureHTML();
    if (html.indexOf('stage-ball') < 0 || html.indexOf('shake') < 0) bad('캡슐볼 흔들림 UI', 'shake 없음');
    else ok('캡슐볼 흔들림 UI', '정답마다 볼이 흔들려요');
    if (html.indexOf('야생') < 0) bad('야생 몬스터 표시', '없음');
    // 남은 문제 정답 처리 → 포획
    var guard = 0;
    while (!qz.result && guard < 30) {
      if (qz.answered) HM.nextQuestion();
      if (qz.result) break;
      HM.answerQuiz(qz.questions[qz.idx].answer);
      guard += 1;
    }
    var rr = HM.finishQuiz();
    if (!rr || !rr.victory) bad('포획 성공', '이기지 못함');
    else if (S.grades.g8.clears !== 1) bad('8급 포획 기록', S.grades.g8.clears);
    else if (!rr.firstClear) bad('첫 포획 표시', 'firstClear 아님');
    else ok('포획 성공', '정답 ' + rr.correct + '/' + rr.total + ' · +' + rr.coins + '🪙 · 다음 급수 열림');
    var resHtml = HM.captureHTML();
    screen('포획 결과 화면', resHtml);
    if (resHtml.indexOf('포획 성공') < 0) bad('포획 결과 문구', '없음'); else ok('포획 결과 문구', '🔴 포획 성공!');
  }
  HM.closeQuiz();

  // 오답 → 하트 감소 · 3번 틀리면 도망
  var st2 = HM.startQuiz('g8');
  if (!st2.ok) bad('재배틀', st2.msg);
  else {
    var qz2 = HM.quiz;
    var wrongIdx = 0;
    for (var wi = 0; wi < 4; wi++) {
      if (wi > 0) HM.nextQuestion();
      var qa = qz2.questions[qz2.idx].answer;
      wrongIdx = (qa + 1) % 4;
      HM.answerQuiz(wrongIdx);
    }
    if (qz2.hearts !== 0) bad('하트', qz2.hearts);
    else ok('오답 하트', '3번 틀리면 하트 0');
    HM.nextQuestion();
    var loseR = HM.finishQuiz();
    if (!loseR || loseR.victory) bad('도망 결과', '이겼다고 나옴');
    else ok('도망 결과', '정답 ' + loseR.correct + ' · 동전 0');
    if (!HM.wrongCount()) bad('오답 노트', '기록 없음'); else ok('오답 노트', HM.wrongCount() + '자 기록');
  }
  HM.closeQuiz();

  /* ---------------- 8. 오답 복습 ---------------- */
  log('\n[8] 오답 복습 배틀');
  var reviewQs = HM.makeReviewQuiz(10);
  if (!reviewQs.length) bad('복습 문제', '없음');
  else ok('복습 문제', reviewQs.length + '문제 · 틀린 글자 우선');
  var clearsBefore = S.grades.g8.clears;
  var rv = HM.startQuiz('g8', { review: true });
  if (!rv.ok) bad('복습 배틀 시작', rv.msg);
  else {
    var qz3 = HM.quiz;
    var g3 = 0;
    while (!qz3.result && g3 < 30) {
      if (qz3.answered) HM.nextQuestion();
      if (qz3.result) break;
      HM.answerQuiz(qz3.questions[qz3.idx].answer);
      g3 += 1;
    }
    var rvR = HM.finishQuiz();
    if (rvR && rvR.victory && S.grades.g8.clears !== clearsBefore) bad('복습은 급수 합격 아님', 'clears 변경');
    else ok('복습 배틀', '정답 ' + (rvR ? rvR.correct : 0) + ' · 급수 기록은 그대로');
  }
  HM.closeQuiz();
  if (HM.wrongCount() !== 0) bad('복습 후 오답 정리', HM.wrongCount() + '자 남음');
  else ok('복습 후 오답 정리', '맞힌 글자는 오답 노트에서 사라짐');

  /* ---------------- 9. 체육관 배틀 · 배지 ---------------- */
  log('\n[9] 체육관 배틀 — 관장 6명 · 배지 · 3초 만남');
  S.gymStage = 0;
  S.grades = { g8: { clears: 1, best: 10 } };
  if (!HM.gymUnlocked(1)) bad('체육관 1 해금', '8급 포획 후에도 잠김');
  else if (HM.gymUnlocked(2)) bad('체육관 2 잠금', '아직 열림');
  else ok('체육관 해금 순서', '8급 포획 → 1번 관장 도전 가능');
  if (!HM.gymStart(2).ok) ok('체육관 잠금', HM.gymCardHTML().indexOf('🔒') >= 0 ? '7급 포획 전 2번 잠김' : '잠김');
  var gs1 = HM.gymStart(1);
  if (!gs1.ok) bad('체육관 시작', gs1.msg);
  else {
    var gym = HM.gym;
    var gh = HM.gymHTML();
    screen('체육관 배틀 화면', gh);
    if (gh.indexOf('gym-clock') < 0) bad('제한 시간', '없음'); else ok('제한 시간', '문제마다 ' + HM.GYM_TIME + '초');
    var coin1 = S.coins;
    HM.gymAnswer(gym.questions[gym.idx].answer);
    var expect = HM.GYM_HIT + (HM.partnerAffinity(gym.myId) >= HM.EVO2_AT ? HM.GYM_PARTNER_BONUS : 0);
    if (gym.foeHp !== HM.GYM_HP - expect) bad('체육관 데미지', gym.foeHp + ' (기대 ' + (HM.GYM_HP - expect) + ')');
    else ok('체육관 데미지', '상대 HP −' + expect + (expect > HM.GYM_HIT ? ' (파트너 도움)' : ''));
    var guard5 = 0;
    while (!gym.finished && guard5 < 20) {
      HM.gymNext();
      if (gym.finished) break;
      HM.gymAnswer(gym.questions[gym.idx].answer);
      guard5 += 1;
    }
    G.__KEEP_CELEB__ = true;
    var gres = HM.gymFinish();
    if (!gres || !gres.victory) bad('체육관 승리', '이기지 못함');
    else if (S.gymStage !== 1) bad('배지 지급', S.gymStage);
    else if (S.coins - coin1 !== HM.GYM_REWARDS[0] && S.coins - coin1 !== HM.GYM_REWARDS[0] + HM.COIN_PER_CORRECT * gres.correct) {
      bad('체육관 보상', S.coins - coin1);
    } else ok('체육관 승리', '🏅 ' + gres.badge + ' · +' + gres.coins + '🪙');
    var ghtml = HM.gymHTML();
    screen('체육관 결과 화면', ghtml);
    if (ghtml.indexOf('gym-celeb') < 0 || ghtml.indexOf('만나 반짝') < 0) bad('3초 만남 연출', '없음');
    else ok('3초 만남 연출', '파트너와 관장 몬스터가 만나 반짝 + 배지');
    HM.gymSkipCeleb();
    if (HM.gymHTML().indexOf('gym-celeb') >= 0) bad('만남 건너뛰기', '아직 보임');
    else ok('만남 건너뛰기', '탭하면 결과로');
    G.__KEEP_CELEB__ = false;
  }
  HM.gymClose();
  if (HM.gymUnlocked(1)) bad('이미 이긴 체육관', '다시 열림');
  else ok('이미 이긴 체육관', '✅ PASS · 재도전 없음');
  S.grades.g7 = { clears: 1, best: 10 };
  if (!HM.gymUnlocked(2)) bad('2번 관장 해금', '7급 포획 후에도 잠김');
  else ok('2번 관장 해금', '라라 · 꽃바람 배지');
  var gs2 = HM.gymStart(2);
  if (!gs2.ok) bad('2번 관장 시작', gs2.msg);
  else {
    var gym2 = HM.gym;
    for (var w = 0; w < 8 && !gym2.finished; w++) {
      if (w > 0) HM.gymNext();
      if (gym2.finished) break;
      var qi = (gym2.questions[gym2.idx].answer + 1) % 4;
      HM.gymAnswer(qi);
    }
    var lose = HM.gymFinish();
    if (!lose || lose.victory) bad('체육관 패배', '이겼다고 나옴');
    else if (S.gymStage !== 1) bad('패배 후 배지', S.gymStage);
    else ok('체육관 패배', '도전권 유지 · 배지 그대로');
    var lh = HM.gymHTML();
    if (lh.indexOf('다시 도전') < 0) bad('패배 결과', '다시 도전 없음'); else ok('패배 결과', '🔁 다시 도전');
  }
  HM.gymClose();
  S.gymStage = 6;
  if (HM.gymCardHTML().indexOf('모두 모았어요') < 0) bad('배지 완주', '완주 안내 없음'); else ok('배지 완주', '6/6 · 마스터 트레이너');
  S.gymStage = 1;
  HM.setTestMode(true);
  if (!HM.gymUnlocked(6)) bad('테스트 모드 체육관', '안 열림'); else ok('테스트 모드 체육관', '모든 관장 체험');
  HM.setTestMode(false);

  /* ---------------- 10. 상점 · 미션 ---------------- */
  log('\n[10] 포켓상점 · 미션');
  var items = HM.shopItems();
  if (items.length < 30) bad('상점 아이템', items.length); else ok('상점 아이템', items.length + '종');
  var cats = {};
  items.forEach(function (it) { cats[it.cat] = 1; if (!(it.price >= 0) || !it.desc) bad('상점 정보', it.id); });
  if (!cats.snack || !cats.decor || !cats.theme || !cats.rank || !cats.partner || !cats.item) bad('상점 분류', Object.keys(cats).join(','));
  else ok('상점 분류', '간식·장식·볼·테마·등급·파트너');
  var snack = G.shopItem('snack_berry');
  S.coins = 1000;
  var aff0 = HM.partnerAffinity(HM.activePartnerId());
  var sb = G.shopBuy(S, 'snack_berry');
  if (!sb.ok) bad('간식 구매', sb.msg);
  else if (HM.partnerAffinity(HM.activePartnerId()) !== Math.min(100, aff0 + snack.gain)) bad('간식 즉시 먹이기', HM.partnerAffinity(HM.activePartnerId()));
  else ok('간식 즉시 먹이기', '+12 → +' + snack.gain);
  var badBuy = G.shopBuy(S, 'snack_gold'); // 동전 충분
  if (!badBuy.ok) bad('황금 사과', badBuy.msg);
  S.daily.quiz = 1;
  S.daily.claimed = {};
  var coinM = S.coins;
  var cm = HM.claimMission('d_quiz1', true);
  if (!cm.ok || S.coins !== coinM + 30) bad('일일 미션', cm.msg);
  else ok('일일 미션 보상', '+30🪙 · 다시 받기 불가 ' + (HM.claimMission('d_quiz1', true).ok ? '✗' : '✓'));
  var card = HM.shopCard(G.shopItem('mon_ripi'));
  screen('상점 카드(파트너)', card);

  /* ---------------- 11. 모든 화면 ---------------- */
  log('\n[11] 모든 화면 렌더');
  HM.closeQuiz(); HM.gymClose();
  var tabs = ['camp', 'study', 'shop', 'missions', 'trainer'];
  tabs.forEach(function (t) {
    HM.setTab(t);
    var html = t === 'camp' ? HM.campHTML() : t === 'study' ? HM.studyHTML() : t === 'shop' ? HM.shopHTML() : t === 'missions' ? HM.missionsHTML() : HM.trainerHTML();
    screen('화면 · ' + t, html);
    if (html.indexOf('undefined') >= 0) bad(t, 'undefined');
  });
  HM.setShopCat('snack');
  screen('상점 · 간식', HM.shopHTML());
  HM.setShopCat('rank');
  screen('상점 · 등급', HM.shopHTML());
  HM.setShopCat('all');
  var ob = G.__els && G.__els.onboard ? G.__els.onboard.innerHTML : '';
  (function () {
    var d = G.document.getElementById('onboard');
    var was = S.onboarded;
    S.onboarded = false;
    HM.render();
    var html = d.innerHTML;
    S.onboarded = was;
    HM.render();
    screen('온보딩(스타팅 선택)', html);
  })();
  // 한자 상세 시트
  var sheetEl = G.document.getElementById('sheet');
  HM.openSheet('g8', '日');
  if (sheetEl.innerHTML.indexOf('sheet-hanja') < 0) bad('한자 상세 시트', '없음');
  else ok('한자 상세 시트', '한자·훈음·상형·붓 획순');
  HM.closeSheet();
  // 브러시 애니메이션 마크업
  var bh = HM.brushBoxHTML({ c: '日', st: 4 }, { animate: true });
  if (bh.indexOf('brush-anim') < 0 || bh.indexOf('brush-again') < 0) bad('붓 획순 애니메이션', '없음');
  else ok('붓 획순 애니메이션', '획마다 dash 애니메이션');

  /* ---------------- 12. 여러 트레이너 ---------------- */
  log('\n[12] 여러 트레이너 (최대 ' + HM.MAX_PROFILES + '명)');
  var mainId = HM.activeProfileId();
  var pa = HM.profileAdd('둘째', 'purin');
  if (!pa.ok) bad('트레이너 추가', pa.msg);
  else if (HM.profileList().length !== 2) bad('트레이너 수', HM.profileList().length);
  else ok('트레이너 추가', '2명 · 새 트레이너는 온보딩부터');
  var psw2 = HM.profileSwitch(mainId);
  if (!psw2.ok) bad('트레이너 전환', psw2.msg);
  else if (HM.activeProfileId() !== mainId) bad('트레이너 전환 id', HM.activeProfileId());
  else ok('트레이너 전환', psw2.name + '로 복귀');
  var del = HM.profileDelete(pa.id);
  if (!del.ok || HM.profileList().length !== 1) bad('트레이너 삭제', del.msg);
  else ok('트레이너 삭제', '다시 1명');

  /* ---------------- 13. JS 오류 · 상태 ---------------- */
  log('\n[13] JS 오류 · 저장');
  var errs = G.__errs || [];
  if (errs.length) bad('JS 오류', errs.join(' | ')); else ok('JS 오류', '없음 (window.__errs = [])');
  var env = HM.storageEnvelope();
  if (!env.profiles || !env.profiles.length) bad('저장 형식', '프로필 없음'); else ok('저장 형식', '프로필 ' + env.profiles.length + '명 · localStorage');
  if (!HM.loadProfiles()) bad('불러오기', '없음'); else ok('불러오기', '상태 복원');

  /* ---------------- 결과 ---------------- */
  log('\n=== 결과 ===');
  if (fails.length) {
    log('실패 ' + fails.length + '건:');
    fails.forEach(function (f) { log('  - ' + f); });
    log('RESULT FAIL');
  } else {
    log('모든 점검 통과 (실패 0건)');
    log('RESULT OK');
  }
  G.__report = lines.join('\n');
})();
