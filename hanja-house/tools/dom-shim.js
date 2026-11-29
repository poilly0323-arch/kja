/* tools/dom-shim.js — quickjs에서 app.js를 돌리기 위한 아주 작은 DOM 흉내
   화면을 실제로 그리지 않고, app.js가 만든 HTML 문자열만 모읍니다. */
(function () {
  'use strict';
  var G = globalThis;
  var store = G.__SEED_STORE__ || {};

  function El(id) {
    this.id = id || '';
    this.innerHTML = '';
    this.textContent = '';
    this.value = '';
    this.style = {};
    this.dataset = {};
    this.classList = {
      add: function () {}, remove: function () {}, toggle: function () {},
      contains: function () { return false; }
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
  G.setTimeout = function (fn) { try { if (typeof fn === 'function') fn(); } catch (e) {} return 0; };
  G.clearTimeout = function () {};
  G.scrollTo = function () {};
  G.window = G;
})();
