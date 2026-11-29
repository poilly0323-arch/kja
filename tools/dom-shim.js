/* tools/dom-shim.js — quickjs에서 app.js를 돌리기 위한 아주 작은 DOM/브라우저 흉내
   실제 화면을 그리지 않고, app.js가 만든 HTML 문자열과 상태만 확인합니다. */
(function () {
  'use strict';

  var G = globalThis;
  var nodes = {};
  var store = G.__SEED_STORE__ || {};

  function makeEl(id) {
    var cls = {};
    var e = {
      id: id || '',
      innerHTML: '',
      textContent: '',
      value: '',
      style: {},
      children: [],
      classList: {
        add: function (c) { cls[c] = true; },
        remove: function (c) { delete cls[c]; },
        toggle: function (c, on) {
          if (on === undefined) on = !cls[c];
          if (on) cls[c] = true; else delete cls[c];
          return !!cls[c];
        },
        contains: function (c) { return !!cls[c]; }
      },
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      appendChild: function () {},
      removeChild: function () {},
      addEventListener: function () {},
      scrollIntoView: function () {},
      select: function () {},
      focus: function () {},
      setAttribute: function () {},
      getAttribute: function () { return null; }
    };
    return e;
  }

  function byId(id) { if (!nodes[id]) nodes[id] = makeEl(id); return nodes[id]; }

  var listeners = { click: [], keydown: [] };

  var document = {
    readyState: 'complete',
    hidden: false,
    title: '',
    documentElement: makeEl('html'),
    body: makeEl('body'),
    getElementById: byId,
    querySelector: function (sel) {
      if (sel && sel.charAt(0) === '#') return byId(sel.slice(1));
      return null;
    },
    querySelectorAll: function () { return []; },
    createElement: function (tag) { return makeEl(tag); },
    addEventListener: function (type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    execCommand: function () { return true; }
  };

  var localStorage = {
    getItem: function (k) {
      var v = Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
      return v == null ? null : String(v);
    },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };

  G.window = G;
  G.document = document;
  G.localStorage = localStorage;
  G.navigator = { clipboard: { writeText: function () { return { then: function () { return { catch: function () {} }; } }; } } };
  G.scrollTo = function () {};
  G.pageYOffset = 0;
  /* 실제 타이머는 두지 않아요 — 테스트에서는 순서대로 진행되도록 쿠에만 담아 둡니다 */
  G.setTimeout = function () { return 0; };
  G.clearTimeout = function () {};
  G.__errs = [];
  G.__store = store;
  G.__listeners = listeners;

  /* 테스트에서 화면 요소를 직접 읽고 쓰기 위한 도우미 */
  G.__el = byId;
  G.__fire = function (kind, attrs) {
    var self = {
      classList: { contains: function () { return false; }, add: function () {}, remove: function () {}, toggle: function () {} },
      getAttribute: function (n) { return attrs && attrs[n] != null ? String(attrs[n]) : null; },
      closest: function (sel) { return sel === kind ? self : null; }
    };
    var ev = { target: self };
    (listeners.click || []).forEach(function (fn) {
      try { fn(ev); } catch (e) { G.__errs.push('click ' + kind + ' -> ' + (e && e.message ? e.message : e)); }
    });
  };

  G.__html = function (id) { return byId(id).innerHTML || ''; };
})();
