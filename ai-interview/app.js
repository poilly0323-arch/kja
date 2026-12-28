/* app.js — AI 면접 화상 연습 · 녹화·다시보기 (김진아님)
   탭: 🎯 화상 연습 · 📋 질문 모음 · 🎬 녹화 보관함 · 💡 면접 팁
   · 화상 연습: 전면 카메라 프리뷰(거울 모드·얼굴 가이드·마이크 게이지) → 생각 30초 → 녹화(일시정지·중지·다시 찍기)
   · 랜덤 3문항 모의면접: AI·인성 + 개발원 풀에서 무작위 3문항을 차례로 연습
   · 녹화 영상은 IndexedDB(DATA.dbName / DATA.dbStore)에 자동 저장 → 보관함에서 재생·배속·셀프 피드백·메모·기기 저장·삭제
   · 카메라·MediaRecorder·IndexedDB 가 없는 환경에서도 오류 없이 질문·타이머 연습이 됩니다.
   점검용으로 window.__AI 에 상태와 함수를 열어 둡니다. */
(function () {
  'use strict';

  var DATA = (typeof AI_INTERVIEW_DATA !== 'undefined') ? AI_INTERVIEW_DATA : null;
  if (!DATA) { throw new Error('AI_INTERVIEW_DATA missing'); }
  var G = (typeof window !== 'undefined') ? window : globalThis;
  var doc = (typeof document !== 'undefined') ? document : null;

  /* ---------- 오류 수집 (검증용) ---------- */
  G.__errs = G.__errs || [];
  if (typeof G.addEventListener === 'function') {
    G.addEventListener('error', function (e) {
      G.__errs.push('error: ' + ((e && (e.message || e.error)) || 'unknown'));
    });
    G.addEventListener('unhandledrejection', function (e) {
      G.__errs.push('reject: ' + ((e && e.reason) || ''));
    });
  }

  /* ---------- 데이터 ---------- */
  var ALL = [];
  DATA.sets.forEach(function (s) {
    s.questions.forEach(function (q) { q.set = s.id; ALL.push(q); });
  });
  var FREE_Q = {
    id: 'free', num: '', set: 'free', title: '자유 연습', tag: '자유',
    question: '질문 없이 자유롭게 답변을 연습해요. 60초 동안 하고 싶은 이야기를 말해 보세요.',
    targetSec: 60, defaultTime: 60, keywords: [], skeleton: [], paragraphs: []
  };
  var CHECKS = [
    { id: 'gaze', label: '시선·눈맞춤', desc: '카메라 렌즈를 바라봤어요' },
    { id: 'voice', label: '목소리 크기·또렷함', desc: '또박또박, 끝까지 들리게' },
    { id: 'pace', label: '말 속도', desc: '너무 빠르지 않게, 권장 시간에 맞게' },
    { id: 'smile', label: '미소·표정', desc: '자연스럽게 미소 지었어요' },
    { id: 'blind', label: '블라인드 금지어 미언급', desc: '학교명·나이·가족·출신지역 없이' }
  ];
  var MIME_CANDIDATES = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4'
  ];
  var SPEEDS = [0.75, 1.0, 1.25, 1.5];
  var TABS = [
    { id: 'practice', ico: '🎯', tx: '화상 연습' },
    { id: 'questions', ico: '📋', tx: '질문 모음' },
    { id: 'library', ico: '🎬', tx: '녹화 보관함' },
    { id: 'tips', ico: '💡', tx: '면접 팁' }
  ];

  /* ---------- 저장(localStorage) ---------- */
  var KEY = DATA.storageKey;
  function defaultStore() {
    return {
      v: 1, tab: 'practice', timeByQ: {}, lastQid: { ai: 'a1', jobs: 'j1' },
      pickSet: 'ai', libFilter: 'all', mirror: true, guide: true,
      hintOpen: {}, ansOpen: {}
    };
  }
  var store = defaultStore();
  function loadStore() {
    try {
      var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem(KEY) : null;
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          var base = defaultStore();
          for (var k in base) { if (o[k] !== undefined && o[k] !== null) base[k] = o[k]; }
          if (!base.lastQid || typeof base.lastQid !== 'object') base.lastQid = { ai: 'a1', jobs: 'j1' };
          if (!base.timeByQ || typeof base.timeByQ !== 'object') base.timeByQ = {};
          store = base;
        }
      }
    } catch (err) { /* 저장값이 깨져 있으면 기본값으로 시작합니다 */ }
    if (TABS.map(function (t) { return t.id; }).indexOf(store.tab) < 0) store.tab = 'practice';
    if (store.pickSet !== 'ai' && store.pickSet !== 'jobs') store.pickSet = 'ai';
    return store;
  }
  function saveStore() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* 조용히 넘어갑니다 */ }
  }
  loadStore();

  /* ---------- 상태 ---------- */
  var S = {
    tab: store.tab,
    pickSet: store.pickSet,
    qid: store.lastQid[store.pickSet] || 'a1',
    openCard: '',
    libFilter: store.libFilter || 'all',
    mode: 'single',            /* single | random | free */
    phase: 'setup',            /* setup | think | rec | paused | saving | done | break | summary */
    queue: [],                 /* random: 질문 객체 3개 */
    qidx: 0,
    sessionIds: [],
    hintOn: false,
    ansOn: false,
    camOn: false,
    camErr: '',
    camTried: false,
    mirror: store.mirror !== false,
    guide: store.guide !== false,
    playId: '',
    playUrl: '',
    playSpeed: 1.0,
    confirmDel: ''
  };
  if (!qById(S.qid) || qById(S.qid).set !== S.pickSet) {
    S.qid = setBy(S.pickSet).questions[0].id;
  }

  /* ---------- 도우미 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function qById(id) {
    for (var i = 0; i < ALL.length; i++) if (ALL[i].id === id) return ALL[i];
    return null;
  }
  function setBy(id) {
    for (var i = 0; i < DATA.sets.length; i++) if (DATA.sets[i].id === id) return DATA.sets[i];
    return DATA.sets[0];
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowMs() { return Date.now(); }
  function fmt(sec) {
    var s = Math.max(0, Math.ceil(sec || 0));
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  }
  function fmtFloor(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    return Math.floor(s / 60) + ':' + pad2(s % 60);
  }
  function fmtDur(sec) {
    var s = Math.max(0, Number(sec) || 0);
    if (s < 60) return (Math.round(s * 10) / 10) + '초';
    return Math.floor(s / 60) + '분 ' + Math.round(s % 60) + '초';
  }
  function bytesLabel(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (Math.round(n / 104857.6) / 10) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return n + 'B';
  }
  function codecLabel(mime) {
    var m = String(mime || '').toLowerCase();
    if (m.indexOf('mp4') >= 0) return 'MP4';
    if (m.indexOf('vp9') >= 0) return 'WebM·VP9';
    if (m.indexOf('vp8') >= 0) return 'WebM·VP8';
    if (m.indexOf('webm') >= 0) return 'WebM';
    return m ? String(mime) : '영상';
  }
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function dateLabel(iso) {
    var d = new Date(iso);
    if (!d || isNaN(d.getTime())) return String(iso || '');
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DAYS[d.getDay()] + ') ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function ddayLabel() {
    try {
      var now = new Date();
      var today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      var target = new Date(2027, 0, 5, 0, 0, 0).getTime();
      var diff = Math.round((target - today) / 86400000);
      if (diff > 0 && diff <= 60) return 'AI면접 D-' + diff;
      if (diff === 0) return 'AI면접 오늘';
      if (diff < 0 && diff >= -2) return 'AI면접 진행 중';
    } catch (e) { /* 무시 */ }
    return '';
  }
  function toast(msg) {
    var el = doc && doc.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    if (el.classList) el.classList.add('on');
    if (typeof clearTimeout === 'function') clearTimeout(toast._t);
    toast._t = setTimeout(function () { if (el.classList) el.classList.remove('on'); }, 1900);
  }

  /* ---------- 시간 설정 ---------- */
  function timeForQ(q) {
    var t = Number(store.timeByQ[q.id]);
    if (DATA.timeOptions.indexOf(t) >= 0) return t;
    var d = Number(q.defaultTime);
    if (DATA.timeOptions.indexOf(d) >= 0) return d;
    return 60;
  }
  function curQ() {
    if (S.mode === 'free') return FREE_Q;
    if (S.mode === 'random' && S.queue.length) {
      var i = Math.max(0, Math.min(S.qidx, S.queue.length - 1));
      return S.queue[i];
    }
    return qById(S.qid) || ALL[0];
  }
  function pickRandom(n) {
    var ai = setBy('ai').questions.slice();
    var jobs = setBy('jobs').questions.slice();
    var out = [];
    if (n >= 3 && ai.length && jobs.length) {
      out.push(ai[Math.floor(Math.random() * ai.length)]);
      out.push(jobs[Math.floor(Math.random() * jobs.length)]);
    }
    var rest = ALL.filter(function (q) { return out.indexOf(q) === -1; });
    while (out.length < n && rest.length) {
      out.push(rest.splice(Math.floor(Math.random() * rest.length), 1)[0]);
    }
    for (var i = out.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  }

  /* ---------- 녹화 런타임 ---------- */
  var R = {
    state: 'idle',      /* idle | think | rec | paused | stopping */
    limit: 60, thinkLeft: DATA.thinkSec, thinkUntil: 0,
    elapsed: 0, acc: 0, segStart: 0,
    tickId: 0, token: 0,
    recorder: null, chunks: [], mime: '', timerOnly: false,
    lastDuration: 0, lastSaved: null, lastSavedId: '', lastSaveState: ''
  };
  var recSeq = 0;

  function pickMime() {
    var MR = (typeof MediaRecorder !== 'undefined') ? MediaRecorder : (G.MediaRecorder || null);
    if (!MR || typeof MR.isTypeSupported !== 'function') return '';
    for (var i = 0; i < MIME_CANDIDATES.length; i++) {
      try { if (MR.isTypeSupported(MIME_CANDIDATES[i])) return MIME_CANDIDATES[i]; } catch (e) { /* 다음 후보 */ }
    }
    return '';
  }

  function clearTick() {
    if (R.tickId) { try { clearInterval(R.tickId); } catch (e) {} R.tickId = 0; }
  }
  function startTick() {
    clearTick();
    R.tickId = setInterval(tick, 200);
  }
  function tick() {
    try {
      if (R.state === 'think') {
        R.thinkLeft = (R.thinkUntil - nowMs()) / 1000;
        if (R.thinkLeft <= 0) { R.thinkLeft = 0; beginRecording(); return; }
        updateTimerDom();
      } else if (R.state === 'rec') {
        R.elapsed = R.acc + (nowMs() - R.segStart) / 1000;
        if (R.elapsed >= R.limit) { R.elapsed = R.limit; stopRecording(true); return; }
        updateTimerDom();
      }
    } catch (e) { G.__errs.push('tick: ' + (e && e.message ? e.message : e)); }
  }
  function updateTimerDom() {
    if (!doc) return;
    if (R.state === 'think') {
      var e = doc.getElementById('t-think');
      if (e) e.textContent = fmt(R.thinkLeft);
      var b = doc.getElementById('t-think-bar');
      if (b) b.style.width = Math.max(0, Math.min(100, (R.thinkLeft / DATA.thinkSec) * 100)).toFixed(1) + '%';
    } else if (R.state === 'rec' || R.state === 'paused') {
      var e2 = doc.getElementById('t-remain');
      if (e2) e2.textContent = fmt(Math.max(0, R.limit - R.elapsed));
      var e3 = doc.getElementById('t-elapsed');
      if (e3) e3.textContent = fmtFloor(R.elapsed) + ' / ' + fmt(R.limit);
      var b2 = doc.getElementById('t-bar');
      if (b2) b2.style.width = Math.max(0, Math.min(100, (R.elapsed / R.limit) * 100)).toFixed(1) + '%';
    }
  }
  function pct() {
    return Math.max(0, Math.min(100, (R.elapsed / Math.max(1, R.limit)) * 100)).toFixed(1);
  }

  /* ---------- 카메라 ---------- */
  var cam = {
    stream: null, audioCtx: null, analyser: null, meterBuf: null, meterRaf: 0, starting: false
  };
  function cameraErrorText(err) {
    var name = (err && (err.name || err.code)) || '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      return '카메라·마이크 권한이 거부됐어요. 주소창 왼쪽 자물쇠(사이트 설정)에서 카메라와 마이크를 허용한 뒤 다시 눌러 주세요. 권한 없이도 질문·타이머 연습은 그대로 할 수 있어요.';
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return '카메라나 마이크를 찾을 수 없어요. 기기에 연결된 카메라·마이크를 확인해 주세요. 질문·타이머 연습은 그대로 할 수 있어요.';
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return '다른 앱이 카메라를 쓰고 있어요. 다른 앱을 닫고 다시 눌러 주세요. 질문·타이머 연습은 그대로 할 수 있어요.';
    }
    return '카메라를 켜지 못했어요. 권한과 브라우저 설정을 확인해 주세요. 질문·타이머 연습은 그대로 할 수 있어요.';
  }
  function startCamera() {
    if (cam.starting) return Promise.resolve(false);
    S.camErr = '';
    S.camTried = true;
    var md = G.navigator && G.navigator.mediaDevices;
    if (!md || typeof md.getUserMedia !== 'function') {
      S.camOn = false;
      S.camErr = '이 환경에서는 카메라·마이크를 쓸 수 없어요. 질문과 타이머 연습은 그대로 할 수 있어요.';
      render();
      return Promise.resolve(false);
    }
    cam.starting = true;
    render();
    var p;
    try {
      p = md.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: true
      });
    } catch (err) {
      cam.starting = false; S.camOn = false; S.camErr = cameraErrorText(err); render();
      return Promise.resolve(false);
    }
    if (!p || typeof p.then !== 'function') {
      cam.starting = false; S.camOn = false; S.camErr = cameraErrorText(null); render();
      return Promise.resolve(false);
    }
    return p.then(function (stream) {
      cam.starting = false;
      cam.stream = stream;
      S.camOn = true;
      S.camErr = '';
      startMeter(stream);
      render();
      return true;
    }, function (err) {
      cam.starting = false;
      cam.stream = null;
      S.camOn = false;
      S.camErr = cameraErrorText(err);
      render();
      return false;
    });
  }
  function stopCamera() {
    stopMeter();
    if (cam.stream && typeof cam.stream.getTracks === 'function') {
      try {
        cam.stream.getTracks().forEach(function (t) { try { if (t && t.stop) t.stop(); } catch (e) {} });
      } catch (e) { /* 무시 */ }
    }
    cam.stream = null;
    S.camOn = false;
    cam.starting = false;
  }
  function attachPreview() {
    if (!doc) return;
    var v = doc.getElementById('cam');
    if (!v) return;
    if (cam.stream) {
      try {
        v.srcObject = cam.stream;
        if (typeof v.play === 'function') {
          var pr = v.play();
          if (pr && typeof pr['catch'] === 'function') pr['catch'](function () {});
        }
      } catch (e) { /* 프리뷰 재생 실패는 조용히 넘어갑니다 */ }
    }
  }

  /* ---------- 마이크 음량 게이지 ---------- */
  function startMeter(stream) {
    stopMeter();
    try {
      var AC = G.AudioContext || G.webkitAudioContext;
      if (!AC || !stream) return;
      var ctx = new AC();
      var src = ctx.createMediaStreamSource(stream);
      var an = ctx.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      cam.audioCtx = ctx;
      cam.analyser = an;
      cam.meterBuf = new Uint8Array(an.fftSize);
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        try { ctx.resume(); } catch (e) {}
      }
      meterLoop();
    } catch (e) { /* 게이지는 없어도 녹화는 됩니다 */ }
  }
  function meterLevel() {
    if (!cam.analyser || !cam.meterBuf) return 0;
    try {
      cam.analyser.getByteTimeDomainData(cam.meterBuf);
      var sum = 0, n = cam.meterBuf.length;
      for (var i = 0; i < n; i++) { var d = (cam.meterBuf[i] - 128) / 128; sum += d * d; }
      var rms = Math.sqrt(sum / n);
      return Math.min(1, Math.max(0, rms * 4));
    } catch (e) { return 0; }
  }
  function meterLoop() {
    if (!cam.analyser) return;
    var lvl = meterLevel();
    var bar = doc && doc.getElementById('micBar');
    if (bar) {
      bar.style.width = Math.round(lvl * 100) + '%';
      if (bar.classList) bar.classList.toggle('hot', lvl > 0.75);
    }
    if (typeof G.requestAnimationFrame === 'function') {
      cam.meterRaf = G.requestAnimationFrame(meterLoop);
    }
  }
  function stopMeter() {
    if (cam.meterRaf && typeof G.cancelAnimationFrame === 'function') {
      try { G.cancelAnimationFrame(cam.meterRaf); } catch (e) {}
    }
    cam.meterRaf = 0;
    cam.analyser = null;
    cam.meterBuf = null;
    if (cam.audioCtx) {
      try { if (typeof cam.audioCtx.close === 'function') cam.audioCtx.close(); } catch (e) {}
      cam.audioCtx = null;
    }
  }

  /* ---------- 녹화 흐름 ---------- */
  function startThinking() {
    S.phase = 'think';
    S.hintOn = false;
    S.ansOn = false;
    R.limit = timeForQ(curQ());
    R.thinkLeft = DATA.thinkSec;
    R.thinkUntil = nowMs() + DATA.thinkSec * 1000;
    R.elapsed = 0; R.acc = 0; R.chunks = []; R.recorder = null;
    R.timerOnly = false;
    R.state = 'think';
    if (!S.camOn && !cam.starting && !S.camTried &&
        G.navigator && G.navigator.mediaDevices && typeof G.navigator.mediaDevices.getUserMedia === 'function') {
      startCamera();
    }
    startTick();
    render();
  }
  function beginRecording() {
    clearTick();
    var limit = timeForQ(curQ());
    R.limit = limit;
    R.acc = 0; R.elapsed = 0; R.timerOnly = false; R.mime = '';
    R.segStart = nowMs();
    var token = ++R.token;
    var chunks = [];
    R.chunks = chunks;
    R.recorder = null;
    var MR = (typeof MediaRecorder !== 'undefined') ? MediaRecorder : (G.MediaRecorder || null);
    if (S.camOn && cam.stream && MR) {
      try {
        var mime = pickMime();
        var opts = { videoBitsPerSecond: 1500000 };
        if (mime) opts.mimeType = mime;
        var mr = new MR(cam.stream, opts);
        R.mime = mr.mimeType || mime || '';
        mr.ondataavailable = function (ev) {
          if (ev && ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        mr.onstop = function () {
          if (R.token !== token) return;
          onRecorderStop();
        };
        mr.onerror = function () { /* 다음 tick 의 타이머 중지로 마무리됩니다 */ };
        mr.start(1000);
        R.recorder = mr;
      } catch (err) {
        R.recorder = null;
        R.mime = '';
      }
    }
    R.timerOnly = !R.recorder;
    R.state = 'rec';
    S.phase = 'rec';
    startTick();
    render();
  }
  function pauseRec() {
    if (R.state !== 'rec') return;
    R.acc += (nowMs() - R.segStart) / 1000;
    R.elapsed = Math.min(R.limit, R.acc);
    if (R.recorder) { try { R.recorder.pause(); } catch (e) {} }
    R.state = 'paused';
    S.phase = 'paused';
    clearTick();
    render();
  }
  function resumeRec() {
    if (R.state !== 'paused') return;
    R.segStart = nowMs();
    if (R.recorder) { try { R.recorder.resume(); } catch (e) {} }
    R.state = 'rec';
    S.phase = 'rec';
    startTick();
    render();
  }
  function stopRecording(auto) {
    if (R.state !== 'rec' && R.state !== 'paused') return;
    if (R.state === 'rec') R.elapsed = Math.min(R.limit, R.acc + (nowMs() - R.segStart) / 1000);
    else R.elapsed = Math.min(R.limit, R.acc);
    clearTick();
    R.state = 'stopping';
    R.lastDuration = Math.round(Math.max(1, R.elapsed) * 10) / 10;
    S.phase = 'saving';
    render();
    var mr = R.recorder;
    if (mr) {
      try {
        if (mr.state !== 'inactive') mr.stop();
        else onRecorderStop();
      } catch (e) {
        R.recorder = null;
        finalizeRecording(null, R.lastDuration);
      }
    } else {
      finalizeRecording(null, R.lastDuration);
    }
  }
  function onRecorderStop() {
    var mr = R.recorder;
    R.recorder = null;
    var mime = R.mime || (mr && mr.mimeType) || 'video/webm';
    var blob = null;
    var chunks = R.chunks || [];
    var total = 0;
    for (var i = 0; i < chunks.length; i++) total += (Number(chunks[i].size) || 0);
    try {
      if (typeof Blob !== 'undefined') blob = new Blob(chunks, { type: mime });
      else if (total > 0) blob = { size: total, type: mime, parts: chunks };
    } catch (e) { blob = null; }
    R.chunks = [];
    finalizeRecording(blob, R.lastDuration || R.elapsed);
  }
  function finalizeRecording(blob, dur) {
    var q = curQ();
    var saved = null;
    if (blob && (blob.size > 0 || (blob.parts && blob.parts.length))) {
      var ms = nowMs();
      recSeq++;
      saved = {
        id: String(ms) + '-' + recSeq + '-' + q.id,
        qid: q.id,
        qtitle: q.title,
        qset: q.set || 'custom',
        question: q.question,
        createdAtMs: ms,
        createdAt: new Date(ms).toISOString(),
        duration: Math.round((Number(dur) || 0) * 10) / 10,
        codec: blob.type || R.mime || '',
        size: blob.size || 0,
        blob: blob,
        memo: '',
        checks: { gaze: false, voice: false, pace: false, smile: false, blind: false }
      };
    }
    R.lastSaved = saved;
    R.lastSavedId = saved ? saved.id : '';
    R.lastSaveState = saved ? 'saving' : 'none';
    R.state = 'idle';
    R.recorder = null;
    if (S.mode === 'random') {
      if (saved) S.sessionIds[S.qidx] = saved.id;
      S.phase = (S.qidx < S.queue.length - 1) ? 'break' : 'summary';
    } else {
      S.phase = 'done';
    }
    render();
    if (saved) {
      saveRecording(saved).then(function () {
        R.lastSaveState = 'ok';
      });
    }
  }
  function retake() {
    clearTick();
    R.token++;
    var mr = R.recorder;
    R.recorder = null;
    if (mr) { try { if (mr.state !== 'inactive') mr.stop(); } catch (e) {} }
    R.chunks = [];
    R.discardNote = '';
    startThinking();
  }
  function cancelSession(silent) {
    clearTick();
    R.token++;
    var mr = R.recorder;
    R.recorder = null;
    if (mr) { try { if (mr.state !== 'inactive') mr.stop(); } catch (e) {} }
    R.chunks = [];
    R.state = 'idle';
    R.thinkLeft = DATA.thinkSec;
    R.elapsed = 0; R.acc = 0; R.timerOnly = false;
    S.phase = 'setup';
    S.queue = [];
    S.qidx = 0;
    S.sessionIds = [];
    S.hintOn = false; S.ansOn = false;
    if (!silent) render();
  }
  function startFromSetup() {
    if (S.mode === 'random') { startRandom(); return; }
    if (S.mode === 'free') { startFree(); return; }
    startThinking();
  }
  function startRandom() {
    S.mode = 'random';
    S.queue = pickRandom(DATA.randomCount);
    S.qidx = 0;
    S.sessionIds = [];
    R.lastSaved = null; R.lastSavedId = '';
    startThinking();
  }
  function startFree() {
    S.mode = 'free';
    R.lastSaved = null; R.lastSavedId = '';
    var go = function () { beginRecording(); };
    if (S.camOn && cam.stream) { go(); return; }
    if (!S.camTried && G.navigator && G.navigator.mediaDevices &&
        typeof G.navigator.mediaDevices.getUserMedia === 'function') {
      startCamera().then(go);
      return;
    }
    go();
  }

  /* ---------- IndexedDB 보관함 ---------- */
  var Lib = { items: [], mem: [], memOnly: false, opened: false, db: null, loading: false, loaded: false };

  function dbOpen() {
    if (Lib.opened && Lib.db) return Promise.resolve(Lib.db);
    return new Promise(function (resolve, reject) {
      if (typeof indexedDB === 'undefined' || !indexedDB) { reject(new Error('no-indexeddb')); return; }
      var req;
      try { req = indexedDB.open(DATA.dbName, 1); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        try {
          var db = req.result;
          if (db && typeof db.createObjectStore === 'function' &&
              (!db.objectStoreNames || !db.objectStoreNames.contains || !db.objectStoreNames.contains(DATA.dbStore))) {
            var os = db.createObjectStore(DATA.dbStore, { keyPath: 'id' });
            try { if (os && os.createIndex) os.createIndex('createdAt', 'createdAt', { unique: false }); } catch (e) {}
            try { if (os && os.createIndex) os.createIndex('qid', 'qid', { unique: false }); } catch (e) {}
          }
        } catch (e) { /* 무시 */ }
      };
      req.onsuccess = function () { Lib.db = req.result; Lib.opened = true; resolve(Lib.db); };
      req.onerror = function () { reject(req.error || new Error('idb-open-error')); };
      if (typeof req.onblocked !== 'undefined') req.onblocked = function () { reject(new Error('idb-blocked')); };
    });
  }
  function withStore(mode, fn) {
    return dbOpen().then(function (db) {
      return new Promise(function (resolve, reject) {
        var t;
        try { t = db.transaction(DATA.dbStore, mode); } catch (e) { reject(e); return; }
        var os = t.objectStore(DATA.dbStore);
        var req = fn(os);
        var result;
        if (req) {
          req.onsuccess = function () { result = req.result; };
          req.onerror = function () { reject(req.error || new Error('idb-req-error')); };
        }
        t.oncomplete = function () { resolve(result); };
        t.onerror = function () { reject(t.error || new Error('idb-tx-error')); };
        t.onabort = function () { reject(t.error || new Error('idb-abort')); };
      });
    });
  }
  function sortItems(arr) {
    var seen = {};
    var out = [];
    arr.forEach(function (r) {
      if (!r || !r.id || seen[r.id]) return;
      seen[r.id] = true;
      out.push(r);
    });
    out.sort(function (a, b) {
      var d = (Number(b.createdAtMs) || 0) - (Number(a.createdAtMs) || 0);
      if (d !== 0) return d;
      return String(b.id) < String(a.id) ? -1 : (String(b.id) > String(a.id) ? 1 : 0);
    });
    return out;
  }
  function libLoad() {
    if (Lib.memOnly) { Lib.items = sortItems(Lib.mem.slice()); Lib.loaded = true; return Promise.resolve(Lib.items); }
    return dbOpen().then(function () {
      return withStore('readonly', function (os) {
        if (typeof os.getAll === 'function') return os.getAll();
        return null;
      });
    }).then(function (all) {
      Lib.items = sortItems((all || []).slice());
      Lib.loaded = true;
      return Lib.items;
    })['catch'](function () {
      Lib.memOnly = true;
      if (!Lib.mem.length) Lib.mem = Lib.items.slice();
      Lib.items = sortItems(Lib.mem.slice());
      Lib.loaded = true;
      return Lib.items;
    });
  }
  function toMem(rec) {
    Lib.memOnly = true;
    Lib.mem = [rec].concat(Lib.mem.filter(function (x) { return x.id !== rec.id; }));
  }
  function saveRecording(rec) {
    var p;
    if (Lib.memOnly) { toMem(rec); p = Promise.resolve(rec); }
    else {
      p = withStore('readwrite', function (os) { return os.put(rec); }).then(function () {
        return rec;
      })['catch'](function () { toMem(rec); return rec; });
    }
    return p.then(function () {
      Lib.items = sortItems([rec].concat(Lib.items.filter(function (x) { return x.id !== rec.id; })));
      maybeRenderLib();
      return rec;
    });
  }
  function libPut(item) {
    if (!item) return Promise.resolve(null);
    replaceRec(item);
    if (Lib.memOnly) {
      toMem(item);
      return Promise.resolve(item);
    }
    return withStore('readwrite', function (os) { return os.put(item); }).then(function () {
      return item;
    })['catch'](function () { toMem(item); return item; });
  }
  function replaceRec(item) {
    for (var i = 0; i < Lib.items.length; i++) {
      if (Lib.items[i].id === item.id) { Lib.items[i] = item; return; }
    }
    Lib.items.unshift(item);
  }
  function deleteRec(id) {
    var p = Lib.memOnly ? Promise.resolve() : withStore('readwrite', function (os) { return os['delete'](id); })['catch'](function () {});
    return p.then(function () {
      Lib.items = Lib.items.filter(function (x) { return x.id !== id; });
      Lib.mem = Lib.mem.filter(function (x) { return x.id !== id; });
      if (S.playId === id) closePlayer(true);
      S.confirmDel = '';
      render();
      toast('녹화를 삭제했어요');
    });
  }
  function findRec(id) {
    if (!id) return null;
    for (var i = 0; i < Lib.items.length; i++) if (Lib.items[i].id === id) return Lib.items[i];
    if (R.lastSaved && R.lastSaved.id === id) return R.lastSaved;
    return null;
  }
  function maybeRenderLib() {
    if (!doc) return;
    if (S.tab === 'library' && !S.playId && (S.phase === 'setup' || S.phase === 'done' || S.phase === 'break' || S.phase === 'summary')) {
      render();
    }
  }

  /* ---------- 탭/선택 동작 ---------- */
  function setTab(tab) {
    if (tab === S.tab) {
      if (tab === 'practice' && (S.phase === 'done' || S.phase === 'break' || S.phase === 'summary')) {
        cancelSession(true);
        S.mode = 'single';
        S.phase = 'setup';
      }
      render();
      return;
    }
    if (S.tab === 'practice') {
      if (S.phase === 'think' || S.phase === 'rec' || S.phase === 'paused' || S.phase === 'saving') {
        cancelSession(true);
      }
      stopCamera();
    }
    S.tab = tab;
    store.tab = tab;
    saveStore();
    try { if (typeof G.scrollTo === 'function') G.scrollTo(0, 0); } catch (e) {}
    if (tab === 'library') {
      libLoad().then(function () { if (S.tab === 'library' && !S.playId) render(); });
    }
    render();
  }
  function pickSet(id) {
    if (!setBy(id) || (id !== 'ai' && id !== 'jobs')) return;
    S.pickSet = id;
    store.pickSet = id;
    if (S.mode !== 'single') { S.mode = 'single'; S.phase = 'setup'; }
    S.qid = store.lastQid[id] || setBy(id).questions[0].id;
    if (!qById(S.qid) || qById(S.qid).set !== id) S.qid = setBy(id).questions[0].id;
    saveStore();
    render();
  }
  function selectQ(id) {
    var q = qById(id);
    if (!q) return;
    S.qid = id;
    store.lastQid[q.set] = id;
    store.pickSet = q.set;
    S.pickSet = q.set;
    saveStore();
    render();
  }
  function openCard(id) {
    S.openCard = (S.openCard === id) ? '' : id;
    render();
  }
  function pickTime(v) {
    var p = String(v || '').split('|');
    var qid = p[0], sec = Number(p[1]);
    if (!qid || DATA.timeOptions.indexOf(sec) < 0) return;
    store.timeByQ[qid] = sec;
    saveStore();
    render();
  }
  function toggleHint(qid) {
    store.hintOpen[qid] = !store.hintOpen[qid];
    saveStore();
    render();
  }
  function toggleAns(qid) {
    store.ansOpen[qid] = !store.ansOpen[qid];
    saveStore();
    render();
  }
  function practiceThis(qid) {
    var q = qById(qid);
    if (!q) return;
    S.mode = 'single';
    S.pickSet = q.set;
    S.qid = qid;
    store.pickSet = q.set;
    store.lastQid[q.set] = qid;
    S.tab = 'practice';
    store.tab = 'practice';
    S.phase = 'setup';
    saveStore();
    render();
  }
  function openPlayer(id) {
    var r = findRec(id);
    if (!r) { toast('녹화를 찾을 수 없어요'); return false; }
    revokePlayUrl();
    S.playId = id;
    S.playSpeed = 1.0;
    S.confirmDel = '';
    try {
      S.playUrl = (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && r.blob)
        ? URL.createObjectURL(r.blob) : '';
    } catch (e) { S.playUrl = ''; }
    render();
    return true;
  }
  function revokePlayUrl() {
    try {
      if (S.playUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(S.playUrl);
      }
    } catch (e) { /* 무시 */ }
    S.playUrl = '';
  }
  function closePlayer(skipRender) {
    revokePlayUrl();
    S.playId = '';
    S.confirmDel = '';
    if (!skipRender) render();
  }
  function applyPlayer() {
    if (!doc || !S.playId) return;
    var v = doc.getElementById('player');
    if (v) { try { v.playbackRate = S.playSpeed; } catch (e) {} }
  }
  function setSpeed(rate) {
    var ok = false;
    for (var i = 0; i < SPEEDS.length; i++) if (Number(rate) === SPEEDS[i]) ok = true;
    if (!ok) return;
    S.playSpeed = Number(rate);
    var v = doc && doc.getElementById('player');
    if (v) { try { v.playbackRate = S.playSpeed; } catch (e) {} }
    var btns = (doc && typeof doc.querySelectorAll === 'function') ? doc.querySelectorAll('.speed-b') : [];
    for (var j = 0; j < btns.length; j++) {
      var b = btns[j];
      var on = String(b.getAttribute('data-v')) === String(S.playSpeed);
      if (b.classList) b.classList.toggle('on', on);
      if (b.setAttribute) b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }
  function toggleCheck(v) {
    var p = String(v || '').split('|');
    var id = p[0], key = p[1];
    var it = findRec(id);
    if (!it || !key) return;
    if (!it.checks) it.checks = {};
    it.checks[key] = !it.checks[key];
    var el = doc && doc.getElementById('chk-' + key);
    if (el && el.classList) {
      el.classList.toggle('on', !!it.checks[key]);
      if (el.setAttribute) el.setAttribute('aria-pressed', it.checks[key] ? 'true' : 'false');
    }
    libPut(it);
  }
  function saveMemo(id) {
    var it = findRec(id);
    if (!it) return false;
    var ta = doc && doc.getElementById('memo');
    if (ta) it.memo = String(ta.value == null ? '' : ta.value);
    libPut(it);
    toast('메모를 저장했어요');
    return true;
  }
  function downloadRec(id) {
    var r = findRec(id);
    if (!r || !r.blob) { toast('저장할 영상이 없어요'); return false; }
    var url = S.playUrl;
    var tmp = '';
    try {
      if (!url && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
        url = tmp = URL.createObjectURL(r.blob);
      }
    } catch (e) { url = ''; }
    if (!url) { toast('이 환경에서는 파일로 저장할 수 없어요'); return false; }
    var ext = String(r.codec || '').toLowerCase().indexOf('mp4') >= 0 ? 'mp4' : 'webm';
    var safeTitle = String(r.qtitle || 'AI면접').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_');
    var d = new Date(r.createdAt || Date.now());
    var stamp = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
    var name = 'AI면접_' + safeTitle + '_' + stamp + '.' + ext;
    try {
      var a = doc.createElement('a');
      a.href = url;
      a.download = name;
      a.style.display = 'none';
      if (doc.body && doc.body.appendChild) doc.body.appendChild(a);
      if (typeof a.click === 'function') a.click();
      if (doc.body && doc.body.removeChild) doc.body.removeChild(a);
      toast('기기에 저장 중… ' + name);
    } catch (e) { toast('다운로드를 시작하지 못했어요'); return false; }
    if (tmp) {
      setTimeout(function () { try { URL.revokeObjectURL(tmp); } catch (e) {} }, 4000);
    }
    return true;
  }

  /* ---------- 동작 처리 ---------- */
  function handleAct(act, v) {
    switch (act) {
      case 'tab': setTab(v); break;
      case 'mode':
        if (v === 'ai' || v === 'jobs') { S.mode = 'single'; pickSet(v); }
        else if (v === 'random' || v === 'free') { S.mode = v; S.phase = 'setup'; render(); }
        break;
      case 'pickSet': pickSet(v); break;
      case 'pickTime': pickTime(v); break;
      case 'openCard': openCard(v); break;
      case 'hintQ': toggleHint(v); break;
      case 'ansQ': toggleAns(v); break;
      case 'practiceThis': practiceThis(v); break;
      case 'start': startFromSetup(); break;
      case 'randomStart': startRandom(); break;
      case 'skipThink': if (S.phase === 'think') beginRecording(); break;
      case 'pauseRec': pauseRec(); break;
      case 'resumeRec': resumeRec(); break;
      case 'stopRec': stopRecording(false); break;
      case 'retake': retake(); break;
      case 'cancelSession': cancelSession(); break;
      case 'toSetup':
        cancelSession(true);
        S.mode = 'single'; S.phase = 'setup'; render();
        break;
      case 'nextQuestion':
        if (S.mode === 'random' && S.qidx < S.queue.length - 1) { S.qidx++; startThinking(); }
        break;
      case 'hintPractice': S.hintOn = !S.hintOn; render(); break;
      case 'cameraOn': startCamera(); break;
      case 'cameraOff': stopCamera(); render(); break;
      case 'toggleMirror': S.mirror = !S.mirror; store.mirror = S.mirror; saveStore(); render(); break;
      case 'toggleGuide': S.guide = !S.guide; store.guide = S.guide; saveStore(); render(); break;
      case 'playLast': if (R.lastSavedId) openPlayer(R.lastSavedId); break;
      case 'libFilter': S.libFilter = v || 'all'; store.libFilter = S.libFilter; saveStore(); render(); break;
      case 'openPlayer': openPlayer(v); break;
      case 'closePlayer': closePlayer(); break;
      case 'speed': setSpeed(Number(v)); break;
      case 'toggleCheck': toggleCheck(v); break;
      case 'saveMemo': saveMemo(v); break;
      case 'download': downloadRec(v); break;
      case 'askDelete': S.confirmDel = v; render(); break;
      case 'cancelDelete': S.confirmDel = ''; render(); break;
      case 'doDelete': deleteRec(v); break;
      default: break;
    }
  }

  /* ---------- 화면 조각 ---------- */
  function headerHtml() {
    var dd = ddayLabel();
    return '<header class="top">' +
      '<div class="top-l"><span class="logo">🎥</span><div><h1>AI 면접 화상 연습</h1><p>한국노인인력개발원 · 온라인 인성·AI면접</p></div></div>' +
      (dd ? '<span class="dday">' + esc(dd) + '</span>' : '') +
      '</header>';
  }
  function tabbarHtml() {
    return '<nav class="tabbar" aria-label="메뉴"><div class="tabbar-in">' + TABS.map(function (t) {
      var on = (S.tab === t.id);
      return '<button class="tab' + (on ? ' on' : '') + '" data-act="tab" data-v="' + t.id + '" aria-current="' + (on ? 'page' : 'false') + '">' +
        '<span class="tab-ico">' + t.ico + '</span><span class="tab-tx">' + t.tx + '</span></button>';
    }).join('') + '</div></nav>';
  }
  function noticeHtml() {
    return '<section class="notice" aria-label="면접 주의사항">' +
      '<div class="notice-row"><span class="notice-k">🚫 블라인드 금지어</span><span class="notice-v">' + esc(DATA.blind.words.join(' · ')) + ' — 답변에 넣지 않기</span></div>' +
      '<div class="notice-row"><span class="notice-k">🎯 답변할 때 기억할 것</span><span class="notice-v">2024년 수치 기준 · “판정”이 아닌 “선별” 표현 · 강점은 길면 첫째만</span></div>' +
      '</section>';
  }
  function guideSvg() {
    return '<svg class="guide" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<ellipse cx="50" cy="53" rx="27" ry="36" fill="none" stroke="rgba(255,255,255,.88)" stroke-width="0.9" stroke-dasharray="3 2.4"/>' +
      '<line x1="6" y1="34" x2="94" y2="34" stroke="rgba(143,201,180,.95)" stroke-width="0.7" stroke-dasharray="2 2"/>' +
      '<line x1="6" y1="32" x2="6" y2="36" stroke="rgba(143,201,180,.95)" stroke-width="0.9"/>' +
      '<line x1="94" y1="32" x2="94" y2="36" stroke="rgba(143,201,180,.95)" stroke-width="0.9"/>' +
      '<line x1="8" y1="74" x2="92" y2="74" stroke="rgba(255,255,255,.5)" stroke-width="0.6" stroke-dasharray="2 2"/>' +
      '</svg>';
  }
  function camBoxHtml(compact) {
    if (S.camOn) {
      var paused = (S.phase === 'paused');
      var rec = (S.phase === 'rec');
      var tag = rec ? '● REC' : (paused ? 'Ⅱ 일시정지' : '● 준비');
      return '<div class="cam-wrap' + (compact ? ' compact' : '') + (S.mirror ? ' mirror' : '') + '">' +
        '<video id="cam" class="cam" playsinline autoplay muted></video>' +
        (S.guide ? guideSvg() : '') +
        '<div class="mic" aria-label="마이크 음량"><div id="micBar" class="mic-bar"></div></div>' +
        '<div class="cam-tag' + (rec ? ' rec' : '') + '">' + tag + '</div>' +
        '</div>' +
        '<div class="cam-ctl">' +
        '<button class="chip' + (S.mirror ? ' on' : '') + '" data-act="toggleMirror">🪞 거울 모드 ' + (S.mirror ? '켜짐' : '꺼짐') + '</button>' +
        '<button class="chip' + (S.guide ? ' on' : '') + '" data-act="toggleGuide">🔲 얼굴 가이드 ' + (S.guide ? '켜짐' : '꺼짐') + '</button>' +
        '<button class="chip" data-act="cameraOff">📷 카메라 끄기</button>' +
        '</div>';
    }
    if (cam.starting) {
      return '<div class="cam-off' + (compact ? ' slim' : '') + '"><span>📷 카메라를 여는 중…</span>' +
        (S.camErr ? '<small>' + esc(S.camErr) + '</small>' : '') + '</div>';
    }
    if (compact) {
      return '<div class="cam-off slim"><span>🎥 카메라 없이 타이머 연습 중</span>' +
        (S.camErr ? '<small>' + esc(S.camErr) + '</small>' : '') + '</div>';
    }
    return '<div class="cam-off">' +
      '<div class="cam-ico">🎥</div>' +
      '<p class="cam-off-t">전면 카메라로 실제 화상 면접처럼 연습해요</p>' +
      (S.camErr
        ? '<p class="cam-err" role="alert">' + esc(S.camErr) + '</p>'
        : '<p class="cam-off-s">카메라·마이크 권한을 허용하면 프리뷰와 녹화가 시작돼요. 권한이 없어도 질문·타이머 연습은 그대로 할 수 있어요.</p>') +
      '<button class="btn ghost" data-act="cameraOn">📷 ' + (S.camErr ? '카메라 다시 켜기' : '카메라·마이크 켜기') + '</button>' +
      '</div>';
  }
  function kwListHtml(q) {
    if (!q.keywords || !q.keywords.length) return '';
    return '<div class="kw-list">' + q.keywords.map(function (k) { return '<span class="kw">' + esc(k) + '</span>'; }).join('') + '</div>';
  }
  function ansHtml(q) {
    var h = '';
    if (q.paragraphs && q.paragraphs.length) {
      h += '<div class="ans">' + q.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>';
    }
    if (q.skeleton && q.skeleton.length) {
      h += '<div class="skel">' + q.skeleton.map(function (r) {
        return '<div class="skel-row"><b>' + esc(r.k) + '</b><span>' + esc(r.v) + '</span></div>';
      }).join('') + '</div>';
    }
    return h;
  }
  function timeBtnsHtml(q) {
    var t = timeForQ(q);
    return '<div class="timer-set"><span class="ts-l">권장 시간</span><div class="ts-btns">' +
      DATA.timeOptions.map(function (sec) {
        return '<button class="ts-b' + (t === sec ? ' on' : '') + '" data-act="pickTime" data-v="' + esc(q.id) + '|' + sec + '" aria-pressed="' + (t === sec ? 'true' : 'false') + '">' + sec + '초</button>';
      }).join('') + '</div></div>';
  }
  function qBoxHtml(q, o) {
    o = o || {};
    var setTag = q.set === 'ai' ? '🤖 AI·인성' : (q.set === 'jobs' ? '🏢 개발원' : '자유 연습');
    var h = '<div class="qbox">' +
      '<div class="qbox-top">' +
      '<span class="qnum">' + esc(q.num ? 'Q' + q.num : 'Q') + '</span>' +
      (q.tag ? '<span class="qtag">' + esc(q.tag) + '</span>' : '') +
      '<span class="qset">' + setTag + '</span></div>' +
      '<h2 class="qtitle">' + esc(q.title) + '</h2>' +
      '<p class="qtext">' + esc(q.question) + '</p>';
    if (o.time) h += timeBtnsHtml(q);
    if (o.tools && q.id !== 'free') {
      if (q.keywords && q.keywords.length) {
        var hk = !!store.hintOpen[q.id];
        h += '<button class="tool-b' + (hk ? ' on' : '') + '" data-act="hintQ" data-v="' + esc(q.id) + '" aria-expanded="' + (hk ? 'true' : 'false') + '">💡 핵심 키워드 힌트 ' + (hk ? '숨기기' : '보기') + '</button>';
        if (hk) h += kwListHtml(q);
      }
      if (q.paragraphs && q.paragraphs.length) {
        var ha = !!store.ansOpen[q.id];
        h += '<button class="tool-b' + (ha ? ' on' : '') + '" data-act="ansQ" data-v="' + esc(q.id) + '" aria-expanded="' + (ha ? 'true' : 'false') + '">📖 모범 답변 ' + (ha ? '숨기기' : '보기') + '</button>';
        if (ha) h += ansHtml(q);
      }
    }
    h += '</div>';
    return h;
  }
  function phaseBadge() {
    if (S.mode === 'random' && S.queue.length) return '🎲 모의면접 ' + (S.qidx + 1) + ' / ' + S.queue.length;
    if (S.mode === 'free') return '🎥 자유 연습 · ' + timeForQ(curQ()) + '초';
    return '🎯 화상 연습 · ' + timeForQ(curQ()) + '초';
  }

  /* ---------- 화상 연습 탭 ---------- */
  function modeChip(id, ico, tx, sub, on) {
    return '<button class="mode' + (on ? ' on' : '') + '" data-act="mode" data-v="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      '<span class="mode-ico">' + ico + '</span><span class="mode-tx">' + tx + '</span><span class="mode-s">' + sub + '</span></button>';
  }
  function setupHtml() {
    var pool = setBy(S.pickSet);
    var cur = (S.mode === 'single') ? (qById(S.qid) || pool.questions[0]) : null;
    var h = '';
    h += '<div class="modes" role="group" aria-label="연습 모드">' +
      modeChip('ai', '🤖', 'AI·인성', poolLen('ai') + '문항', S.mode === 'single' && S.pickSet === 'ai') +
      modeChip('jobs', '🏢', '개발원', poolLen('jobs') + '문항', S.mode === 'single' && S.pickSet === 'jobs') +
      modeChip('random', '🎲', '랜덤 3문항', '모의면접', S.mode === 'random') +
      modeChip('free', '🎥', '자유 연습', '바로 녹화', S.mode === 'free') +
      '</div>';
    h += camBoxHtml(false);
    if (S.mode === 'single' && cur) {
      h += '<label class="sel-row"><span class="sel-l">질문 고르기</span>' +
        '<select id="qsel" class="qsel" aria-label="질문 고르기">' +
        pool.questions.map(function (q) {
          return '<option value="' + esc(q.id) + '"' + (q.id === cur.id ? ' selected' : '') + '>' + esc(q.num + '. ' + q.title) + '</option>';
        }).join('') + '</select></label>';
      h += qBoxHtml(cur, { time: true, tools: true });
      h += '<button class="btn start" data-act="start">▶ 생각 30초 후 자동 녹화 시작</button>';
      h += '<p class="start-sub">권장 ' + timeForQ(cur) + '초 · 타이머가 끝나면 자동으로 멈추고 보관함에 저장돼요.</p>';
    } else if (S.mode === 'random') {
      h += '<div class="card info-card"><h3>🎲 실전 랜덤 3문항 모의면접</h3>' +
        '<p>🤖 AI·인성 8문항 + 🏢 개발원 21문항에서 무작위로 3문항을 뽑아 실제 AI면접처럼 이어서 연습해요.</p>' +
        '<p class="info-flow">생각 30초 → 답변 녹화 → 자동 저장 → 다음 질문</p></div>';
      h += '<button class="btn start" data-act="start">🎲 랜덤 3문항 모의면접 시작</button>';
      h += '<p class="start-sub">3문항이 끝나면 보관함에서 하나씩 다시 보며 피드백을 남길 수 있어요.</p>';
    } else if (S.mode === 'free') {
      h += '<div class="card info-card"><h3>🎥 자유 연습</h3>' +
        '<p>질문 없이 누르는 즉시 녹화가 시작돼요. 60초 동안 하고 싶은 답변을 자유롭게 말해 보세요.</p></div>';
      h += '<button class="btn start" data-act="start">⏺ 자유 연습 바로 녹화 시작</button>';
      h += '<p class="start-sub">생각 시간 없이 바로 녹화를 시작해요. 60초가 지나면 자동으로 멈춰요.</p>';
    }
    return h;
  }
  function poolLen(id) { return setBy(id).questions.length; }

  function thinkHtml() {
    var q = curQ();
    var h = '<div class="session-top"><span class="badge">' + esc(phaseBadge()) + '</span>' +
      '<button class="link" data-act="cancelSession">✕ 취소</button></div>';
    h += camBoxHtml(true);
    h += qBoxHtml(q, { time: false, tools: false });
    if (q.keywords && q.keywords.length) {
      h += '<button class="tool-b' + (S.hintOn ? ' on' : '') + '" data-act="hintPractice" aria-expanded="' + (S.hintOn ? 'true' : 'false') + '">💡 핵심 키워드 힌트 ' + (S.hintOn ? '숨기기' : '보기') + '</button>';
      if (S.hintOn) h += kwListHtml(q);
    }
    h += '<div class="count-card">' +
      '<div class="count-l">생각 시간</div>' +
      '<div id="t-think" class="count-num">' + fmt(R.thinkLeft) + '</div>' +
      '<div class="prog"><div id="t-think-bar" class="prog-fill" style="width:100%"></div></div>' +
      '<p class="count-s">' + DATA.thinkSec + '초 뒤 자동으로 녹화가 시작돼요. 답변의 뼈대를 정리해 보세요.</p>' +
      '</div>';
    h += '<div class="btn-row"><button class="btn start" data-act="skipThink">⏺ 바로 녹화 시작</button></div>';
    h += '<p class="hide-note">🔒 연습 중에는 모범 답변이 숨겨져 있어요. 실제 면접처럼 말해 보세요.</p>';
    return h;
  }
  function recHtml() {
    var q = curQ();
    var paused = (R.state === 'paused');
    var h = '<div class="session-top"><span class="badge">' + esc(phaseBadge()) + '</span>' +
      '<button class="link" data-act="cancelSession">✕ 취소</button></div>';
    h += camBoxHtml(true);
    h += '<div class="rec-card' + (paused ? ' paused' : '') + '">' +
      '<div class="rec-head"><span class="rec-dot"></span><b>' + (paused ? '일시정지됨' : '녹화 중') + '</b>' +
      '<span class="rec-q">' + esc(q.title) + '</span></div>' +
      '<div class="rec-nums"><div><span class="rn-l">남은 시간</span><span id="t-remain" class="rn-big">' + fmt(Math.max(0, R.limit - R.elapsed)) + '</span></div>' +
      '<div><span class="rn-l">경과</span><span id="t-elapsed" class="rn-sm">' + fmtFloor(R.elapsed) + ' / ' + fmt(R.limit) + '</span></div></div>' +
      '<div class="prog"><div id="t-bar" class="prog-fill" style="width:' + pct() + '%"></div></div>' +
      '<p class="rec-qtext">' + esc(q.question) + '</p>' +
      (R.timerOnly ? '<p class="warn-s">카메라 없이 타이머 연습 중이에요. 이번 답변은 영상으로 저장되지 않아요.</p>' : '') +
      '</div>';
    h += '<div class="btn-row">' +
      (paused
        ? '<button class="btn primary" data-act="resumeRec">▶ 이어서 녹화</button>'
        : '<button class="btn ghost" data-act="pauseRec">⏸ 일시정지</button>') +
      '<button class="btn stop" data-act="stopRec">⏹ 녹화 끝내기</button>' +
      '</div>';
    h += '<div class="btn-row"><button class="btn ghost" data-act="retake">🔄 다시 찍기 (이번 답변 버리기)</button></div>';
    h += '<p class="hide-note">🔒 힌트와 모범 답변은 녹화 중에 숨겨져 있어요. 카메라 렌즈를 보며 미소 짓고 또박또박 말해 보세요.</p>';
    return h;
  }
  function savingHtml() {
    return '<div class="result-card"><div class="result-ico">💾</div><h2>녹화를 저장하는 중…</h2>' +
      '<p class="result-s">잠시만 기다려 주세요.</p></div>';
  }
  function doneHtml() {
    var q = curQ();
    var saved = R.lastSaved;
    var h = '<div class="result-card">' +
      '<div class="result-ico">' + (saved ? '✅' : '⏱') + '</div>' +
      '<h2>' + (saved ? '녹화 저장 완료!' : '타이머 연습 완료!') + '</h2>' +
      '<p class="result-q">' + esc(q.title) + '</p>' +
      '<div class="result-meta">' +
      '<span>⏱ ' + fmtDur(R.lastDuration) + '</span>' +
      (saved ? '<span>' + esc(codecLabel(saved.codec)) + '</span><span>' + bytesLabel(saved.size) + '</span>' : '') +
      '</div>' +
      (saved
        ? '<p class="result-s">🎬 내 녹화 보관함에 자동 저장했어요. 다시 보며 셀프 피드백과 메모를 남겨 보세요.</p>'
        : '<p class="result-s">카메라 없이 타이머 연습만 진행했어요. 이번 답변은 영상으로 저장되지 않았어요.</p>') +
      '</div>';
    h += '<div class="btn-col">' +
      (saved ? '<button class="btn primary" data-act="playLast">▶ 방금 답변 다시 보기</button>' : '') +
      '<button class="btn ghost" data-act="retake">🔄 같은 질문 다시 찍기</button>' +
      '<button class="btn ghost" data-act="toSetup">🎯 다른 질문 고르기</button>' +
      '</div>';
    h += '<div class="tip-mini">✔ 다시 볼 때 확인 — 시선·눈맞춤 / 목소리 크기 / 말 속도 / 미소·표정 / 블라인드 금지어</div>';
    return h;
  }
  function breakHtml() {
    var prev = curQ();
    var next = S.queue[S.qidx + 1] || S.queue[S.qidx];
    var h = '<div class="result-card">' +
      '<div class="result-ico">✅</div>' +
      '<h2>' + (S.qidx + 1) + '번째 답변 ' + (R.lastSaved ? '저장 완료!' : '완료!') + '</h2>' +
      '<p class="result-q">' + esc(prev.title) + '</p>' +
      '<p class="result-s">' + (R.lastSaved ? '🎬 보관함에 저장했어요.' : '카메라 없이 타이머 연습만 진행했어요.') + '</p>' +
      '</div>';
    h += '<div class="next-card">' +
      '<span class="next-k">다음 질문 ' + (S.qidx + 2) + ' / ' + S.queue.length + '</span>' +
      '<b>' + esc(next.title) + '</b>' +
      '<p>' + esc(next.question) + '</p>' +
      '<button class="btn start" data-act="nextQuestion">▶ 다음 질문 시작 (생각 30초)</button>' +
      '</div>';
    h += '<div class="btn-row">' +
      '<button class="btn ghost" data-act="retake">🔄 이 질문 다시 찍기</button>' +
      '<button class="btn ghost" data-act="cancelSession">중단하기</button>' +
      '</div>';
    return h;
  }
  function summaryHtml() {
    var h = '<div class="result-card">' +
      '<div class="result-ico">🎉</div>' +
      '<h2>모의면접 ' + S.queue.length + '문항 완료!</h2>' +
      '<p class="result-s">수고했어요. 보관함에서 하나씩 다시 보며 셀프 피드백을 남겨 보세요.</p>' +
      '</div>';
    h += '<div class="sum-list">' + S.queue.map(function (q, i) {
      var id = S.sessionIds[i];
      return '<div class="sum-row"><span class="qnum">Q' + (i + 1) + '</span><b>' + esc(q.title) + '</b>' +
        '<span class="sum-set">' + (q.set === 'ai' ? 'AI·인성' : '개발원') + '</span>' +
        (id ? '<button class="btn small primary" data-act="openPlayer" data-v="' + esc(id) + '">▶ 보기</button>' : '') +
        '</div>';
    }).join('') + '</div>';
    h += '<div class="btn-col">' +
      '<button class="btn primary" data-act="gotoLibrary">🎬 녹화 보관함에서 다시 보기</button>' +
      '<button class="btn ghost" data-act="randomStart">🎲 새 3문항 다시 도전</button>' +
      '<button class="btn ghost" data-act="toSetup">🎯 질문 골라서 연습</button>' +
      '</div>';
    return h;
  }
  function viewPractice() {
    var h = noticeHtml();
    if (S.phase === 'setup') return h + setupHtml();
    if (S.phase === 'think') return h + thinkHtml();
    if (S.phase === 'rec' || S.phase === 'paused') return h + recHtml();
    if (S.phase === 'saving') return h + savingHtml();
    if (S.phase === 'done') return h + doneHtml();
    if (S.phase === 'break') return h + breakHtml();
    if (S.phase === 'summary') return h + summaryHtml();
    return h + setupHtml();
  }

  /* ---------- 질문 모음 탭 ---------- */
  function qCardHtml(q) {
    var open = (S.openCard === q.id);
    var h = '<article class="qcard' + (open ? ' open' : '') + '" id="q-' + esc(q.id) + '">' +
      '<button class="qhead" data-act="openCard" data-v="' + esc(q.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
      '<span class="qnum">' + esc(q.num) + '</span>' +
      '<span class="qhead-t"><b>' + esc(q.title) + '</b><small>' + esc(q.tag) + ' · 권장 ' + timeForQ(q) + '초</small></span>' +
      '<span class="qchev">' + (open ? '▴' : '▾') + '</span>' +
      '</button>' +
      '<p class="qtext">' + esc(q.question) + '</p>';
    if (open) {
      var hk = !!store.hintOpen[q.id];
      var ha = !!store.ansOpen[q.id];
      h += '<div class="qbody">' +
        timeBtnsHtml(q) +
        (q.keywords.length
          ? '<button class="tool-b' + (hk ? ' on' : '') + '" data-act="hintQ" data-v="' + esc(q.id) + '" aria-expanded="' + (hk ? 'true' : 'false') + '">💡 핵심 키워드 힌트 ' + (hk ? '숨기기' : '보기') + '</button>' + (hk ? kwListHtml(q) : '')
          : '') +
        '<button class="tool-b' + (ha ? ' on' : '') + '" data-act="ansQ" data-v="' + esc(q.id) + '" aria-expanded="' + (ha ? 'true' : 'false') + '">📖 모범 답변 ' + (ha ? '숨기기' : '보기') + '</button>' +
        (ha ? ansHtml(q) : '') +
        '<button class="btn primary practice-b" data-act="practiceThis" data-v="' + esc(q.id) + '">🎯 이 질문으로 화상 연습</button>' +
        '</div>';
    }
    h += '</article>';
    return h;
  }
  function viewQuestions() {
    var set = setBy(S.pickSet);
    var h = noticeHtml();
    h += '<div class="setchips" role="tablist" aria-label="질문 세트">' + DATA.sets.map(function (s) {
      var on = (S.pickSet === s.id);
      return '<button class="setchip' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-act="pickSet" data-v="' + s.id + '">' +
        esc(s.short) + '<small>' + s.questions.length + '문항</small></button>';
    }).join('') + '</div>';
    h += '<p class="setdesc">' + esc(set.desc) + '</p>';
    h += set.questions.map(qCardHtml).join('');
    return h;
  }

  /* ---------- 녹화 보관함 탭 ---------- */
  function libFiltered() {
    var items = Lib.items || [];
    if (S.libFilter && S.libFilter !== 'all') {
      items = items.filter(function (r) { return r.qid === S.libFilter; });
    }
    return items;
  }
  function recItemHtml(r) {
    var setTag = r.qset === 'ai' ? 'AI·인성' : (r.qset === 'free' ? '자유' : '개발원');
    return '<article class="rec-item">' +
      '<div class="rec-main">' +
      '<div class="rec-top"><span class="rec-qtag">' + setTag + '</span><span class="rec-date">' + esc(dateLabel(r.createdAt)) + '</span></div>' +
      '<b class="rec-title">' + esc(r.qtitle) + '</b>' +
      '<div class="rec-meta"><span>⏱ ' + fmtDur(r.duration) + '</span><span>' + esc(codecLabel(r.codec)) + '</span><span>' + bytesLabel(r.size) + '</span></div>' +
      (r.memo ? '<div class="rec-memo">📝 ' + esc(r.memo) + '</div>' : '') +
      '</div>' +
      '<button class="btn small primary" data-act="openPlayer" data-v="' + esc(r.id) + '">▶ 보기</button>' +
      '</article>';
  }
  function viewLibrary() {
    var all = Lib.items || [];
    var items = libFiltered();
    var h = '<div class="lib-head"><h2>🎬 내 녹화 보관함</h2><span class="lib-count">' + all.length + '개</span></div>';
    if (!all.length) {
      h += '<div class="empty"><div class="empty-ico">🎥</div>' +
        '<p>아직 저장된 녹화가 없어요.<br>화상 연습에서 첫 답변을 녹화해 보세요.</p>' +
        '<button class="btn primary" data-act="tab" data-v="practice">🎯 화상 연습하러 가기</button></div>';
      return h;
    }
    var ids = [], seen = {};
    all.forEach(function (r) {
      if (!seen[r.qid]) { seen[r.qid] = 1; ids.push({ qid: r.qid, title: r.qtitle }); }
    });
    h += '<label class="filter-row"><span>질문별 보기</span>' +
      '<select id="libFilter" class="qsel" aria-label="질문별 보기">' +
      '<option value="all"' + (S.libFilter === 'all' ? ' selected' : '') + '>전체 (' + all.length + ')</option>' +
      ids.map(function (o) {
        return '<option value="' + esc(o.qid) + '"' + (S.libFilter === o.qid ? ' selected' : '') + '>' + esc(o.title) + '</option>';
      }).join('') + '</select></label>';
    if (!items.length) h += '<p class="empty-s">이 질문의 녹화가 아직 없어요.</p>';
    h += items.map(recItemHtml).join('');
    h += '<p class="lib-note">🔒 녹화 영상은 이 기기 브라우저(IndexedDB)에만 저장돼요. 서버로 보내지 않아요.</p>';
    return h;
  }

  /* ---------- 다시 보기 모달 ---------- */
  function modalHtml() {
    if (!S.playId) return '';
    var r = findRec(S.playId);
    if (!r) return '';
    var setTag = r.qset === 'ai' ? 'AI·인성' : (r.qset === 'free' ? '자유 연습' : '개발원');
    var h = '<div class="modal-back" data-act="closePlayer"></div>' +
      '<div class="modal" role="dialog" aria-modal="true" aria-label="녹화 다시 보기"><div class="modal-card">' +
      '<div class="modal-head"><div>' +
      '<span class="rec-qtag">' + setTag + '</span> <span class="rec-date">' + esc(dateLabel(r.createdAt)) + '</span>' +
      '<h3>' + esc(r.qtitle) + '</h3></div>' +
      '<button class="icon-b" data-act="closePlayer" aria-label="닫기">✕</button></div>' +
      '<p class="modal-q">' + esc(r.question) + '</p>' +
      (S.playUrl
        ? '<video id="player" class="player" controls playsinline src="' + esc(S.playUrl) + '"></video>'
        : '<div class="player-missing">영상 미리보기를 불러올 수 없어요.</div>') +
      '<div class="speed-row"><span class="speed-l">재생 배속</span>' +
      SPEEDS.map(function (x) {
        var lbl = (x === 1 ? '1.0x' : x + 'x');
        var on = (S.playSpeed === x);
        return '<button class="speed-b' + (on ? ' on' : '') + '" data-act="speed" data-v="' + x + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + lbl + '</button>';
      }).join('') + '</div>' +
      '<div class="rec-meta modal-meta"><span>⏱ ' + fmtDur(r.duration) + '</span><span>' + esc(codecLabel(r.codec)) + '</span><span>' + bytesLabel(r.size) + '</span></div>' +
      '<section class="fb"><h4>📝 셀프 피드백 체크리스트</h4>' +
      CHECKS.map(function (c) {
        var on = !!(r.checks && r.checks[c.id]);
        return '<button id="chk-' + c.id + '" class="chk' + (on ? ' on' : '') + '" data-act="toggleCheck" data-v="' + esc(r.id) + '|' + c.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="chk-box" aria-hidden="true"></span>' +
          '<span class="chk-t"><b>' + esc(c.label) + '</b><small>' + esc(c.desc) + '</small></span></button>';
      }).join('') + '</section>' +
      '<label class="memo-l" for="memo">한 줄 메모</label>' +
      '<textarea id="memo" class="memo" rows="2" placeholder="예) 시선이 아래로 쏠림 · 다음엔 ‘선별’이라고 말하기">' + esc(r.memo || '') + '</textarea>' +
      '<div class="btn-row modal-btns">' +
      '<button class="btn small primary" data-act="saveMemo" data-v="' + esc(r.id) + '">💾 메모 저장</button>' +
      '<button class="btn small ghost" data-act="download" data-v="' + esc(r.id) + '">⬇️ 기기 저장</button>' +
      (S.confirmDel === r.id
        ? '<button class="btn small danger" data-act="doDelete" data-v="' + esc(r.id) + '">🗑 정말 삭제</button>' +
          '<button class="btn small ghost" data-act="cancelDelete">취소</button>'
        : '<button class="btn small ghost" data-act="askDelete" data-v="' + esc(r.id) + '">🗑 삭제</button>') +
      '</div>' +
      '</div></div>';
    return h;
  }

  /* ---------- 면접 팁 탭 ---------- */
  function kvRows(rows) {
    return '<div class="kv">' + rows.map(function (r) {
      return '<div class="kv-row"><span class="kv-k">' + esc(r.k) + '</span><span class="kv-v">' + esc(r.v) + '</span></div>';
    }).join('') + '</div>';
  }
  function viewTips() {
    var t = DATA.tips;
    var h = '';
    h += '<section class="card"><h3>📅 온라인 인성검사 · AI면접 일정</h3>' + kvRows(DATA.schedule) + '</section>';
    h += '<section class="card warn-card"><h3>🚫 ' + esc(DATA.blind.title) + '</h3>' +
      '<div class="blind-words">' + DATA.blind.words.map(function (w) { return '<span class="blind-w">' + esc(w) + '</span>'; }).join('') + '</div>' +
      '<p>' + esc(DATA.blind.note) + '</p></section>';
    h += '<section class="card"><h3>🎯 답변할 때 기억할 것</h3>' + kvRows(DATA.remember) + '</section>';
    h += '<section class="card"><h3>⏱ AI면접 리듬</h3>' +
      '<div class="rhythm"><div class="rh-step"><b>30초</b><span>생각 시간</span></div><div class="rh-arrow">→</div>' +
      '<div class="rh-step"><b>40~60초</b><span>답변</span></div><div class="rh-arrow">→</div>' +
      '<div class="rh-step"><b>자동 저장</b><span>보관함</span></div></div>' +
      '<p>생각 시간이 끝나면 자동으로 녹화가 시작되고, 권장 시간이 끝나면 자동으로 멈춰 보관함에 저장돼요. 40·60·90초 중 원하는 시간을 골라 연습해 보세요.</p></section>';
    h += '<section class="card"><h3>' + esc(t.personality.title) + '</h3><p>' + esc(t.personality.text) + '</p></section>';
    h += '<section class="card"><h3>' + esc(t.ai.title) + '</h3><ul class="ul">' + t.ai.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    h += '<section class="card"><h3>' + esc(t.filming.title) + '</h3><ul class="ul check">' + t.filming.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    return h;
  }

  /* ---------- 렌더 ---------- */
  function view() {
    if (S.tab === 'questions') return viewQuestions();
    if (S.tab === 'library') return viewLibrary();
    if (S.tab === 'tips') return viewTips();
    return viewPractice();
  }
  function render() {
    if (!doc) return;
    var app = doc.getElementById('app');
    if (!app) return;
    app.innerHTML = headerHtml() + '<main class="main" id="view">' + view() + '</main>' + tabbarHtml() + modalHtml();
    attachPreview();
    applyPlayer();
    updateTimerDom();
  }

  /* ---------- 이벤트 위임 ---------- */
  function findActTarget(node) {
    var t = node;
    var depth = 0;
    while (t && t !== doc && depth < 8) {
      if (t.getAttribute && t.getAttribute('data-act')) return t;
      t = t.parentNode;
      depth++;
    }
    return null;
  }
  if (doc && typeof doc.addEventListener === 'function') {
    doc.addEventListener('click', function (ev) {
      try {
        var el = findActTarget(ev && ev.target);
        if (!el) return;
        handleAct(el.getAttribute('data-act'), el.getAttribute('data-v'));
      } catch (e) { G.__errs.push('click: ' + (e && e.message ? e.message : e)); }
    });
    doc.addEventListener('change', function (ev) {
      try {
        var t = ev && ev.target;
        if (!t || !t.id) return;
        if (t.id === 'qsel') selectQ(t.value);
        else if (t.id === 'libFilter') { handleAct('libFilter', t.value); }
        else if (t.id === 'memo') { var it = findRec(S.playId); if (it) { it.memo = String(t.value || ''); libPut(it); } }
      } catch (e) { G.__errs.push('change: ' + (e && e.message ? e.message : e)); }
    });
    doc.addEventListener('input', function (ev) {
      try {
        var t = ev && ev.target;
        if (t && t.id === 'memo') { var it = findRec(S.playId); if (it) it.memo = String(t.value || ''); }
      } catch (e) { G.__errs.push('input: ' + (e && e.message ? e.message : e)); }
    });
  }

  /* ---------- 시작 ---------- */
  function boot() {
    libLoad().then(function () { if (S.tab === 'library' && !S.playId) render(); });
    render();
  }

  /* ---------- 점검용 노출 ---------- */
  G.__AI = {
    data: DATA,
    state: function () {
      return {
        tab: S.tab, phase: S.phase, mode: S.mode, pickSet: S.pickSet, qid: S.qid,
        libFilter: S.libFilter, playId: S.playId, playSpeed: S.playSpeed,
        confirmDel: S.confirmDel, hintOn: S.hintOn, ansOn: S.ansOn,
        camOn: S.camOn, camErr: S.camErr, mirror: S.mirror, guide: S.guide,
        queue: S.queue.map(function (q) { return q.id; }), qidx: S.qidx,
        sessionIds: S.sessionIds.slice(), openCard: S.openCard
      };
    },
    rec: function () {
      return {
        state: R.state, elapsed: R.elapsed, limit: R.limit, thinkLeft: R.thinkLeft,
        hasRecorder: !!R.recorder, timerOnly: R.timerOnly, mime: R.mime,
        lastDuration: R.lastDuration, lastSavedId: R.lastSavedId,
        lastSaved: R.lastSaved, lastSaveState: R.lastSaveState
      };
    },
    store: store,
    lib: function () { return { items: Lib.items, memOnly: Lib.memOnly, count: Lib.items.length, loaded: Lib.loaded }; },
    act: handleAct,
    render: render,
    tick: tick,
    selectQ: selectQ,
    timeForQ: timeForQ,
    pickMime: pickMime,
    mimeCandidates: MIME_CANDIDATES.slice(),
    curQ: curQ,
    all: ALL,
    CHECKS: CHECKS,
    SPEEDS: SPEEDS,
    qById: qById,
    findRec: findRec,
    reloadLib: function () { return libLoad(); },
    resetCamTried: function () { S.camTried = false; },
    html: function () { var a = doc && doc.getElementById('app'); return a ? a.innerHTML : ''; }
  };

  if (doc) {
    if (doc.readyState === 'loading' && typeof doc.addEventListener === 'function') {
      doc.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})();
