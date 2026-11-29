/* tools/verify.js — 1인용 전환 점검 (quickjs + tools/dom-shim.js)
   MODE=fresh : 처음 설치 → 온보딩 → 홈 → 레슨 → 해금 → 내 정보
   MODE=legacy: 예전 2인(커플) 저장값을 이어받는지 확인
*/
(function () {
  'use strict';

  var G = globalThis;
  var MODE = G.__MODE__ || 'fresh';
  var DATA = G.LESSON_DATA;
  var KEY = 'mochicoco_v1';
  var OUT = [];
  var fails = 0;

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
  function view() { return G.__html('view'); }
  function onboard() { return G.__html('onboard'); }
  function lessonHtml() { return G.__html('lesson'); }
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

  /* ================= MODE ================= */
  if (MODE === 'legacy') {
    var home = view();
    var bar = G.__html('topbarSlot');
    ok(onboard() === '', '온보딩을 건너뜀');
    ok(text(bar).indexOf('냥냥') >= 0, '예전 별명(냥냥)을 이어받음');
    ok(text(home).indexOf('안녕, 진아!') >= 0, '예전 1번 이름(진아)을 이어받음');
    ok(/⭐ <b>120<\/b>/.test(bar), '예전 XP(120)를 이어받음');
    ok(/🔥 <b>3<\/b>/.test(bar), '연속 학습일(3)을 이어받음');
    ok(text(home).indexOf('1/8 레슨 완료') >= 0, '예전 영어 진도 1/8을 이어받음');
    ok(text(home).indexOf('오늘 미션 완료') >= 0, '레슨을 마친 날은 오늘 미션 완료로 처리');
    noCouple('홈', home);

    act('nav', { 'data-view': 'me' });
    var me = view();
    ok(text(me).indexOf('내 기록') >= 0, '내 정보 탭 표시');
    ok(text(me).indexOf('영어 1/8 · 일본어 0/8') >= 0, '내 정보에 언어별 진도 표시');
    noCouple('내 정보', me);

    act('toggle-sound');
    act('toggle-sound');
    var st = state();
    ok(st && st.v === 2, '저장값이 1인용 형식(v2)으로 정리됨');
    ok(st && st.name === '진아', '저장값 name');
    ok(st && st.char === 'nyang', '저장값 char(nyang)');
    ok(st && st.charName === '냥냥', '저장값 charName');
    ok(st && st.xp === 120, '저장값 xp');
    ok(st && st.prog && st.prog.en && st.prog.en['en-u1-l1'], '저장값 prog.en[en-u1-l1]');
    ok(st && st.prog && st.prog.ja && typeof st.prog.ja === 'object' && !Array.isArray(st.prog.ja), '저장값 prog.ja가 배열이 아님');
    ok(st && st.daily && st.daily.lessons === 1, '저장값 daily.lessons');
    ok(st && st.game && st.game.omok && st.game.omok.wins === 2, '저장값 game.omok.wins(2)');
    ok(st && !('names' in st) && !('chars' in st) && !('active' in st), '예전 2인 필드가 남지 않음');
  } else {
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
    ok(text(home).indexOf('0/8 레슨 완료') >= 0, '홈: 진도 0/8');
    ok(text(home).indexOf('LOCK') >= 0, '홈: 스페셜 잠김');
    noCouple('홈', home);

    var st0 = state();
    ok(st0 && st0.onboarded === true && st0.name === '진아' && st0.char === 'dori', '저장: 이름/캐릭터');
    ok(st0 && st0.xp === 0 && st0.daily && st0.daily.lessons === 0, '저장: 초기 XP/미션');

    /* ---------- 학습 탭 ---------- */
    act('nav', { 'data-view': 'learn' });
    var learn = view();
    ok(text(learn).indexOf('영어 학습') >= 0 && text(learn).indexOf('진아 · 0/8') >= 0, '학습 탭: 내 이름/진도');
    ok((learn.match(/lesson-item/g) || []).length === 8, '학습 탭: 영어 8레슨');
    act('lang', { 'data-lang': 'ja' });
    ok((view().match(/lesson-item/g) || []).length === 8, '학습 탭: 일본어 8레슨');
    act('lang', { 'data-lang': 'en' });
    noCouple('학습', view());

    /* ---------- 레슨 1개 → 즉시 해금 ---------- */
    playLesson('en', 'en-u1', 'en-u1-l1');
    ok(text(lessonHtml()).indexOf('스페셜 스테이지 해금') >= 0, '첫 레슨에서 바로 스페셜 해금 안내');
    var st1 = state();
    ok(st1 && st1.daily.lessons === 1 && st1.daily.mission === true, '레슨 1개로 오늘 미션 완료');
    ok(st1 && st1.streak && st1.streak.n === 1, '연속 학습일 1');
    ok(st1 && st1.prog.en['en-u1-l1'] && st1.prog.en['en-u1-l1'].correct === 7, '레슨 기록 저장 (7/7)');
    ok(st1 && st1.xp === (10 + 7 * 8), 'XP 지급 (' + (10 + 7.0 * 8) + ')');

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
    ok(text(me).indexOf('모은 XP') >= 0 && text(me).indexOf('연속 학습일') >= 0 && text(me).indexOf('완료 레슨') >= 0, '내 정보: 통계 3종');
    ok(text(me).indexOf('학습 기록 초기화') >= 0, '내 정보: 기록 초기화');
    noCouple('내 정보', me);

    act('pick-char', { 'data-char': 'ppiyo' });
    var st2 = state();
    ok(st2 && st2.char === 'ppiyo' && st2.charName === '삐요', '캐릭터 변경 저장');

    G.__el('nm0').value = '지나';
    act('save-names');
    ok(text(view()).indexOf('지나') >= 0, '이름 변경 반영');
    ok(state().name === '지나', '이름 변경 저장');

    /* ---------- 두 번째 레슨 / 미션 유지 ---------- */
    act('nav', { 'data-view': 'learn' });
    playLesson('en', 'en-u1', 'en-u1-l2');
    var st3 = state();
    ok(st3 && st3.daily.lessons === 2 && st3.daily.mission === true, '레슨 2개째도 미션 유지');
    ok(text(lessonHtml()).indexOf('스페셜 스테이지 해금') < 0, '이미 열린 뒤에는 해금 배너 없음');

    /* ---------- 초기화 ---------- */
    act('nav', { 'data-view': 'me' });
    act('reset-arm');
    ok(text(view()).indexOf('정말 초기화할까요') >= 0, '초기화 2단계 확인');
    act('reset-arm');
    var st4 = state();
    ok(st4 && st4.xp === 0 && st4.daily.lessons === 0 && st4.prog.en && Object.keys(st4.prog.en).length === 0, '초기화 후 기록 없음');
    ok(st4 && st4.name === '지나' && st4.char === 'ppiyo', '초기화해도 이름/캐릭터는 유지');

    /* ---------- 한국어 조사 ---------- */
    ok(text(view()).indexOf('지나의') < 0, '조사 처리 확인(참고)');
  }

  ok(G.__errs.length === 0, '콘솔 오류 없음' + (G.__errs.length ? ' → ' + G.__errs.join(' | ') : ''));

  OUT.push('');
  OUT.push('RESULT ' + (fails === 0 ? 'OK' : 'FAIL') + ' (' + (OUT.length - 2) + ' checks, ' + fails + ' failed)');
  G.__report = OUT.join('\n');
})();
