/* tools/verify.js — AI 면접 화상 연습 자체 점검 (quickjs)
   tools/dom-shim.js · data.js · app.js 를 먼저 읽은 뒤 이 파일을 실행하면
   globalThis.__VERIFY_STEPS 에 점검 단계가 쌓이고,
   tools/verify.py 가 한 단계씩 실행하며 Promise 작업(큐)을 비워 줍니다.
   마지막 단계에서 globalThis.__VERIFY_RESULT = { lines, fails } 가 채워집니다. */
(function () {
  'use strict';

  var G = globalThis;
  var AI = G.__AI;
  var DATA = G.AI_INTERVIEW_DATA;
  var lines = [];
  var fails = 0;
  var steps = [];

  function rec(ok, msg) {
    if (ok) lines.push('  ✔ ' + msg);
    else { lines.push('  ✘ ' + msg); fails++; }
  }
  function eq(a, b, msg) {
    var same = String(a) === String(b);
    if (!same) lines.push('      기대: ' + String(b).slice(0, 100) + ' / 실제: ' + String(a).slice(0, 100));
    rec(same, msg);
  }
  function sec(t) { lines.push(''); lines.push('[' + t + ']'); }
  function has(h, s) { return String(h == null ? '' : h).indexOf(s) >= 0; }
  function count(h, s) {
    h = String(h || ''); var n = 0, i = 0;
    while ((i = h.indexOf(s, i)) >= 0) { n++; i += s.length; }
    return n;
  }
  function html() { return AI.html(); }
  function st() { return AI.state(); }
  function el(id) { return G.__el(id); }
  function step(fn) { steps.push(fn); }

  /* 가짜 시계 */
  var clock = { t: 1798435200000 };

  /* 가짜 카메라 스트림 */
  var lastStream = null;
  function mkStream() {
    var track = { stopped: false, stop: function () { this.stopped = true; } };
    return { _track: track, getTracks: function () { return [track]; } };
  }
  function installCamera(stream, rejectErr) {
    G.navigator.mediaDevices = {
      getUserMedia: function (c) {
        G.__gumCalls.push(c);
        return rejectErr ? Promise.reject(rejectErr) : Promise.resolve(stream);
      }
    };
  }

  /* 가짜 MediaRecorder */
  var recs = [];
  function installMediaRecorder(support) {
    function MR(stream, opts) {
      this.stream = stream;
      this.opts = opts || {};
      this.mimeType = (opts && opts.mimeType) || 'video/webm';
      this.state = 'inactive';
      this.ondataavailable = null;
      this.onstop = null;
      this.onerror = null;
      recs.push(this);
      G.__lastRecorder = this;
    }
    MR.isTypeSupported = function (m) { return support(m); };
    MR.prototype.start = function () { this.state = 'recording'; };
    MR.prototype.pause = function () { this.state = 'paused'; };
    MR.prototype.resume = function () { this.state = 'recording'; };
    MR.prototype.stop = function () {
      this.state = 'inactive';
      if (typeof this.ondataavailable === 'function') {
        this.ondataavailable({ data: { size: 12345, type: this.mimeType } });
      }
      if (typeof this.onstop === 'function') this.onstop({});
    };
    G.MediaRecorder = MR;
    G.__recs = recs;
  }

  /* ---------- 1. 데이터 무결성 + 첫 화면 ---------- */
  step(function () {
    Date.now = function () { return clock.t; };
    sec('1. 질문 데이터 무결성');
    rec(DATA.sets.length === 2, '세트 2개 (AI·인성 + 개발원)');
    var ai = DATA.sets[0], jobs = DATA.sets[1];
    eq(ai.id, 'ai', '세트1 id = ai');
    eq(jobs.id, 'jobs', '세트2 id = jobs');
    eq(ai.questions.length, 8, '🤖 AI·인성 기본 8문항');
    eq(jobs.questions.length, 22, '🏢 개발원 직무·사업 핵심 문항 22문항');
    eq(AI.all.length, 30, '전체 문항 30개');
    var ids = {}, bad = [];
    AI.all.forEach(function (q) {
      if (ids[q.id]) bad.push('중복 id ' + q.id);
      ids[q.id] = 1;
      if (!q.question || q.question.length < 8) bad.push(q.id + ' 질문 없음');
      if (!q.title) bad.push(q.id + ' 제목 없음');
      if (!q.paragraphs || !q.paragraphs.length) bad.push(q.id + ' 모범답변 없음');
      if (!q.skeleton || !q.skeleton.length) bad.push(q.id + ' 뼈대 없음');
      if (!q.keywords || !q.keywords.length) bad.push(q.id + ' 키워드 없음');
      if (DATA.timeOptions.indexOf(q.defaultTime) < 0) bad.push(q.id + ' defaultTime');
    });
    rec(bad.length === 0, '30문항 필드 완전 (질문·제목·모범답변·뼈대·키워드·시간)' + (bad.length ? ' — ' + bad.join(', ') : ''));
    var allAI40 = ai.questions.every(function (q) { return q.defaultTime === 40; });
    rec(allAI40, 'AI·인성 8문항 기본 권장 시간 40초');
    rec(has(ai.questions[0].paragraphs.join(' '), '어르신 곁에서 실무를 챙겨 온 지원자입니다'), 'a1 모범답변 원문 유지 (2027-01-01 승인 40초 자기소개)');
    rec(has(ai.questions[0].paragraphs.join(' '), '기관은 유기적인 조직이라고 생각합니다'), 'a1 조직관 표현 유지');
    rec(has(ai.questions[0].paragraphs.join(' '), '보조사업 회계와 서류 정리를 직접 익혀'), 'a1 실무 표현 유지');
    rec(jobs.questions[0].paragraphs.join(' ') === ai.questions[0].paragraphs.join(' '), 'j1 도 a1 과 같은 자기소개 원문 (개발원 탭)');
    rec(has(jobs.questions[4].question, '관심 있게 본'), 'j5 「마실터」 문항 유지');
    rec(jobs.questions[4].paragraphs.join(' ').indexOf('봉천제일시장') >= 0, 'j5 「마실터」 답변 유지');
    rec(has(jobs.questions[12].question, '서류 검토'), 'j13 서류 오류 문항 유지');
    rec(has(jobs.questions[13].question, '유관기관'), 'j14 어르신·기관 응대 문항 유지');
    rec(has(jobs.questions[19].question, '증빙서류'), 'j20 증빙서류 발급일 문항 유지');
    rec(has(jobs.questions[19].paragraphs.join(' '), '최신 발급본'), 'j20 답변 유지');
    rec(DATA.blind.words.join(',') === '학교명,나이,가족관계,출신지역', '블라인드 금지어 4개');
    rec(DATA.remember.length >= 3 && has(DATA.remember[0].v, '2024년 기준'), '기억할 것 — 2024년 수치 기준');
    rec(has(DATA.remember[1].v, '선별'), '기억할 것 — 선별 표현');
    rec(DATA.tips.ai.items.length >= 4 && DATA.tips.filming.items.length >= 4 && DATA.schedule.length >= 4, '팁·일정 데이터');

    sec('2. 첫 화면 (화상 연습 탭)');
    rec((G.__errs || []).length === 0, '부팅 시 __errs 없음');
    eq(st().tab, 'practice', '첫 탭 = practice');
    eq(st().phase, 'setup', '첫 단계 = setup');
    var h = html();
    rec(has(h, '화상 연습') && has(h, '질문 모음') && has(h, '녹화 보관함') && has(h, '면접 팁'), '하단 탭 4개 라벨');
    rec(has(h, '🎯') && has(h, '📋') && has(h, '🎬') && has(h, '💡'), '하단 탭 4개 아이콘');
    rec(has(h, '블라인드 금지어') && has(h, '학교명') && has(h, '출신지역'), '블라인드 금지어 안내');
    rec(has(h, '2024년 수치 기준') && has(h, '선별'), '답변할 때 기억할 것 안내');
    rec(has(h, 'AI·인성') && has(h, '개발원') && has(h, '랜덤 3문항') && has(h, '자유 연습'), '연습 모드 4개');
    rec(has(h, '카메라·마이크 켜기'), '카메라 켜기 버튼');
    var future = new Date().getTime() < new Date(2027, 0, 7).getTime();
    rec(!future || has(h, 'AI면접 D-'), 'AI면접 D-day 배지');
    rec(has(h, '권장 시간') && has(h, '40초') && has(h, '60초') && has(h, '90초'), '권장 시간 40/60/90초 버튼');
    rec(has(h, '핵심 키워드 힌트') && has(h, '모범 답변'), '키워드 힌트·모범 답변 토글');
  });

  /* ---------- 2. 이벤트 위임(탭 전환) + 면접 팁 탭 ---------- */
  step(function () {
    sec('3. 탭 전환 (클릭 위임) · 면접 팁 탭');
    var fake = { getAttribute: function (n) { return n === 'data-act' ? 'tab' : (n === 'data-v' ? 'tips' : null); }, parentNode: null };
    G.__fire('click', { target: fake });
    eq(st().tab, 'tips', 'click 위임으로 tips 탭 전환');
    var h = html();
    rec(has(h, '2027.1.5') && has(h, '온라인 인성검사'), '면접 일정 렌더');
    rec(has(h, '인성검사 팁') && has(h, 'AI면접 팁') && has(h, '촬영 전 체크리스트'), '면접 팁 카드 3개');
    rec(has(h, '잡다') && has(h, '생각 30초'), 'AI면접 팁 내용');
    rec(has(h, '판정') && has(h, '선별'), '표현 주의(판정 → 선별)');
    rec(has(h, '30초') && has(h, '40~60초'), 'AI면접 리듬 안내');
    var back = { getAttribute: function (n) { return n === 'data-act' ? 'tab' : (n === 'data-v' ? 'practice' : null); }, parentNode: null };
    G.__fire('click', { target: back });
    eq(st().tab, 'practice', 'click 위임으로 practice 복귀');
  });

  /* ---------- 3. 카메라 없는 환경 ---------- */
  step(function () {
    sec('4. 카메라 없는 환경(헤드리스·미지원) 방어');
    rec(!G.navigator.mediaDevices, 'mediaDevices 없는 환경');
    AI.act('cameraOn');
    eq(st().camOn, false, 'camOn = false');
    rec(has(st().camErr, '카메라'), '친절한 안내 메시지 생성');
    rec(has(html(), '이 환경에서는 카메라·마이크를 쓸 수 없어요'), '안내 문구 화면 표시');
    rec(has(html(), '질문과 타이머 연습은 그대로'), '타이머 연습 안내 포함');
    AI.act('start');
    eq(st().phase, 'think', '카메라 없이도 생각 시간 시작');
    rec(has(html(), '바로 녹화 시작') && has(html(), '생각 시간'), '생각 시간 화면');
    eq(el('t-think').textContent, '0:30', '생각 시간 0:30 표시');
    clock.t += 30000; AI.tick();
    eq(st().phase, 'rec', '30초 뒤 자동 녹화 시작');
    rec(AI.rec().timerOnly === true && AI.rec().hasRecorder === false, '레코더 없이 타이머 연습 모드');
    rec(has(html(), '카메라 없이 타이머 연습 중'), '타이머 연습 안내');
    clock.t += 5000; AI.tick();
    eq(el('t-elapsed').textContent, '0:05 / 0:40', '경과 시간 표시 0:05 / 0:40');
    eq(el('t-remain').textContent, '0:35', '남은 시간 표시 0:35');
    rec(has(html(), '녹화 중'), '녹화 중 화면');
    AI.act('stopRec');
    eq(st().phase, 'done', '중지 → done');
    rec(AI.rec().lastSaved === null, '카메라 없음 → 영상 저장 없음');
    rec(has(html(), '타이머 연습 완료'), '타이머 연습 완료 안내');
    AI.act('toSetup');
    eq(st().phase, 'setup', 'toSetup → setup');
  });

  /* ---------- 4. 코덱 자동 선택 + 카메라 목업 설치 ---------- */
  step(function () {
    sec('5. MediaRecorder 코덱 자동 선택');
    installMediaRecorder(function () { return true; });
    eq(AI.pickMime(), 'video/webm;codecs=vp9,opus', '전부 지원 → vp9,opus 최우선');
    installMediaRecorder(function (m) { return m === 'video/webm;codecs=vp8,opus' || m === 'video/webm' || m === 'video/mp4'; });
    eq(AI.pickMime(), 'video/webm;codecs=vp8,opus', 'vp9 미지원 → vp8,opus');
    installMediaRecorder(function (m) { return m === 'video/webm' || m === 'video/mp4'; });
    eq(AI.pickMime(), 'video/webm', 'vp8,opus 미지원 → video/webm');
    installMediaRecorder(function (m) { return m === 'video/mp4'; });
    eq(AI.pickMime(), 'video/mp4', 'webm 미지원 → video/mp4');
    installMediaRecorder(function () { return false; });
    eq(AI.pickMime(), '', '아무것도 미지원 → 빈 문자열(기본값 사용)');
    rec(AI.mimeCandidates.length === 4 && AI.mimeCandidates[0] === 'video/webm;codecs=vp9,opus', '후보 순서 4개');

    sec('6. 카메라 켜기 (전면 720×960)');
    installMediaRecorder(function (m) { return m === 'video/webm;codecs=vp8,opus' || m === 'video/webm'; });
    lastStream = mkStream();
    installCamera(lastStream, null);
    G.__gumCalls.length = 0;
    AI.act('cameraOn');
  });

  /* ---------- 5. 카메라 성공 확인 (Promise 처리 후) ---------- */
  step(function () {
    eq(st().camOn, true, 'getUserMedia 성공 → camOn');
    eq(st().camErr, '', '오류 없음');
    eq(G.__gumCalls.length, 1, 'getUserMedia 1회 호출');
    var c = G.__gumCalls[0] || {};
    rec(c.video && c.video.facingMode === 'user', 'facingMode: user');
    rec(c.video && c.video.width && c.video.width.ideal === 720, 'width ideal 720');
    rec(c.video && c.video.height && c.video.height.ideal === 960, 'height ideal 960');
    rec(c.audio === true, 'audio: true');
    rec(el('cam').srcObject === lastStream, '프리뷰 <video id=cam> 에 스트림 연결');
    var h = html();
    rec(has(h, '<video id="cam"') && has(h, 'playsinline') && has(h, 'muted'), '전면 카메라 프리뷰 렌더');
    rec(has(h, 'cam-wrap mirror'), '거울 모드 기본 켜짐(좌우반전)');
    rec(has(h, 'class="guide"') && has(h, 'stroke-dasharray'), '얼굴 가이드 점선 타원·수평선');
    rec(has(h, 'id="micBar"'), '마이크 음량 게이지');
    rec(has(h, '거울 모드 켜짐') && has(h, '얼굴 가이드 켜짐'), '토글 버튼 상태');
  });

  /* ---------- 6. 토글·시간 선택·질문 모음 ---------- */
  step(function () {
    sec('7. 거울·가이드 토글, 권장 시간 선택');
    AI.act('toggleMirror');
    rec(st().mirror === false && !has(html(), 'cam-wrap mirror'), '거울 모드 끄기');
    AI.act('toggleMirror');
    rec(st().mirror === true && has(html(), 'cam-wrap mirror'), '거울 모드 다시 켜기');
    AI.act('toggleGuide');
    rec(st().guide === false && !has(html(), 'class="guide"'), '얼굴 가이드 끄기');
    AI.act('toggleGuide');
    rec(st().guide === true && has(html(), 'class="guide"'), '얼굴 가이드 다시 켜기');
    AI.act('pickTime', 'a1|60');
    eq(AI.timeForQ(AI.qById('a1')).valueOf(), 60, 'a1 권장 시간 60초 선택');
    eq(AI.store.timeByQ.a1, 60, '선택값 저장');
    AI.act('pickTime', 'a1|45');
    eq(AI.timeForQ(AI.qById('a1')), 60, '허용되지 않은 45초 무시');
    AI.act('pickTime', 'a1|90');
    eq(AI.timeForQ(AI.qById('a1')), 90, '90초 선택');
    AI.act('pickTime', 'a1|40');
    eq(AI.timeForQ(AI.qById('a1')), 40, '40초 복귀');

    sec('8. 질문 모음 탭');
    AI.act('tab', 'questions');
    eq(st().camOn, false, '탭 이동 시 카메라 자동 끔');
    rec(lastStream._track.stopped === true, '카메라 트랙 stop() 호출');
    var h = html();
    rec(has(h, 'AI·인성') && has(h, '8문항') && has(h, '개발원') && has(h, '22문항'), '세트 칩 2개(8·22)');
    rec(has(h, '40초 자기소개 &amp; 지원동기') && has(h, '한국노인인력개발원 사무보조원 지원동기'), 'a1 질문 카드');
    eq(count(h, 'class="qcard'), 8, 'AI·인성 질문 카드 8개');
    AI.act('openCard', 'a1');
    h = html();
    rec(has(h, '40초') && has(h, '60초') && has(h, '90초'), '카드 안 권장 시간 40/60/90초');
    rec(has(h, '핵심 키워드 힌트 보기') && has(h, '모범 답변 보기'), '힌트·모범답변 토글(접힘)');
    rec(!has(h, '유기적인 조직'), '접힌 상태에선 키워드 숨김');
    AI.act('hintQ', 'a1');
    h = html();
    rec(has(h, 'class="kw"') && has(h, '유기적인 조직') && has(h, '보조사업 회계'), '핵심 키워드 힌트 표시');
    rec(has(h, '핵심 키워드 힌트 숨기기'), '힌트 토글 문구 변경');
    AI.act('ansQ', 'a1');
    h = html();
    rec(has(h, '노인복지 현장과 보조사업을 담당하며 어르신 곁에서 실무를 챙겨 온 지원자입니다.'), '모범 답변 표시');
    rec(has(h, 'class="skel"'), '답변 뼈대 표시');
    rec(has(h, '이 질문으로 화상 연습'), '이 질문으로 연습 버튼');
    AI.act('ansQ', 'a1');
    rec(!has(html(), '꼼꼼한 행정이 현장을 든든하게 받친다는 걸 배웠습니다.'), '모범 답변 다시 숨김');
    AI.act('pickSet', 'jobs');
    h = html();
    eq(st().pickSet, 'jobs', '개발원 세트 전환');
    rec(has(h, '자기소개·지원동기 (40초)'), 'j1 40초 자기소개 카드');
    eq(count(h, 'class="qcard'), 22, '개발원 22문항 렌더');
    AI.act('openCard', 'j20');
    h = html();
    rec(has(h, '증빙서류 발급일') && has(h, '증빙서류를 11월 30일 이후'), 'j20 증빙서류 질문 카드');
    AI.act('ansQ', 'j20');
    rec(has(html(), '기한 내 빠짐없이 제출하려다') && has(html(), '최신 발급본'), 'j20 증빙서류 답변');
    AI.act('ansQ', 'j20');
    AI.act('pickSet', 'ai');
  });

  /* ---------- 7. 질문에서 화상 연습 (카메라 다시 켜기) ---------- */
  step(function () {
    sec('9. 질문에서 화상 연습 시작');
    AI.act('practiceThis', 'a2');
    eq(st().tab, 'practice', 'practice 탭 이동');
    eq(st().qid, 'a2', 'qid = a2');
    eq(st().phase, 'setup', 'setup 단계');
    rec(has(html(), '서류·수치 오류 해결 경험'), 'a2 질문 미리보기');
    AI.act('cameraOn');
  });

  /* ---------- 8. 생각 30초 → 녹화 → 일시정지 → 재개 → 중지 ---------- */
  step(function () {
    eq(st().camOn, true, '연습 전 카메라 켜짐');
    AI.act('start');
    eq(st().phase, 'think', 'start → 생각 시간');
    eq(AI.rec().limit, 40, 'a2 기본 40초');
    rec(has(html(), '생각 시간') && has(html(), '바로 녹화 시작'), '생각 시간 화면');
    rec(!has(html(), '전표를 날짜별로 다시 맞춰'), '생각 중엔 모범 답변 숨김');
    AI.act('hintPractice');
    rec(has(html(), 'class="kw"') && has(html(), '집행대장'), '생각 중 키워드 힌트 토글');
    AI.act('hintPractice');
    rec(!has(html(), 'class="kw"'), '힌트 다시 숨김');
    clock.t += 10000; AI.tick();
    eq(el('t-think').textContent, '0:20', '생각 시간 10초 경과 → 0:20');
    AI.act('skipThink');
    eq(st().phase, 'rec', '바로 녹화 시작 → rec');
    rec(AI.rec().hasRecorder === true && AI.rec().timerOnly === false, 'MediaRecorder 동작');
    eq(AI.rec().mime, 'video/webm;codecs=vp8,opus', '지원 코덱 자동 선택(vp8,opus)');
    eq(G.__lastRecorder.opts.mimeType, 'video/webm;codecs=vp8,opus', 'MediaRecorder 옵션에 mimeType 전달');
    rec(G.__lastRecorder.stream === lastStream, '카메라 스트림으로 녹화');
    eq(G.__lastRecorder.state, 'recording', '레코더 상태 recording');
    var h = html();
    rec(has(h, '녹화 중') && has(h, '일시정지') && has(h, '녹화 끝내기') && has(h, '다시 찍기'), '녹화 화면 버튼(일시정지·중지·다시 찍기)');
    eq(el('t-remain').textContent, '0:40', '남은 시간 0:40');
    clock.t += 10000; AI.tick();
    eq(el('t-elapsed').textContent, '0:10 / 0:40', '경과 0:10 / 0:40');
    eq(el('t-remain').textContent, '0:30', '남은 시간 0:30');
    AI.act('pauseRec');
    eq(st().phase, 'paused', '일시정지 → paused');
    eq(G.__lastRecorder.state, 'paused', '레코더 pause 호출');
    rec(has(html(), '일시정지됨') && has(html(), '이어서 녹화'), '일시정지 화면');
    clock.t += 5000; AI.tick();
    eq(AI.rec().elapsed, 10, '일시정지 중 경과 멈춤');
    AI.act('resumeRec');
    eq(st().phase, 'rec', '이어서 녹화 → rec');
    eq(G.__lastRecorder.state, 'recording', '레코더 resume 호출');
    clock.t += 3000; AI.tick();
    eq(Math.round(AI.rec().elapsed * 10) / 10, 13, '재개 후 경과 13초');
    rec(has(html(), '힌트와 모범 답변은 녹화 중에 숨겨져 있어요'), '녹화 중 힌트·모범답변 숨김 안내');
    AI.act('stopRec');
    eq(st().phase, 'done', '녹화 끝내기 → done');
    rec(AI.rec().lastSaved !== null, '녹화 완료 → 자동 저장 준비');
    eq(AI.rec().lastSaved.blob.size, 12345, 'Blob 생성(12345B)');
    rec(has(AI.rec().lastSaved.codec, 'vp8'), '코덱 기록');
    eq(AI.rec().lastSaved.duration, 13, '길이 기록 13초');
    rec(has(html(), '녹화 저장 완료'), '녹화 저장 완료 화면');
  });

  /* ---------- 9. IndexedDB 저장 + 다시 보기 ---------- */
  step(function () {
    sec('10. IndexedDB 자동 저장 · 보관함');
    eq(AI.lib().count, 1, '보관함에 1개 자동 저장');
    eq(AI.rec().lastSaveState, 'ok', '저장 상태 ok');
    var item = AI.lib().items[0];
    eq(item.qid, 'a2', '질문 ID 저장');
    eq(item.qtitle, '서류·수치 오류 해결 경험', '질문 제목 저장');
    rec(!!item.createdAt && !isNaN(new Date(item.createdAt).getTime()), '녹화 날짜/시각 저장');
    eq(item.duration, 13, '길이 저장');
    rec(has(item.codec, 'vp8'), '코덱 저장');
    rec(item.checks && item.checks.gaze === false && item.checks.blind === false, '셀프 피드백 초기값');
    eq(item.memo, '', '메모 초기값');

    sec('11. 다시 보기 모달 · 배속 · 셀프 피드백 · 메모 · 기기 저장');
    AI.act('playLast');
    eq(st().playId, item.id, '방금 답변 다시 보기 열림');
    var h = html();
    rec(has(h, '<video id="player"') && has(h, 'controls') && has(h, 'playsinline'), '플레이어 <video controls playsinline>');
    rec(has(h, '0.75x') && has(h, '1.0x') && has(h, '1.25x') && has(h, '1.5x'), '재생 배속 4단계');
    rec(has(h, '시선·눈맞춤') && has(h, '목소리 크기·또렷함') && has(h, '말 속도') && has(h, '미소·표정') && has(h, '블라인드 금지어 미언급'), '셀프 피드백 체크리스트 5항목');
    rec(has(h, 'id="memo"') && has(h, '한 줄 메모'), '한 줄 메모 입력');
    rec(has(h, '기기 저장') && has(h, '삭제'), '기기 저장·삭제 버튼');
    eq(el('player').playbackRate, 1, '기본 배속 1.0');
    AI.act('speed', '1.5');
    eq(st().playSpeed, 1.5, '배속 1.5x 선택');
    eq(el('player').playbackRate, 1.5, 'video.playbackRate = 1.5');
    AI.act('speed', '0.75');
    eq(el('player').playbackRate, 0.75, 'video.playbackRate = 0.75');
    AI.act('speed', '2');
    eq(st().playSpeed, 0.75, '지원하지 않는 배속 무시');
    AI.act('speed', '1');
    eq(el('player').playbackRate, 1, '배속 1.0 복귀');
    AI.act('toggleCheck', item.id + '|gaze');
    AI.act('toggleCheck', item.id + '|blind');
    AI.act('toggleCheck', item.id + '|voice');
    rec(item.checks.gaze === true && item.checks.blind === true && item.checks.voice === true, '체크리스트 3개 켜짐');
    rec(el('chk-gaze').classList.contains('on'), '체크 UI on 표시');
    AI.act('toggleCheck', item.id + '|gaze');
    rec(item.checks.gaze === false, '체크 다시 끄기');
    AI.act('toggleCheck', item.id + '|gaze');
    el('memo').value = '시선이 아래로 쏠림 · 다음엔 선별이라고 말하기';
    AI.act('saveMemo', item.id);
    eq(item.memo, '시선이 아래로 쏠림 · 다음엔 선별이라고 말하기', '한 줄 메모 저장');
    rec(has(el('toast').textContent, '메모를 저장했어요'), '메모 저장 토스트');
    AI.act('download', item.id);
    eq(G.__downloads.length, 1, '기기 저장(다운로드) 클릭');
    rec(/^AI면접_.*\.webm$/.test(G.__downloads[0].download), '다운로드 파일명 ' + G.__downloads[0].download);
    AI.act('closePlayer');
    rec(st().playId === '' && !has(html(), 'modal-card'), '모달 닫기');
    AI.reloadLib();
  });

  step(function () {
    var item = AI.lib().items[0];
    eq(item.checks.gaze, true, 'IndexedDB에서 체크리스트 유지(gaze)');
    eq(item.checks.blind, true, 'IndexedDB에서 금지어 체크 유지');
    eq(item.memo, '시선이 아래로 쏠림 · 다음엔 선별이라고 말하기', 'IndexedDB에서 메모 유지');

    sec('12. 자동 종료 · 다시 찍기 · 자유 연습');
    AI.act('start');
    eq(st().phase, 'think', '다시 연습 → think');
    AI.act('skipThink');
    eq(st().phase, 'rec', 'skipThink → rec');
    clock.t += 40000; AI.tick();
    eq(st().phase, 'done', '권장 시간(40초)이 끝나면 자동 중지');
    eq(AI.rec().lastDuration, 40, '자동 종료 길이 40초');
    AI.act('retake');
    eq(st().phase, 'think', 'done 후 다시 찍기 → think');
    eq(AI.rec().limit, 40, '같은 질문(a2) 재시작');
    AI.act('skipThink');
    clock.t += 2000; AI.tick();
    eq(Math.round(AI.rec().elapsed), 2, '2초 녹화 중');
    AI.act('retake');
    eq(st().phase, 'think', '녹화 중 다시 찍기 → think');
    rec(G.__lastRecorder.state === 'inactive', '이전 레코더 정지');
    AI.act('cancelSession');
    AI.act('mode', 'free');
    eq(st().mode, 'free', '자유 연습 모드 선택');
    rec(has(html(), '자유 연습 바로 녹화 시작'), '자유 연습 버튼');
    AI.act('start');
    eq(st().phase, 'rec', '자유 연습은 즉시 녹화 시작(생각 시간 없음)');
    eq(AI.rec().limit, 60, '자유 연습 60초');
    AI.act('stopRec');
    eq(st().phase, 'done', '자유 연습 중지 → done');
    AI.act('toSetup');
  });

  /* ---------- 10. 랜덤 3문항 모의면접 ---------- */
  step(function () {
    eq(AI.lib().count, 3, '자동종료·자유연습 저장 포함 보관함 3개');
    sec('13. 랜덤 3문항 모의면접');
    AI.act('mode', 'random');
    eq(st().mode, 'random', '랜덤 모드 선택');
    rec(has(html(), '실전 랜덤 3문항 모의면접'), '랜덤 모의면접 안내');
    AI.act('start');
    eq(st().phase, 'think', '랜덤 시작 → 생각 시간');
    var q = st().queue;
    eq(q.length, 3, '무작위 3문항 선택');
    var uniq = q.filter(function (x, i) { return q.indexOf(x) === i; });
    eq(uniq.length, 3, '3문항 중복 없음');
    var hasAI = q.some(function (id) { return id.charAt(0) === 'a'; });
    var hasJobs = q.some(function (id) { return id.charAt(0) === 'j'; });
    rec(hasAI && hasJobs, 'AI·인성 + 개발원 문항 섞임 (' + q.join(', ') + ')');
    rec(has(html(), '모의면접 1 / 3'), '진행 표시 1 / 3');
    AI.act('skipThink');
    eq(AI.rec().hasRecorder, true, '1번째 문항 녹화 시작');
    AI.act('stopRec');
    eq(st().phase, 'break', '1번째 저장 후 다음 질문 대기');
    rec(has(html(), '다음 질문 2 / 3'), '다음 질문 2 / 3 안내');
  });

  step(function () {
    eq(AI.lib().count, 4, '1번째 모의면접 답변 저장(4개)');
    AI.act('nextQuestion');
    eq(st().phase, 'think', '다음 질문 → think');
    eq(st().qidx, 1, 'qidx 1');
    rec(has(html(), '모의면접 2 / 3'), '진행 표시 2 / 3');
    AI.act('skipThink');
    AI.act('stopRec');
    eq(st().phase, 'break', '2번째 저장 후 대기');
    AI.act('nextQuestion');
    eq(st().qidx, 2, 'qidx 2');
    rec(has(html(), '모의면접 3 / 3'), '진행 표시 3 / 3');
    AI.act('skipThink');
    AI.act('stopRec');
    eq(st().phase, 'summary', '3문항 완료 → summary');
    var h = html();
    rec(has(h, '모의면접 3문항 완료'), '완료 요약 화면');
    eq(st().sessionIds.filter(function (x) { return !!x; }).length, 3, '3문항 녹화 ID 기록');
    rec(count(h, '▶ 보기') >= 3, '요약에서 다시 보기 버튼 3개');
  });

  /* ---------- 11. 보관함 · 필터 · 삭제 ---------- */
  step(function () {
    eq(AI.lib().count, 6, '모의면접 3문항 저장 후 총 6개');
    sec('14. 녹화 보관함 · 질문별 필터 · 삭제');
    AI.act('tab', 'library');
    eq(st().camOn, false, '보관함 탭에서 카메라 꺼짐');
    var h = html();
    rec(has(h, '내 녹화 보관함') && has(h, '6개'), '보관함 제목·개수');
    rec(has(h, '질문별 보기') && has(h, 'id="libFilter"'), '질문별 필터');
    eq(count(h, 'class="rec-item"'), 6, '저장된 녹화 6개 목록');
    var items = AI.lib().items;
    var sorted = true;
    for (var i = 1; i < items.length; i++) {
      if ((items[i - 1].createdAtMs || 0) < (items[i].createdAtMs || 0)) sorted = false;
    }
    rec(sorted, '최신순 정렬');
    var targetQ = items[0].qid;
    var expectN = items.filter(function (r) { return r.qid === targetQ; }).length;
    AI.act('libFilter', targetQ);
    h = html();
    eq(count(h, 'class="rec-item"'), expectN, '질문별 필터 → ' + targetQ + ' ' + expectN + '개만 표시');
    eq(st().libFilter, targetQ, '필터 상태');
    AI.act('libFilter', 'all');
    eq(count(html(), 'class="rec-item"'), 6, '전체 필터 복귀');
    var delId = items[0].id;
    AI.act('openPlayer', delId);
    eq(st().playId, delId, '보관함에서 영상 열기');
    rec(has(html(), 'modal-card') && has(html(), '<video id="player"'), '보관함 플레이어 모달');
    AI.act('askDelete', delId);
    eq(st().confirmDel, delId, '삭제 1차 확인');
    rec(has(html(), '정말 삭제'), '정말 삭제 버튼 표시');
    AI.act('cancelDelete');
    eq(st().confirmDel, '', '삭제 취소');
    AI.act('askDelete', delId);
    AI.act('doDelete', delId);
  });

  step(function () {
    sec('15. 삭제 결과');
    eq(AI.lib().count, 5, '삭제 후 5개');
    rec(st().playId === '', '삭제한 영상 모달 닫힘');
    rec(has(el('toast').textContent, '삭제했어요'), '삭제 토스트');
    eq(count(html(), 'class="rec-item"'), 5, '보관함 목록 5개');
    rec(has(html(), '5개'), '개수 표시 5개');
    AI.reloadLib();
  });

  /* ---------- 12. 권한 거부 · 녹화 중 탭 이동 ---------- */
  step(function () {
    eq(AI.lib().count, 5, 'IndexedDB에서도 삭제 유지');
    sec('16. 카메라 권한 거부(NotAllowedError) 대응');
    AI.act('tab', 'practice');
    AI.act('toSetup');
    AI.resetCamTried();
    installCamera(null, { name: 'NotAllowedError' });
    AI.act('cameraOn');
  });

  step(function () {
    eq(st().camOn, false, '권한 거부 → camOn false');
    rec(has(st().camErr, '권한이 거부됐어요'), '권한 거부 안내 문구');
    rec(has(html(), '권한이 거부됐어요') && has(html(), '다시 켜기'), '권한 거부 화면 표시');
    rec(!has(html(), 'modal-card'), '모달 닫힘 유지');
    AI.act('start');
    eq(st().phase, 'think', '권한 거부 후에도 타이머 연습 가능');
    AI.act('cancelSession');
    eq(st().phase, 'setup', '세션 취소 → setup');

    sec('17. 녹화 중 탭 이동 시 정리');
    lastStream = mkStream();
    installCamera(lastStream, null);
    AI.act('cameraOn');
  });

  step(function () {
    eq(st().camOn, true, '재시도 후 카메라 켜짐');
    eq(st().camErr, '', '오류 메시지 지워짐');
    AI.act('start');
    eq(st().phase, 'think', 'think 시작');
    AI.act('skipThink');
    eq(st().phase, 'rec', 'rec 시작');
    AI.act('tab', 'tips');
    eq(st().tab, 'tips', 'tips 탭 이동');
    eq(st().phase, 'setup', '세션 취소(phase setup)');
    eq(st().camOn, false, '카메라 정지');
    rec(lastStream._track.stopped === true, '스트림 트랙 stop()');
    rec(G.__lastRecorder.state === 'inactive', '진행 중 레코더 정지');
    rec(!has(html(), 'cam-wrap'), '연습 화면 카메라 제거');

    sec('18. 저장(localStorage) · 최종 오류 점검');
    var saved = JSON.parse(G.localStorage.getItem('kja_ai_interview_v1'));
    eq(saved.tab, 'tips', '탭 저장');
    eq(saved.timeByQ.a1, 40, '권장 시간 저장');
    rec(saved.mirror === true && saved.guide === true, '거울·가이드 설정 저장');
    eq(saved.pickSet, 'ai', '세트 선택 저장');
    rec((G.__errs || []).length === 0, '__errs 비어 있음' + ((G.__errs || []).length ? ' (' + G.__errs.join(' | ') + ')' : ''));
    G.__VERIFY_RESULT = { lines: lines, fails: fails };
  });

  G.__VERIFY_STEPS = steps;
})();
