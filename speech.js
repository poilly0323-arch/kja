/* =========================================================
   speech.js — 리스닝(TTS) · 스피킹(STT) 도우미
   · 듣기: window.speechSynthesis (en-US / ja-JP)
   · 말하기: window.SpeechRecognition || webkitSpeechRecognition
   · 브라우저가 지원하지 않아도 절대 오류를 던지지 않습니다.
   ========================================================= */
(function () {
  'use strict';

  var synth = (typeof window !== 'undefined' && window.speechSynthesis) ? window.speechSynthesis : null;
  var SR = (typeof window !== 'undefined')
    ? (window.SpeechRecognition || window.webkitSpeechRecognition || null)
    : null;

  /* ---------------- 목소리 고르기 ---------------- */
  var voices = [];
  var PREF = {
    'en-US': [/google us english/i, /samantha/i, /aria/i, /jenny/i, /ava/i, /zira/i, /alex/i, /en[-_]us/i, /^en/i],
    'ja-JP': [/google\s*日本語/i, /kyoko/i, /nanami/i, /haruka/i, /ayumi/i, /o-?ren/i, /ja[-_]jp/i, /^ja/i]
  };

  function refreshVoices() {
    if (!synth) return;
    try { voices = synth.getVoices() || []; } catch (e) { voices = []; }
  }
  refreshVoices();
  if (synth) {
    try {
      if (typeof synth.addEventListener === 'function') synth.addEventListener('voiceschanged', refreshVoices);
      else synth.onvoiceschanged = refreshVoices;
    } catch (e) { /* 목소리 목록을 못 받아도 기본 목소리로 읽습니다 */ }
  }

  function normLang(lang) {
    var s = String(lang || '').toLowerCase();
    return s.indexOf('ja') === 0 ? 'ja-JP' : 'en-US';
  }

  function pickVoice(lang) {
    var code = normLang(lang);
    var head = code.slice(0, 2);
    if (!voices.length) refreshVoices();
    if (!voices.length) return null;
    var prefs = PREF[code] || [];
    var i, j, v, vl;
    for (i = 0; i < prefs.length; i++) {
      for (j = 0; j < voices.length; j++) {
        v = voices[j];
        if (!v || !v.name) continue;
        vl = String(v.lang || '').replace('_', '-').toLowerCase();
        if (vl.indexOf(head) === 0 && prefs[i].test(v.name)) return v;
      }
    }
    for (j = 0; j < voices.length; j++) {
      v = voices[j];
      vl = String(v.lang || '').replace('_', '-').toLowerCase();
      if (vl === code.toLowerCase()) return v;
    }
    for (j = 0; j < voices.length; j++) {
      v = voices[j];
      vl = String(v.lang || '').toLowerCase();
      if (vl.indexOf(head) === 0) return v;
    }
    return null;
  }

  /* ---------------- 듣기 (TTS) ---------------- */
  var lastUtter = null; /* 크롬이 발화 객체를 회수하지 않도록 붙잡아 둡니다 */

  function ttsSupported() {
    return !!(synth && typeof window.SpeechSynthesisUtterance === 'function');
  }

  function speak(text, lang, rate) {
    if (!ttsSupported() || text == null || String(text) === '') return false;
    try {
      if (synth.speaking || synth.pending) synth.cancel();
      var u = new window.SpeechSynthesisUtterance(String(text));
      u.lang = normLang(lang);
      u.rate = rate || 1;
      u.pitch = 1;
      u.volume = 1;
      var v = pickVoice(lang);
      if (v) u.voice = v;
      lastUtter = u;
      synth.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* 아이폰 사파리: 첫 사용자 터치 안에서 한 번 비워 두면 이후 재생이 안정적입니다 */
  function unlock() {
    if (!ttsSupported()) return;
    try {
      if (synth.speaking || synth.pending) return;
      var u = new window.SpeechSynthesisUtterance(' ');
      u.lang = 'en-US';
      u.volume = 0;
      lastUtter = u;
      synth.speak(u);
    } catch (e) { /* 조용히 넘어갑니다 */ }
  }

  function stop() {
    if (!synth) return;
    try { synth.cancel(); } catch (e) { /* 무시 */ }
  }

  function pause() {
    if (!synth) return;
    try { synth.pause(); } catch (e) { /* 무시 */ }
  }
  function resume() {
    if (!synth) return;
    try { synth.resume(); } catch (e) { /* 무시 */ }
  }

  /* ---------------- 말하기 (STT) ---------------- */
  var active = null;

  function sttSupported() { return !!SR; }

  function abortActive() {
    if (!active) return;
    var old = active;
    active = null;
    try { old.abort(); } catch (e) { /* 무시 */ }
  }

  /**
   * recognize({ lang, onResult, onError, onEnd })
   *  onResult(text, { final, alternatives })
   *  onError(code)  code: not-allowed | service-not-allowed | no-speech |
   *                 audio-capture | network | aborted | start-failed | unsupported
   *  onEnd(finalText, { errored, best })
   */
  function recognize(opts) {
    opts = opts || {};
    if (!SR) {
      if (opts.onUnsupported) opts.onUnsupported();
      if (opts.onError) opts.onError('unsupported');
      if (opts.onEnd) opts.onEnd('', { errored: true, best: '' });
      return null;
    }
    abortActive();

    var r;
    try { r = new SR(); } catch (e) {
      if (opts.onError) opts.onError('start-failed');
      if (opts.onEnd) opts.onEnd('', { errored: true, best: '' });
      return null;
    }

    try {
      r.lang = normLang(opts.lang);
      r.continuous = false;
      r.interimResults = true;
      r.maxAlternatives = 5;
    } catch (e) { /* 옵션을 못 넣어도 기본값으로 시도 */ }

    var finalText = '';
    var alternatives = [];
    var errored = '';

    r.onresult = function (ev) {
      var interim = '';
      try {
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var res = ev.results[i];
          var first = (res[0] && res[0].transcript) || '';
          if (res.isFinal) {
            finalText = (finalText ? finalText + ' ' : '') + first;
            for (var k = 0; k < res.length; k++) {
              if (res[k] && res[k].transcript) alternatives.push(res[k].transcript);
            }
          } else {
            interim += first;
          }
        }
      } catch (e) { /* 결과 파싱 실패는 무시 */ }
      if (opts.onResult) opts.onResult((finalText + ' ' + interim).trim(), {
        final: !!finalText,
        alternatives: alternatives
      });
    };

    r.onerror = function (ev) {
      errored = (ev && ev.error) ? String(ev.error) : 'unknown';
      if (opts.onError) opts.onError(errored);
    };

    r.onend = function () {
      if (active === handle) active = null;
      var best = alternatives.length ? alternatives[0] : finalText;
      if (opts.onEnd) opts.onEnd(finalText.trim(), { errored: errored, best: String(best || '').trim() });
    };

    var handle = {
      stop: function () { try { r.stop(); } catch (e) { /* 무시 */ } },
      abort: function () { try { r.abort(); } catch (e) { /* 무시 */ } }
    };
    active = handle;

    try {
      r.start();
    } catch (e) {
      active = null;
      if (opts.onError) opts.onError('start-failed');
      if (opts.onEnd) opts.onEnd('', { errored: true, best: '' });
      return null;
    }
    return handle;
  }

  /* ---------------- 따라 말한 문장 비교 ---------------- */
  function normalize(s) {
    return String(s == null ? '' : s)
      .toLowerCase()
      .replace(/[\u2018\u2019\u201c\u201d'"`´]/g, '')
      .replace(/[.,!?;:\u3001\u3002\uff01\uff1f\u2026\u00b7~\-\u2013\u2014]/g, ' ')
      .replace(/\s+/g, '');
  }

  function levenshtein(a, b) {
    var m = a.length, n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = new Array(n + 1), cur = new Array(n + 1), i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      var ca = a.charCodeAt(i - 1);
      for (j = 1; j <= n; j++) {
        var cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
        var d1 = prev[j] + 1;
        var d2 = cur[j - 1] + 1;
        var d3 = prev[j - 1] + cost;
        cur[j] = d1 < d2 ? (d1 < d3 ? d1 : d3) : (d2 < d3 ? d2 : d3);
      }
      var t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  function similarity(a, b) {
    var x = normalize(a), y = normalize(b);
    if (!x || !y) return 0;
    if (x === y) return 1;
    var d = levenshtein(x, y);
    return 1 - d / Math.max(x.length, y.length);
  }

  /** 목소리 후보 여러 개 중 가장 잘 맞는 점수 */
  function bestScore(heard, target) {
    var list = Array.isArray(heard) ? heard : [heard];
    var best = 0;
    for (var i = 0; i < list.length; i++) {
      var s = similarity(list[i], target);
      if (s > best) best = s;
    }
    return best;
  }

  window.Speech = {
    ttsSupported: ttsSupported(),
    sttSupported: sttSupported(),
    langFor: normLang,
    speak: speak,
    unlock: unlock,
    stop: stop,
    pause: pause,
    resume: resume,
    recognize: recognize,
    similarity: similarity,
    bestScore: bestScore,
    cancelRecognition: abortActive,
    voicesCount: function () { return voices.length; }
  };
})();
