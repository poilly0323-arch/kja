/* tools/dom-shim.js — quickjs에서 app.js를 돌리기 위한 아주 작은 DOM 흉내
   실제로 그리지 않고, app.js가 만든 HTML 문자열만 모읍니다. */
(function () {
  'use strict';
  var G = globalThis;
  var store = G.__SEED_STORE__ || {};

  function El(id) {
    var self = this;
    this.id = id || '';
    this.innerHTML = '';
    this.textContent = '';
    this.value = '';
    this.style = {};
    this.dataset = {};
    this._cls = {};
    this.classList = {
      add: function (c) { self._cls[c] = 1; },
      remove: function (c) { delete self._cls[c]; },
      toggle: function (c) { if (self._cls[c]) delete self._cls[c]; else self._cls[c] = 1; },
      contains: function (c) { return !!self._cls[c]; }
    };
  }
  El.prototype.addEventListener = function () {};
  El.prototype.removeEventListener = function () {};
  El.prototype.querySelector = function () { return null; };
  El.prototype.querySelectorAll = function () { return []; };
  El.prototype.appendChild = function () {};
  El.prototype.removeChild = function () {};
  El.prototype.setAttribute = function (k, v) { this['attr_' + k] = v; };
  El.prototype.getAttribute = function (k) { return this['attr_' + k] === undefined ? null : this['attr_' + k]; };
  El.prototype.closest = function () { return null; };
  El.prototype.select = function () {};
  El.prototype.focus = function () {};
  El.prototype.scrollIntoView = function () {};
  El.prototype.setSelectionRange = function () {};

  var els = {};
  G.document = {
    readyState: 'complete',
    body: new El('body'),
    getElementById: function (id) { if (!els[id]) els[id] = new El(id); return els[id]; },
    addEventListener: function () {},
    removeEventListener: function () {},
    querySelector: function () { return null; },
    querySelectorAll: function () { return []; },
    createElement: function (tag) { return new El(tag); }
  };
  G.__els = els;
  G.localStorage = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(store, k) ? store[k] : null; },
    setItem: function (k, v) { store[k] = String(v); },
    removeItem: function (k) { delete store[k]; }
  };
  G.location = { hash: '', href: 'http://localhost/yoyang-law/', pathname: '/yoyang-law/' };
  G.navigator = { serviceWorker: null };
  G.__timers = [];
  G.setTimeout = function (fn) { G.__timers.push(fn); return G.__timers.length; };
  G.clearTimeout = function () {};
  G.setInterval = function () { return 1; };
  G.clearInterval = function () {};
  G.__flushTimers = function () {
    var list = G.__timers.slice();
    G.__timers.length = 0;
    list.forEach(function (fn) { try { if (typeof fn === 'function') fn(); } catch (e) { G.__SHIM_TIMER_ERR = String(e); } });
    return list.length;
  };
  G.scrollTo = function () {};
  G.scrollY = 0;
  G.window = G;
})();
