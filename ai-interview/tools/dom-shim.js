/* tools/dom-shim.js — quickjs에서 app.js를 돌리기 위한 최소 브라우저 흉내.
   실제 화면을 그리지 않고, app.js가 만든 HTML 문자열과 상태만 확인합니다.
   Blob · URL · indexedDB(메모리 가짜 DB) · setInterval/__tick 을 함께 흉내 냅니다. */
(function () {
  'use strict';

  var G = globalThis;
  var nodes = {};
  var store = G.__SEED_STORE__ || {};
  var listeners = { click: [], change: [], input: [], keydown: [], DOMContentLoaded: [], error: [], unhandledrejection: [] };

  G.__downloads = [];
  G.__gumCalls = [];

  function makeEl(tag, id) {
    var classes = {};
    var attrs = {};
    var e = {
      tagName: String(tag || 'div').toUpperCase(),
      id: id || '',
      innerHTML: '',
      textContent: '',
      value: '',
      className: '',
      href: '',
      download: '',
      srcObject: null,
      playbackRate: 1,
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
      focus: function () {},
      blur: function () {},
      scrollIntoView: function () {},
      select: function () {},
      play: function () { return Promise.resolve(); },
      pause: function () {},
      click: function () {
        if (String(tag).toLowerCase() === 'a') {
          G.__downloads.push({ href: e.href, download: e.download });
        }
      }
    };
    return e;
  }
  G.__makeEl = makeEl;

  function byId(id) {
    if (!nodes[id]) nodes[id] = makeEl('div', id);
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
  G.navigator = {
    clipboard: { writeText: function () { return { then: function () { return { catch: function () {} }; } }; } }
  };
  G.scrollTo = function () {};
  G.console = G.console || { log: function () {}, warn: function () {}, error: function () {} };

  /* 타이머 */
  G.__timeouts = [];
  G.setTimeout = function (fn) { G.__timeouts.push(fn); return G.__timeouts.length; };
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

  /* Blob / URL */
  G.Blob = function (parts, opts) {
    this.parts = parts || [];
    this.type = (opts && opts.type) || '';
    var total = 0;
    this.parts.forEach(function (p) { total += Number(p && p.size != null ? p.size : (p && p.byteLength) || 0) || 0; });
    this.size = total;
  };
  var objN = 0;
  G.URL = {
    createObjectURL: function () { objN++; return 'blob:mock/' + objN; },
    revokeObjectURL: function () {}
  };

  /* 가짜 IndexedDB — 한 개의 메모리 저장소(recordings)로 충분합니다. */
  (function () {
    var stores = {};
    function later(fn) { Promise.resolve().then(fn); }
    function mkReq() { return { result: undefined, error: null, onsuccess: null, onerror: null }; }
    var db = {
      objectStoreNames: {
        contains: function (n) { return !!stores[n]; }
      },
      createObjectStore: function (n) {
        if (!stores[n]) stores[n] = {};
        return { createIndex: function () {} };
      },
      transaction: function (name, mode) {
        var tx = { oncomplete: null, onerror: null, onabort: null, error: null };
        tx.objectStore = function (n) {
          var st = stores[n] || (stores[n] = {});
          function done(r, val) {
            later(function () {
              r.result = val;
              if (typeof r.onsuccess === 'function') r.onsuccess({ target: r });
              later(function () { if (typeof tx.oncomplete === 'function') tx.oncomplete({}); });
            });
          }
          return {
            put: function (v) { var r = mkReq(); later(function () { st[v.id] = v; done(r, v.id); }); return r; },
            getAll: function () {
              var r = mkReq();
              later(function () {
                var arr = [];
                Object.keys(st).forEach(function (k) { arr.push(st[k]); });
                done(r, arr);
              });
              return r;
            },
            'delete': function (k) { var r = mkReq(); later(function () { delete st[k]; done(r, undefined); }); return r; }
          };
        };
        return tx;
      }
    };
    G.indexedDB = {
      open: function (name, ver) {
        var r = mkReq();
        r.onupgradeneeded = null;
        r.onblocked = null;
        later(function () {
          r.result = db;
          if (!stores['recordings'] && typeof r.onupgradeneeded === 'function') {
            r.onupgradeneeded({ target: r });
          }
          if (typeof r.onsuccess === 'function') r.onsuccess({ target: r });
        });
        return r;
      }
    };
  })();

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
