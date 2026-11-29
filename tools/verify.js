/* tools/verify.js — 자체 점검 (quickjs + tools/dom-shim.js)
   MODE=fresh  : 처음 설치 → 온보딩 → 상점 → 학습(7~12세 단계) → 레슨 → 해금 → 내 정보
   MODE=legacy : 예전 2인(커플) 저장값을 이어받는지 확인
   MODE=limit  : 오늘 40분을 다 쓴 상태로 다시 열면 잠기는지 확인
   MODE=reset  : 날짜가 바뀌면 40분이 다시 채워지는지 확인
*/(function () {
  'use strict';

  var G = globalThis;
  var MODE = G.__MODE__ || 'fresh';
  var DATA = G.LESSON_DATA;
  var KEY = 'mochicoco_v1';
  var OUT = [];
  var fails = 0;
  var LIMIT = 2400;

  function ok(cond, msg) {
    OUT.push((cond ? 'PASS ' : 'FAIL ') + msg);
    if (!cond) fails++;
  }
  function decode(s) {
    return String(s)
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }
  function text(html) {
    return decode(String(html).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ');
  }
  function count(html, re) { return (String(html).match(re) || []).length; }
  function view() { return G.__html('view'); }
  function onboard() { return G.__html('onboard'); }
  function lessonHtml() { return G.__html('lesson'); }
  function limitHtml() { return G.__html('limit'); }
  function act(action, extra) {
    var attrs = { 'data-action': action };
    for (var k in (extra || {})) attrs[k] = extra[k];
    G.__fire('[data-action]', attrs);
  }
  function q(key, extra) {
    var attrs = { 'data-q': key };
    for (var k in (extra || {})) attrs[k] = extra[k];
    G.__fire('[data-q]', attrs);
  }
  function limitAct(kind) { G.__fire('[data-limit]', { 'data-limit': kind }); }
  /* 상점 위쪽 큰 미리보기 영역만 잘라요 (카드마다 있는 작은 미리보기와 구분) */
  function previewOf(html) {
    var a = String(html).indexOf('sh-preview');
    if (a < 0) return '';
    var b = String(html).indexOf('sh-info', a);
    return String(html).slice(a, b < 0 ? a + 3000 : b);
  }
  function state() {
    try { return JSON.parse(G.localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function findLesson(lang, unitId, lessonId) {
    var t = DATA[lang];
    for (var i = 0; i < t.units.length; i++) {
      if (t.units[i].id !== unitId) continue;
      for (var j = 0; j < t.units[i].lessons.length; j++) {
        if (t.units[i].lessons[j].id === lessonId) return t.units[i].lessons[j];
      }
    }
    return null;
  }
  function bankIndexes(html) {
    var out = [];
    var re = /data-q="bank" data-i="(\d+)"[^>]*>([^<]*)</g;
    var m;
    while ((m = re.exec(html))) out.push({ i: parseInt(m[1], 10), t: decode(m[2]), used: false });
    return out;
  }
  function colIndexes(html, key) {
    var out = [];
    var re = new RegExp('data-q="' + key + '" data-i="(\\d+)"[^>]*>([^<]*)<', 'g');
    var m;
    while ((m = re.exec(html))) out.push({ i: parseInt(m[1], 10), t: decode(m[2]) });
    return out;
  }

  /* 레슨을 실제 클릭 흐름으로 끝까지 풀어요 */
  function playLesson(lang, unitId, lessonId) {
    var lesson = findLesson(lang, unitId, lessonId);
    if (!lesson) { ok(false, '레슨을 찾음 ' + lang + '/' + unitId + '/' + lessonId); return; }
    act('lesson', { 'data-lang': lang, 'data-unit': unitId, 'data-lesson': lessonId });
    ok(!G.__el('lesson').classList.contains('hidden'), '레슨 화면이 열림 (' + lesson.title + ')');

    lesson.qs.forEach(function (qq, n) {
      var html = lessonHtml();
      if (qq.type === 'choice' || qq.type === 'listen') {
        q('opt', { 'data-i': String(qq.a) });
      } else if (qq.type === 'build') {
        var bank = bankIndexes(html);
        qq.answer.forEach(function (w) {
          var pick = null;
          for (var k = 0; k < bank.length; k++) {
            if (!bank[k].used && bank[k].t === w) { pick = bank[k]; break; }
          }
          if (pick) { pick.used = true; q('bank', { 'data-i': String(pick.i) }); }
        });
        q('check');
      } else if (qq.type === 'match') {
        var lefts = colIndexes(html, 'ml');
        var rights = colIndexes(html, 'mr');
        qq.pairs.forEach(function (pair, pi) {
          var li = lefts[pi].i;
          q('ml', { 'data-i': String(li) });
          var right = rights.filter(function (r) { return r.t === pair[1]; })[0];
          q('mr', { 'data-i': String(right.i) });
        });
      } else if (qq.type === 'speak') {
        q('pass-speak');
      }
      var fb = lessonHtml();
      ok(fb.indexOf('data-q="cont"') >= 0 || n === lesson.qs.length - 1, '문제 ' + (n + 1) + '/' + lesson.qs.length + ' 피드백 (' + qq.type + ')');
      q('cont');
    });
    ok(lessonHtml().indexOf('레슨 완료') >= 0, '결과 화면 표시 (' + lesson.title + ')');
  }

  var FORBIDDEN = ['함께 풀기', '파트너', '커플', '초대 코드', '초대 링크', '다른 폰', '두 사람', '각자 1레슨', '차례 바꾸기'];
  function noCouple(where, html) {
    var t = text(html);
    FORBIDDEN.forEach(function (w) {
      ok(t.indexOf(w) < 0, where + '에 "' + w + '" 없음');
    });
  }

  /* ================= 학습 단계 · 레슨 내용 ================= */
  function checkContent() {
    var CATS = ['choice', 'build', 'match', 'listen', 'speak'];
    ['en', 'ja'].forEach(function (lg) {
      var t = DATA[lg];
      var name = t.name;

      ok(t.stages && t.stages.length === 6, name + ': 연령 단계 6개');
      ok(t.stages && t.stages.map(function (s) { return s.age; }).join(',') === '7,8,9,10,11,12', name + ': 단계가 7세~12세');
      ok(t.stages && t.stages.every(function (s) { return s.label && s.sub && s.desc; }), name + ': 단계마다 이름·소개');
      ok(t.sub && t.region, name + ': 나라 표기(' + t.sub + ')');

      var lessons = [];
      t.units.forEach(function (u) {
        u.lessons.forEach(function (l) { lessons.push({ u: u, l: l }); });
      });
      ok(lessons.length === 24, name + ': 레슨 24개 (' + lessons.length + ')');

      var perStage = {};
      lessons.forEach(function (x) { perStage[x.u.stage] = (perStage[x.u.stage] || 0) + 1; });
      var fourEach = true;
      for (var a = 7; a <= 12; a++) if (perStage[a] !== 4) fourEach = false;
      ok(fourEach, name + ': 단계마다 레슨 4개 (' + JSON.stringify(perStage) + ')');

      var ids = {};
      var dup = 0;
      lessons.forEach(function (x) { if (ids[x.l.id]) dup++; ids[x.l.id] = 1; });
      ok(dup === 0, name + ': 레슨 ID 중복 없음 (중복 ' + dup + ')');

      var bad = [];
      lessons.forEach(function (x) {
        var l = x.l;
        if (!l.title || !l.icon) bad.push(l.id + ':제목');
        if (!l.qs || l.qs.length !== 7) bad.push(l.id + ':문제수(' + (l.qs ? l.qs.length : 0) + ')');
        var types = (l.qs || []).map(function (q) { return q.type; });
        CATS.forEach(function (c) {
          if (types.indexOf(c) < 0) bad.push(l.id + ':' + c + '없음');
        });
        (l.qs || []).forEach(function (q) {
          if (!q.q || !q.why) bad.push(l.id + ':문제문장');
          if (q.type === 'choice' || q.type === 'listen') {
            if (!q.options || q.options.length !== 4) bad.push(l.id + ':보기4개');
            if (typeof q.a !== 'number' || q.a < 0 || q.a > 3) bad.push(l.id + ':정답번호');
            if (q.options && q.options.some(function (o) { return !o || String(o).indexOf('undefined') >= 0; })) bad.push(l.id + ':빈보기');
            if (q.type === 'listen' && !q.audio) bad.push(l.id + ':듣기문장');
          }
          if (q.type === 'build') {
            if (!q.answer || !q.answer.length) bad.push(l.id + ':정답단어');
            if (!q.audio) bad.push(l.id + ':발음문장');
            if (!q.ko) bad.push(l.id + ':뜻');
          }
          if (q.type === 'match') {
            if (!q.pairs || q.pairs.length !== 4) bad.push(l.id + ':짝4개');
          }
          if (q.type === 'speak' && !q.audio) bad.push(l.id + ':말하기문장');
        });
      });
      ok(bad.length === 0, name + ': 모든 레슨이 7문제·4보기·듣기·말하기를 갖춤' + (bad.length ? ' → ' + bad.slice(0, 6).join(', ') : ''));

      /* 일본어/영어 문장에 한글이 섞이지 않았는지 */
      var mixed = [];
      t.units.forEach(function (u) {
        u.lessons.forEach(function (l) {
          l.qs.forEach(function (q) {
            if (q.type === 'build') {
              if (lg === 'ja' && /[\uAC00-\uD7A3]/.test(q.answer.join(''))) mixed.push(l.id + ':단어');
              if (lg === 'en' && /[\uAC00-\uD7A3]/.test(q.answer.join(' '))) mixed.push(l.id + ':단어');
              if (!q.ko) mixed.push(l.id + ':뜻');
            } else {
              var quoted = String(q.q || '').match(/[\u201C\u300C]([^\u201D\u300D]+)[\u201D\u300D]/);
              if (!quoted) return;
              var foreign = quoted[1];
              if (lg === 'ja' && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(foreign)) mixed.push(l.id + ':일본어아님');
              if (lg === 'en' && !/[A-Za-z]/.test(foreign)) mixed.push(l.id + ':영어아님');
            }
          });
        });
      });
      ok(mixed.length === 0, name + ': 문장에 다른 나라 글자 섞임 없음' + (mixed.length ? ' → ' + mixed.slice(0, 5).join(', ') : ''));
    });
  }

  /* ================= 상점 ================= */
  function checkShop() {
    var items = G.Shop.list();
    ok(items.length === 50, '상점 아이템 50종 (' + items.length + ')');
    var ids = {};
    var dup = 0;
    items.forEach(function (it) { if (ids[it.id]) dup++; ids[it.id] = 1; });
    ok(dup === 0, '아이템 ID 중복 없음');

    var SLOT_NEED = { hat: 12, face: 10, outfit: 12, prop: 10, bg: 6 };
    var bySlot = {};
    items.forEach(function (it) { bySlot[it.slot] = (bySlot[it.slot] || 0) + 1; });
    ok(Object.keys(bySlot).length === 5, '아이템 자리 5종 (' + Object.keys(bySlot).join(',') + ')');
    Object.keys(SLOT_NEED).forEach(function (s) {
      ok(bySlot[s] === SLOT_NEED[s], '자리 ' + s + ' 아이템 ' + SLOT_NEED[s] + '개 (' + (bySlot[s] || 0) + ')');
    });
    ok(items.every(function (it) { return it.name && it.price > 0; }), '아이템마다 이름·가격');

    var badArt = [];
    items.forEach(function (it) {
      var a = String(it.art || '');
      if (a.indexOf('<') < 0) badArt.push(it.id + ':비어있음');
      if (/NaN|undefined/.test(a)) badArt.push(it.id + ':잘못된값');
    });
    ok(badArt.length === 0, '50종 모두 SVG 조각이 있음' + (badArt.length ? ' → ' + badArt.slice(0, 5).join(', ') : ''));

    /* 6캐릭터 모두에게 그려지는지 + 캐릭터별로 같은 아이템이 빠짐없이 붙는지 */
    var misses = [];
    G.Chars.ids.forEach(function (cid) {
      items.forEach(function (it) {
        var one = {};
        one[it.slot] = it.id;
        var svg = G.Chars.svg(cid, 'happy', one);
        if (svg.indexOf('data-item="' + it.id + '"') < 0) misses.push(cid + '/' + it.id);
        if (/NaN|undefined/.test(svg)) misses.push(cid + '/' + it.id + ':값');
      });
    });
    ok(misses.length === 0, '6캐릭터 × 50아이템 모두 그려짐 (실패 ' + misses.length + (misses.length ? ' → ' + misses.slice(0, 4).join(', ') : '') + ')');

    /* 한 자리에 하나씩만 */
    var both = {};
    both.hat = 'hat-crown';
    both.face = 'face-roundglasses';
    both.outfit = 'outfit-scarf';
    both.prop = 'prop-candy';
    both.bg = 'bg-stars';
    var full = G.Chars.svg('mochi', 'happy', both);
    ok(count(full, /data-item="/g) === 5, '다섯 자리를 한꺼번에 착용 가능');
    ok(both.hat !== 'hat-crown' || full.indexOf('data-item="hat-crown"') >= 0, '모자 레이어 포함');
    var order = ['bg-stars', 'outfit-scarf', 'prop-candy', 'face-roundglasses', 'hat-crown'].map(function (id) {
      return full.indexOf('data-item="' + id + '"');
    });
    var sorted = order.slice().sort(function (a, b) { return a - b; });
    ok(order.join(',') === sorted.join(','), '레이어 순서(배경→옷→소품→얼굴→모자)');
  }

  /* 모든 레슨을 실제 클릭 흐름으로 끝까지 풀어 보기 (조용히) */
  function playAllLessons(lang) {
    var qCount = 0, bad = [];
    var t = DATA[lang];
    t.units.forEach(function (u) {
      u.lessons.forEach(function (lesson) {
        act('lesson', { 'data-lang': lang, 'data-unit': u.id, 'data-lesson': lesson.id });
        if (lessonHtml().indexOf('lesson-shell') < 0) { bad.push(lesson.id + ':안 열림'); return; }
        lesson.qs.forEach(function (qq, n) {
          var html = lessonHtml();
          if (qq.type === 'choice' || qq.type === 'listen') {
            if (count(html, /data-q="opt"/g) !== 4) bad.push(lesson.id + ':' + (n + 1) + '보기수');
            q('opt', { 'data-i': String(qq.a) });
          } else if (qq.type === 'build') {
            var bank = bankIndexes(html);
            if (!bank.length) bad.push(lesson.id + ':' + (n + 1) + '단어카드');
            qq.answer.forEach(function (w) {
              var pick = null;
              for (var k = 0; k < bank.length; k++) if (!bank[k].used && bank[k].t === w) { pick = bank[k]; break; }
              if (pick) { pick.used = true; q('bank', { 'data-i': String(pick.i) }); }
            });
            q('check');
          } else if (qq.type === 'match') {
            var lefts = colIndexes(html, 'ml');
            var rights = colIndexes(html, 'mr');
            if (lefts.length !== 4 || rights.length !== 4) bad.push(lesson.id + ':' + (n + 1) + '짝수');
            qq.pairs.forEach(function (pair, pi) {
              q('ml', { 'data-i': String(lefts[pi].i) });
              var right = rights.filter(function (r) { return r.t === pair[1]; })[0];
              if (right) q('mr', { 'data-i': String(right.i) });
            });
          } else if (qq.type === 'speak') {
            if (html.indexOf('data-q="pass-speak"') < 0) bad.push(lesson.id + ':' + (n + 1) + '말하기버튼');
            q('pass-speak');
          }
          qCount++;
          if (n < lesson.qs.length - 1 && lessonHtml().indexOf('data-q="cont"') < 0) bad.push(lesson.id + ':' + (n + 1) + '피드백');
          q('cont');
        });
        if (lessonHtml().indexOf('레슨 완료') < 0) bad.push(lesson.id + ':결과화면');
        q('home');
      });
    });
    ok(bad.length === 0, (t.name || lang) + ': 모든 레슨·문제 실제 풀이 (' + qCount + '문제)' +
      (bad.length ? ' → ' + bad.slice(0, 5).join(', ') : ''));
  }

  /* ================= MODE ================= */
  if (MODE === 'legacy') {
    var home = view();
    var bar = G.__html('topbarSlot');
    ok(onboard() === '', '온보딩을 건너뜀');
    ok(text(bar).indexOf('냥냥') >= 0, '예전 별명(냥냥)을 이어받음');
    ok(text(home).indexOf('안녕, 진아!') >= 0, '예전 1번 이름(진아)을 이어받음');
    ok(/⭐ <b>120<\/b>/.test(bar), '예전 XP(120)를 이어받음');
    ok(/🔥 <b>3<\/b>/.test(bar), '연속 학습일(3)를 이어받음');
    ok(/🪙 <b>120<\/b>/.test(bar), '처음 쓰는 사용자에게 코인 120개 선물');
    ok(text(home).indexOf('1/24 레슨 완료') >= 0, '예전 영어 진도 1/24를 이어받음');
    ok(text(home).indexOf('오늘 미션 완료') >= 0, '레슨을 마친 날은 오늘 미션 완료로 처리');
    noCouple('홈', home);

    act('nav', { 'data-view': 'me' });
    var me = view();
    ok(text(me).indexOf('내 기록') >= 0, '내 정보 탭 표시');
    ok(text(me).indexOf('영어 1/24 · 일본어 0/24') >= 0, '내 정보에 언어별 진도 표시');
    noCouple('내 정보', me);

    act('toggle-sound');
    act('toggle-sound');
    var st = state();
    ok(st && st.v === 3, '저장값이 최신 형식(v3)으로 정리됨');
    ok(st && st.name === '진아', '저장값 name');
    ok(st && st.char === 'nyang', '저장값 char(nyang)');
    ok(st && st.charName === '냥냥', '저장값 charName');
    ok(st && st.xp === 120, '저장값 xp');
    ok(st && st.coins === 120, '저장값 coins(처음 선물 120)');
    ok(st && st.daily && st.daily.usedSec === 0, '저장값 daily.usedSec(0)');
    ok(st && st.age && st.age.en === 7 && st.age.ja === 7, '저장값 age(기본 7세)');
    ok(st && st.prog && st.prog.en && st.prog.en['en-u1-l1'], '저장값 prog.en[en-u1-l1] (예전 레슨 ID 그대로)');
    ok(st && st.prog && st.prog.ja && typeof st.prog.ja === 'object' && !Array.isArray(st.prog.ja), '저장값 prog.ja가 배열이 아님');
    ok(st && st.daily && st.daily.lessons === 1, '저장값 daily.lessons');
    ok(st && st.game && st.game.omok && st.game.omok.wins === 2, '저장값 game.omok.wins(2)');
    ok(st && !('names' in st) && !('chars' in st) && !('active' in st), '예전 2인 필드가 남지 않음');
  } else if (MODE === 'limit') {
    var v = view();
    ok(text(v).indexOf('오늘의 학습 시간 완료') >= 0, '오늘 40분을 다 쓰면 완료 화면');
    ok(!G.__el('limit').classList.contains('hidden'), '한도 안내가 화면에 열림');
    ok(text(limitHtml()).indexOf('40분 동안 열심히 공부했어요') >= 0, '한도 안내 문구');
    ok(text(G.__html('topbarSlot')).indexOf('00:00') >= 0, '남은 시간 00:00 표시');
    ok(text(limitHtml()).indexOf('내일 00:00') >= 0, '다시 열리는 때 안내');
    ok(!/계속 학습|한 번만 더|연장|무시하고/.test(text(limitHtml())), '한도를 넘길 버튼 없음');

    /* 레슨·게임 시작 차단 */
    act('lesson', { 'data-lang': 'en', 'data-unit': 'en-u1', 'data-lesson': 'en-u1-l1' });
    ok(lessonHtml().indexOf('lesson-shell') < 0, '한도 뒤에는 레슨이 열리지 않음');
    act('play', { 'data-game': 'omok' });
    ok(G.__el('gameRoot').innerHTML === '', '한도 뒤에는 게임이 열리지 않음');
    act('nav', { 'data-view': 'learn' });
    ok(text(view()).indexOf('오늘 학습 시간을 다 채웠어요') >= 0, '학습 탭에 안내 표시');
    ok(count(view(), /lesson-item[^"]*locked/g) === 4, '학습 탭 레슨이 잠김 표시');

    /* 시간은 40분을 넘지 않음 */
    var before = state().daily.usedSec;
    G.__tick(5);
    ok(state().daily.usedSec === before, '한도 뒤에는 시간이 더 쌓이지 않음 (' + state().daily.usedSec + ')');
    ok(!G.__el('limit').classList.contains('hidden'), '안내는 한 번만 뜨고 닫을 수 있음');
    limitAct('close');
    ok(G.__el('limit').classList.contains('hidden'), '안내 닫기');
    act('lesson', { 'data-lang': 'en', 'data-unit': 'en-u1', 'data-lesson': 'en-u1-l1' });
    ok(lessonHtml().indexOf('lesson-shell') < 0, '안내를 닫아도 레슨은 계속 잠김');
  } else if (MODE === 'reset') {
    act('toggle-sound');
    act('toggle-sound');
    var st2 = state();
    ok(st2 && st2.daily && st2.daily.usedSec === 0, '날짜가 바뀌면 사용 시간이 0으로 초기화 (' + (st2 && st2.daily ? st2.daily.usedSec : '?') + ')');
    ok(limitHtml() === '', '한도 안내가 없음');
    ok(text(view()).indexOf('오늘의 학습 시간 완료') < 0, '홈이 잠기지 않음');
    ok(text(G.__html('topbarSlot')).indexOf('40:00') >= 0, '남은 시간 40:00 표시');
    act('lesson', { 'data-lang': 'en', 'data-unit': 'en-u1', 'data-lesson': 'en-u1-l1' });
    ok(lessonHtml().indexOf('data-q="opt"') >= 0, '새 날에는 레슨이 다시 열림');
    q('close');
  } else {
    /* ---------- 학습 단계 · 레슨 내용 ---------- */
    checkContent();
    checkShop();

    /* ---------- 온보딩 ---------- */
    var ob = onboard();
    ok(ob.length > 0, '처음 실행 시 온보딩 표시');
    ok(text(ob).indexOf('내 이름과 캐릭터') >= 0, '온보딩: 내 이름/캐릭터');
    ok(text(ob).indexOf('무료') >= 0, '온보딩: 무료 언어 학습 문구');
    noCouple('온보딩', ob);

    G.__el('obName1').value = '진아';
    act('ob-pick', { 'data-char': 'dori' });
    ok(text(onboard()).indexOf('도리와 함께') >= 0, '캐릭터를 고르면 제목이 바뀜');
    G.__el('obNick1').value = '냥냥';
    act('ob-pick', { 'data-char': 'nyang' });
    ok(text(onboard()).indexOf('냥냥과 함께') >= 0, '받침 있는 별명은 "과 함께"');
    act('ob-pick', { 'data-char': 'dori' });
    G.__el('obNick1').value = '도리';
    act('ob-start');
    ok(G.__el('onboard').classList.contains('hidden'), '시작하면 온보딩이 닫힘');

    /* ---------- 홈 ---------- */
    var home = view();
    ok(text(home).indexOf('안녕, 진아!') >= 0, '홈: 내 이름 인사');
    ok(text(G.__html('topbarSlot')).indexOf('도리') >= 0, '홈: 상단에 내 캐릭터 별명');
    ok(text(home).indexOf('오늘의 미션') >= 0 && text(home).indexOf('오늘 레슨 1개를 완료하면') >= 0, '홈: 1인 미션 문구');
    ok(text(home).indexOf('0/24 레슨 완료') >= 0, '홈: 진도 0/24');
    ok(text(home).indexOf('LOCK') >= 0, '홈: 스페셜 잠김');
    ok(text(home).indexOf('오늘 학습 시간') >= 0 && text(home).indexOf('40:00') >= 0, '홈: 오늘 학습 시간 카드(40:00)');
    ok(count(G.__html('topbarSlot'), /⏱️/g) === 1, '상단바: 남은 시간 배지');
    ok(text(home).indexOf('연령 단계') >= 0 && count(home, /class="stage-chip/g) === 6, '홈: 연령 단계 선택 6개');
    noCouple('홈', home);

    var st0 = state();
    ok(st0 && st0.onboarded === true && st0.name === '진아' && st0.char === 'dori', '저장: 이름/캐릭터');
    ok(st0 && st0.xp === 0 && st0.daily && st0.daily.lessons === 0, '저장: 초기 XP/미션');
    ok(st0 && st0.coins === 120, '저장: 처음 코인 120개');
    ok(st0 && st0.equip && st0.equip.hat === null && st0.equip.bg === null, '저장: 착용 슬롯 5개 비어 있음');

    /* ---------- 학습 탭 (연령 단계) ---------- */
    act('nav', { 'data-view': 'learn' });
    var learn = view();
    ok(text(learn).indexOf('영어 학습') >= 0 && text(learn).indexOf('진아 · 0/24') >= 0, '학습 탭: 내 이름/진도');
    ok(count(learn, /class="stage-chip/g) === 6, '학습 탭: 연령 단계 6개');
    ok(text(learn).indexOf('🇺🇸 미국 7세') >= 0, '학습 탭: 단계 배지(🇺🇸 미국 7세)');
    ok(count(learn, /lesson-item/g) === 4, '학습 탭: 7세 단계 레슨 4개');
    ok(text(learn).indexOf('알파벳') >= 0 || text(learn).indexOf('기초 인사') >= 0, '학습 탭: 7세 단원 표시');

    act('stage', { 'data-lang': 'en', 'data-age': '10' });
    ok(state().age.en === 10, '단계 바꾸기 저장(영어 10세)');
    ok(text(view()).indexOf('🇺🇸 미국 10세') >= 0, '단계 배지가 10세로 바뀜');
    ok(count(view(), /lesson-item/g) === 4, '10세 단계 레슨 4개');
    ok(text(view()).indexOf('카페') >= 0 || text(view()).indexOf('비교') >= 0, '10세 단계에 여행·비교 레슨');
    act('stage', { 'data-lang': 'en', 'data-age': '12' });
    ok(text(view()).indexOf('짧은 이야기') >= 0 || text(view()).indexOf('이야기') >= 0, '12세 단계에 이야기·뉴스 레슨');
    act('stage', { 'data-lang': 'en', 'data-age': '7' });

    act('lang', { 'data-lang': 'ja' });
    ok(count(view(), /lesson-item/g) === 4, '학습 탭: 일본어 7세 레슨 4개');
    ok(text(view()).indexOf('🇯🇵 일본 7세') >= 0, '학습 탭: 일본어 단계 배지');
    act('stage', { 'data-lang': 'ja', 'data-age': '11' });
    ok(state().age.ja === 11, '단계 바꾸기 저장(일본어 11세)');
    act('stage', { 'data-lang': 'ja', 'data-age': '7' });
    act('lang', { 'data-lang': 'en' });
    noCouple('학습', view());

    /* ---------- 상점 ---------- */
    act('nav', { 'data-view': 'shop' });
    var shop = view();
    ok(text(shop).indexOf('꾸미기 상점') >= 0, '상점 탭 표시');
    ok(count(shop, /class="shop-item/g) === 50, '상점: 아이템 50개 카드');
    ok(count(shop, /class="shop-cat[ "]/g) === 6, '상점: 카테고리 6개(전체 포함)');
    ok(count(shop, /<svg/g) >= 51, '상점: 카드마다 캐릭터 미리보기');
    ok(text(shop).indexOf('120') >= 0, '상점: 내 코인 120 표시');

    act('shop-cat', { 'data-cat': 'prop' });
    ok(count(view(), /class="shop-item/g) === 10, '상점: 소품 10개');
    act('shop-cat', { 'data-cat': 'bg' });
    ok(count(view(), /class="shop-item/g) === 6, '상점: 배경 6개');
    act('shop-cat', { 'data-cat': 'all' });
    ok(count(view(), /class="shop-item/g) === 50, '상점: 전체 50개');

    /* 사기: 한 번 누르면 확인, 한 번 더 누르면 구매 */
    act('shop-buy', { 'data-id': 'hat-strawberry' });
    ok(state() && state().coins === 120 && !(state().owned || {})['hat-strawberry'], '구매 전에는 코인이 그대로');
    ok(text(view()).indexOf('한 번 더') >= 0, '구매 확인 단계 표시');
    act('shop-buy', { 'data-id': 'hat-strawberry' });
    var shopSt = state();
    ok(shopSt && shopSt.coins === 80, '딸기 베레모 구매 후 코인 80 (120-40)');
    ok(shopSt && shopSt.owned && shopSt.owned['hat-strawberry'], '구매한 아이템이 저장됨');
    ok(shopSt && shopSt.equip && shopSt.equip.hat === 'hat-strawberry', '구매하면 바로 착용');
    ok(shopSt && shopSt.xp === 0, '구매해도 XP는 줄지 않음');
    ok(previewOf(view()).indexOf('data-item="hat-strawberry"') >= 0, '상점 미리보기에 아이템이 그려짐');

    act('nav', { 'data-view': 'home' });
    ok(view().indexOf('data-item="hat-strawberry"') >= 0, '홈 캐릭터에도 아이템이 그려짐');

    act('nav', { 'data-view': 'shop' });
    act('shop-buy', { 'data-id': 'hat-crown' });
    act('shop-buy', { 'data-id': 'hat-crown' });
    ok(state().coins === 80 && !(state().owned || {})['hat-crown'], '코인이 모자라면 살 수 없음');
    ok(text(G.__el('toast').textContent).indexOf('코인이 모자라요') >= 0, '코인 부족 안내');

    act('shop-unequip', { 'data-id': 'hat-strawberry' });
    ok(state().equip.hat === null, '아이템 벗기');
    ok(previewOf(view()).indexOf('data-item="hat-strawberry"') < 0, '벗기면 미리보기 캐릭터에서 사라짐');
    act('shop-equip', { 'data-id': 'hat-strawberry' });
    ok(state().equip.hat === 'hat-strawberry', '다시 착용');

    /* ---------- 40분 타이머 ---------- */
    var beforeSec = state().daily.usedSec;
    G.__tick(5);
    ok(state().daily.usedSec === beforeSec + 5, '1초마다 학습 시간이 쌓임 (' + state().daily.usedSec + ')');
    var saved = state().daily.usedSec;
    G.document.visibilityState = 'hidden';
    G.__tick(5);
    ok(state().daily.usedSec === saved, '화면이 가려져 있으면 시간이 쌓이지 않음');
    G.document.visibilityState = 'visible';
    G.__tick(5);
    ok(state().daily.usedSec === saved + 5, '다시 보이면 이어서 쌓임');

    /* ---------- 레슨 1개 → 즉시 해금 ---------- */
    act('nav', { 'data-view': 'learn' });
    playLesson('en', 'en-u1', 'en-u1-l1');
    ok(text(lessonHtml()).indexOf('스페셜 스테이지 해금') >= 0, '첫 레슨에서 바로 스페셜 해금 안내');
    ok(text(lessonHtml()).indexOf('코인') >= 0, '결과 화면에 코인 보상 표시');
    var st1 = state();
    ok(st1 && st1.daily.lessons === 1 && st1.daily.mission === true, '레슨 1개로 오늘 미션 완료');
    ok(st1 && st1.streak && st1.streak.n === 1, '연속 학습일 1');
    ok(st1 && st1.prog.en['en-u1-l1'] && st1.prog.en['en-u1-l1'].correct === 7, '레슨 기록 저장 (7/7)');
    ok(st1 && st1.xp === (10 + 7 * 8), 'XP 지급 (' + (10 + 7 * 8) + ')');
    ok(st1 && st1.coins > 80, '레슨을 마치면 코인도 쌓임 (' + (st1 ? st1.coins : '?') + ')');

    q('go-special');
    var sp = view();
    ok(text(sp).indexOf('오늘의 미션 완료!') >= 0, '스페셜: 해금 배너');
    ok(text(sp).indexOf('오목') >= 0 && text(sp).indexOf('체스') >= 0, '스페셜: 오목/체스 카드');
    ok(text(sp).indexOf('AI 대전') >= 0 && text(sp).indexOf('번갈아 두기') >= 0, '스페셜: AI 대전 + 번갈아 두기 안내');
    ok(text(sp).indexOf('내 전적 0승') >= 0, '스페셜: 내 전적 표시');
    noCouple('스페셜', sp);

    /* ---------- 내 정보 ---------- */
    act('nav', { 'data-view': 'me' });
    var me = view();
    ok(text(me).indexOf('내 이름') >= 0 && text(me).indexOf('내 캐릭터') >= 0, '내 정보: 이름/캐릭터 설정');
    ok((me.match(/data-action="pick-char"/g) || []).length === 6, '내 정보: 캐릭터 6종');
    ok(text(me).indexOf('학습 단계') >= 0 && (me.match(/data-action="stage"/g) || []).length === 12, '내 정보: 두 언어 단계 선택');
    ok(text(me).indexOf('모은 XP') >= 0 && text(me).indexOf('내 코인') >= 0 && text(me).indexOf('완료 레슨') >= 0, '내 정보: 통계');
    ok(text(me).indexOf('학습 기록 초기화') >= 0, '내 정보: 기록 초기화');
    noCouple('내 정보', me);

    act('pick-char', { 'data-char': 'ppiyo' });
    var st3 = state();
    ok(st3 && st3.char === 'ppiyo' && st3.charName === '삐요', '캐릭터 변경 저장');

    G.__el('nm0').value = '지나';
    act('save-names');
    ok(text(view()).indexOf('지나') >= 0, '이름 변경 반영');
    ok(state().name === '지나', '이름 변경 저장');

    /* ---------- 두 번째 레슨 / 미션 유지 ---------- */
    act('nav', { 'data-view': 'learn' });
    playLesson('en', 'en-u1', 'en-u1-l2');
    var st4 = state();
    ok(st4 && st4.daily.lessons === 2 && st4.daily.mission === true, '레슨 2개째도 미션 유지');
    ok(text(lessonHtml()).indexOf('스페셜 스테이지 해금') < 0, '이미 열린 뒤에는 해금 배너 없음');

    /* ---------- 초기화 ---------- */
    act('nav', { 'data-view': 'me' });
    act('reset-arm');
    ok(text(view()).indexOf('정말 초기화할까요') >= 0, '초기화 2단계 확인');
    var usedBefore = state().daily.usedSec;
    act('reset-arm');
    var st5 = state();
    ok(st5 && st5.xp === 0 && st5.daily.lessons === 0 && st5.prog.en && Object.keys(st5.prog.en).length === 0, '초기화 후 기록 없음');
    ok(st5 && st5.name === '지나' && st5.char === 'ppiyo', '초기화해도 이름/캐릭터는 유지');
    ok(st5 && st5.owned['hat-strawberry'] && st5.equip.hat === 'hat-strawberry', '초기화해도 산 아이템은 유지');
    ok(st5 && st5.daily.usedSec === usedBefore, '초기화해도 오늘 쓴 시간은 유지 (' + (st5 ? st5.daily.usedSec : '?') + ')');

    ok(text(view()).indexOf('지나의') < 0, '조사 처리 확인(참고)');

    /* ---------- 48레슨 전부 실제로 풀어 보기 ---------- */
    act('nav', { 'data-view': 'learn' });
    playAllLessons('en');
    playAllLessons('ja');
  }

  ok(G.__errs.length === 0, '콘솔 오류 없음' + (G.__errs.length ? ' → ' + G.__errs.join(' | ') : ''));

  OUT.push('');
  OUT.push('RESULT ' + (fails === 0 ? 'OK' : 'FAIL') + ' (' + (OUT.length - 2) + ' checks, ' + fails + ' failed)');
  G.__report = OUT.join('\n');
})();
