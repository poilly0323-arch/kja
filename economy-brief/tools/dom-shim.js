/* tools/dom-shim.js — quickjs에서 app.js를 돌리기 위한 최소 DOM 흉내.
   실제 화면을 그리지 않고, app.js가 만든 HTML 문자열과 상태만 확인합니다. */
(function () {
  'use strict';

  var G = globalThis;
  var nodes = {};
  var store = G.__SEED_STORE__ || {};
  var listeners = { click: [], keydown: [], DOMContentLoaded: [], load: [], error: [], unhandledrejection: [] };

  function makeEl(id) {
    var classes = {};
    var attrs = {};
    var e = {
      id: id || '',
      innerHTML: '',
      textContent: '',
      value: '',
      className: '',
      style: {},
      parentNode: null,
      children: [],
      scrollTop: 0,
      classList: {
        add: function (c) { classes[c] = true; },
        remove: function (c) { delete classes[c]; },
        toggle: function (c, on) {
          if (on === undefined) on = !classes[c];
          if (on) classes[c] = true; else delete classes[c];
          return !!classes[c];
        },
        contains: function (c) { return !!classes[c]; }
      },
      getAttribute: function (n) { return attrs[n] != null ? String(attrs[n]) : null; },
      setAttribute: function (n, v) { attrs[n] = v; },
      removeAttribute: function (n) { delete attrs[n]; },
      addEventListener: function () {},
      removeEventListener: function () {},
      appendChild: function () {},
      removeChild: function () {},
      querySelector: function () { return null; },
      querySelectorAll: function () { return []; },
      getBoundingClientRect: function () { return { top: 0, left: 0, width: 0, height: 0 }; },
      focus: function () {},
      blur: function () {},
      scrollIntoView: function () {},
      select: function () {}
    };
    return e;
  }

  function byId(id) {
    if (!nodes[id]) nodes[id] = makeEl(id);
    return nodes[id];
  }

  var document = {
    readyState: 'complete',
    hidden: false,
    visibilityState: 'visible',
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
    removeEventListener: function () {},
    execCommand: function () { return true; }
  };

  var localStorage = {
    getItem: function (k) {
      var v = Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null;
      return v == null ? null : String(v);
    },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; },
    clear: function () { store = {}; }
  };

  G.window = G;
  G.document = document;
  G.localStorage = localStorage;
  G.navigator = { clipboard: { writeText: function () { return { then: function () { return { catch: function () {} }; } }; } } };
  G.scrollTo = function () {};
  G.pageYOffset = 0;
  G.console = G.console || { log: function () {}, warn: function () {}, error: function () {} };

  G.setTimeout = function () { return 0; };
  G.clearTimeout = function () {};
  G.__intervals = [];
  G.setInterval = function (fn) { G.__intervals.push(fn); return G.__intervals.length; };
  G.clearInterval = function (id) { if (id) G.__intervals[id - 1] = null; };

  G.__tick = function (n) {
    n = n || 1;
    for (var i = 0; i < n; i++) {
      G.__intervals.forEach(function (fn) {
        if (!fn) return;
        try { fn(); } catch (e) { G.__errs.push('tick -> ' + (e && e.message ? e.message : e)); }
      });
    }
  };

  G.__errs = [];
  G.__store = store;
  G.__listeners = listeners;
  G.__el = byId;
  G.__html = function (id) { return byId(id).innerHTML || ''; };
  G.__fire = function (type, ev) {
    (listeners[type] || []).forEach(function (fn) {
      try { fn(ev || {}); } catch (e) { G.__errs.push(type + ' -> ' + (e && e.message ? e.message : e)); }
    });
  };
})();
