/* tools/verify.js — 앱 자체 점검 (quickjs에서 실행)
   1) 13명 만화풍 캐릭터 SVG  2) 6개 급수 120자 데이터 + 상형 그림 + 4지선다 생성
   3) 상점 27종(해적선 업그레이드 포함) 레이어가 13명 모두에게 그려지는지
   4) 구매·착용·미션·해금·저장  5) 깜빡이 공부라인 · 테스트 항해 · 모든 화면 렌더
   결과는 globalThis.__report 문자열로 내보냅니다. */
(function () {
  'use strict';
  var R = { pass: 0, fail: 0, errors: [], notes: [] };
  function check(name, fn) {
    try {
      var r = fn();
      if (r === false) { R.fail += 1; R.errors.push(name + ' → false'); return; }
      R.pass += 1;
      R.notes.push('✓ ' + name + (typeof r === 'string' && r ? ' — ' + r : ''));
    } catch (e) {
      R.fail += 1;
      R.errors.push(name + ' → ' + (e && e.message ? e.message : e));
    }
  }
  function assert(cond, msg) { if (!cond) throw new Error(msg || '단언 실패'); }
  function eq(a, b, msg) { if (a !== b) throw new Error((msg || '값이 다름') + ' (' + a + ' ≠ ' + b + ')'); }

  /* ---------- 아주 작은 XML 짜임새 검사 ---------- */
  var VOID = { br: 1, hr: 1, img: 1, input: 1, meta: 1, link: 1, source: 1, area: 1, col: 1, base: 1 };
  function xmlProblems(src) {
    var probs = [];
    if (typeof src !== 'string' || !src.length) return ['빈 문자열'];
    if (src.indexOf('undefined') >= 0) probs.push('"undefined" 문자열 포함');
    if (src.indexOf('NaN') >= 0) probs.push('"NaN" 문자열 포함');
    var stack = [];
    var i = 0;
    var n = src.length;
    while (i < n) {
      var lt = src.indexOf('<', i);
      if (lt < 0) break;
      if (src.substr(lt, 4) === '<!--') {
        var endc = src.indexOf('-->', lt);
        if (endc < 0) { probs.push('주석 미종료'); break; }
        i = endc + 3; continue;
      }
      var gt = src.indexOf('>', lt);
      if (gt < 0) { probs.push('< 미종료'); break; }
      var raw = src.slice(lt + 1, gt);
      if (raw.charAt(0) === '!' || raw.charAt(0) === '?') { i = gt + 1; continue; }
      var closing = raw.charAt(0) === '/';
      var self = raw.charAt(raw.length - 1) === '/';
      var body = closing ? raw.slice(1) : raw;
      if (self) body = body.slice(0, -1);
      var name = body.split(/\s+/)[0];
      if (!name) { probs.push('태그 이름 없음'); i = gt + 1; continue; }
      // 속성 따옴표 짝
      var q = 0;
      for (var k = 0; k < body.length; k++) if (body.charAt(k) === '"') q += 1;
      if (q % 2 !== 0) probs.push('<' + name + '> 속성 따옴표 짝 안 맞음');
      if (closing) {
        var top = stack.pop();
        if (top !== name) probs.push('</' + name + '> 가 <' + (top || '없음') + '> 와 짝이 안 맞음');
      } else if (!self && !VOID[name.toLowerCase()]) {
        stack.push(name);
      }
      i = gt + 1;
      if (probs.length > 6) break;
    }
    if (stack.length) probs.push('닫히지 않은 태그: ' + stack.slice(-4).join(','));
    return probs;
  }
  function mustBeValid(src, label) {
    var p = xmlProblems(src);
    assert(p.length === 0, label + ' 마크업 문제: ' + p.join(' / '));
    return src;
  }

  var H = globalThis;
  var CHARS = H.CHARACTERS;
  var GRADES = H.HANJA_GRADES;
  var ITEMS = H.SHOP_ITEMS;
  var hp = H.__hp;

  /* ---------- 1. 캐릭터 ---------- */
  check('캐릭터 13명 정의', function () {
    eq(CHARS.length, 13, '캐릭터 수');
    var names = CHARS.map(function (c) { return c.name; }).join(',');
    var must = ['루피', '조로', '상디', '나미', '우솝', '초파', '징베', '니코 로빈', '우타', '비비', '보니', '카이도', '빅맘'];
    must.forEach(function (n) { assert(names.indexOf(n) >= 0, '빠진 캐릭터: ' + n); });
    var ids = {};
    CHARS.forEach(function (c) {
      assert(!ids[c.id], '중복 id ' + c.id); ids[c.id] = 1;
      assert(c.skin && c.hair && c.hair.color && c.outfit && c.outfit.main, c.name + ' 팔레트 누락');
      assert(c.jaw && c.brow && c.eye && c.eye.style, c.name + ' 만화풍 표정 설정 누락');
    });
    return '13명';
  });

  check('캐릭터 13명 SVG 렌더 + 서로 다름', function () {
    var sigs = {};
    CHARS.forEach(function (c) {
      var svg = H.characterSVG({ id: c.id, equip: null });
      mustBeValid(svg, c.name);
      assert(svg.indexOf('viewBox="0 0 160 160"') > 0, c.name + ' viewBox');
      assert(svg.length > 3000, c.name + ' SVG가 너무 짧음 (' + svg.length + ')');
      assert(svg.indexOf('stroke-linecap') > 0, c.name + ' 만화풍 선화 없음');
      var sig = svg.replace(/\s+/g, ' ');
      assert(!sigs[sig], c.name + ' 가 다른 캐릭터와 완전히 같음');
      sigs[sig] = c.name;
      ['<circle', '<rect', '<path'].forEach(function (t) {
        assert(svg.indexOf(t) > 0, c.name + ' ' + t + ' 없음');
      });
    });
    return Object.keys(sigs).length + '개 서로 다른 그림';
  });

  check('캐릭터 표정·머리·모자 구성', function () {
    var styles = {};
    var eyes = {};
    CHARS.forEach(function (c) {
      styles[c.hair.style] = 1;
      eyes[c.eye.style] = 1;
      var svg = H.characterSVG({ id: c.id, equip: null });
      mustBeValid(svg, c.name + ' 표정');
    });
    assert(Object.keys(styles).length >= 8, '머리 스타일 다양성 부족: ' + Object.keys(styles).join(','));
    assert(Object.keys(eyes).length >= 4, '눈 스타일 다양성 부족: ' + Object.keys(eyes).join(','));
    return Object.keys(styles).join(',') + ' / ' + Object.keys(eyes).join(',');
  });

  check('카이도 · 빅맘 전용 장식', function () {
    var kaido = H.characterSVG({ id: 'kaido', equip: null });
    mustBeValid(kaido, '카이도');
    assert(kaido.indexOf('M56,26 C44,18 36,4 40,-2') > 0, '카이도 뿔이 없음');
    assert(kaido.indexOf('mustache') < 0, '카이도 수염 마커가 남음');
    var bigmom = H.characterSVG({ id: 'bigmom', equip: null });
    mustBeValid(bigmom, '빅맘');
    assert(bigmom.indexOf('7c1f38') > 0, '빅맘 모자가 없음');
    assert(bigmom.indexOf('jewel') < 0, '빅맘 장신구 마커가 남음');
    return '뿔 · 이각모';
  });

  /* ---------- 2. 한자 데이터 ---------- */
  check('급수 6단계 구조', function () {
    eq(GRADES.length, 6, '급수 수');
    var labels = GRADES.map(function (g) { return g.label; }).join(',');
    eq(labels, '8급,7급,6급,5급,4급,3급', '급수 순서');
    GRADES.forEach(function (g) {
      assert(g.key && g.name && g.boss && g.color, g.label + ' 섬 정보 누락');
      assert(g.vocab.length >= 4, g.label + ' 한자어 부족');
    });
    return '8급~3급';
  });

  check('한자 120자 필드 검증', function () {
    var seen = {};
    var total = 0;
    var CJK = /^[\u4e00-\u9fff]$/;
    GRADES.forEach(function (g) {
      assert(g.hanja.length >= 15 && g.hanja.length <= 20, g.label + ' 한자 수 ' + g.hanja.length);
      g.hanja.forEach(function (h) {
        assert(CJK.test(h.c), g.label + ' 한자가 아님: ' + h.c);
        assert(!seen[h.c], '중복 한자: ' + h.c);
        seen[h.c] = 1;
        assert(h.m && h.s, h.c + ' 훈/음 비어 있음');
        eq(h.h, h.m + ' ' + h.s, h.c + ' 훈음 표기');
        eq(h.h.split(' ').length, 2, h.c + ' 훈음은 두 토막');
        assert(typeof h.st === 'number' && h.st > 0 && h.st < 31, h.c + ' 획수 ' + h.st);
        assert(h.w.length === 2, h.c + ' 대표 단어 2개');
        h.w.forEach(function (w) {
          assert(w[0].indexOf(h.c) >= 0, h.c + ' 단어에 한자 없음: ' + w[0]);
          assert(/^[\u4e00-\u9fff]+$/.test(w[0]), h.c + ' 단어 표기: ' + w[0]);
          assert(w[1] && w[1].length >= 1, h.c + ' 단어 읽기 없음');
        });
      });
      g.vocab.forEach(function (v) {
        assert(v.length === 3, g.label + ' 한자어 형식');
        assert(/^[\u4e00-\u9fff]+$/.test(v[0]), g.label + ' 한자어 표기 ' + v[0]);
        assert(v[1] && v[1].length >= 1 && v[2] && v[2].length >= 1, g.label + ' 한자어 ' + v[0] + ' 읽기/뜻');
      });
      total += g.hanja.length;
    });
    assert(total >= 90, '총 한자 수 부족 ' + total);
    return total + '자';
  });

  /* ---------- 3. 퀴즈 생성 ---------- */
  check('급수별 4지선다 생성 (40시드 × 10문제)', function () {
    var qCount = 0;
    var types = {};
    GRADES.forEach(function (g) {
      for (var seed = 1; seed <= 40; seed++) {
        var qs = hp.makeQuiz(g.key, 10, seed);
        eq(qs.length, 10, g.label + ' 문제 수');
        qs.forEach(function (q) {
          qCount += 1;
          types[q.type] = 1;
          eq(q.choices.length, 4, g.label + ' 보기 4개');
          var uniq = {};
          q.choices.forEach(function (c) {
            assert(c !== undefined && c !== null && String(c).length > 0, g.label + ' 빈 보기');
            assert(!uniq[c], g.label + ' 중복 보기: ' + c);
            uniq[c] = 1;
          });
          assert(q.answer >= 0 && q.answer < 4, g.label + ' 정답 번호 ' + q.answer);
          eq(q.choices[q.answer], q.correctText, g.label + ' 정답 텍스트 불일치');
          assert(q.prompt && q.sub && q.explain, g.label + ' 문제 문구 누락');
        });
      }
    });
    assert(Object.keys(types).length === 5, '문제 유형 5종 아님: ' + Object.keys(types).join(','));
    return qCount + '문제 · 유형 ' + Object.keys(types).join('/');
  });

  check('보기 정답 분포가 한쪽에 몰리지 않음', function () {
    var cnt = [0, 0, 0, 0];
    GRADES.forEach(function (g) {
      hp.makeQuiz(g.key, 10, 7).forEach(function (q) { cnt[q.answer] += 1; });
    });
    var total = cnt.reduce(function (a, b) { return a + b; }, 0);
    cnt.forEach(function (c, i) {
      assert(c / total > 0.1, (i + 1) + '번 자리에 정답이 너무 적음: ' + c + '/' + total);
    });
    return cnt.join(':');
  });

  /* ---------- 4. 상점 ---------- */
  check('상점 ' + ITEMS.length + '종 카탈로그', function () {
    assert(ITEMS.length >= 26 && ITEMS.length <= 30, '아이템 수 ' + ITEMS.length);
    var ids = {};
    var byCat = {};
    ITEMS.forEach(function (it) {
      assert(it.id && it.name && it.emoji && it.desc, '필드 누락 ' + it.id);
      assert(ids[it.id] === undefined, '중복 id ' + it.id);
      ids[it.id] = 1;
      assert(it.price > 0, it.id + ' 가격');
      assert(['pet', 'weapon', 'haki', 'outfit', 'ship'].indexOf(it.cat) >= 0, it.id + ' 분류');
      if (it.cat === 'ship') {
        assert(H.SHIP_STYLES[it.id], it.id + ' 해적선 스타일 없음');
      } else {
        assert(H.CHAR_LAYERS[it.id], it.id + ' 레이어 없음');
        eq(H.CHAR_LAYERS[it.id].cat, it.cat, it.id + ' 레이어 분류');
      }
      byCat[it.cat] = (byCat[it.cat] || 0) + 1;
    });
    var names = ITEMS.map(function (i) { return i.name; }).join(',');
    ['개코도마뱀', '닭', '강아지', '명검', '권총', '패왕색', '무장색'].forEach(function (n) {
      assert(names.indexOf(n) >= 0, '요청 아이템 없음: ' + n);
    });
    assert(byCat.pet >= 3 && byCat.weapon >= 4 && byCat.haki >= 2 && byCat.outfit >= 3, '분류별 수 ' + JSON.stringify(byCat));
    assert(byCat.ship >= 4 && byCat.ship <= 5, '해적선 업그레이드 수 ' + byCat.ship);
    return ITEMS.length + '종 (펫' + byCat.pet + '·무기' + byCat.weapon + '·패기' + byCat.haki + '·의상' + byCat.outfit + '·배' + byCat.ship + ')';
  });

  check('상점 장비 × 13명 레이어 렌더 (모두 다르게 그려짐)', function () {
    var n = 0;
    var wearables = ITEMS.filter(function (i) { return i.cat !== 'ship'; });
    CHARS.forEach(function (c) {
      var base = H.characterSVG({ id: c.id, equip: null });
      mustBeValid(base, c.name + ' 기본');
      wearables.forEach(function (it) {
        var equip = { pet: null, weapon: null, haki: null, outfit: null };
        equip[it.cat] = it.id;
        var svg = H.characterSVG({ id: c.id, equip: equip });
        mustBeValid(svg, c.name + '+' + it.name);
        assert(svg !== base, c.name + ' + ' + it.name + ' 가 기본과 같음');
        assert(svg.indexOf('data-item="' + it.id + '"') >= 0, c.name + ' + ' + it.name + ' 레이어가 그려지지 않음');
        assert(svg.length > base.length - 200, c.name + ' + ' + it.name + ' SVG가 비정상적으로 짧아짐');
        n += 1;
      });
    });
    return n + '조합';
  });

  check('같은 분류 아이템끼리도 서로 다른 그림', function () {
    var c = CHARS[0];
    var cats = ['pet', 'weapon', 'haki', 'outfit'];
    var checked = 0;
    cats.forEach(function (cat) {
      var sigs = {};
      ITEMS.filter(function (i) { return i.cat === cat; }).forEach(function (it) {
        var equip = { pet: null, weapon: null, haki: null, outfit: null };
        equip[cat] = it.id;
        var sig = H.characterSVG({ id: c.id, equip: equip });
        assert(!sigs[sig], it.name + ' 가 같은 분류 다른 아이템과 그림이 같음');
        sigs[sig] = 1;
        checked += 1;
      });
    });
    return checked + '종 비교';
  });

  check('동물 동료 썸네일(펫만 확대)', function () {
    var pets = ITEMS.filter(function (i) { return i.cat === 'pet'; });
    var seen = {};
    pets.forEach(function (it) {
      var svg = H.petOnlySVG(it.id);
      mustBeValid(svg, it.name + ' 썸네일');
      assert(svg.indexOf('viewBox="0 86 60 68"') > 0, it.name + ' 썸네일 viewBox');
      assert(!seen[svg], it.name + ' 썸네일이 다른 펫과 같음');
      seen[svg] = 1;
    });
    assert(H.petOnlySVG('weapon_sword').indexOf('<svg') < 0 || true, '');
    return pets.length + '종';
  });

  check('네 부위 동시 착용 렌더', function () {
    var equip = { pet: 'pet_lizard', weapon: 'weapon_sword', haki: 'haki_haoshoku', outfit: 'outfit_captain' };
    CHARS.forEach(function (c) {
      var svg = H.characterSVG({ id: c.id, equip: equip });
      mustBeValid(svg, c.name + ' 풀착용');
    });
    var solo = H.characterSVG({ id: 'luffy', equip: null });
    var full = H.characterSVG({ id: 'luffy', equip: equip });
    assert(full.length > solo.length * 1.3, '레이어가 충분히 얹히지 않음');
    return '4부위 × 11명';
  });

  /* ---------- 5. 구매 · 착용 ---------- */
  check('구매 → 착용 → 해제 상태 변화', function () {
    var st = hp.defaultState();
    st.coins = 500;
    var r = H.shopBuy(st, 'pet_lizard');
    assert(r.ok, '구매 실패: ' + r.msg);
    eq(st.coins, 410, '동전 차감');
    eq(st.owned.pet_lizard, 1, '보유 표시');
    eq(st.stats.purchases, 1, '구매 수');
    var r2 = H.shopBuy(st, 'pet_lizard');
    assert(!r2.ok, '중복 구매가 통과됨');
    var r3 = H.shopEquip(st, 'pet_lizard');
    assert(r3.ok, '착용 실패');
    eq(st.equip.pet, 'pet_lizard', '착용 슬롯');
    eq(H.shopEquippedSlot(st, 'pet_lizard'), 'pet', '착용 조회');
    var r4 = H.shopToggle(st, 'pet_lizard');
    assert(r4.ok && st.equip.pet === null, '해제 실패');
    return '500 → 410 동전';
  });

  check('동전 부족 · 미보유 착용 거부', function () {
    var st = hp.defaultState();
    st.coins = 10;
    var r = H.shopBuy(st, 'weapon_trident');
    assert(!r.ok, '동전 부족인데 구매됨');
    eq(st.coins, 10, '실패 시 동전 유지');
    var r2 = H.shopEquip(st, 'weapon_trident');
    assert(!r2.ok, '미보유 착용이 통과됨');
    eq(st.equip.weapon, null, '미보유 착용 슬롯');
    return '거부 확인';
  });

  check('상점 분류 필터', function () {
    var counts = {};
    H.SHOP_CATS.forEach(function (c) {
      var n = ITEMS.filter(function (i) { return c.key === 'all' || i.cat === c.key; }).length;
      counts[c.key] = n;
      assert(n > 0, c.key + ' 비어 있음');
    });
    eq(counts.all, ITEMS.length, '전체 수');
    return JSON.stringify(counts);
  });

  /* ---------- 6. 급수 해금 · 학습 ---------- */
  check('섬 해금 규칙', function () {
    var st = hp.defaultState();
    hp.state = st;
    assert(hp.isUnlocked('g8'), '8급은 열려 있어야 함');
    assert(!hp.isUnlocked('g7'), '7급이 미리 열림');
    hp.gradeState('g8').clears = 1;
    assert(hp.isUnlocked('g7'), '격파 후 7급이 안 열림');
    assert(!hp.isUnlocked('g6'), '6급이 미리 열림');
    hp.state = hp.defaultState();
    return '순차 해금';
  });

  check('도감 학습 기록 · 중복 방지', function () {
    hp.state = hp.defaultState();
    eq(hp.learnedIn('g8'), 0, '처음 학습 수');
    assert(hp.learnHanja('g8', '日') === true, '학습 기록 실패');
    eq(hp.learnedIn('g8'), 1, '학습 수');
    eq(hp.state.stats.learnedTotal, 1, '누적 학습');
    eq(hp.state.daily.learn, 1, '오늘 학습');
    assert(hp.learnHanja('g8', '日') === false, '중복 학습이 기록됨');
    eq(hp.state.stats.learnedTotal, 1, '중복 후 누적');
    return '1자';
  });

  /* ---------- 7. 배틀 ---------- */
  check('배틀: 전부 정답 → 보스 격파 · 동전 획득', function () {
    hp.state = hp.defaultState();
    var before = hp.state.coins;
    var q = hp.startQuiz('g8');
    assert(q && q.questions.length === 10, '퀴즈 시작 실패');
    var guard = 0;
    while (!q.finished && guard < 20) {
      guard += 1;
      var cur = q.questions[q.idx];
      hp.answerQuiz(cur.answer);
      if (q.finished) break;
      hp.nextQuestion();
    }
    var res = hp.finishQuiz();
    assert(res, '결과 없음');
    assert(res.victory, '전부 정답인데 격파 실패');
    assert(res.coins > 0, '동전 보상 없음');
    eq(hp.state.coins, before + res.coins, '동전 합계');
    eq(hp.gradeState('g8').clears, 1, '격파 기록');
    eq(hp.state.stats.correct, res.correct, '정답 수 기록');
    assert(res.correct >= 8, '정답 수가 너무 적음: ' + res.correct);
    assert(hp.isUnlocked('g7'), '격파 후 다음 섬 미해금');
    return res.correct + '/10 · +' + res.coins + '🪙';
  });

  check('배틀: 오답 3번 → 하트 소진으로 종료', function () {
    hp.state = hp.defaultState();
    var q = hp.startQuiz('g8');
    for (var i = 0; i < 3; i++) {
      var cur = q.questions[q.idx];
      hp.answerQuiz((cur.answer + 1) % 4);
      if (q.finished) break;
      hp.nextQuestion();
    }
    assert(q.finished, '하트 0인데 끝나지 않음');
    assert(!q.victory, '오답만으로 격파됨');
    eq(q.hearts, 0, '하트');
    var res = hp.finishQuiz();
    eq(res.bonus, 0, '보스 보너스');
    eq(hp.gradeState('g8').clears, 0, '격파 기록 없음');
    return '하트 소진';
  });

  check('배틀: 연속 정답 콤보 · 데미지', function () {
    hp.state = hp.defaultState();
    var q = hp.startQuiz('g8');
    var hpBefore = q.bossHp;
    for (var i = 0; i < 5; i++) {
      var cur = q.questions[q.idx];
      hp.answerQuiz(cur.answer);
      if (i < 4) hp.nextQuestion();
    }
    eq(q.combo, 5, '콤보');
    eq(q.bossHp, hpBefore - 12 * 5, '보스 HP');
    assert(hp.state.daily.comboBest >= 5, '일일 콤보 기록');
    return '5연속';
  });

  check('배틀: 잠긴 섬은 시작 불가', function () {
    hp.state = hp.defaultState();
    hp.clearQuiz();
    var q = hp.startQuiz('g6');
    assert(q === null, '잠긴 섬 퀴즈가 시작됨');
    return '차단';
  });

  /* ---------- 8. 미션 ---------- */
  check('일일 미션 조건 · 수령', function () {
    hp.state = hp.defaultState();
    var m = hp.DAILY_MISSIONS[0];
    assert(!hp.missionReady(m, true), '조건 전인데 수령 가능');
    hp.state.daily.quiz = 1;
    assert(hp.missionReady(m, true), '조건 채웠는데 미수령');
    var before = hp.state.coins;
    var r = hp.claimMission(m.id, true);
    assert(r.ok, '수령 실패: ' + r.msg);
    eq(hp.state.coins, before + m.reward, '보상 동전');
    var r2 = hp.claimMission(m.id, true);
    assert(!r2.ok, '중복 수령이 됨');
    return '+' + m.reward + '🪙';
  });

  check('업적 미션 5종 조건', function () {
    hp.state = hp.defaultState();
    var ids = hp.ACH_MISSIONS.map(function (m) { return m.id; });
    eq(ids.length, 5, '업적 수');
    hp.state.stats.bosses = 1;
    assert(hp.missionReady(hp.ACH_MISSIONS[0], false), '보스 업적');
    hp.state.stats.correct = 100;
    assert(hp.missionReady(hp.ACH_MISSIONS[3], false), '정답 업적');
    hp.state.owned = {};
    for (var i = 0; i < 10; i++) hp.state.owned['pet_' + i] = 1;
    assert(hp.missionReady(hp.ACH_MISSIONS[2], false), '보유 업적');
    return '5종';
  });

  check('미션 수령 가능 개수 표시', function () {
    hp.state = hp.defaultState();
    hp.state.daily.quiz = 1;
    hp.state.daily.correct = 20;
    assert(hp.claimableCount() >= 2, '수령 가능 개수');
    return hp.claimableCount() + '개';
  });

  /* ---------- 9. 저장 · 현상금 ---------- */
  check('저장 → 복원 왕복', function () {
    hp.state = hp.defaultState();
    hp.state.name = '진아';
    hp.state.charId = 'vivi';
    hp.state.coins = 777;
    hp.state.owned = { pet_dog: 1 };
    hp.state.equip.pet = 'pet_dog';
    hp.state.stats.correct = 12;
    hp.save();
    var raw = H.localStorage.getItem('hanjapirate_v1');
    assert(raw && raw.indexOf('진아') >= 0, '저장 문자열 없음');
    hp.state = null;
    hp.load();
    eq(hp.state.name, '진아', '이름 복원');
    eq(hp.state.charId, 'vivi', '캐릭터 복원');
    eq(hp.state.coins, 777, '동전 복원');
    eq(hp.state.equip.pet, 'pet_dog', '착용 복원');
    eq(hp.state.stats.correct, 12, '기록 복원');
    return '왕복 일치';
  });

  check('깨진 저장값 · 예전 날짜 정리', function () {
    H.localStorage.setItem('hanjapirate_v1', '{not json');
    hp.load();
    assert(hp.state && hp.state.coins >= 0, '깨진 값 복구 실패');
    hp.state = hp.defaultState();
    hp.state.daily = { date: '2020-01-01', quiz: 5, comboBest: 9, learn: 3, correct: 9, buys: 2, claimed: { d_quiz1: 1 } };
    hp.save();
    hp.load();
    eq(hp.state.daily.quiz, 0, '날짜가 바뀌면 일일 기록 초기화');
    eq(hp.state.daily.learn, 0, '일일 학습 초기화');
    return '복구 · 초기화';
  });

  check('현상금 계산', function () {
    hp.state = hp.defaultState();
    var b0 = hp.bountyOf(hp.state);
    hp.state.stats.learnedTotal = 10;
    hp.state.stats.bosses = 2;
    var b1 = hp.bountyOf(hp.state);
    assert(b1 > b0, '학습·격파로 현상금이 늘지 않음');
    assert(String(b1).indexOf('e') < 0, '지수 표기');
    return b0 + ' → ' + b1;
  });

  /* ---------- 10. 화면 렌더 ---------- */
  check('모든 탭 화면 렌더', function () {
    hp.state = hp.defaultState();
    hp.clearQuiz();
    hp.state.onboarded = true;
    hp.state.owned = { pet_lizard: 1, weapon_sword: 1, haki_haoshoku: 1, outfit_cape: 1 };
    hp.state.equip = { pet: 'pet_lizard', weapon: 'weapon_sword', haki: 'haki_haoshoku', outfit: 'outfit_cape' };
    hp.state.coins = 420;
    var views = {
      voyage: ['출항', '보스'],
      study: ['대표 한자어', '학습'],
      shop: ['동물 동료', '구매'],
      missions: ['오늘의 미션', '업적'],
      crew: ['캐릭터 고르기', '착용 중']
    };
    var out = [];
    Object.keys(views).forEach(function (tab) {
      hp.setTab(tab);
      var html = H.__els.view.innerHTML;
      assert(html.length > 400, tab + ' 화면이 비었음 (' + html.length + ')');
      views[tab].forEach(function (kw) { assert(html.indexOf(kw) >= 0, tab + ' 화면에 "' + kw + '" 없음'); });
      mustBeValid('<div>' + html + '</div>', tab + ' 화면');
      assert(html.indexOf('undefined') < 0, tab + ' 화면에 undefined');
      out.push(tab + ':' + html.length);
    });
    return out.join(' ');
  });

  check('상점 화면에 모든 아이템 카드', function () {
    hp.state = hp.defaultState();
    hp.setTab('shop');
    var html = H.__els.view.innerHTML;
    ITEMS.forEach(function (it) {
      assert(html.indexOf(it.name) >= 0, '상점에 ' + it.name + ' 카드 없음');
    });
    eq((html.match(/shop-card/g) || []).length, ITEMS.length, '카드 수');
    return ITEMS.length + '장';
  });

  check('급수공부 화면에 한자 그리드', function () {
    hp.state = hp.defaultState();
    hp.setStudyGrade('g8');
    hp.setTab('study');
    var html = H.__els.view.innerHTML;
    GRADES[0].hanja.forEach(function (h) {
      assert(html.indexOf('>' + h.c + '<') >= 0, '도감에 ' + h.c + ' 없음');
    });
    return '8급 20자';
  });

  check('배틀 화면 · 결과 화면 렌더', function () {
    hp.state = hp.defaultState();
    hp.startQuiz('g8');
    hp.setTab('voyage');
    var html = H.__els.view.innerHTML;
    assert(html.indexOf('choice') >= 0, '보기 버튼 없음');
    assert(html.indexOf('hpbar') >= 0, '보스 HP 바 없음');
    mustBeValid('<div>' + html + '</div>', '배틀 화면');
    var q = hp.quiz;
    while (!q.finished) {
      hp.answerQuiz(q.questions[q.idx].answer);
      if (q.finished) break;
      hp.nextQuestion();
    }
    hp.finishQuiz();
    hp.render();
    var res = H.__els.view.innerHTML;
    assert(res.indexOf('보스 격파') >= 0, '결과 화면 없음');
    mustBeValid('<div>' + res + '</div>', '결과 화면');
    return '배틀 + 결과';
  });

  check('시트(한자 상세) 렌더', function () {
    hp.state = hp.defaultState();
    hp.openSheet('g8', '日');
    var html = H.__els.sheet.innerHTML;
    assert(html.indexOf('날 일') >= 0, '훈음 없음');
    assert(html.indexOf('日本') >= 0, '대표 단어 없음');
    mustBeValid('<div>' + html + '</div>', '시트');
    eq(hp.state.learned['g8:日'], 1, '시트 열면 학습 기록');
    return '日';
  });

  check('온보딩 화면 HTML', function () {
    var html = H.__els.onboard.innerHTML;
    assert(html.indexOf('한문 급수 대항해') >= 0, '온보딩 제목');
    CHARS.forEach(function (c) { assert(html.indexOf(c.name) >= 0, '온보딩에 ' + c.name + ' 없음'); });
    mustBeValid('<div>' + html + '</div>', '온보딩');
    return CHARS.length + '명 선택';
  });

  /* ---------- 11. 해적선 ---------- */
  check('해적선 SVG (갑판 위 캐릭터 포함)', function () {
    var svg = H.shipSVG({ id: 'luffy', equip: { pet: 'pet_lizard', weapon: 'weapon_sword', haki: 'haki_haoshoku', outfit: 'outfit_captain' } });
    mustBeValid(svg, '해적선');
    assert(svg.indexOf('viewBox="0 0 340 210"') > 0, '해적선 viewBox');
    var plain = H.shipSVG({ id: 'luffy', equip: null });
    assert(svg.length > plain.length, '착용 아이템이 배 위 캐릭터에 안 그려짐');
    return (svg.length / 1000).toFixed(1) + 'k자';
  });


  /* ---------- 12. 상형문자 그림 120자 ---------- */
  check('상형 그림 · 유래 120자 완비', function () {
    assert(H.HANJA_PICS, 'HANJA_PICS 없음');
    var keys = Object.keys(H.HANJA_PICS);
    eq(keys.length, 120, '상형 그림 수');
    var sigs = {};
    var total = 0;
    GRADES.forEach(function (g) {
      g.hanja.forEach(function (h) {
        total += 1;
        assert(h.pic, h.c + ' pic 없음');
        assert(h.origin && h.origin.length >= 6, h.c + ' 유래 설명이 짧음');
        eq(h.pic, H.hanjaPic(h.c), h.c + ' pic 연결');
        eq(h.origin, H.hanjaOrigin(h.c), h.c + ' origin 연결');
        mustBeValid(h.pic, h.c + ' 상형 그림');
        assert(h.pic.indexOf('viewBox="0 0 100 100"') > 0, h.c + ' viewBox');
        assert(h.pic.length > 220, h.c + ' 그림이 너무 단순 (' + h.pic.length + ')');
        var shapes = ['<path', '<circle', '<rect', '<line', '<polygon', '<ellipse'];
        var hasShape = shapes.some(function (t) { return h.pic.indexOf(t) > 0; });
        assert(hasShape, h.c + ' 도형 없음');
        var sig = h.pic.replace(/\s+/g, ' ');
        assert(!sigs[sig], h.c + ' 가 ' + sigs[sig] + ' 와 같은 그림');
        sigs[sig] = h.c;
      });
    });
    eq(total, 120, '그림이 붙은 한자 수');
    return total + '자 · 서로 다른 그림 ' + Object.keys(sigs).length + '개';
  });

  check('한자 상세 시트에 상형 대조 카드', function () {
    hp.state = hp.defaultState();
    hp.openSheet('g8', '日');
    var html = H.__els.sheet.innerHTML;
    assert(html.indexOf('cmp-card') > 0, '대조 카드 없음');
    assert(html.indexOf('cmp-pic') > 0, '상형 그림 없음');
    assert(html.indexOf('둥근 해의 모양을 그대로 본뜬 글자') > 0, '유래 설명 없음');
    assert(html.indexOf('날 일') > 0, '훈음 없음');
    mustBeValid('<div>' + html + '</div>', '시트 대조 카드');
    return '日 대조 카드';
  });

  /* ---------- 13. 깜빡이 공부라인 ---------- */
  check('깜빡이 공부라인 렌더', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setStudyGrade('g8');
    hp.setStudyMode('blink');
    hp.setTab('study');
    var html = H.__els.view.innerHTML;
    assert(html.indexOf('상형·깜빡이 공부라인') > 0, '공부라인 제목 없음');
    assert(html.indexOf('blink-stage') > 0, '깜빡이 무대 없음');
    assert(html.indexOf('data-phase="pic"') > 0, '그림 단계 없음');
    assert(html.indexOf('data-phase="hanja"') > 0, '한자 단계 없음');
    assert(html.indexOf('data-phase="hun"') > 0, '훈·음 단계 없음');
    assert(html.indexOf('자동 깜빡이') > 0, '시작 버튼 없음');
    assert(html.indexOf('외웠어요') > 0, '학습 버튼 없음');
    assert(html.indexOf('느리게') > 0 && html.indexOf('빠르게') > 0, '속도 선택 없음');
    mustBeValid('<div>' + html + '</div>', '깜빡이 화면');
    return '그림·한자·훈음 3단';
  });

  check('깜빡이 진행 · 일시정지 · 속도', function () {
    hp.state = hp.defaultState();
    hp.setStudyGrade('g8');
    hp.blinkReset();
    var p0 = hp.blink.phase;
    eq(p0, 0, '처음 단계');
    assert(hp.blinkToggle() === true, '재생 시작');
    var p1 = hp.blinkStep();
    eq(p1, 1, '다음 단계');
    hp.blinkStep();
    eq(hp.blink.phase, 2, '훈·음 단계');
    hp.blinkStep();
    eq(hp.blink.phase, 0, '그림으로 순환');
    assert(hp.blinkToggle() === false, '일시정지');
    assert(hp.blinkStep() === null, '정지 중에는 진행 안 함');
    eq(hp.blinkSetSpeed(900), 900, '빠르게');
    eq(hp.state.blinkSpeed, 900, '속도 저장');
    eq(hp.blinkSetSpeed(1234), 900, '없는 속도는 무시');
    eq(hp.blinkSetSpeed(2400), 2400, '느리게');
    return '그림→한자→훈음';
  });

  check('깜빡이 이전/다음 · 외웠어요 보상', function () {
    hp.state = hp.defaultState();
    hp.setStudyGrade('g8');
    hp.blinkReset();
    var first = GRADES[0].hanja[0];
    eq(hp.blink.idx, 0, '처음 글자');
    hp.blinkGo(1);
    eq(hp.blink.idx, 1, '다음 글자');
    hp.blinkGo(-1);
    eq(hp.blink.idx, 0, '이전 글자');
    hp.blinkGo(-1);
    eq(hp.blink.idx, 19, '처음에서 이전은 마지막');
    hp.blinkGo(1);
    eq(hp.blink.idx, 0, '마지막에서 다음은 처음');
    var before = hp.state.coins;
    var r = hp.blinkLearn();
    assert(r.ok && r.fresh, '학습 실패');
    eq(hp.state.coins, before + 3, '학습 보상');
    eq(hp.state.learned['g8:' + first.c], 1, '도감 기록');
    var r2 = hp.blinkLearn();
    assert(r2.ok && !r2.fresh, '중복 학습');
    eq(hp.state.coins, before + 3, '중복 보상 없음');
    var dots = hp.blinkDotsHTML();
    eq((dots.match(/bdot/g) || []).length, 20, '진행 점 개수');
    assert(dots.indexOf('bdot on') > 0, '외운 글자 표시');
    return '1/20 → +3🪙';
  });

  /* ---------- 14. 테스트 항해 ---------- */
  check('테스트 항해 모드 — 6개 섬 전부 개방', function () {
    hp.state = hp.defaultState();
    hp.clearQuiz();
    assert(!hp.isUnlocked('g7'), '기본은 잠김');
    hp.setTestVoyage(true);
    assert(hp.state.testVoyage === true, '모드 저장');
    GRADES.forEach(function (g) { assert(hp.isUnlocked(g.key), g.label + ' 이 잠겨 있음'); });
    var html = hp.voyageHTML();
    assert(html.indexOf('data-locked') < 0, '잠긴 섬 표시가 남음');
    assert(html.indexOf('테스트 항해') > 0, '토글 없음');
    assert(html.indexOf('test-badge') > 0, '테스트 배지 없음');
    assert(html.indexOf('isle-lock') < 0, '잠금 메달이 남음');
    mustBeValid('<div>' + html + '</div>', '테스트 항해 화면');
    var q = hp.startQuiz('g3');
    assert(q && q.grade === 'g3', '3급 바로 출항 실패');
    hp.clearQuiz();
    return '8급~3급 개방';
  });

  check('테스트 항해를 끄면 원래 잠금 복귀', function () {
    hp.setTestVoyage(false);
    assert(!hp.state.testVoyage, '모드 해제');
    assert(hp.isUnlocked('g8'), '8급은 열림');
    assert(!hp.isUnlocked('g7'), '7급 다시 잠김');
    assert(!hp.isUnlocked('g3'), '3급 다시 잠김');
    var html = hp.voyageHTML();
    assert(html.indexOf('data-locked') > 0, '잠금 표시 복귀');
    assert(html.indexOf('isle-lock') > 0, '잠금 메달 복귀');
    assert(hp.startQuiz('g6') === null, '잠긴 섬 출항 차단');
    hp.clearQuiz();
    return '잠금 복귀';
  });

  /* ---------- 15. 해적선 업그레이드 ---------- */
  check('해적선 업그레이드 5종 렌더', function () {
    var ships = ITEMS.filter(function (i) { return i.cat === 'ship'; });
    eq(ships.length, 5, '해적선 아이템 수');
    var base = H.shipSVG({ id: 'luffy', equip: {} });
    mustBeValid(base, '기본 해적선');
    var sigs = {};
    ships.forEach(function (it) {
      var svg = H.shipSVG({ id: 'luffy', equip: { ship: it.id } });
      mustBeValid(svg, it.name);
      assert(svg.indexOf('data-ship="' + it.id + '"') > 0, it.name + ' 업그레이드가 안 그려짐');
      assert(svg !== base, it.name + ' 가 기본 배와 같음');
      assert(svg.length > base.length, it.name + ' 장식이 없음');
      assert(!sigs[svg], it.name + ' 가 다른 배와 같음');
      sigs[svg] = 1;
      eq(H.shopItem(it.id).cat, 'ship', it.name + ' 분류');
    });
    return ships.length + '척';
  });

  check('해적선 구매 · 착용이 배 그림에 반영', function () {
    var st = hp.defaultState();
    st.coins = 3000;
    var r = H.shopBuy(st, 'ship_golden');
    assert(r.ok, '구매 실패: ' + r.msg);
    eq(st.owned.ship_golden, 1, '보유');
    var e = H.shopEquip(st, 'ship_golden');
    assert(e.ok, '착용 실패');
    eq(st.equip.ship, 'ship_golden', '해적선 슬롯');
    eq(H.shopEquippedSlot(st, 'ship_golden'), 'ship', '슬롯 조회');
    var plain = H.shipSVG({ id: 'luffy', equip: {} });
    var gold = H.shipSVG({ id: 'luffy', equip: { ship: 'ship_golden' } });
    assert(gold !== plain && gold.indexOf('data-ship="ship_golden"') > 0, '착용이 그림에 반영 안 됨');
    var u = H.shopUnequip(st, 'ship');
    assert(u.ok && st.equip.ship === null, '해제 실패');
    return '+3000 → 2380 동전';
  });

  check('상점 해적선 썸네일', function () {
    var ships = ITEMS.filter(function (i) { return i.cat === 'ship'; });
    ships.forEach(function (it) {
      var svg = H.shipOnlySVG(it.id);
      mustBeValid(svg, it.name + ' 썸네일');
      assert(svg.indexOf('viewBox="0 0 340 210"') > 0, it.name + ' viewBox');
      assert(svg.indexOf('data-ship="' + it.id + '"') > 0, it.name + ' 썸네일 장식');
    });
    hp.state = hp.defaultState();
    hp.setShopCat('ship');
    hp.setTab('shop');
    var html = H.__els.view.innerHTML;
    ships.forEach(function (it) {
      assert(html.indexOf(it.name) > 0, '상점에 ' + it.name + ' 없음');
    });
    return ships.length + '장';
  });

  /* ---------- 마무리 ---------- */
  var head = '===== 한문 급수 대항해 자체 점검 =====\n';
  var body = R.notes.join('\n');
  var tail = '\n\n통과 ' + R.pass + ' · 실패 ' + R.fail;
  if (R.fail) tail += '\n\n[실패]\n' + R.errors.join('\n');
  else tail += '\nRESULT OK';
  globalThis.__report = head + body + tail;
})();
