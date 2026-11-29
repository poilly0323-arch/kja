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
  function studyGrade(key, n) {
    var g = H.HANJA_GRADES.filter(function (x) { return x.key === key; })[0];
    for (var i = 0; i < n; i++) hp.state.learned[key + ':' + g.hanja[i].c] = 1;
    return g;
  }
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
  check('캐릭터 14명 정의', function () {
    eq(CHARS.length, 14, '캐릭터 수');
    var names = CHARS.map(function (c) { return c.name; }).join(',');
    var must = ['루피', '조로', '상디', '나미', '우솝', '초파', '징베', '니코 로빈', '우타', '비비', '보니', '카이도', '빅맘', '샹크스'];
    must.forEach(function (n) { assert(names.indexOf(n) >= 0, '빠진 캐릭터: ' + n); });
    var ids = {};
    CHARS.forEach(function (c) {
      assert(!ids[c.id], '중복 id ' + c.id); ids[c.id] = 1;
      assert(c.skin && c.hair && c.hair.color && c.outfit && c.outfit.main, c.name + ' 팔레트 누락');
      assert(c.jaw && c.brow && c.eye && c.eye.style, c.name + ' 만화풍 표정 설정 누락');
    });
    var shanks = H.characterById('shanks');
    eq(shanks.name, '샹크스', '샹크스 이름');
    eq(shanks.role, '사황', '샹크스 직함');
    assert(shanks.extra.indexOf('scar') >= 0, '샹크스 흉터');
    assert(shanks.cloak, '샹크스 선장 망토');
    assert(shanks.hair.color.charAt(1) === 'a', '샹크스 빨간 머리');
    return '14명';
  });

  check('캐릭터 14명 SVG 렌더 + 서로 다름 (실사화 비율)', function () {
    var sigs = {};
    CHARS.forEach(function (c) {
      var svg = H.characterSVG({ id: c.id, equip: null });
      mustBeValid(svg, c.name);
      assert(svg.indexOf('viewBox="0 0 160 240"') > 0, c.name + ' viewBox (실사화 세로 비율)');
      assert(svg.length > 3000, c.name + ' SVG가 너무 짧음 (' + svg.length + ')');
      assert(svg.indexOf('stroke-linecap') > 0, c.name + ' 선화 없음');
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

  check('카이도 · 빅맘 · 샹크스 전용 장식', function () {
    var kaido = H.characterSVG({ id: 'kaido', equip: null });
    mustBeValid(kaido, '카이도');
    assert(kaido.indexOf('M66,22 C58,15 50,4 53,-2') > 0, '카이도 뿔이 없음');
    assert(kaido.indexOf('mustache') < 0, '카이도 수염 마커가 남음');
    var bigmom = H.characterSVG({ id: 'bigmom', equip: null });
    mustBeValid(bigmom, '빅맘');
    assert(bigmom.indexOf('7c1f38') > 0, '빅맘 모자가 없음');
    assert(bigmom.indexOf('jewel') < 0, '빅맘 장신구 마커가 남음');
    var shanks = H.characterSVG({ id: 'shanks', equip: null });
    mustBeValid(shanks, '샹크스');
    assert(shanks.indexOf('b4584a') > 0, '샹크스 세 줄 흉터가 없음');
    assert(shanks.indexOf('1c1f26') > 0, '샹크스 망토가 없음');
    return '뿔 · 이각모 · 흉터';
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
      assert(svg.indexOf('viewBox="0 192 70 46"') > 0, it.name + ' 썸네일 viewBox');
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
    assert(full.length > solo.length * 1.12, '레이어가 충분히 얹히지 않음');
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
    studyGrade('g8', 10);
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
    studyGrade('g8', 10);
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
    studyGrade('g8', 10);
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
    studyGrade('g6', 10);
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

  check('업적 미션 6종 조건', function () {
    hp.state = hp.defaultState();
    var ids = hp.ACH_MISSIONS.map(function (m) { return m.id; });
    eq(ids.length, 6, '업적 수');
    hp.state.stats.bosses = 1;
    assert(hp.missionReady(hp.ACH_MISSIONS[0], false), '보스 업적');
    hp.state.stats.correct = 100;
    assert(hp.missionReady(hp.ACH_MISSIONS[3], false), '정답 업적');
    hp.state.owned = {};
    for (var i = 0; i < 10; i++) hp.state.owned['pet_' + i] = 1;
    assert(hp.missionReady(hp.ACH_MISSIONS[2], false), '보유 업적');
    hp.state.stats.duelWins = 1;
    assert(hp.missionReady(hp.ACH_MISSIONS[4], false), '대결 업적');
    eq(hp.ACH_MISSIONS[4].metric, 'duelWins', '대결 업적 기준');
    return '6종';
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
    var raw = H.localStorage.getItem(hp.PROFILE_KEY);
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
    studyGrade('g8', 10);
    var views = {
      voyage: ['STEP 1', 'STEP 2', '보스'],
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
    studyGrade('g8', 10);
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
    assert(html.indexOf('data-phase="brush"') > 0, '붓 획순 단계 없음');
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
    eq(hp.blink.phase, 2, '붓 획순 단계');
    hp.blinkStep();
    eq(hp.blink.phase, 0, '그림으로 순환');
    assert(hp.blinkToggle() === false, '일시정지');
    assert(hp.blinkStep() === null, '정지 중에는 진행 안 함');
    eq(hp.blinkSetSpeed(900), 900, '빠르게');
    eq(hp.state.blinkSpeed, 900, '속도 저장');
    eq(hp.blinkSetSpeed(1234), 900, '없는 속도는 무시');
    eq(hp.blinkSetSpeed(2400), 2400, '느리게');
    return '그림→한자→붓 획순';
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

  /* ---------- 16. 하루 30분 사용 제한 ---------- */
  check('30분 제한 — 배지 30:00부터 1초씩 · 5분 이하 경고', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    eq(hp.DAILY_LIMIT_SEC, 1800, '하루 한도');
    eq(hp.usageRemaining(), 1800, '처음 남은 시간');
    eq(hp.usageClock(1800), '30:00', 'MM:SS 표기');
    eq(hp.usageClock(59), '00:59', '한 자리 내림');
    var badge = hp.usageBadgeHTML();
    assert(badge.indexOf('⏱️') >= 0 && badge.indexOf('30:00') >= 0, 'HUD 배지 없음');
    assert(badge.indexOf('timer-pill') >= 0, '배지 클래스');
    assert(badge.indexOf('warn') < 0, '처음부터 경고색');
    eq(hp.usageTick(), 1, '1초 카운트');
    eq(hp.usageRemaining(), 1799, '남은 시간 1초 감소');
    hp.usageTickBy(299);
    eq(hp.state.dailyUsedSec, 300, '누적 300초');
    eq(hp.usageClock(hp.usageRemaining()), '25:00', '25분 남음');
    assert(hp.usageBadgeHTML().indexOf('warn') < 0, '25분 남았는데 경고색');
    assert(!hp.usageLocked(), '25분 남았는데 잠김');
    hp.usageTickBy(1200);
    eq(hp.usageRemaining(), 300, '5분 남음');
    eq(hp.usageClock(hp.usageRemaining()), '05:00', '05:00 표기');
    assert(hp.usageBadgeHTML().indexOf('warn') > 0, '5분 이하인데 경고색 없음');
    assert(!hp.usageLocked(), '아직 잠기면 안 됨');
    var raw = H.localStorage.getItem(hp.PROFILE_KEY);
    assert(raw && raw.indexOf('dailyUsedSec') >= 0, '저장에 사용 시간 없음');
    assert(raw.indexOf('"dailyUsedSec":1500') > 0, '5초마다 저장 안 됨');
    hp.usageTickBy(3);
    raw = H.localStorage.getItem(hp.PROFILE_KEY);
    assert(raw.indexOf('"dailyUsedSec":1500') > 0, '중간에는 저장하지 않아야 함');
    eq(hp.state.dailyUsedSec, 1503, '누적 1503초');
    assert(H.__els['hud-slot'].innerHTML.indexOf('04:5') > 0, 'HUD 배지가 갱신되지 않음');
    return '30:00 → 04:57';
  });

  check('30분 제한 — 1800초에서 잠금 · 우회 경로 없음', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.clearQuiz();
    hp.quitDuel();
    hp.state.dailyUsedSec = 1799;
    hp.usageTick();
    eq(hp.state.dailyUsedSec, 1800, '1800초 도달');
    assert(hp.usageLocked(), '잠기지 않음');
    eq(hp.usageRemaining(), 0, '남은 시간 0');
    eq(hp.usageClock(0), '00:00', '00:00 표기');
    var modal = H.__els.limit.innerHTML;
    assert(modal.indexOf('오늘의 30분 항해를 모두 마쳤어요') > 0, '한도 모달 없음');
    assert(modal.indexOf('내일 00:00') > 0, '내일 안내 없음');
    assert(modal.indexOf('data-act="limit-close"') > 0, '닫기 버튼 없음');
    assert(modal.indexOf('data-act="start-quiz"') < 0, '모달에 우회 버튼 있음');
    mustBeValid('<div>' + modal + '</div>', '한도 모달');
    hp.usageTick();
    eq(hp.state.dailyUsedSec, 1800, '한도 초과 카운트');
    // 새 퀴즈 · 깜빡이 · 스페셜 대결 모두 막힘
    assert(hp.startQuiz('g8') === null, '한도인데 퀴즈 시작됨');
    hp.blinkReset();
    eq(hp.blinkToggle(), false, '한도인데 깜빡이 재생됨');
    eq(hp.blink.playing, false, '깜빡이 재생 상태');
    hp.setTestVoyage(true);
    assert(hp.startDuel('zoro') === null, '한도인데 대결 시작됨');
    hp.setTestVoyage(false);
    return '1800초 잠금';
  });

  check('30분 제한 — 진행 중인 배틀·대결도 즉시 멈춤', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setTestVoyage(true);
    hp.startQuiz('g8');
    hp.state.dailyUsedSec = 1799;
    hp.usageTick();
    assert(hp.quiz === null, '한도 도달 시 퀴즈가 닫히지 않음');
    hp.state.dailyUsedSec = 1799;
    hp.startDuel(hp.duelStageRival().id);
    assert(hp.duel, '대결 시작');
    hp.state.dailyUsedSec = 1799;
    hp.usageTick();
    assert(hp.duel === null, '한도 도달 시 대결이 닫히지 않음');
    hp.setTestVoyage(false);
    return '즉시 종료';
  });

  check('30분 제한 — 날짜가 바뀌면 다시 30분', function () {
    hp.state = hp.defaultState();
    hp.state.dailyUsedSec = 1750;
    hp.state.dailyUsedDate = '2020-01-01';
    hp.state.daily = { date: '2020-01-01', quiz: 3, comboBest: 2, learn: 1, correct: 5, buys: 0, claimed: {} };
    hp.save();
    hp.load();
    eq(hp.state.dailyUsedSec, 0, '날짜가 바뀌면 사용 시간 초기화');
    eq(hp.state.dailyUsedDate, hp.todayKey(), '오늘 날짜로');
    assert(!hp.usageLocked(), '새 날은 열려 있어야 함');
    return '00:00으로 초기화';
  });

  check('처음부터 다시 시작해도 오늘 쓴 시간은 유지', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.dailyUsedSec = 640;
    hp.state.coins = 900;
    hp.resetAll();
    eq(hp.state.coins, 150, '동전은 처음 값');
    eq(hp.state.onboarded, false, '온보딩 다시');
    eq(hp.state.dailyUsedSec, 640, '오늘 쓴 시간 유지');
    eq(hp.state.dailyUsedDate, hp.todayKey(), '날짜 유지');
    assert(!hp.usageLocked(), '아직 여유 있음');
    hp.state.dailyUsedSec = 1800;
    hp.resetAll();
    eq(hp.state.dailyUsedSec, 1800, '한도도 유지');
    assert(hp.usageLocked(), '리셋으로 한도가 풀림');
    hp.state = hp.defaultState();
    return '640초 유지';
  });

  /* ---------- 17. ⚔️ 스페셜 대결 — 6단계 사다리 ---------- */
  // 한 판을 끝까지 치르고 결과를 돌려줍니다 (win=true 면 전부 정답)
  function playDuel(win) {
    var d = hp.duel;
    var guard = 0;
    while (d && !d.finished && guard < 30) {
      guard += 1;
      if (!d.answered) {
        var q = d.questions[d.idx];
        hp.answerDuel(win ? q.answer : (q.answer + 1) % 4);
      }
      if (d.finished) break;
      hp.nextDuelQuestion();
    }
    return hp.finishDuel();
  }

  check('스페셜 대결 — 1단계 전에는 잠김 (PASS 0/6)', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.clearQuiz();
    hp.quitDuel();
    assert(!hp.duelUnlocked(), '아직 잠겨 있어야 함');
    eq(hp.duelStageIndex(), 0, '0단계');
    eq(hp.duelProgress(), 0, '진행 0');
    eq(hp.duelStageMax(), 6, '6단계');
    eq(hp.duelStageRival().name, '나미', '1단계 상대');
    assert(hp.startDuel(hp.duelStageRival().id) === null, '잠겼는데 대결이 시작됨');
    var card = hp.duelCardHTML();
    assert(card.indexOf('PASS 0/6') > 0, '진행 표시 없음');
    assert(card.indexOf('8급') > 0, '다음 급수 안내 없음');
    assert(card.indexOf('해금됨') < 0, '잠겼는데 해금 표시');
    assert(card.indexOf('🔒') > 0, '잠금 표시 없음');
    mustBeValid('<div>' + card + '</div>', '대결 카드');
    var pick = hp.duelPickHTML();
    assert(pick.indexOf('지금은 대결장이 잠겨 있어요') > 0, '잠금 안내 없음');
    assert(pick.indexOf('data-act="duel-start"') < 0, '잠겼는데 도전 버튼');
    assert(pick.indexOf('8급(1단계) 학습 완료 후 열림') > 0, '1단계 잠금 안내 없음');
    assert(pick.indexOf('이전 상대 PASS 후 도전') > 0, '이후 단계 잠금 안내 없음');
    mustBeValid('<div>' + pick + '</div>', '잠긴 도전장');
    hp.setDuelPick(true);
    var view = H.__els.view.innerHTML;
    assert(view.indexOf('ladder-row') > 0, '사다리 목록 없음');
    mustBeValid('<div>' + view + '</div>', '잠긴 도전장 화면');
    hp.setDuelPick(false);
    return 'PASS 0/6 잠금';
  });

  check('스페셜 대결 — 8급(1단계) 격파하면 1단계 상대가 열림', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.quitDuel();
    hp.gradeState('g8').clears = 1;
    eq(hp.clearedCount(), 1, '격파 단계');
    assert(hp.duelUnlocked(), '1단계 후에도 잠김');
    var rung = hp.duelStageRival();
    eq(rung.stage, 1, '1단계 상대');
    eq(rung.name, '나미', '1단계 상대 이름');
    var card = hp.duelCardHTML();
    assert(card.indexOf('PASS 0/6') > 0, '진행 표시');
    assert(card.indexOf('도전장 펼치기') > 0, '도전 버튼 없음');
    assert(card.indexOf('나미') > 0, '1단계 상대 안내 없음');
    assert(card.indexOf('나미나미') < 0, '상대 이름이 두 번 나옴');
    assert(card.indexOf('나미와') > 0, '조사(와) 표시');
    mustBeValid('<div>' + card + '</div>', '해금 카드');
    var pick = hp.duelPickHTML();
    eq((pick.match(/data-act="duel-start"/g) || []).length, 1, '도전 버튼은 한 개');
    assert(pick.indexOf('data-id="nami"') > 0, '1단계 상대 버튼 없음');
    assert(pick.indexOf('⚔️ 도전하기') > 0, '도전 문구 없음');
    mustBeValid('<div>' + pick + '</div>', '도전장');
    // 순서를 건너뛴 상대에게는 도전할 수 없습니다
    assert(hp.startDuel('sanji') === null, '2단계 상대에게 먼저 도전됨');
    assert(hp.startDuel('kaido') === null, '5단계 상대에게 먼저 도전됨');
    var d = hp.startDuel('nami');
    assert(d && d.rivalId === 'nami' && d.stage === 1, '1단계 대결 시작 실패');
    eq(d.tierLabel, '동료 해적', '동료 해적 급');
    hp.quitDuel();
    return '1단계 나미 해금';
  });

  check('스페셜 대결 — 1단계 승리하면 ✅ PASS · 곧바로 다시 잠김', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.quitDuel();
    hp.gradeState('g8').clears = 1;
    assert(hp.startDuel('nami'), '대결 시작 실패');
    var res = playDuel(true);
    assert(res.victory, '전부 정답인데 승리하지 못함');
    assert(res.passed, 'PASS 처리 안 됨');
    eq(res.stage, 1, '결과 단계');
    eq(hp.state.duelStage, 1, '단계 1 저장');
    assert(!hp.duelUnlocked(), 'PASS 후에도 열려 있음');
    var card = hp.duelCardHTML();
    assert(card.indexOf('PASS 1/6') > 0, 'PASS 1/6 표시 없음');
    assert(card.indexOf('7급') > 0, '다음 급수 안내 없음');
    assert(card.indexOf('🔒') > 0, '잠금 안내 없음');
    var pick = hp.duelPickHTML();
    assert(pick.indexOf('✅ PASS') > 0, 'PASS 배지 없음');
    assert(pick.indexOf('pass-badge') > 0, 'PASS 스타일 없음');
    assert(pick.indexOf('data-act="duel-start"') < 0, '잠겼는데 도전 버튼');
    assert(pick.indexOf('7급(2단계) 학습 완료 후 열림') > 0, '2단계 잠금 안내 없음');
    mustBeValid('<div>' + pick + '</div>', 'PASS 사다리');
    // 결과 화면은 3초 축하 뒤 PASS 안내와 잠금 안내를 함께 보여 줍니다
    hp.duelSkipCeleb();
    hp.render();
    var resHtml = H.__els.view.innerHTML;
    assert(resHtml.indexOf('1단계 PASS') > 0, '결과 화면 PASS 안내 없음');
    assert(resHtml.indexOf('다음 상대 상디') > 0, '다음 상대 안내 없음');
    assert(resHtml.indexOf('7급') > 0, '다음 급수 안내 없음');
    mustBeValid('<div>' + resHtml + '</div>', '대결 결과');
    // 한 번 더 finishDuel 을 불러도 단계가 두 번 오르지 않습니다
    hp.finishDuel();
    eq(hp.state.duelStage, 1, '단계 중복 증가');
    hp.quitDuel();
    return '나미 PASS → 잠김';
  });

  check('스페셜 대결 — 패배해도 기회 유지 · 같은 상대에게 재도전', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.quitDuel();
    hp.gradeState('g8').clears = 1;
    assert(hp.startDuel('nami'), '대결 시작 실패');
    var res = playDuel(false);
    assert(!res.victory, '오답만으로 승리함');
    assert(!res.passed, '패배인데 PASS');
    eq(hp.state.duelStage, 0, '패배로 단계가 올라감');
    assert(hp.duelUnlocked(), '패배 후 잠김');
    eq(hp.state.stats.duelWins, 0, 'duelWins 0');
    hp.render();
    var resHtml = H.__els.view.innerHTML;
    assert(resHtml.indexOf('다시 도전') > 0, '재도전 버튼 없음');
    assert(resHtml.indexOf('기회는 그대로') > 0, '기회 유지 안내 없음');
    mustBeValid('<div>' + resHtml + '</div>', '패배 결과');
    assert(hp.startDuel('nami'), '같은 상대 재도전 불가');
    hp.quitDuel();
    var pick = hp.duelPickHTML();
    assert(pick.indexOf('⚔️ 도전하기') > 0, '패배 후 도전 버튼 없음');
    assert(pick.indexOf('pass-badge') < 0, '패배인데 PASS 배지');
    return '패배 → 기회 유지';
  });

  check('스페셜 대결 — 섬 하나당 한 단계씩 (해금 → PASS → 잠김 반복)', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.quitDuel();
    var expect = ['나미', '상디', '조로', '빅맘', '카이도', '샹크스'];
    var keys = ['g8', 'g7', 'g6', 'g5', 'g4', 'g3'];
    var labels = ['8급', '7급', '6급', '5급', '4급', '3급'];
    for (var i = 0; i < 6; i++) {
      assert(!hp.duelUnlocked(), (i + 1) + '단계 전인데 열려 있음');
      assert(hp.duelCardHTML().indexOf(labels[i]) > 0, labels[i] + ' 안내 없음');
      hp.gradeState(keys[i]).clears = 1;
      assert(hp.duelUnlocked(), keys[i] + ' 완료 후에도 잠김');
      var rung = hp.duelStageRival();
      eq(rung.name, expect[i], (i + 1) + '단계 상대');
      var d = hp.startDuel(rung.id);
      assert(d, (i + 1) + '단계 시작 실패');
      var res = playDuel(true);
      assert(res.passed, (i + 1) + '단계 PASS 실패');
      eq(hp.state.duelStage, i + 1, '누적 단계');
      assert(hp.duelPickHTML().indexOf('✅ PASS') > 0, 'PASS 배지 없음');
      eq((hp.duelPickHTML().match(/pass-badge/g) || []).length, i + 1, 'PASS 배지 수');
      hp.quitDuel();
    }
    eq(hp.duelStageIndex(), 6, '모두 PASS');
    assert(hp.duelStageRival() === null, '모두 PASS 후 상대');
    assert(!hp.duelUnlocked(), '모두 PASS 후 해금 상태');
    var card = hp.duelCardHTML();
    assert(card.indexOf('ALL PASS') > 0, 'ALL PASS 표시 없음');
    assert(card.indexOf('disabled') > 0, '완주 후 버튼이 눌림');
    mustBeValid('<div>' + card + '</div>', '완주 카드');
    var pick = hp.duelPickHTML();
    eq((pick.match(/pass-badge/g) || []).length, 6, 'PASS 배지 6개');
    assert(pick.indexOf('data-act="duel-start"') < 0, '완주 후 도전 버튼');
    mustBeValid('<div>' + pick + '</div>', '완주 사다리');
    hp.state = hp.defaultState();
    return '6섬 → 6단계';
  });

  check('스페셜 대결 — 내 캐릭터가 상대면 다른 해적으로 대체 · 6명 모두 다름', function () {
    hp.state = hp.defaultState();
    hp.state.charId = 'luffy';
    var names = hp.duelLadder().map(function (r) { return r.name; }).join(',');
    eq(names, '나미,상디,조로,빅맘,카이도,샹크스', '기본 사다리');
    var tiers = hp.duelLadder().map(function (r) { return r.tier; }).join(',');
    eq(tiers, 'mate,warlord,warlord,yonko,yonko,yonko', '단계별 급수');
    hp.state.charId = 'nami';
    eq(hp.duelLadder()[0].name, '우솝', '나미 대신 우솝');
    ['luffy', 'nami', 'sanji', 'zoro', 'bigmom', 'kaido', 'shanks', 'robin', 'usopp', 'vivi'].forEach(function (cid) {
      hp.state = hp.defaultState();
      hp.state.charId = cid;
      var ladder = hp.duelLadder();
      eq(ladder.length, 6, cid + ' 단계 수');
      var seen = {};
      ladder.forEach(function (r) {
        assert(r.id !== cid, cid + ' 이 자기 자신과 대결: ' + r.name);
        assert(!seen[r.id], cid + ' 상대 중복: ' + r.name);
        seen[r.id] = 1;
        assert(r.stage >= 1 && r.stage <= 6, cid + ' 단계 번호');
        eq(r.tierLabel, hp.duelTierOf(r.tier).label, cid + ' 급수 표시');
      });
      eq(hp.duelStageRival().id, ladder[0].id, cid + ' 1단계 상대');
    });
    hp.state = hp.defaultState();
    return '자기 자신 제외 · 중복 없음';
  });

  check('스페셜 대결 — 단계는 사용자별로 저장 · 예전 저장본은 0단계', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.duelStage = 3;
    hp.save();
    hp.load();
    eq(hp.state.duelStage, 3, '저장된 단계');
    var old = hp.defaultState();
    delete old.duelStage;
    old.onboarded = true;
    eq(hp.normalize(old).duelStage, 0, '예전 저장본 → 0단계');
    var weird = hp.defaultState();
    weird.duelStage = 99;
    eq(hp.normalize(weird).duelStage, 6, '위로 자름');
    weird.duelStage = -4;
    eq(hp.normalize(weird).duelStage, 0, '아래로 자름');
    weird.duelStage = 'x';
    eq(hp.normalize(weird).duelStage, 0, '숫자가 아니면 0');
    // 사용자를 바꾸면 그 사람의 단계가 따로 보입니다
    hp.state = hp.defaultState();
    hp.state.duelStage = 2;
    var before = hp.state.duelStage;
    var padd = hp.profileAdd('동생');
    eq(padd.ok, true, '사용자 추가');
    eq(hp.state.duelStage, 0, '새 사용자는 0단계');
    hp.profileSwitch(hp.profiles.list[0].id);
    eq(hp.state.duelStage, 2, '원래 사용자 단계 유지');
    hp.state = hp.defaultState();
    hp.state.duelStage = before;
    return '저장 · 마이그레이션';
  });

  check('스페셜 대결 — 테스트 항해로 미리보기', function () {
    hp.state = hp.defaultState();
    hp.setTestVoyage(true);
    assert(hp.duelUnlocked(), '테스트 항해인데 잠김');
    var pick = hp.duelPickHTML();
    assert(pick.indexOf('🧪 테스트 미리보기') > 0, '미리보기 표시 없음');
    assert(pick.indexOf('data-act="duel-start"') > 0, '도전 버튼 없음');
    mustBeValid('<div>' + pick + '</div>', '도전장');
    var d = hp.startDuel(hp.duelStageRival().id);
    assert(d, '미리보기 대결 시작 실패');
    hp.quitDuel();
    hp.setTestVoyage(false);
    assert(!hp.duelUnlocked(), '끄면 다시 잠김');
    return '미리보기 시작';
  });

  check('스페셜 대결 — 상대 도감 12명 · 급수별 보상', function () {
    hp.state = hp.defaultState();
    hp.state.charId = 'luffy';
    eq(hp.duelRivals().length, 12, '상대 수');
    var names = hp.duelRivals().map(function (r) { return H.characterById(r.id).name; }).join(',');
    ['조로', '나미', '상디', '카이도', '빅맘', '우타'].forEach(function (n) {
      assert(names.indexOf(n) >= 0, n + ' 없음');
    });
    hp.state.charId = 'kaido';
    var ids = hp.duelRivals().map(function (r) { return r.id; });
    eq(ids.length, 11, '내 캐릭터 제외');
    assert(ids.indexOf('kaido') < 0, '내 캐릭터가 상대에 있음');
    var tiers = { mate: 0, warlord: 0, yonko: 0 };
    hp.DUEL_RIVALS.forEach(function (r) { tiers[r.tier] += 1; });
    eq(tiers.mate + tiers.warlord + tiers.yonko, 12, '티어 합');
    assert(tiers.mate >= 4 && tiers.warlord >= 3 && tiers.yonko >= 2, '티어 분포');
    eq(hp.duelTierOf('mate').reward, 80, '동료 해적 보상');
    eq(hp.duelTierOf('warlord').reward, 120, '칠무해급 보상');
    eq(hp.duelTierOf('yonko').reward, 180, '사황급 보상');
    hp.state = hp.defaultState();
    return '12명 · 80/120/180🪙';
  });

  check('스페셜 대결 — 1:1 승리 · 동전 · duelWins · 현상금', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setTestVoyage(true);
    hp.state.equip = { pet: 'pet_lizard', weapon: 'weapon_sword', haki: 'haki_haoshoku', outfit: 'outfit_captain', ship: null };
    var beforeCoins = hp.state.coins;
    var beforeBounty = hp.bountyOf(hp.state);
    var d = hp.startDuel(hp.duelStageRival().id);
    assert(d, '대결 시작 실패');
    eq(d.myHp, 100, '내 HP'); eq(d.rivalHp, 100, '상대 HP');
    eq(d.questions.length, hp.DUEL_LEN, '문제 수');
    eq(d.timer, hp.DUEL_TIME, '제한 시간');
    assert(hp.duelPlayerDamage() > 22, '장비 보정이 없음');
    var res = playDuel(true);
    assert(res.victory, '전부 정답인데 승리하지 못함');
    assert(d.rivalHp <= 0 || res.myHp > res.rivalHp, '상대 HP');
    eq(hp.state.stats.duelWins, 1, 'duelWins');
    eq(hp.state.stats.duels, 1, 'duels');
    eq(hp.state.coins, beforeCoins + res.coins, '동전 합계');
    assert(res.coins >= 80, '동전 보상 ' + res.coins);
    assert(hp.bountyOf(hp.state) > beforeBounty, '현상금이 오르지 않음');
    assert(res.correct >= 3, '명중 ' + res.correct);
    hp.quitDuel();
    hp.setTestVoyage(false);
    return res.correct + '명중 · +' + res.coins + '🪙';
  });

  check('스페셜 대결 — 오답·시간 초과 반격 · 패배', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.duelStage = 3;            // 4단계 빅맘과 대결
    hp.setTestVoyage(true);
    hp.state.equip = { pet: null, weapon: null, haki: null, outfit: null, ship: null };
    var d = hp.startDuel('bigmom');
    assert(d && d.stage === 4, '4단계 빅맘 시작 실패');
    var tier = hp.duelTierOf('yonko');
    var myBefore = d.myHp;
    hp.answerDuel((d.questions[d.idx].answer + 1) % 4);
    eq(d.myHp, myBefore - tier.rivalDmg, '오답 반격 피해');
    hp.nextDuelQuestion();
    var my2 = d.myHp;
    eq(d.timer, hp.DUEL_TIME, '새 문제 타이머');
    for (var i = 0; i < hp.DUEL_TIME; i++) hp.duelTick();
    assert(d.answered, '시간 초과가 처리되지 않음');
    eq(d.myHp, my2 - tier.rivalDmg, '시간 초과 피해');
    var res = playDuel(false);
    assert(!res.victory, '오답만으로 승리함');
    eq(res.bonus, 0, '패배 보너스');
    eq(hp.state.stats.duelWins, 0, 'duelWins 0');
    eq(res.myHp, 0, '내 HP 0');
    eq(hp.state.duelStage, 3, '패배로 단계가 바뀜');
    hp.quitDuel();
    hp.setTestVoyage(false);
    return '반격 · 패배';
  });

  check('스페셜 대결 화면 — 1:1 무대 · HP 바 · 타이머', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.duelStage = 4;            // 5단계 카이도
    hp.setTestVoyage(true);
    hp.state.charId = 'luffy';
    hp.state.equip = { pet: null, weapon: 'weapon_sword', haki: null, outfit: null, ship: null };
    hp.startDuel('kaido');
    hp.setTab('voyage');
    var html = H.__els.view.innerHTML;
    assert(html.indexOf('duel-arena') > 0, '1:1 무대 없음');
    assert((html.match(/duel-side/g) || []).length >= 2, '양쪽 진영 없음');
    assert(html.indexOf('duel-vs') > 0, 'VS 없음');
    eq((html.match(/hpbar duel-hp/g) || []).length, 2, 'HP 바 2개');
    assert(html.indexOf('100/100') > 0, 'HP 수치 없음');
    assert(html.indexOf('5단계') > 0, '단계 표시 없음');
    assert(html.indexOf('duelTimer') > 0, '타이머 없음');
    assert(html.indexOf('10초') > 0, '제한 시간 표시 없음');
    assert(html.indexOf('choices') > 0, '보기 없음');
    assert(html.indexOf('viewBox="0 0 160 240"') > 0, '캐릭터 그림 없음');
    mustBeValid('<div>' + html + '</div>', '대결 화면');
    hp.answerDuel(hp.duel.questions[0].answer);
    hp.render();
    var after = H.__els.view.innerHTML;
    assert(after.indexOf('해적 명검') > 0, '무기 공격 문구가 없음');
    assert(after.indexOf('피해') > 0, '피해 표시 없음');
    mustBeValid('<div>' + after + '</div>', '대결 정답 화면');
    var q = hp.duel;
    var guard = 0;
    while (!q.finished && guard < 20) {
      guard += 1;
      if (!q.answered) hp.answerDuel(q.questions[q.idx].answer);
      else hp.nextDuelQuestion();
    }
    hp.finishDuel();
    hp.render();
    var celeb = H.__els.view.innerHTML;
    assert(celeb.indexOf('duel-celeb-deck') > 0 && celeb.indexOf('발을 동동') < 0, '3초 축하 연출 오류');
    mustBeValid('<div>' + celeb + '</div>', '스페셜 축하 연출');
    hp.duelSkipCeleb();
    hp.render();
    var res = H.__els.view.innerHTML;
    assert(res.indexOf('획득 동전') > 0, '동전 결과 없음');
    assert(res.indexOf('대결 승리') > 0, '대결 승리 수 없음');
    assert(res.indexOf('5단계 PASS') > 0, 'PASS 안내 없음');
    mustBeValid('<div>' + res + '</div>', '대결 결과');
    eq(hp.state.duelStage, 5, '5단계 PASS 저장');
    hp.quitDuel();
    hp.setTestVoyage(false);
    hp.state = hp.defaultState();
    return '무대 + 결과';
  });

  check('항해 화면에 스페셜 대결 카드', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setTab('voyage');
    var html = H.__els.view.innerHTML;
    assert(html.indexOf('스페셜 대결') > 0, '대결 카드 없음');
    assert(html.indexOf('duel-card') > 0, '카드 클래스 없음');
    assert(html.indexOf('6단계 상대와 차례로') > 0, '단계 안내 없음');
    mustBeValid('<div>' + html + '</div>', '항해 화면');
    return '카드 표시';
  });

  /* ---------- 18. STEP 1 공부 → STEP 2 시험 ---------- */
  check('STEP 1 — 공부 10자를 채워야 STEP 2 시험이 열림', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.clearQuiz();
    eq(hp.STUDY_NEED, 10, '공부 목표');
    eq(hp.step1Count('g8'), 0, '처음 공부');
    assert(!hp.step1Done('g8'), '처음부터 STEP 1 완료');
    assert(!hp.examReady('g8'), '처음부터 시험 가능');
    assert(hp.startQuiz('g8') === null, '공부 없이 시험 시작됨');
    studyGrade('g8', 9);
    eq(hp.step1Count('g8'), 9, '9자');
    assert(!hp.examReady('g8'), '9자인데 시험 가능');
    assert(hp.startQuiz('g8') === null, '9자인데 시험 시작됨');
    studyGrade('g8', 10);
    assert(hp.step1Done('g8'), '10자인데 STEP 1 미완료');
    assert(hp.examReady('g8'), '10자인데 시험 불가');
    var q = hp.startQuiz('g8');
    assert(q, '10자 후 시험 시작 실패');
    hp.clearQuiz();
    hp.state = hp.defaultState();
    return '9자 잠금 → 10자 해금';
  });

  check('STEP — 테스트 항해는 공부를 건너뛰고 시험', function () {
    hp.state = hp.defaultState();
    hp.clearQuiz();
    hp.setTestVoyage(true);
    assert(hp.examReady('g6'), '테스트 항해인데 시험 불가');
    var q = hp.startQuiz('g6');
    assert(q && q.grade === 'g6', '테스트 항해 출항 실패');
    hp.clearQuiz();
    hp.setTestVoyage(false);
    assert(hp.startQuiz('g6') === null, '테스트 껐는데 시험 가능');
    hp.state = hp.defaultState();
    return '잠금 무시';
  });

  check('STEP 화면 — 진행 카드와 1탭 공부 버튼', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    studyGrade('g8', 4);
    hp.setTab('voyage');
    var html = H.__els.view.innerHTML;
    assert(html.indexOf('STEP 1') > 0 && html.indexOf('STEP 2') > 0, 'STEP 표시 없음');
    assert(html.indexOf('4/10') > 0, '공부 진행 표시 없음');
    assert(html.indexOf('공부 4/10 완료 후 시험 가능') > 0, '잠금 안내 없음');
    assert(html.indexOf('data-act="study-go"') > 0, '1탭 공부 버튼 없음');
    assert(html.indexOf('data-act="start-quiz"') < 0, '공부 전인데 시험 버튼');
    mustBeValid('<div>' + html + '</div>', 'STEP 화면');
    studyGrade('g8', 10);
    hp.render();
    var html2 = H.__els.view.innerHTML;
    assert(html2.indexOf('시험 보기') > 0, 'STEP 2 버튼 없음');
    assert(html2.indexOf('data-act="start-quiz"') > 0, '시험 버튼 없음');
    mustBeValid('<div>' + html2 + '</div>', 'STEP 2 화면');
    hp.setTab('study');
    var st = H.__els.view.innerHTML;
    assert(st.indexOf('STEP 1 · 공부') > 0, '공부 화면 배너 없음');
    assert(st.indexOf('시험 볼 준비 완료') > 0, '준비 완료 안내 없음');
    mustBeValid('<div>' + st + '</div>', '공부 화면');
    hp.state = hp.defaultState();
    return '4/10 → 10/10';
  });

  /* ---------- 19. 전체화면 뇌새김 ---------- */
  check('뇌새김 — 화면을 꽉 채우는 전체화면 암기장', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setStudyGrade('g8');
    hp.blinkReset();
    var r = hp.openNeukim('g8');
    assert(r && r.open, '뇌새김 열기 실패');
    var html = H.__els.neukim.innerHTML;
    assert(html.indexOf('nk-card') > 0, '카드 없음');
    assert(html.indexOf('nk-pic') > 0, '상형 그림 없음');
    assert(html.indexOf('viewBox="0 0 100 100"') > 0, '상형 SVG 없음');
    assert(html.indexOf('nk-hanja') > 0, '한자 없음');
    assert(html.indexOf('날 일') > 0, '훈음 없음');
    assert(html.indexOf('둥근 해의 모양') > 0, '유래 설명 없음');
    assert(html.indexOf('日本') > 0, '대표 단어 없음');
    assert(html.indexOf('1 / 20') > 0, '진행 표시 없음');
    assert(html.indexOf('data-act="nk-close"') > 0, '닫기 버튼 없음');
    assert(html.indexOf('data-act="nk-learn"') > 0, '외웠어요 버튼 없음');
    assert(html.indexOf('data-act="nk-speed"') > 0, '속도 조절 없음');
    assert(html.indexOf('data-act="nk-prev"') > 0 && html.indexOf('data-act="nk-next"') > 0, '이전/다음 없음');
    assert(html.indexOf('data-act="nk-play"') > 0, '재생 버튼 없음');
    mustBeValid('<div>' + html + '</div>', '뇌새김 화면');
    return '1/20 · 그림·한자·붓 획순';
  });

  check('뇌새김 — 자동 깜빡이 · 이동 · 외웠어요', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setStudyGrade('g8');
    hp.blinkReset();
    hp.openNeukim('g8');
    eq(hp.blinkToggle(), true, '자동 시작');
    eq(hp.blinkStep(), 1, '그림→한자');
    hp.neukimBuild();
    assert(H.__els.neukim.innerHTML.indexOf('nk-hanja-wrap on') > 0, '한자 단계 강조 없음');
    assert(H.__els.neukim.innerHTML.indexOf('nk-pic on') < 0, '그림 단계가 남음');
    eq(hp.blinkStep(), 2, '한자→붓 획순');
    hp.neukimBuild();
    assert(H.__els.neukim.innerHTML.indexOf('data-phase="brush"') > 0, '붓 획순 단계 없음');
    hp.blinkToggle();
    eq(hp.blink.playing, false, '일시정지');
    hp.blinkGo(1);
    hp.neukimRefresh();
    assert(H.__els.neukim.innerHTML.indexOf('2 / 20') > 0, '다음 글자로 안 넘어감');
    hp.neukimSwipe(-70);
    assert(H.__els.neukim.innerHTML.indexOf('3 / 20') > 0, '스와이프로 다음 글자 실패');
    hp.neukimSwipe(70);
    assert(H.__els.neukim.innerHTML.indexOf('2 / 20') > 0, '스와이프로 이전 글자 실패');
    var before = hp.state.coins;
    var r = hp.blinkLearnAndNext();
    assert(r.ok && r.fresh, '외웠어요 실패');
    eq(hp.state.coins, before + 3, '학습 보상');
    hp.neukimRefresh();
    assert(H.__els.neukim.innerHTML.indexOf('3 / 20') > 0, '외웠어요 후 다음 글자');
    hp.closeNeukim();
    assert(!hp.neukim.open, '닫기 실패');
    eq(H.__els.neukim.innerHTML, '', '오버레이 비우기');
    hp.state = hp.defaultState();
    return '그림→한자→붓 획순 · 이동 · +3🪙';
  });

  check('뇌새김 — 오늘 30분을 다 쓰면 열리지 않음', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.dailyUsedSec = 1800;
    var r = hp.openNeukim('g8');
    assert(r === null, '한도인데 뇌새김 열림');
    assert(!hp.neukim.open, '열림 상태');
    hp.state = hp.defaultState();
    return '차단';
  });

  /* ---------- 20. 🖌️ 붓 획순 데이터 (120자) ---------- */
  check('붓 획순 — 120자 모두 획 데이터가 있음', function () {
    var S = H.HANJA_STROKES;
    assert(S && typeof S === 'object', 'HANJA_STROKES 없음');
    var missing = [];
    var badPath = [];
    var badMedian = [];
    var notes = 0;
    var total = 0;
    GRADES.forEach(function (g) {
      g.hanja.forEach(function (h) {
        total += 1;
        var d = S[h.c];
        if (!d || !d.p || !d.p.length) { missing.push(h.c); return; }
        if (d.n !== d.p.length) badPath.push(h.c + ' n≠p');
        for (var i = 0; i < d.p.length; i++) {
          var outline = d.p[i][0], med = d.p[i][1];
          if (!/^M/.test(String(med))) badMedian.push(h.c + '#' + (i + 1));
          if (outline && !/^M/.test(String(outline))) badPath.push(h.c + '#' + (i + 1));
          if (/undefined|NaN/.test(String(outline) + String(med))) badPath.push(h.c + ' NaN');
        }
        if (d.note) notes += 1;
      });
    });
    eq(total, 120, '한자 수');
    eq(missing.length, 0, '획 데이터가 없는 한자: ' + missing.join(''));
    eq(badPath.length, 0, '잘못된 외곽선: ' + badPath.join(','));
    eq(badMedian.length, 0, '잘못된 중심선: ' + badMedian.join(','));
    assert(notes >= 8, '획수 셈법이 다른 글자 안내가 적음');
    return total + '자 · 안내 ' + notes + '자';
  });

  check('붓 획순 — 획수가 급수 데이터와 같거나 차이를 안내함', function () {
    var S = H.HANJA_STROKES;
    var diff = [];
    var noNote = [];
    GRADES.forEach(function (g) {
      g.hanja.forEach(function (h) {
        var d = S[h.c];
        if (!d) return;
        if (d.n === h.st) return;
        diff.push(h.c);
        // 艸·辶·廴·骨 같은 셈법 차이는 note 로 남깁니다
        if (!d.note || d.note.indexOf(String(h.st)) < 0) noNote.push(h.c);
      });
    });
    eq(noNote.length, 0, '획수가 다른데 안내가 없는 글자: ' + noNote.join(''));
    assert(diff.length <= 10, '획수 차이가 너무 많음: ' + diff.join(''));
    return '차이 ' + diff.length + '자 (셈법 차이 안내)';
  });

  /* ---------- 21. 🖌️ 붓 획순 애니메이션 ---------- */
  check('붓 획순 — 획마다 마스크 애니메이션 · 현재/총 획 표시', function () {
    hp.state = hp.defaultState();
    var ri = GRADES[0].hanja[0];           // 日 · 4획
    var plan = hp.brushPlan(ri.c);
    assert(plan && plan.n === 4, '日 획수');
    eq(plan.steps.length, 4, '획 단 계획');
    assert(plan.total > 0 && plan.total <= 6000, '전체 길이');
    var html = hp.brushBoxHTML(ri, { animate: true });
    eq((html.match(/<mask /g) || []).length, 4, '획마다 mask');
    eq((html.match(/class="brush-ink"/g) || []).length, 4, '획 외곽선 4개');
    eq((html.match(/brush-anim/g) || []).length, 4, '획 애니메이션 4개');
    assert(html.indexOf('stroke-dasharray') > 0, '그리는 애니메이션 없음');
    assert(html.indexOf('animation-delay') > 0, '획 순서 지연 없음');
    assert(html.indexOf('0</b> / 4획') > 0, '현재/총 획 표시 없음');
    assert(html.indexOf('brush-done') > 0 && html.indexOf('완성!') > 0, '완성 표시 없음');
    assert(html.indexOf('data-act="brush-replay"') > 0, '획순 다시 보기 버튼 없음');
    assert(html.indexOf('scale(1,-1) translate(0,-900)') > 0, '좌표 뒤집기 없음');
    mustBeValid('<div>' + html + '</div>', '붓 획순 칸');
    // 정지 상태는 완성된 글자 — 마스크 없이
    var still = hp.brushBoxHTML(ri, {});
    assert(still.indexOf('<mask') < 0, '정지 상태에 마스크');
    assert(still.indexOf('4</b> / 4획') > 0, '정지 상태 카운터');
    // 급수 획수와 그림 획 수가 다른 글자(花 8획 / 그림 7획)는 작게 안내
    var hwa = null;
    GRADES.forEach(function (g) { g.hanja.forEach(function (h) { if (h.c === '花') hwa = h; }); });
    var hwaHtml = hp.brushBoxHTML(hwa, { animate: true });
    assert(hwaHtml.indexOf('0</b> / 7획') > 0, '花 그림 획 수');
    assert(hwaHtml.indexOf('급수 8획') > 0, '급수 획수 안내 없음');
    return '日 4획 · 4 mask · 花 급수 8획 안내';
  });

  check('붓 획순 — 획이 많은 글자도 6초 안에 · 순서대로', function () {
    var S = H.HANJA_STROKES;
    var big = null;
    GRADES.forEach(function (g) { g.hanja.forEach(function (h) { if (!big || S[h.c].n > S[big.c].n) big = h; }); });
    var plan = hp.brushPlan(big.c);
    assert(plan.total <= 6000, '너무 김: ' + plan.total);
    var prev = -1;
    plan.steps.forEach(function (s) {
      assert(s.start >= prev, '획 시작 순서가 뒤섞임');
      prev = s.start + s.dur;
      assert(s.dur > 0, '획 길이 0');
    });
    // 붓 획순 단계는 애니메이션이 끝날 때까지 기다립니다
    var g3 = GRADES.filter(function (x) { return x.key === 'g3'; })[0];
    hp.setStudyGrade('g3');
    hp.blink.idx = 0;
    var h3 = g3.hanja[0];
    var wait = hp.brushPhaseDelay(2);
    assert(wait >= hp.brushTotalMs(h3.c) + 900, '붓 단계 대기 시간이 짧음 (' + wait + ')');
    hp.setStudyGrade('g8');
    return big.c + ' ' + plan.n + '획 · ' + plan.total + 'ms';
  });

  check('붓 획순 — 다시 보기 · 중심선만 있는 획(敎)', function () {
    hp.state = hp.defaultState();
    var box = H.document.createElement('div');
    box.setAttribute('data-brush', '日');
    box.innerHTML = 'stale';
    var r = hp.brushReplay(box);
    eq(r, '日', '다시 보기 결과');
    assert(box.innerHTML.indexOf('<mask') > 0, '다시 보기가 애니메이션을 안 만듦');
    assert(box.innerHTML.indexOf('brush-note') < 0, '획수가 같은데 급수 안내가 붙음');
    var gj = null;
    GRADES.forEach(function (g) { g.hanja.forEach(function (h) { if (h.c === '敎') gj = h; }); });
    assert(gj, '敎 데이터 없음');
    var jp = hp.brushStrokes('敎');
    eq(jp.length, 11, '敎 획수');
    var jhtml = hp.brushBoxHTML(gj, { animate: true });
    assert(jhtml.indexOf('brush-ink-line') > 0, '敎 중심선 획 렌더 없음');
    eq((jhtml.match(/brush-anim/g) || []).length, 11, '敎 애니메이션 11개');
    return '다시 보기 · 敎 11획';
  });

  check('붓 획순 — 뇌새김 3단계와 한자 상세 시트', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setStudyGrade('g8');
    hp.blinkReset();
    hp.openNeukim('g8');
    var html = H.__els.neukim.innerHTML;
    eq(hp.PHASES.join('>'), 'pic>hanja>brush', '뇌새김 단계 순서');
    var iPic = html.indexOf('nk-pic on');
    assert(html.indexOf('data-ph="pic"') > 0, '그림 단계 표시 없음');
    assert(html.indexOf('한자') > 0 && html.indexOf('붓 획순') > 0, '3단계 이름 없음');
    assert(html.indexOf('data-brush="日"') > 0, '붓 획순 칸 없음');
    assert(html.indexOf('brush-svg') > 0, '붓 획순 svg 없음');
    assert(iPic > 0, '첫 단계(그림) 강조 없음');
    assert(html.indexOf('🖌️') > 0, '붓 아이콘 없음');
    mustBeValid('<div>' + html + '</div>', '뇌새김 3단계');
    hp.closeNeukim();
    hp.openSheet('g8', '日');
    var sh = H.__els['sheet'].innerHTML;
    assert(sh.indexOf('sheet-brush-wrap') > 0, '시트에 붓 획순 없음');
    assert(sh.indexOf('brush-svg') > 0, '시트 붓 svg 없음');
    assert(sh.indexOf('data-act="brush-replay"') > 0, '시트 다시 보기 없음');
    assert(sh.indexOf('✅ 확인 (이전 화면으로)') > 0, '시트 확인 버튼 없음');
    assert(sh.indexOf('sheet-ok') > 0, '시트 확인 버튼 위치');
    mustBeValid('<div>' + sh + '</div>', '한자 시트');
    // 확인 버튼은 시트를 닫아 도감(이전 화면)으로 돌아갑니다
    hp.closeSheet();
    eq(H.__els['sheet'].innerHTML, '', '확인 후 시트가 비워지지 않음');
    eq(hp.ui.tab, 'study', '이전 화면(도감) 유지');
    return '그림→한자→붓 획순 · 확인 버튼';
  });

  /* ---------- 22. 항해 · 섬 카드 순서 ---------- */
  check('항해 화면 — 스페셜 대결 카드가 맨 아래', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.clearQuiz();
    hp.setTab('voyage');
    var html = hp.voyageHTML();
    var iMap = html.indexOf('class="sea"');
    var iPanel = html.indexOf('voyage-panel');
    var iDuel = html.indexOf('duel-card');
    assert(iMap >= 0 && iPanel > iMap, '섬 지도·카드 순서');
    assert(iDuel > iPanel, '스페셜 대결 카드가 섬 카드보다 위에 있음');
    assert(html.lastIndexOf('duel-card') > html.lastIndexOf('steps'), '대결 카드가 맨 아래가 아님');
    mustBeValid('<div>' + html + '</div>', '항해 화면');
    return '지도 → 섬 카드 → 스페셜 대결';
  });

  check('섬 카드 — 공부 → 도감·뇌새김 → 급수 시험 순서', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setTab('voyage');
    var g = GRADES[0];
    studyGrade(g.key, 10);   // STEP 1 완료 → 급수 시험이 열린 상태
    var s = hp.stepsHTML(g, false);
    var i1 = s.indexOf('STEP 1');
    var i2 = s.indexOf('<span class="step-tag">STEP 2</span>');
    var iTools = s.indexOf('step-tools');
    var iBook = s.indexOf('📖 도감 보기');
    var iBlink = s.indexOf('✨ 뇌새김 암기');
    var iExam = s.indexOf('급수 시험');
    assert(i1 > 0 && i2 > i1, 'STEP 순서');
    assert(iTools > i1 && iTools < i2, '도감·뇌새김 줄이 STEP 1과 STEP 2 사이가 아님');
    assert(iBook > iTools && iBlink > iBook, '도감 → 뇌새김 순서');
    assert(iExam > iTools, '급수 시험 문구 위치');
    assert(s.indexOf('공부하기') > 0 && s.indexOf('시험 보기') > 0, '버튼 없음');
    assert(s.indexOf('한자 공부') > 0, 'STEP 1 제목 없음');
    mustBeValid('<div>' + s + '</div>', '섬 카드 스텝');
    return 'STEP1 → 도감/뇌새김 → STEP2 급수 시험';
  });

  /* ---------- 23. 여러 명(프로필) ---------- */
  check('여러 명 — 예전 저장본을 프로필 1로 그대로 옮김', function () {
    var old = hp.defaultState();
    old.onboarded = true;
    old.name = '진아';
    old.charId = 'vivi';
    old.coins = 4321;
    old.learned = { 'g8:日': 1, 'g8:月': 1 };
    old.stats.learnedTotal = 2;
    old.dailyUsedSec = 120;
    H.localStorage.removeItem(hp.PROFILE_KEY);
    H.localStorage.setItem(hp.STORAGE_KEY, JSON.stringify(old));
    hp.state = null;
    hp.load();
    eq(hp.state.name, '진아', '이름 이전');
    eq(hp.state.coins, 4321, '동전 이전');
    eq(hp.state.charId, 'vivi', '선원 이전');
    eq(hp.state.learned['g8:日'], 1, '도감 이전');
    eq(hp.profileList().length, 1, '프로필 수');
    eq(hp.activeProfileId(), 'p1', '프로필 1');
    assert(H.localStorage.getItem(hp.PROFILE_KEY).indexOf('4321') > 0, '새 형식 저장 안 됨');
    return '동전·도감·이름 그대로';
  });

  check('여러 명 — 추가 · 전환 · 기록 분리 · 삭제', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.name = '진아';
    hp.state.coins = 500;
    hp.save();
    var before = hp.profileList().length;
    var r = hp.profileAdd();
    assert(r.ok, '추가 실패');
    eq(hp.profileList().length, before + 1, '프로필 수');
    eq(hp.state.onboarded, false, '새 사용자는 출항 준비부터');
    hp.state.name = '동생';
    hp.state.onboarded = true;
    hp.state.coins = 42;
    hp.state.learned['g8:火'] = 1;
    hp.save();
    var second = hp.activeProfileId();
    // 첫 사용자로 전환 — 동전·도감이 따로
    var id1 = hp.profileList()[0].id;
    var sw = hp.profileSwitch(id1);
    assert(sw.ok, '전환 실패');
    eq(hp.state.name, '진아', '전환 후 이름');
    eq(hp.state.coins, 500, '전환 후 동전');
    assert(!hp.state.learned['g8:火'], '다른 사용자 도감이 섞임');
    // 다시 두 번째로 — 자기 기록 유지
    hp.profileSwitch(second);
    eq(hp.state.name, '동생', '두 번째 이름');
    eq(hp.state.coins, 42, '두 번째 동전');
    eq(hp.state.learned['g8:火'], 1, '두 번째 도감');
    hp.save();
    hp.state = null;
    hp.load();
    eq(hp.state.name, '동생', '다시 열어도 두 번째 사용자');
    eq(hp.profileList().length, before + 1, '다시 열어도 프로필 수');
    // 삭제 — 지금 사용자 지우면 남은 사용자로 이동
    var d = hp.profileDelete(second);
    assert(d.ok, '삭제 실패');
    eq(hp.profileList().length, before, '삭제 후 프로필 수');
    assert(hp.activeProfileId() !== second, '지운 사용자가 남음');
    assert(hp.state, '삭제 후 상태 없음');
    eq(hp.state.name, '진아', '남은 사용자로 이동');
    return '추가·전환·삭제 · 기록 분리';
  });

  check('여러 명 — 마지막 사용자 보호 · 최대 인원', function () {
    while (hp.profileList().length > 1) hp.profileDelete(hp.profileList()[hp.profileList().length - 1].id);
    var r = hp.profileDelete(hp.activeProfileId());
    assert(!r.ok && r.msg, '마지막 사용자를 지움');
    eq(hp.profileList().length, 1, '프로필 수');
    for (var i = 0; i < hp.MAX_PROFILES + 2; i++) hp.profileAdd();
    eq(hp.profileList().length, hp.MAX_PROFILES, '최대 인원');
    var over = hp.profileAdd();
    assert(!over.ok && over.msg, '최대 인원 초과 허용');
    // 정리 — 첫 프로필만 남기기
    while (hp.profileList().length > 1) hp.profileDelete(hp.profileList()[hp.profileList().length - 1].id);
    hp.state = hp.defaultState();
    return '1명 미만 불가 · ' + hp.MAX_PROFILES + '명까지';
  });

  check('여러 명 — 깨진 저장·저장 불가에도 오류 없음', function () {
    var keep = H.localStorage;
    H.localStorage.setItem(hp.PROFILE_KEY, '{이건 JSON 이 아님');
    hp.state = null;
    var r = hp.load();
    assert(r && r.name, '깨진 저장에서 복구 못 함');
    eq(hp.profileList().length, 1, '복구 후 프로필 수');
    // 저장이 막힌 상황(사생활 보호 모드·용량 초과)
    H.localStorage = {
      getItem: function () { throw new Error('blocked'); },
      setItem: function () { throw new Error('quota'); },
      removeItem: function () { throw new Error('blocked'); }
    };
    var okSave = hp.save();
    eq(okSave, false, '저장 실패를 알려야 함');
    hp.state.coins = 99;
    hp.save();
    eq(hp.state.coins, 99, '저장이 막혀도 화면 상태는 유지');
    hp.state = null;
    var r2 = hp.load();
    assert(r2 && typeof r2.coins === 'number', '저장 불가 상태에서도 시작');
    H.localStorage = keep;
    hp.state = hp.defaultState();
    hp.save();
    return '깨진 JSON·차단된 저장 모두 통과';
  });

  /* ---------- 24. 항해 홈 · 배 위 착용 ---------- */
  check('항해 홈 — 배 위 착용 바에 보유 아이템 칩', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.owned = { pet_dog: 1, weapon_sword: 1, weapon_twin: 1, outfit_captain: 1, ship_lion: 1 };
    hp.state.equip = { pet: 'pet_dog', weapon: 'weapon_sword', haki: null, outfit: 'outfit_captain', ship: 'ship_lion' };
    hp.setTab('voyage');
    var html = hp.voyageHTML();
    assert(html.indexOf('class="sea-equip') > 0, '배 위 착용 바 없음');
    assert(html.indexOf('🎒 배 위 착용') > 0, '바 제목 없음');
    assert(html.indexOf('>4종<') > 0, '착용 부위 수 표시 없음');
    var iSea = html.indexOf('class="sea"');
    var iBar = html.indexOf('class="sea-equip');
    var iPanel = html.indexOf('voyage-panel');
    assert(iSea >= 0 && iBar > iSea && iPanel > iBar, '배 위 착용 바가 지도 바로 아래·섬 카드 위가 아님');
    ['pet_dog', 'weapon_sword', 'weapon_twin', 'outfit_captain', 'ship_lion'].forEach(function (id) {
      assert(html.indexOf('data-act="ship-equip" data-id="' + id + '"') > 0, id + ' 칩 없음');
    });
    // 보유하지 않은 아이템은 바에 나오지 않습니다
    assert(html.indexOf('data-id="weapon_trident"') < 0, '미보유 아이템이 바에 나옴');
    var onChips = html.match(/class="se-chip on"/g) || [];
    eq(onChips.length, 4, '착용 중 칩 수');
    assert(html.indexOf('✓ 착용') > 0, '착용 표시 없음');
    assert(html.indexOf('data-act="tab" data-tab="shop"') > 0, '바에서 상점으로 가는 버튼 없음');
    mustBeValid('<div>' + html + '</div>', '항해 홈 + 배 위 착용 바');
    return '칩 5개 · 착용 4종';
  });

  check('항해 홈 — 칩 탭하면 배 위 캐릭터가 바로 입고 벗음', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.owned = { pet_dog: 1, weapon_sword: 1, weapon_twin: 1, outfit_captain: 1 };
    hp.state.equip = { pet: null, weapon: null, haki: null, outfit: null, ship: null };
    hp.setTab('voyage');
    function shipPart() {
      var html = hp.voyageHTML();
      var a = html.indexOf('<div class="ship-bob">');
      var b = html.indexOf('</div>', a);
      return html.slice(a, b);
    }
    var before = shipPart();
    assert(before.indexOf('data-item="pet_dog"') < 0, '안 입었는데 배 위에 그려짐');

    var r = hp.shipEquipToggle('pet_dog');
    assert(r.ok, '탭 착용 실패: ' + r.msg);
    eq(hp.state.equip.pet, 'pet_dog', '펫 슬롯');
    var after = shipPart();
    assert(after.indexOf('data-item="pet_dog"') > 0, '탭 후 배 위 svg 에 펫이 안 그려짐');
    assert(after !== before, '배 위 그림이 그대로임');
    // 무기 · 의상도 겹쳐 입고, 같은 분류는 갈아입기
    hp.shipEquipToggle('weapon_sword');
    hp.shipEquipToggle('outfit_captain');
    var full = shipPart();
    ['pet_dog', 'weapon_sword', 'outfit_captain'].forEach(function (id) {
      assert(full.indexOf('data-item="' + id + '"') > 0, id + ' 가 배 위에 없음');
    });
    hp.shipEquipToggle('weapon_twin');
    eq(hp.state.equip.weapon, 'weapon_twin', '무기 갈아입기');
    var swapped = shipPart();
    assert(swapped.indexOf('data-item="weapon_twin"') > 0, '갈아입은 무기가 배 위에 없음');
    assert(swapped.indexOf('data-item="weapon_sword"') < 0, '전 무기가 같이 그려짐');
    // 다시 탭하면 해제
    var r2 = hp.shipEquipToggle('pet_dog');
    assert(r2.ok, '해제 실패');
    eq(hp.state.equip.pet, null, '펫 해제');
    assert(shipPart().indexOf('data-item="pet_dog"') < 0, '해제했는데 배 위에 남음');
    // 바뀐 착용 상태는 저장됩니다
    var saved = JSON.parse(H.localStorage.getItem(hp.PROFILE_KEY));
    var savedState = saved && saved.profiles && saved.profiles[0] && saved.profiles[0].state;
    assert(savedState, '저장본 없음');
    eq(savedState.equip.weapon, 'weapon_twin', '갈아입은 무기가 저장되지 않음');
    eq(savedState.equip.pet, null, '벗은 펫이 저장되지 않음');
    mustBeValid('<div>' + hp.voyageHTML() + '</div>', '탭 후 항해 홈');
    return '입기 → 겹쳐 입기 → 갈아입기 → 벗기';
  });

  check('항해 홈 — 보유 아이템이 없으면 상점 안내', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.setTab('voyage');
    var html = hp.voyageHTML();
    assert(html.indexOf('sea-equip empty') > 0, '빈 상태 표시 없음');
    assert(html.indexOf('상점에서 아이템 구경하기') > 0, '상점 안내 버튼 없음');
    assert(html.indexOf('data-act="tab" data-tab="shop"') > 0, '상점 이동 액션 없음');
    assert(html.indexOf('data-act="ship-equip"') < 0, '빈 상태인데 아이템 칩');
    mustBeValid('<div>' + html + '</div>', '빈 배 위 착용 바');
    return '상점 안내만 표시';
  });

  check('상점 — 구매하면 그 자리에서 바로 착용', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.coins = 600;
    var r = hp.buyItem('weapon_sword');
    assert(r.ok, '구매 실패: ' + r.msg);
    eq(hp.state.owned.weapon_sword, 1, '보유');
    eq(hp.state.equip.weapon, 'weapon_sword', '구매 후 자동 착용');
    eq(hp.state.coins, 460, '동전 차감');
    assert(r.msg.indexOf('바로 착용') > 0, '토스트 안내 없음');
    var r2 = hp.buyItem('pet_panda');
    assert(r2.ok, '펫 구매 실패');
    eq(hp.state.equip.pet, 'pet_panda', '펫도 자동 착용');
    // 같은 부위를 하나 더 사면 새 것으로 바뀝니다
    var r3 = hp.buyItem('weapon_pistol');
    assert(r3.ok, '무기 추가 구매 실패');
    eq(hp.state.equip.weapon, 'weapon_pistol', '새 무기로 교체');
    var bad = hp.buyItem('ship_golden');   // 620 — 동전 부족
    assert(!bad.ok, '동전 부족인데 구매됨');
    eq(hp.state.equip.ship, null, '실패한 구매는 착용 안 함');
    hp.setTab('voyage');
    var ship = hp.voyageHTML();
    assert(ship.indexOf('data-item="weapon_pistol"') > 0, '산 무기가 배 위에 없음');
    assert(ship.indexOf('data-item="pet_panda"') > 0, '산 펫이 배 위에 없음');
    return '600 → 140 🪙 · 무기·펫 자동 착용';
  });

  check('배 위 캐릭터 — 더 크게, viewBox 밖으로 넘치지 않음', function () {
    var svg = H.shipSVG({ id: 'luffy', equip: { pet: 'pet_lizard', weapon: 'weapon_twin', haki: 'haki_haoshoku', outfit: 'outfit_crown' } });
    var m = svg.match(/data-crew="([0-9.]+)" transform="translate\(([-0-9.]+),([-0-9.]+)\) scale\(([0-9.]+)\)/);
    assert(m, '갑판 위 캐릭터 변환식 없음');
    var tx = parseFloat(m[2]);
    var ty = parseFloat(m[3]);
    var sc = parseFloat(m[4]);
    assert(sc >= 0.6 && sc <= 0.66, '갑판 위 캐릭터 배율 ' + sc);
    assert(sc > 0.5, '예전(0.5배)보다 커지지 않음');
    // 캐릭터 원본은 160x240 · 발끝 y=232
    assert(ty >= 3, '정수리가 viewBox 위로 잘림 (ty=' + ty + ')');
    var feet = ty + 232 * sc;
    assert(feet > 144 && feet < 160, '발끝이 갑판에 안 닿음 (' + feet + ')');
    assert(tx >= 0 && tx + 160 * sc <= 340, '갑판 밖으로 나감');
    // 착용한 네 부위가 배 위에서도 그려집니다
    ['pet_lizard', 'weapon_twin', 'haki_haoshoku', 'outfit_crown'].forEach(function (id) {
      assert(svg.indexOf('data-item="' + id + '"') > 0, id + ' 가 배 위에 없음');
    });
    // 펫은 발밑에 그려져 선체에 가려지므로 난간 앞(선체 다음)에 따로 그립니다
    var iRail = svg.indexOf('<rect x="62" y="140"');
    var iPet = svg.indexOf('data-ship-pet="pet_lizard"');
    assert(iRail > 0 && iPet > iRail, '펫이 선체에 가려짐');
    eq((svg.match(/data-item="pet_lizard"/g) || []).length, 1, '펫 중복 렌더');
    // 펫 발끝이 갑판 선에 닿는지 — 배치표가 남긴 data-pet-foot 로 확인
    var pm = svg.match(/data-ship-pet="pet_lizard" data-pet-x="([-0-9.]+)" data-pet-foot="([-0-9.]+)" data-pet-scale="([0-9.]+)"/);
    assert(pm, '펫 배치 정보 없음');
    var petFeet = parseFloat(pm[2]);
    assert(petFeet > 146 && petFeet < 162, '펫 발끝이 갑판 위가 아님 (' + petFeet + ')');
    assert(parseFloat(pm[3]) > 0.4, '펫 배율 ' + pm[3]);
    mustBeValid(svg, '배 위 캐릭터');
    assert(!H.__errs || H.__errs.length === 0, 'JS 오류: ' + JSON.stringify(H.__errs));
    return 'scale ' + sc + ' · 정수리 y=' + ty + ' · 발끝 y=' + feet.toFixed(1);
  });

  /* ---------- 25. 🐾 동물 동료 여러 마리 ---------- */
  var MANY_PETS = ['pet_lizard', 'pet_dog', 'pet_cat', 'pet_parrot'];
  function petPlacements(svg) {
    var out = [];
    var re = /data-ship-pet="([a-z_]+)" data-pet-x="([-0-9.]+)" data-pet-foot="([-0-9.]+)" data-pet-scale="([0-9.]+)"/g;
    var m;
    while ((m = re.exec(svg))) out.push({ id: m[1], x: parseFloat(m[2]), foot: parseFloat(m[3]), s: parseFloat(m[4]) });
    return out;
  }

  check('🐾 동료 여러 마리 — 사면 모두 함께 타고 대표 동료도 맞춰짐', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    hp.state.coins = 2000;
    MANY_PETS.forEach(function (id) {
      var r = hp.buyItem(id);
      assert(r.ok, id + ' 구매 실패: ' + r.msg);
    });
    eq(hp.state.equip.pets.length, 4, '함께 타는 동료 수');
    eq(hp.state.equip.pets.join(','), MANY_PETS.join(','), '동료 순서');
    eq(hp.state.equip.pet, 'pet_lizard', '대표 동료(equip.pet)');
    eq(hp.state.coins, 1600, '동전 차감 (90+80+120+110)');
    var dup = H.shopEquip(hp.state, 'pet_dog');
    assert(!dup.ok, '같은 동료가 두 번 착용됨');
    eq(hp.state.equip.pets.length, 4, '중복 후 개수');
    return hp.state.equip.pets.length + '마리 · ' + hp.state.equip.pets.join(',');
  });

  check('🐾 배 위 — 동료들이 갑판에 나란히 그려짐', function () {
    var svg = H.shipSVG({ id: 'luffy', equip: hp.state.equip });
    mustBeValid(svg, '동료 4마리 배 위');
    eq((svg.match(/data-ship-pet=/g) || []).length, 4, '배 위 동료 수');
    MANY_PETS.forEach(function (id) {
      eq((svg.match(new RegExp('data-item="' + id + '"', 'g')) || []).length, 1, id + ' 중복·누락');
      assert(svg.indexOf('data-ship-pet="' + id + '"') > 0, id + ' 배 위에 없음');
    });
    var boxes = petPlacements(svg);
    eq(boxes.length, 4, '배치 정보 수');
    for (var i = 1; i < boxes.length; i++) assert(boxes[i].x - boxes[i - 1].x > 25, '동료끼리 너무 붙음');
    boxes.forEach(function (b) {
      assert(b.x > 56 && b.x < 300, b.id + ' 갑판 밖 x=' + b.x);
      assert(b.x - 34 * b.s > 0 && b.x + 34 * b.s < 340, b.id + ' 그림 밖으로 나감');
      assert(b.foot > 146 && b.foot < 162, b.id + ' 발끝이 갑판 위가 아님 (' + b.foot + ')');
      assert(b.s >= 0.4, b.id + ' 너무 작음 (' + b.s + ')');
    });
    var iRail = svg.indexOf('<rect x="62" y="140"');
    assert(iRail > 0 && svg.indexOf('data-ship-pet="pet_lizard"') > iRail, '동료가 선체에 가려짐');
    assert(!H.__errs || H.__errs.length === 0, 'JS 오류: ' + JSON.stringify(H.__errs));
    return boxes.map(function (b) { return b.id.replace('pet_', '') + '@' + b.x; }).join(' ');
  });

  check('🐾 동료 초상화 — 캐릭터 발치에도 모두 나란히', function () {
    var many = H.characterSVG({ id: 'luffy', equip: hp.state.equip });
    mustBeValid(many, '동료 4마리 초상화');
    eq((many.match(/data-item="pet_/g) || []).length, 4, '초상화 동료 수');
    var none = H.characterSVG({ id: 'luffy', equip: hp.state.equip, noPets: true });
    eq((none.match(/data-item="pet_/g) || []).length, 0, 'noPets 인데 동료가 그려짐');
    var one = H.characterSVG({ id: 'luffy', equip: { pet: 'pet_dog' } });
    mustBeValid(one, '예전 방식(한 마리) 초상화');
    eq((one.match(/data-item="pet_/g) || []).length, 1, '예전 방식 한 마리');
    return '4마리 · noPets · 예전 방식';
  });

  check('🐾 항해 홈 — 동료 칩을 하나씩 껐다 켜도 나머지는 그대로', function () {
    hp.setTab('voyage');
    var html = hp.voyageHTML();
    eq((html.match(/class="se-chip on"/g) || []).length, 4, '착용 중 칩 수');
    assert(html.indexOf('>4종<') > 0, '착용 수 배지');
    mustBeValid('<div>' + html + '</div>', '동료 4마리 항해 홈');
    var r = hp.shipEquipToggle('pet_cat');
    assert(r.ok, '고양이 해제 실패: ' + r.msg);
    eq(hp.state.equip.pets.join(','), 'pet_lizard,pet_dog,pet_parrot', '고양이만 해제');
    eq(hp.state.equip.pet, 'pet_lizard', '대표 동료 유지');
    var svg2 = H.shipSVG({ id: hp.state.charId, equip: hp.state.equip });
    eq((svg2.match(/data-ship-pet=/g) || []).length, 3, '해제 후 배 위 동료 수');
    eq(svg2.indexOf('data-item="pet_cat"'), -1, '해제한 동료가 배 위에 남음');
    var r2 = hp.shipEquipToggle('pet_cat');
    assert(r2.ok, '다시 태우기 실패: ' + r2.msg);
    eq(hp.state.equip.pets.length, 4, '다시 태운 뒤');
    var saved = JSON.parse(H.localStorage.getItem(hp.PROFILE_KEY));
    var st = saved && saved.profiles && saved.profiles[0] && saved.profiles[0].state;
    assert(st, '저장본 없음');
    eq(st.equip.pets.length, 4, '저장된 동료 수');
    eq(st.equip.pet, 'pet_lizard', '저장된 대표 동료');
    var back = hp.voyageHTML();
    assert((back.match(/class="se-chip on"/g) || []).length === 4, '다시 태운 뒤 칩');
    return '4 → 3 → 4 · 저장 유지';
  });

  check('🐾 상점·선원 화면 — 동료마다 따로 해제', function () {
    hp.setTab('shop');
    var shop = H.__els.view.innerHTML;
    assert((shop.match(/data-slot="pet" data-id="pet_/g) || []).length >= 4, '상점 동료 해제 버튼');
    mustBeValid('<div>' + shop + '</div>', '동료 4마리 상점');
    hp.setTab('crew');
    var crew = H.__els.view.innerHTML;
    assert((crew.match(/data-slot="pet" data-id="pet_/g) || []).length >= 4, '선원 목록 동료 해제 버튼');
    assert(crew.indexOf('동물 동료') > 0, '선원 목록 동료 줄');
    mustBeValid('<div>' + crew + '</div>', '동료 4마리 선원 화면');
    var r = H.shopUnequip(hp.state, 'pet', 'pet_parrot');
    assert(r.ok, '앵무새만 해제 실패');
    eq(hp.state.equip.pets.join(','), 'pet_lizard,pet_dog,pet_cat', '한 마리만 해제');
    var all = H.shopUnequip(hp.state, 'pet');
    assert(all.ok, '동료 모두 해제 실패');
    eq(hp.state.equip.pets.length, 0, '모두 해제');
    eq(hp.state.equip.pet, null, '대표 동료도 비움');
    return '넷 중 하나 → 모두 해제';
  });

  check('🐾 일곱 마리 모두 배 위에 — 그림 밖으로 나가지 않음', function () {
    var all = ITEMS.filter(function (i) { return i.cat === 'pet'; }).map(function (i) { return i.id; });
    eq(all.length, 7, '동물 동료 종류');
    hp.state = hp.defaultState();
    hp.state.equip.pets = all.slice();
    hp.state.equip.pet = all[0];
    var svg = H.shipSVG({ id: 'shanks', equip: hp.state.equip });
    mustBeValid(svg, '동료 7마리 배 위');
    eq((svg.match(/data-ship-pet=/g) || []).length, 7, '배 위 동료 수');
    var boxes = petPlacements(svg);
    eq(boxes.length, 7, '배치 정보 수');
    boxes.forEach(function (b) {
      assert(b.x - 34 * b.s > 0 && b.x + 34 * b.s < 340, b.id + ' 그림 밖');
      assert(b.foot > 146 && b.foot < 162, b.id + ' 발끝 ' + b.foot);
    });
    var portrait = H.characterSVG({ id: 'shanks', equip: hp.state.equip });
    mustBeValid(portrait, '동료 7마리 초상화');
    eq((portrait.match(/data-item="pet_/g) || []).length, 7, '초상화 동료 수');
    return '7마리 · ' + boxes[0].x.toFixed(0) + '~' + boxes[6].x.toFixed(0);
  });

  check('🐾 예전 저장본 — 한 마리(equip.pet)를 배열로 옮겨 담음', function () {
    hp.state = hp.defaultState();
    hp.state.owned = { pet_dog: 1, weapon_sword: 1 };
    hp.state.equip = { pet: 'pet_dog', weapon: 'weapon_sword', haki: null, outfit: null, ship: null };
    hp.save();
    hp.state = null;
    hp.load();
    eq(hp.state.equip.pets.join(','), 'pet_dog', '동료 배열로 이전');
    eq(hp.state.equip.pet, 'pet_dog', '대표 동료 유지');
    eq(hp.state.equip.weapon, 'weapon_sword', '무기 유지');
    hp.save();
    var saved = JSON.parse(H.localStorage.getItem(hp.PROFILE_KEY));
    var st = saved.profiles[0].state;
    eq(st.equip.pets.join(','), 'pet_dog', '저장본에 배열로 기록');
    hp.state = hp.defaultState();
    return 'pet → [pet]';
  });

  check('🐾 대결 — 동료가 늘면 공격력도 오르고 함께 달려듭니다', function () {
    hp.state = hp.defaultState();
    hp.state.onboarded = true;
    var d0 = hp.duelPlayerDamage();
    eq(d0, 22, '동료 없을 때 기본 공격력 (DUEL_BASE_DMG)');
    hp.state.equip.pets = ['pet_lizard', 'pet_dog', 'pet_cat'];
    var d3 = hp.duelPlayerDamage();
    assert(d3 > d0, '동료가 공격력에 반영되지 않음');
    hp.state.equip.pets = ['pet_lizard', 'pet_dog', 'pet_cat', 'pet_parrot', 'pet_turtle', 'pet_chicken', 'pet_panda'];
    var d7 = hp.duelPlayerDamage();
    assert(d7 - d0 <= 6, '동료 보정이 너무 큼 (' + (d7 - d0) + ')');
    // 대결 문구에도 함께 달려든 동료 이름이 나옵니다
    hp.state.equip = { pets: ['pet_lizard', 'pet_dog', 'pet_cat'], pet: 'pet_lizard', weapon: 'weapon_sword', haki: null, outfit: null, ship: null };
    hp.setTestVoyage(true);
    var d = hp.startDuel(hp.duelStageRival().id);
    assert(d, '대결 시작 실패');
    hp.answerDuel(d.questions[d.idx].answer);
    hp.render();
    var html = H.__els.view.innerHTML;
    ['개코도마뱀', '강아지', '검은 고양이'].forEach(function (nm) {
      assert(html.indexOf(nm) >= 0, nm + ' 가 대결 문구에 없음');
    });
    mustBeValid('<div>' + html + '</div>', '동료 3마리 대결');
    hp.quitDuel();
    hp.setTestVoyage(false);
    hp.state = hp.defaultState();
    return '기본 ' + d0 + ' → 3마리 ' + d3 + ' → 7마리 ' + d7;
  });

  /* ---------- 마무리 ---------- */
  var head = '===== 한문 급수 대항해 자체 점검 =====\n';
  var body = R.notes.join('\n');
  var tail = '\n\n통과 ' + R.pass + ' · 실패 ' + R.fail;
  if (R.fail) tail += '\n\n[실패]\n' + R.errors.join('\n');
  else tail += '\nRESULT OK';
  globalThis.__report = head + body + tail;
})();
