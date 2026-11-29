/* tools/verify.js — hanja-house 자체 점검 (quickjs + dom-shim 에서 실행)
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
    var tags = ['div', 'section', 'article', 'button', 'span'];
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

  var HH = G.__hh;
  var S = HH.state;

  log('=== 우리 집 한자 친구들 · 자체 점검 ===');

  /* ---------------- 1. 캐릭터 8명 ---------------- */
  log('\n[1] 귀여운 캐릭터 8명');
  var wantChars = ['모찌', '코코', '치즈', '푸딩', '몽글', '삐요', '토토', '별이'];
  var chars = G.CHARACTERS || [];
  if (chars.length !== 8) bad('캐릭터 수', chars.length);
  else ok('캐릭터 수', '8명');
  var seenId = {}, seenName = {}, marks = {};
  var charBroken = 0;
  chars.forEach(function (c) {
    if (seenId[c.id]) bad('캐릭터 id 중복', c.id);
    seenId[c.id] = 1;
    if (seenName[c.name]) bad('캐릭터 이름 중복', c.name);
    seenName[c.name] = 1;
    if (wantChars.indexOf(c.name) < 0) bad('캐릭터 이름', c.name + ' (요청 목록에 없음)');
    if (!c.role || !c.tag) bad(c.name + ' 정보', 'role/tag 없음');
    var svg = G.characterSVG({ id: c.id, size: 100 });
    if (!svgOK(svg, c.name + ' SVG')) { charBroken += 1; return; }
    ['happy', 'joy', 'love', 'sleep', 'wink'].forEach(function (m) {
      var s2 = G.characterSVG({ id: c.id, size: 80, mood: m });
      if (!svgOK(s2, c.name + ' ' + m)) charBroken += 1;
    });
    marks[c.id] = svg;
  });
  wantChars.forEach(function (n) { if (!seenName[n]) bad('빠진 캐릭터', n); });
  // 서로 다른 그림인지 (몸통 색·귀 모양이 다르면 마크업도 달라야 함)
  var unique = {};
  for (var k in marks) unique[marks[k].slice(0, 400)] = 1;
  var uCount = Object.keys(unique).length;
  if (uCount !== chars.length) bad('캐릭터 그림 구별', uCount + '/' + chars.length);
  else ok('캐릭터 그림 구별', chars.length + '종 모두 다름');
  if (!charBroken) ok('캐릭터 SVG', '8명 × 5표정 모두 정상');

  /* ---------------- 2. 반려동물 · 가구 · 벽지 · 집 ---------------- */
  log('\n[2] 반려동물 8 · 가구 10 · 벽지 · 집 6단계');
  if (G.PETS.length !== 8) bad('반려동물 수', G.PETS.length); else ok('반려동물 수', '8종');
  var petNames = ['개코도마뱀', '꼬꼬 닭', '복슬 강아지', '삼색 고양이', '아기 토끼', '골든 햄스터', '아기 거북이', '파랑새'];
  G.PETS.forEach(function (p) {
    if (petNames.indexOf(p.name) < 0) bad('반려동물 이름', p.name);
    if (!svgOK(G.petSVG({ id: p.id, size: 64 }), p.name)) bad(p.name, '그림 오류');
    if (!(p.price > 0)) bad(p.name, '가격 없음');
  });
  ok('반려동물 이름·그림', G.PETS.map(function (p) { return p.name; }).join(', '));

  if (G.FURNITURE.length < 10) bad('가구 수', G.FURNITURE.length); else ok('가구·소품 수', G.FURNITURE.length + '종');
  G.FURNITURE.forEach(function (f) {
    if (!svgOK(G.furnitureSVG({ id: f.id, size: 64 }), f.name)) bad(f.name, '그림 오류');
  });
  ok('가구 그림', G.FURNITURE.length + '종 정상');

  if (G.WALLPAPERS.length < 6) bad('벽지 테마 수', G.WALLPAPERS.length); else ok('벽지 테마', G.WALLPAPERS.length + '종');
  if (G.HOUSE_LEVELS.length !== 6) bad('집 단계', G.HOUSE_LEVELS.length); else ok('집 단계', 'Lv.1~6');
  var houseNames = G.HOUSE_LEVELS.map(function (h) { return h.name; });
  var wantHouse = ['포근한 아기 오두막', '햇살 정원집', '다락방 코티지', '꽃테라스 이층집', '별빛 저택', '무지개 구름 성'];
  wantHouse.forEach(function (n) { if (houseNames.indexOf(n) < 0) bad('집 이름', n); });
  ok('집 이름', houseNames.join(' → '));
  var houseMarks = {};
  for (var lv = 1; lv <= 6; lv++) {
    var hs = G.houseSVG({ level: lv });
    if (!svgOK(hs, '집 Lv.' + lv)) bad('집 Lv.' + lv, '그림 오류');
    houseMarks[lv] = hs;
  }
  var houseUnique = {};
  for (var lv2 in houseMarks) houseUnique[houseMarks[lv2]] = 1;
  if (Object.keys(houseUnique).length === 6) ok('집 외관 6단계', '단계마다 그림이 다름');
  else bad('집 외관', '단계별 그림이 겹침');

  /* ---------------- 3. 한자 120자 · 상형 그림 · 붓 획순 ---------------- */
  log('\n[3] 한자 120자 · 상형 그림 · 붓 획순');
  var total = 0, noPic = [], noStroke = [], badQuiz = 0, noWords = [];
  G.HANJA_GRADES.forEach(function (g) {
    if (g.hanja.length !== 20) bad(g.label + ' 글자 수', g.hanja.length);
    g.hanja.forEach(function (h) {
      total += 1;
      if (!h.pic || h.pic.indexOf('<svg') < 0) noPic.push(h.c);
      if (!h.origin) noPic.push(h.c + '(유래)');
      if (!h.w || h.w.length < 2) noWords.push(h.c);
      if (!G.HANJA_STROKES[h.c]) noStroke.push(h.c);
      var plan = HH.brushPlan(h.c);
      if (!plan || !plan.n || !(plan.total > 0)) noStroke.push(h.c + '(계획)');
      if (hhString(h.st).length === 0) bad('획수', h.c);
    });
  });
  function hhString(v) { return v === undefined || v === null ? '' : String(v); }
  if (total !== 120) bad('전체 글자 수', total); else ok('한자 데이터', '6급수 × 20자 = 120자');
  if (noPic.length) bad('상형 그림', noPic.join(',') + ' 없음'); else ok('상형 그림', '120자 모두 있음');
  if (noWords.length) bad('대표 단어', noWords.join(',') + ' 부족'); else ok('대표 한자어', '120자 모두 2개 이상');
  if (noStroke.length) bad('붓 획순', noStroke.slice(0, 8).join(',') + ' 없음'); else ok('붓 획순 데이터', '120자 모두 있음');

  // 4지선다 퀴즈
  var q1 = HH.makeQuiz('g8', 10, 12345);
  if (q1.length !== 10) bad('퀴즈 길이', q1.length);
  q1.forEach(function (q) {
    if (!q.choices || q.choices.length !== 4) badQuiz += 1;
    if (q.answer < 0 || q.answer >= 4) badQuiz += 1;
    if (!q.prompt || !q.sub || !q.explain) badQuiz += 1;
    if (q.choices && q.choices[q.answer] !== q.correctText) badQuiz += 1;
  });
  if (badQuiz) bad('4지선다 생성', badQuiz + '문제 오류'); else ok('4지선다 퀴즈', '10문제 · 보기 4개 · 정답 일치');

  // 뇌새김 3단계
  var phases = HH.PHASES.join('→');
  if (phases !== 'pic→hanja→brush') bad('뇌새김 단계', phases); else ok('뇌새김 단계', '그림→한자→붓 획순');
  var nk = HH.neukimHTML();
  if (nk.indexOf('nk-pic') < 0 || nk.indexOf('nk-hanja') < 0 || nk.indexOf('brush-box') < 0) bad('뇌새김 화면', '3단계 누락');
  else if (!clean(nk)) bad('뇌새김 화면', 'undefined 포함');
  else ok('뇌새김 화면', '3단계 모두 렌더');
  var box = HH.brushBoxHTML({ c: '日', h: '날 일', st: 4 }, { animate: true });
  if (box.indexOf('brush-svg') < 0 || box.indexOf('brush-count') < 0 || box.indexOf('획순 다시 보기') < 0) bad('붓 획순 칸', '요소 누락');
  else ok('붓 획순 칸', '획 애니메이션 · 획 카운터 · 다시 보기');

  /* ---------------- 4. 공부 → 시험 흐름 ---------------- */
  log('\n[4] STEP 1 공부 → STEP 2 시험');
  var g8 = G.HANJA_BY_KEY.g8;
  var learnedNow = HH.learnedIn('g8');
  for (var i = 0; i < g8.hanja.length && HH.step1Count('g8') < HH.STUDY_NEED; i++) {
    G.learnHanja('g8', g8.hanja[i].c);
  }
  if (!HH.step1Done('g8')) bad('STEP 1', '10자를 외웠는데 시험이 열리지 않음');
  else ok('STEP 1', '10자 학습 → 시험 해금');
  if (!HH.examReady('g8')) bad('시험 준비', '준비되지 않음');
  else ok('시험 준비', 'g8 시험 가능');
  var beforeCoins = S.coins;
  var q = HH.startQuiz('g8');
  if (!q) bad('시험 시작', '시작 실패');
  else {
    var guard = 0;
    while (!q.finished && guard < 20) {
      var cur = q.questions[q.idx];
      HH.answerQuiz(cur.answer);
      if (!q.finished) HH.nextQuestion();
      guard += 1;
    }
    var res = HH.finishQuiz();
    if (!res) bad('시험 결과', '결과 없음');
    else if (q.examiner !== g8.boss) bad('시험관', q.examiner);
    else if (!q.victory) bad('시험 합격', '전부 맞혔는데 불합격');
    else if (!(S.coins > beforeCoins)) bad('동전 보상', '늘지 않음');
    else ok('시험 흐름', '10문제 전부 정답 → 합격 · 동전 +' + (S.coins - beforeCoins));
    if (!HH.gradeState('g8').clears) bad('급수 기록', 'clears 없음');
    if (!HH.isUnlocked('g7')) bad('다음 급수', 'g7 이 열리지 않음');
    else ok('다음 급수 해금', '8급 합격 → 7급 열림');
  }
  HH.clearQuiz();

  /* ---------------- 5. 미션 ---------------- */
  log('\n[5] 동전 모으기 미션');
  var dailyReady = HH.DAILY_MISSIONS.filter(function (m) { return HH.metricValue(m.metric) >= m.target; });
  if (!dailyReady.length) bad('일일 미션', '진행한 일이 있는데 달성 미션이 없음');
  else {
    var m0 = dailyReady[0];
    var c0 = S.coins;
    var claim = HH.claimMission(m0.id, true);
    if (!claim.ok) bad('미션 보상', claim.msg);
    else if (S.coins !== c0 + m0.reward) bad('미션 보상액', S.coins - c0);
    else ok('일일 미션 보상', m0.name + ' +' + m0.reward + '🪙');
    var again = HH.claimMission(m0.id, true);
    if (again.ok) bad('미션 중복 수령', '두 번 받힘');
    else ok('미션 중복 방지', again.msg);
  }
  if (HH.ACH_MISSIONS.length < 5) bad('업적 수', HH.ACH_MISSIONS.length); else ok('업적', HH.ACH_MISSIONS.length + '개');

  /* ---------------- 6. 집 업그레이드 · 가구 배치 · 벽지 ---------------- */
  log('\n[6] 집 업그레이드 · 가구 배치 · 벽지');
  S.coins = 6000;   // 점검용으로 넉넉히
  var lv0 = HH.houseLevel();
  if (lv0 !== 1) bad('처음 집', 'Lv.' + lv0);
  var up2 = G.shopItem('house_lv2');
  var buy2 = G.shopBuy(S, 'house_lv2');
  if (!buy2.ok) bad('Lv.2 구매', buy2.msg);
  else if (HH.houseLevel() !== 2) bad('Lv.2 반영', 'houseLevel ' + HH.houseLevel());
  else ok('집 업그레이드', 'Lv.1 ' + G.houseLevelInfo(1).name + ' → Lv.2 ' + HH.houseTitle());
  // 순서 건너뛰기 방지
  var skip = G.shopBuy(S, 'house_lv4');
  if (skip.ok) bad('집 순서', 'Lv.4 를 건너뛰고 삼');
  else ok('집 순서 지킴', skip.msg);
  // Lv.6까지
  for (var lv3 = 3; lv3 <= 6; lv3++) {
    var r = G.shopBuy(S, 'house_lv' + lv3);
    if (!r.ok) bad('Lv.' + lv3 + ' 구매', r.msg);
  }
  if (HH.houseLevel() !== 6) bad('최종 집', 'Lv.' + HH.houseLevel()); else ok('집 6단계 완성', '무지개 구름 성');
  if (HH.nextHouseItem()) bad('마지막 집', '다음 업그레이드가 남음'); else ok('마지막 집', '더 올릴 단계 없음');

  var furn = G.FURNITURE[0];
  var bf = G.shopBuy(S, furn.id);
  if (!bf.ok) bad('가구 구매', bf.msg);
  else if (!S.placed[furn.id]) bad('가구 자동 배치', 'placed 없음');
  else if (HH.placedFurniture().indexOf(furn.id) < 0) bad('가구 배치 목록', furn.id);
  else ok('가구 구매·배치', furn.name + ' → 집에 놓임');
  var room1 = HH.roomHTML();
  if (room1.indexOf('data-furn="' + furn.id + '"') < 0) bad('방 안 가구 렌더', furn.id + ' 없음');
  else ok('방 안 가구 렌더', furn.name);
  var off = HH.toggleFurniture(furn.id);
  if (!off.ok || S.placed[furn.id]) bad('가구 빼기', off.msg);
  else if (HH.roomHTML().indexOf('data-furn="' + furn.id + '"') >= 0) bad('가구 빼기 반영', '아직 방에 있음');
  else ok('가구 빼기·다시 놓기', '방에서 사라짐');
  HH.toggleFurniture(furn.id);

  var wall = G.WALLPAPERS[2];
  var bw = G.shopBuy(S, wall.id);
  if (!bw.ok) bad('벽지 구매', bw.msg);
  else if (HH.activeWallpaper().id !== wall.id) bad('벽지 적용', HH.activeWallpaper().id);
  else if (HH.roomHTML().indexOf(wall.accent) < 0) bad('벽지 그림 반영', wall.accent);
  else ok('벽지 테마', wall.name + ' 적용');

  /* ---------------- 7. 반려동물 키우기 ---------------- */
  log('\n[7] 반려동물 키우기 (간식 · 쓰다듬기 · 애정)');
  var dog = G.PETS.filter(function (p) { return p.id === 'pet_dog'; })[0];
  var bd = G.shopBuy(S, 'pet_dog');
  if (!bd.ok) bad('반려동물 구매', bd.msg);
  else if (!HH.petRecord('pet_dog')) bad('반려동물 등록', '기록 없음');
  else ok('반려동물 맞이', dog.name);
  if (HH.roomHTML().indexOf('data-id="pet_dog"') < 0) bad('방 안 반려동물', 'pet_dog 없음');
  else ok('방 안 반려동물', '강아지가 방에 있음');

  var c1 = S.coins;
  var feed1 = HH.petFeed('pet_dog');
  if (!feed1.ok) bad('간식 주기', feed1.msg);
  else if (HH.petAffection('pet_dog') !== HH.PET_FEED_GAIN) bad('애정 상승', HH.petAffection('pet_dog'));
  else if (S.coins !== c1 - HH.PET_FEED_COST) bad('간식 값', c1 - S.coins);
  else ok('간식 주기', '마음 +' + HH.PET_FEED_GAIN + ' · ' + HH.PET_FEED_COST + '🪙');
  var pat = HH.petPat('pet_dog');
  if (!pat.ok) bad('쓰다듬기', pat.msg);
  else if (HH.petAffection('pet_dog') !== HH.PET_FEED_GAIN + HH.PET_PAT_GAIN) bad('쓰다듬기 애정', HH.petAffection('pet_dog'));
  else ok('쓰다듬기', '마음 +' + HH.PET_PAT_GAIN);

  // 레벨 1 → 2 → 3
  var lvA = HH.petLevel(HH.petAffection('pet_dog'));
  if (lvA !== 1) bad('처음 반려동물 레벨', lvA);
  var guard2 = 0;
  while (HH.petLevel(HH.petAffection('pet_dog')) < 2 && guard2 < 20) { HH.petFeed('pet_dog'); guard2 += 1; }
  if (HH.petLevel(HH.petAffection('pet_dog')) !== 2) bad('Lv.2 친한 친구', HH.petAffection('pet_dog'));
  else ok('애정 Lv.2', HH.petLevelName(HH.petAffection('pet_dog')));
  guard2 = 0;
  while (HH.petLevel(HH.petAffection('pet_dog')) < 3 && guard2 < 30) { HH.petFeed('pet_dog'); guard2 += 1; }
  if (HH.petLevel(HH.petAffection('pet_dog')) !== 3) bad('Lv.3 단짝', HH.petAffection('pet_dog'));
  else ok('애정 Lv.3', HH.petLevelName(HH.petAffection('pet_dog')));
  // 상한 100
  for (var f2 = 0; f2 < 10; f2++) HH.petFeed('pet_dog');
  if (HH.petAffection('pet_dog') !== HH.PET_MAX) bad('애정 상한', HH.petAffection('pet_dog'));
  else ok('애정 상한', '마음 100에서 멈춤');
  if (!S.pets['pet_dog'].feeds || !S.pets['pet_dog'].pats) bad('돌봄 기록', 'feeds/pats 없음');
  else ok('돌봄 기록', '간식 ' + S.pets['pet_dog'].feeds + '번 · 쓰다듬기 ' + S.pets['pet_dog'].pats + '번');
  if (S.daily.fed < 3) bad('일일 간식 미션 집계', S.daily.fed);
  else ok('일일 미션 집계', '간식 ' + S.daily.fed + '번');
  var ps = HH.petSheetHTML('pet_dog');
  if (!clean(ps) || ps.indexOf('간식') < 0 || ps.indexOf('쓰다듬기') < 0) bad('돌보기 화면', '요소 누락');
  else ok('돌보기 화면', '간식·쓰다듬기·마음 게이지');
  // 동전 부족
  var saved = S.coins;
  S.coins = 0;
  var poor = HH.petFeed('pet_dog');
  S.coins = saved;
  if (poor.ok) bad('간식 동전 부족', '동전 없이도 성공');
  else ok('간식 동전 검사', poor.msg);

  /* ---------------- 8. 하루 30분 제한 ---------------- */
  log('\n[8] 하루 30분 사용 제한');
  HH.state.onboarded = true;   // 사용 시간은 온보딩 뒤부터 잽니다
  if (HH.DAILY_LIMIT_SEC !== 1800) bad('제한 시간', HH.DAILY_LIMIT_SEC);
  var startUsed = HH.usageUsed();
  HH.usageTickBy(HH.DAILY_LIMIT_SEC + 5);
  if (!HH.usageLocked()) bad('30분 제한', '잠기지 않음 (' + HH.usageUsed() + ')');
  else if (HH.usageRemaining() !== 0) bad('남은 시간', HH.usageRemaining());
  else ok('30분 제한', '1,800초에서 잠김');
  var lm = HH.limitModalHTML();
  if (lm.indexOf('30분') < 0 || lm.indexOf('limit-card') < 0) bad('한도 안내', '문구 누락');
  else ok('한도 안내', '30분 안내 모달');
  var lockedQuiz = HH.startQuiz('g8');
  if (lockedQuiz) bad('한도 중 시험', '시험이 시작됨');
  else ok('한도 중 차단', '새 시험 시작 막힘');
  S.dailyUsedDate = '2000-01-01';
  S.dailyUsedSec = 1800;
  HH.normalize(S);
  if (S.dailyUsedSec !== 0) bad('날짜 변경 초기화', S.dailyUsedSec);
  else ok('날짜 변경', '자정이 지나면 30분 다시 채워짐');

  /* ---------------- 9. 여러 명 사용자 ---------------- */
  log('\n[9] 여러 명 사용자 (최대 8명)');
  if (HH.MAX_PROFILES !== 8) bad('최대 사용자', HH.MAX_PROFILES);
  var startCount = HH.profileList().length;
  var addFail = 0;
  while (HH.profileList().length < 8) {
    var a = HH.profileAdd('친구' + HH.profileList().length);
    if (!a.ok) { addFail += 1; break; }
  }
  if (HH.profileList().length !== 8) bad('사용자 8명', HH.profileList().length + '명');
  else ok('사용자 추가', '8명까지 만들어짐');
  var over = HH.profileAdd('아홉번째');
  if (over.ok) bad('사용자 초과', '9명이 만들어짐');
  else ok('사용자 초과 차단', over.msg);
  var newState = HH.state;
  if (newState.coins !== HH.STARTER_COINS) bad('새 사용자 시작 동전', newState.coins);
  else ok('사용자별 기록 분리', '새 사용자는 ' + HH.STARTER_COINS + '🪙 부터');
  var firstId = HH.profileList()[0].id;
  var sw = HH.profileSwitch(firstId);
  if (!sw.ok) bad('사용자 전환', sw.msg);
  else if (HH.state.coins === HH.STARTER_COINS && HH.state.houseLevel !== 6) bad('전환 후 기록', '이전 사용자 기록이 아님');
  else ok('사용자 전환', HH.state.name + ' · Lv.' + HH.houseLevel() + ' · 🪙 ' + HH.state.coins);
  var delId = HH.profileList()[HH.profileList().length - 1].id;
  var del = HH.profileDelete(delId);
  if (!del.ok) bad('사용자 삭제', del.msg); else ok('사용자 삭제', HH.profileList().length + '명 남음');
  var env = HH.storageEnvelope();
  if (!env.profiles || !env.profiles.length) bad('저장 형식', 'profiles 없음');
  else ok('저장 형식', env.profiles.length + '명 프로필');

  /* ---------------- 10. 화면 렌더 ---------------- */
  log('\n[10] 모든 화면 렌더');
  HH.setTab('house');
  screen('우리 집 화면', HH.houseHTML());
  if (HH.houseHTML().indexOf('house-panel') >= 0) bad('우리 집 화면', '집 업그레이드 카드가 남아 있음');
  else ok('우리 집 화면 — 집 업그레이드 카드 제거됨');
  HH.setStudyGrade('g8');
  HH.setStudyMode('cards');
  screen('급수공부 (카드)', HH.studyHTML());
  HH.setStudyMode('blink');
  screen('급수공부 (깜빡이)', HH.studyHTML());
  screen('상점 전체', HH.shopHTML());
  ['pet', 'furniture', 'house', 'wall'].forEach(function (cat) {
    HH.setShopCat(cat);
    screen('상점 · ' + cat, HH.shopHTML());
  });
  HH.setShopCat('all');
  screen('미션 화면', HH.missionsHTML());
  screen('내 정보 화면', HH.crewHTML());
  HH.setTab('house');
  HH.setTestMode(true);
  var qb = HH.startQuiz('g3');
  if (!qb) bad('테스트 모드 시험', 'g3 시험 시작 실패');
  else screen('시험 화면', HH.battleHTML());
  HH.clearQuiz();
  HH.setTestMode(false);
  HH.setTab('house');

  var onboardHTML = (function () {
    var old = HH.state.onboarded;
    var html = '';
    HH.state.onboarded = false;
    try {
      HH.render();
      var el = G.document.getElementById('onboard');
      html = el ? el.innerHTML : '';
    } catch (e) { html = ''; }
    HH.state.onboarded = old;
    HH.render();
    return html;
  })();
  if (!onboardHTML || onboardHTML.indexOf('ob-card') < 0) bad('온보딩 화면', '그리지 못함');
  else screen('온보딩 화면', onboardHTML);

  /* ---------------- 11. 🎈 스페셜 초대 손님 한자 놀이 ---------------- */
  log('\n[11] 🎈 스페셜 초대 손님 한자 놀이 (단계별 해금 · PASS · 다시 잠김)');
  S = HH.state;
  if (HH.SPECIAL_MAX !== 6) bad('스페셜 단계 수', HH.SPECIAL_MAX);
  else ok('스페셜 단계', '6단계');
  if (HH.SPECIAL_REWARDS.length !== 6) bad('스페셜 보상 개수', HH.SPECIAL_REWARDS.length);
  else ok('스페셜 보상', HH.SPECIAL_REWARDS.map(function (n) { return '+' + n; }).join(' / ') + '🪙');
  if (HH.SPECIAL_TIME !== 10) bad('스페셜 제한 시간', HH.SPECIAL_TIME); else ok('스페셜 제한 시간', '문제마다 10초');
  if (HH.SPECIAL_HP !== 100) bad('스페셜 응원 게이지', HH.SPECIAL_HP); else ok('응원 게이지', '100 vs 100');

  // 상태 기본값 · 옛 기록 이전
  if (HH.defaultState().specialStage !== 0) bad('스페셜 기본 단계', HH.defaultState().specialStage);
  else ok('스페셜 기록', '새 사용자는 0단계부터');
  [undefined, null, 'x', -3, 2.6, 9, NaN].forEach(function (v) {
    var st = { specialStage: v };
    HH.normalize(st);
    var want = v === 2.6 ? 3 : (typeof v === 'number' && isFinite(v) ? (v < 0 ? 0 : Math.min(6, Math.round(v))) : 0);
    if (st.specialStage !== want) bad('스페셜 기록 정리', String(v) + ' → ' + st.specialStage + ' (기대 ' + want + ')');
  });
  ok('스페셜 기록 정리', 'undefined·음수·소수·초과값 모두 0~6 으로');

  // 6단계 사다리 + 나와 시합 금지
  var lad = HH.specialLadder();
  var names = lad.map(function (f) { return f.name; }).join(' → ');
  var wantSp = ['코코', '치즈', '푸딩', '몽글', '토토', '별이'];
  if (lad.length !== 6) bad('스페셜 친구 수', lad.length);
  else if (lad.map(function (f) { return f.name; }).join() !== wantSp.join()) bad('스페셜 친구 순서', names);
  else ok('스페셜 친구', '1단계 ' + names);
  var oldChar = S.charId;
  S.charId = 'coco';
  var lad2 = HH.specialLadder();
  var ids2 = lad2.map(function (f) { return f.id; });
  var uniq2 = {};
  ids2.forEach(function (x) { uniq2[x] = 1; });
  if (ids2.indexOf('coco') >= 0) bad('나와 시합', '내 캐릭터 코코가 초대 손님으로 나옴');
  else if (Object.keys(uniq2).length !== 6) bad('초대 손님 중복', ids2.join(','));
  else if (lad2[0].name === '코코') bad('대체 친구', '이름이 코코 그대로');
  else ok('나와 시합 금지', '내가 코코면 1단계는 ' + lad2[0].name + '으로');
  S.charId = oldChar;
  var lad3 = HH.specialLadder();
  if (lad3[0].name !== '코코') bad('사다리 원복', lad3[0].name);

  // 화면 맨 아래 배치
  S.specialStage = 0;
  var houseMarkup = HH.houseHTML();
  var gradeAt = houseMarkup.indexOf('grade-panel');
  var heroAt = houseMarkup.indexOf('house-hero');
  var specialAt = houseMarkup.indexOf('special-panel');
  if (specialAt < 0) bad('스페셜 카드', '우리 집 화면에 없음');
  else if (!(gradeAt >= 0 && gradeAt < heroAt && heroAt < specialAt)) bad('스페셜 카드 위치', '공부 → 집 → 스페셜 순서가 아님');
  else if (houseMarkup.trim().slice(-10) !== '</section>') bad('스페셜 카드 위치', '화면 끝이 아님');
  else ok('화면 배치 순서', '공부(grade-panel) → 집·캐릭터 → 스페셜 맨 아래');
  if (houseMarkup.indexOf('🎈 스페셜 초대 손님 한자 놀이') < 0) bad('스페셜 카드 제목', '문구 없음');
  else ok('스페셜 카드 제목', '🎈 스페셜 초대 손님 한자 놀이');
  if (houseMarkup.indexOf('🔒') < 0) bad('스페셜 잠금 표시', '없음');
  else ok('스페셜 잠금 표시', '🔒 N단계/급수 합격 후 열림');
  var savedGrades0 = S.grades;
  S.grades = {};
  var lockedCard = HH.specialCardHTML();
  var lockedOpen = HH.specialUnlocked();
  S.grades = savedGrades0;
  if (lockedOpen) bad('스페셜 처음 잠금', '합격 기록 없이 열려 있음');
  else if (lockedCard.indexOf('special-start') >= 0) bad('스페셜 처음 잠금', '잠겼는데 놀이 시작 버튼이 있음');
  else if (lockedCard.indexOf('🔒') < 0) bad('스페셜 처음 잠금', '잠금 안내 없음');
  else ok('스페셜 처음 상태', '0/6 PASS · 1단계 잠김');

  // 급수를 합격해야 열리는가 (검사용으로 g8 합격 기록 하나만 둡니다)
  S.grades = { g8: { clears: 1, best: 10 } };
  S.specialStage = 0;
  S.testMode = false;
  var cc0 = HH.clearedCount();
  if (cc0 !== 1) bad('스페셜 해금 조건', '합격한 급수 ' + cc0 + '개');
  else if (S.specialStage !== 0) bad('스페셜 초기 단계', S.specialStage);
  else if (!HH.specialUnlocked(1)) bad('스페셜 해금', '8급 합격 후에도 1단계가 안 열림');
  else ok('스페셜 해금', '합격 ' + cc0 + '개 → 1단계 열림');
  if (HH.specialUnlocked(2)) bad('스페셜 순서', '1단계를 이기지 않았는데 2단계가 열림');
  else ok('스페셜 순서', '한 단계씩만 열림');
  if (HH.specialStart(2).ok) bad('스페셜 건너뛰기', '2단계가 시작됨');
  else ok('스페셜 건너뛰기 차단', HH.specialStart(2).msg);

  // 한 판 지면 도전권 유지
  S.coins = 3000;
  var go = HH.specialStart(1);
  var sp = HH.special;
  if (!go.ok || !sp) bad('스페셜 시작', go.msg);
  else if (sp.stage !== 1 || sp.friendName !== '코코') bad('스페셜 1단계 상대', sp.friendName);
  else if (sp.questions.length !== HH.SPECIAL_QS) bad('스페셜 문제 수', sp.questions.length);
  else ok('스페셜 1단계 시작', '코코 · ' + sp.questions.length + '문제 · 10초');
  if (!sp) { /* 시작 실패면 아래 검사는 건너뜁니다 */ }
  else {
    var sH = HH.specialHTML();
    screen('스페셜 놀이 화면', sH);
    if (sH.indexOf('spClock') < 0 || sH.indexOf('spTimeBar') < 0) bad('스페셜 타이머', '시계 없음');
    else ok('스페셜 타이머', '10초 시계 · 게이지 바');
    if (sH.indexOf('data-act="special-answer"') < 0) bad('스페셜 보기', '정답 버튼 없음');
    else ok('스페셜 보기', '4지선다 버튼');
    // 시간 초과 → 내 게이지 -15, 도전권 유지
    var meBefore = sp.me;
    var to = HH.specialTimeout();
    if (!to || to.ok) bad('시간 초과', '오답 처리 안 됨');
    else if (sp.me !== meBefore - HH.SPECIAL_PENALTY) bad('시간 초과 감점', sp.me);
    else ok('시간 초과', '내 게이지 -' + HH.SPECIAL_PENALTY + ' · 도전권 유지');
    // 남은 문제 전부 오답 → 패배, specialStage 그대로
    var guard3 = 0;
    while (!sp.finished && guard3 < 40) {
      var cur = sp.questions[sp.idx];
      HH.specialAnswer((cur.answer + 1) % 4);
      if (!sp.finished) HH.specialNext();
      guard3 += 1;
    }
    if (!sp.finished || !sp.result) bad('스페셜 패배', '끝나지 않음');
    else if (sp.result.victory) bad('스페셜 패배', '전부 틀렸는데 이김');
    else if (S.specialStage !== 0) bad('패배 후 단계', S.specialStage);
    else if (!HH.specialUnlocked(1)) bad('패배 후 재도전', '1단계가 잠겨 버림');
    else ok('스페셜 패배', '도전권 유지 → 바로 다시 도전 가능');
    var endH = HH.specialHTML();
    if (endH.indexOf('결과 보기') < 0) bad('마지막 문제 피드백', '결과 보기 버튼 없음');
    else ok('마지막 문제 피드백', '정답 확인 → 결과 보기');
    HH.specialShowResult();
    var loseH = HH.specialHTML();
    screen('스페셜 결과(패배)', loseH);
    if (loseH.indexOf('다시 도전') < 0) bad('패배 결과 화면', '다시 도전 버튼 없음');
    else ok('패배 결과 화면', '🔁 다시 도전 버튼');
  }

  // 반려동물 도우미 (있으면 정답마다 +5)
  var petsNow = HH.ownedPets();
  if (!petsNow.length) { G.shopBuy(S, 'pet_dog'); }
  var petHelperId = HH.ownedPets()[0];

  // 이번엔 전부 정답 → PASS · 보상 · 다시 잠김
  HH.specialClose();
  S.specialStage = 0;
  S.coins = 3000;
  var coinsBefore = S.coins;
  var go2 = HH.specialStart(1);
  var sp2 = HH.special;
  if (!go2.ok || !sp2) bad('스페셜 재시작', go2.msg);
  else {
    if (sp2.petId !== petHelperId) bad('스페셜 도우미', sp2.petId);
    else ok('스페셜 도우미', HH.state.pets[sp2.petId] ? '반려동물 ' + sp2.petId + ' 와 함께' : '반려동물과 함께');
    var fr0 = sp2.friend;
    var a1 = HH.specialAnswer(sp2.questions[sp2.idx].answer);
    var expectHit = HH.SPECIAL_HIT + (sp2.petId ? HH.SPECIAL_PET_BONUS : 0);
    if (!a1.ok) bad('스페셜 정답', '정답인데 실패');
    else if (fr0 - sp2.friend !== expectHit) bad('스페셜 데미지', (fr0 - sp2.friend) + ' (기대 ' + expectHit + ')');
    else ok('스페셜 정답', '친구 게이지 -' + expectHit + (sp2.petId ? ' (도우미 +' + HH.SPECIAL_PET_BONUS + ')' : ''));
    var guard4 = 0;
    while (!sp2.finished && guard4 < 40) {
      HH.specialNext();
      HH.specialAnswer(sp2.questions[sp2.idx].answer);
      guard4 += 1;
    }
    if (!sp2.finished || !sp2.result) bad('스페셜 승리', '끝나지 않음');
    else if (!sp2.result.victory) bad('스페셜 승리', '전부 맞혔는데 짐');
    else if (S.specialStage !== 1) bad('PASS 단계', S.specialStage);
    else if (S.coins - coinsBefore !== HH.SPECIAL_REWARDS[0]) bad('PASS 보상', S.coins - coinsBefore);
    else ok('스페셜 PASS', '1단계 코코 ✅ · +' + HH.SPECIAL_REWARDS[0] + '🪙 · 다음은 다시 잠김');
    if (HH.specialUnlocked(1)) bad('PASS 후 다시 잠금', '1단계가 아직 열려 있음');
    else if (HH.specialUnlocked(2)) bad('PASS 후 다시 잠금', '2단계가 열려 버림');
    else ok('PASS 후 다시 잠김', '1단계 ✅ PASS · 2단계는 7급 합격 후');
    HH.specialShowResult();
    var celebH = HH.specialHTML();
    if (celebH.indexOf('sp-celeb-room') < 0 || celebH.indexOf('방에서 만나 반가워해요') < 0) {
      bad('스페셜 성공 방 만남', '3초 만남 연출이 안 보임');
    } else ok('스페셜 성공 방 만남', '두 캐릭터 방 만남 3초 연출 표시');
    HH.specialSkipCeleb();
    var winH = HH.specialHTML();
    screen('스페셜 결과(PASS)', winH);
    if (winH.indexOf('PASS') < 0 || winH.indexOf('다시 잠겨요') < 0) bad('PASS 결과 화면', 'PASS·잠금 안내 없음');
    else ok('PASS 결과 화면', '✅ PASS 도장 · 다시 잠김 안내');
  }
  var cardHTML = HH.specialCardHTML();
  if (cardHTML.indexOf('sp-stamp') < 0) bad('사다리 PASS 표시', '✅ PASS 없음');
  else if (cardHTML.indexOf('✅ PASS') < 0) bad('사다리 PASS 글자', '✅ PASS 문구 없음');
  else ok('사다리 PASS 표시', '1단계 ✅ PASS');
  if (cardHTML.indexOf('2단계 합격 후 열림') < 0) bad('사다리 잠금 안내', '2단계 합격 후 열림 없음');
  else ok('사다리 잠금 안내', '🔒 2단계 합격 후 열림');

  // 다음 급수를 합격하면 2단계가 열린다
  if (HH.specialUnlocked(2)) bad('PASS 직후 잠금', '2단계가 아직 열려 있음');
  else ok('PASS 직후 잠금', '2단계는 다음 급수 합격 전까지 🔒');
  HH.gradeState('g7').clears = (HH.gradeState('g7').clears || 0) + 1;
  var lad4 = HH.specialLadder();
  if (!HH.specialUnlocked(2)) bad('다음 급수 합격 후', '2단계가 안 열림');
  else if (HH.specialCardHTML().indexOf('data-id="2"') < 0) bad('2단계 버튼', '놀이 시작 버튼 없음');
  else ok('다음 급수 합격 후', '2단계 ' + lad4[1].name + ' 🎈 놀이 시작');
  if (HH.specialCardHTML().indexOf('PASS <b>1</b>/6') < 0) bad('PASS 카운터', '1/6 아님');
  else ok('PASS 카운터', '1/6');

  // 테스트 모드 — 합격 기록 없이도 지금 단계를 체험
  S.specialStage = 0;
  S.grades = {};
  if (HH.specialUnlocked(1)) bad('테스트 모드 전 잠금', '합격 기록 없이 열려 있음');
  else ok('합격 전 잠금', '급수 합격 0개 → 1단계 잠김');
  HH.setTestMode(true);
  if (!HH.specialUnlocked(1)) bad('테스트 모드 해금', '열리지 않음');
  else ok('테스트 모드 해금', '🧪 테스트 모드에서는 바로 체험');
  var goT = HH.specialStart(1);
  if (!goT.ok) bad('테스트 모드 시작', goT.msg);
  else screen('테스트 모드 놀이 화면', HH.specialHTML());
  HH.specialClose();
  HH.setTestMode(false);
  // 6단계까지 올라가면 끝
  HH.state.specialStage = 6;
  if (HH.specialStart(6).ok) bad('모든 단계 완료', '6단계를 또 시작함');
  else if (HH.specialCardHTML().indexOf('모두 이겼어요') < 0) bad('모든 단계 완료', '완주 안내 없음');
  else ok('모든 단계 완료', '6/6 PASS · 완주 안내');
  HH.state.specialStage = 1;
  HH.specialClose();

  /* ---------------- 12. JS 오류 ---------------- */
  log('\n[12] JS 오류');
  var errs = G.__errs || [];
  if (errs.length) bad('JS 오류', errs.join(' | '));
  else ok('JS 오류', '없음 (window.__errs = [])');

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
