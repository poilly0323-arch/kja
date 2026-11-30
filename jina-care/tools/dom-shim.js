/* tools/dom-shim.js — quickjs에서 app.js를 그대로 돌려 보기 위한 아주 작은 DOM 흉내
   화면을 그리고, 클릭 핸들러까지 실제로 태워 봅니다. (검증 전용) */
(function (G) {
  'use strict';

  var store = {};
  var listeners = {};

  function El(sel) {
    this.sel = sel;
    this.id = sel && sel.charAt(0) === '#' ? sel.slice(1) : '';
    this.innerHTML = '';
    this.textContent = '';
    this.value = '';
    this.style = {};
    this.dataset = {};
    this.attrs = {};
    var cls = {};
    this.classList = {
      add: function (c) { cls[c] = 1; },
      remove: function (c) { delete cls[c]; },
      toggle: function (c, v) {
        if (v === undefined) { if (cls[c]) delete cls[c]; else cls[c] = 1; }
        else if (v) cls[c] = 1; else delete cls[c];
      },
      contains: function (c) { return !!cls[c]; }
    };
  }
  El.prototype.setAttribute = function (k, v) { this.attrs[k] = String(v); };
  El.prototype.getAttribute = function (k) { return this.attrs[k] === undefined ? null : this.attrs[k]; };
  El.prototype.removeAttribute = function (k) { delete this.attrs[k]; };
  El.prototype.querySelector = function (sel) { return q(sel); };
  El.prototype.querySelectorAll = function () { return []; };
  El.prototype.addEventListener = function () { };
  El.prototype.getBoundingClientRect = function () { return { top: 9999, bottom: 9999, height: 0 }; };
  El.prototype.closest = function () { return null; };
  El.prototype.focus = function () { };
  El.prototype.offsetTop = 0;

  function q(sel) {
    if (!store[sel]) store[sel] = new El(sel);
    return store[sel];
  }

  G.document = {
    readyState: 'complete',
    querySelector: function (s) { return q(s); },
    querySelectorAll: function (s) { return store['__all__' + s] || []; },
    getElementById: function (id) { return q('#' + id); },
    createElement: function () { return new El('created'); },
    addEventListener: function (t, f) { (listeners[t] = listeners[t] || []).push(f); },
    documentElement: new El('html'),
    body: new El('body')
  };

  G.window = G;
  G.addEventListener = function () { };
  G.localStorage = {
    _d: {},
    getItem: function (k) { return this._d[k] === undefined ? null : this._d[k]; },
    setItem: function (k, v) { this._d[k] = String(v); },
    removeItem: function (k) { delete this._d[k]; }
  };
  G.setTimeout = function () { return 0; };
  G.clearTimeout = function () { };
  G.setInterval = function () { return 0; };
  G.clearInterval = function () { };
  G.scrollTo = function () { };
  G.navigator = { vibrate: function () { }, userAgent: 'verify-shim' };
  G.confirm = function () { return true; };

  G.__shim = {
    el: q,
    store: store,
    listeners: listeners,
    makeEl: function (sel) { return new El(sel); },
    setList: function (sel, arr) { store['__all__' + sel] = arr; },
    click: function (act, attrs) {
      var node = {
        getAttribute: function (k) {
          if (k === 'data-act') return act;
          return attrs && attrs[k] !== undefined ? String(attrs[k]) : null;
        },
        closest: function (sel) { return String(sel) === '[data-act]' ? node : null; }
      };
      (listeners.click || []).forEach(function (f) { f({ target: node }); });
    },
    input: function (selector, value, dataset) {
      var node = q(selector);
      node.value = value;
      if (dataset) node.dataset = dataset;
      (listeners.input || []).forEach(function (f) { f({ target: node }); });
    },
    clickTab: function (id) {
      var node = {
        getAttribute: function (k) { return k === 'data-tab' ? id : null; },
        closest: function (sel) { return String(sel) === '[data-tab]' ? node : null; }
      };
      (listeners.click || []).forEach(function (f) {
        f({ target: node, preventDefault: function () { } });
      });
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
