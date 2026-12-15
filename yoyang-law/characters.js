/* characters.js — 요양법 공부 친구들 (직접 그린 오리지널 SVG 캐릭터) */
(function () {
  'use strict';

  var CHARS = {
    dami: { name: '담이', role: '법전 요정', line: '조문은 한 줄씩, 소리 내서 읽으면 외워져요.' },
    boram: { name: '보람', role: '숫자 장인', line: '30일·60일·90일, 묶어서 외우면 안 헷갈려요!' },
    nuri: { name: '누리', role: '간호 요정', line: '틀린 문제는 내가 붙잡아 둘게요.' },
    kong: { name: '콩이', role: '응원 담당', line: '오늘도 한 조문만 더! 같이 가요~' }
  };

  function face(cx, cy, opts) {
    var o = opts || {};
    var eye = o.sleep ? '#7a5c53' : '#4a3730';
    var s = '';
    if (o.sleep) {
      s += '<path d="M' + (cx - 12) + ' ' + cy + ' q4 5 8 0" stroke="' + eye + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
      s += '<path d="M' + (cx + 4) + ' ' + cy + ' q4 5 8 0" stroke="' + eye + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    } else {
      s += '<ellipse cx="' + (cx - 8) + '" cy="' + cy + '" rx="3.1" ry="3.8" fill="' + eye + '"/>';
      s += '<ellipse cx="' + (cx + 8) + '" cy="' + cy + '" rx="3.1" ry="3.8" fill="' + eye + '"/>';
      s += '<circle cx="' + (cx - 6.8) + '" cy="' + (cy - 1.4) + '" r="1.1" fill="#fff"/>';
      s += '<circle cx="' + (cx + 9.2) + '" cy="' + (cy - 1.4) + '" r="1.1" fill="#fff"/>';
    }
    s += '<ellipse cx="' + (cx - 15) + '" cy="' + (cy + 8) + '" rx="4.6" ry="2.8" fill="#ffb8c8" opacity=".72"/>';
    s += '<ellipse cx="' + (cx + 15) + '" cy="' + (cy + 8) + '" rx="4.6" ry="2.8" fill="#ffb8c8" opacity=".72"/>';
    if (o.mouth === 'o') {
      s += '<ellipse cx="' + cx + '" cy="' + (cy + 9) + '" rx="3" ry="3.4" fill="#f08098"/>';
    } else {
      s += '<path d="M' + (cx - 4) + ' ' + (cy + 7) + ' q4 4.5 8 0" stroke="#e2798f" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  var ART = {
    /* 담이 — 법전을 안은 고양이 */
    dami: function () {
      return '' +
        '<ellipse cx="50" cy="86" rx="24" ry="5" fill="#f1ddd2" opacity=".55"/>' +
        '<path d="M32 44 L26 26 L44 34 Z" fill="#ffd9c6" stroke="#f0bfa8" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M68 44 L74 26 L56 34 Z" fill="#ffd9c6" stroke="#f0bfa8" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="55" r="27" fill="#ffe7d8" stroke="#f0c9b4" stroke-width="1.4"/>' +
        '<path d="M25 47 q7 -12 18 -13" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85"/>' +
        face(50, 55, {}) +
        '<path d="M46 63 h8 l-4 4 z" fill="#f3a7bb"/>' +
        '<rect x="33" y="76" width="34" height="15" rx="4" fill="#8fb7e8" stroke="#6f9bd0" stroke-width="1.2"/>' +
        '<path d="M36 80h28M36 84h28" stroke="#e8f1ff" stroke-width="1.4" stroke-linecap="round"/>' +
        '<rect x="27" y="74" width="6" height="17" rx="2.4" fill="#6f9bd0"/>' +
        '<rect x="67" y="74" width="6" height="17" rx="2.4" fill="#6f9bd0"/>' +
        '<circle cx="72" cy="42" r="3.4" fill="#ffd36e" stroke="#e6b34f" stroke-width="1"/>';
    },
    /* 보람 — 안경 쓴 다람쥐 */
    boram: function () {
      return '' +
        '<ellipse cx="50" cy="87" rx="23" ry="5" fill="#f1ddd2" opacity=".55"/>' +
        '<path d="M74 46 q16 -4 14 -18 q-2 -10 -12 -6 q-8 4 -4 14 z" fill="#f6c9a8" stroke="#e0ad8b" stroke-width="1.2"/>' +
        '<circle cx="50" cy="57" r="26" fill="#ffe0c2" stroke="#e8b998" stroke-width="1.4"/>' +
        '<ellipse cx="50" cy="66" rx="16" ry="12" fill="#fff3e6"/>' +
        face(50, 54, {}) +
        '<circle cx="42" cy="54" r="8.6" fill="none" stroke="#b98b6a" stroke-width="2"/>' +
        '<circle cx="58" cy="54" r="8.6" fill="none" stroke="#b98b6a" stroke-width="2"/>' +
        '<path d="M50 54h1.5" stroke="#b98b6a" stroke-width="2"/>' +
        '<ellipse cx="50" cy="65" rx="3.2" ry="2.4" fill="#e08a9c"/>' +
        '<path d="M34 79 q16 10 32 0" stroke="#f0b58f" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<circle cx="31" cy="72" r="4" fill="#ffd36e" stroke="#e0a83f" stroke-width="1"/>';
    },
    /* 누리 — 간호 모자를 쓴 토끼 */
    nuri: function () {
      return '' +
        '<ellipse cx="50" cy="87" rx="23" ry="5" fill="#f1ddd2" opacity=".55"/>' +
        '<ellipse cx="36" cy="30" rx="7" ry="19" fill="#ffe7ef" stroke="#f0c2d2" stroke-width="1.3" transform="rotate(-12 36 30)"/>' +
        '<ellipse cx="64" cy="30" rx="7" ry="19" fill="#ffe7ef" stroke="#f0c2d2" stroke-width="1.3" transform="rotate(12 64 30)"/>' +
        '<circle cx="50" cy="57" r="26" fill="#fff3f7" stroke="#f2cbdb" stroke-width="1.4"/>' +
        face(50, 56, {}) +
        '<ellipse cx="50" cy="66" rx="3.4" ry="2.6" fill="#f192ad"/>' +
        '<path d="M37 33 q13 -12 26 0 q-13 6 -26 0z" fill="#ffffff" stroke="#e9c3d2" stroke-width="1.2"/>' +
        '<path d="M50 25 v8 M46 29 h8" stroke="#f08fae" stroke-width="2.2" stroke-linecap="round"/>' +
        '<path d="M40 78 q10 7 20 0" stroke="#f2b9c9" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    },
    /* 콩이 — 강아지 */
    kong: function () {
      return '' +
        '<ellipse cx="50" cy="87" rx="23" ry="5" fill="#f1ddd2" opacity=".55"/>' +
        '<ellipse cx="24" cy="54" rx="8" ry="14" fill="#e7c7a5" stroke="#d6b08c" stroke-width="1.2" transform="rotate(-18 24 54)"/>' +
        '<ellipse cx="76" cy="54" rx="8" ry="14" fill="#e7c7a5" stroke="#d6b08c" stroke-width="1.2" transform="rotate(18 76 54)"/>' +
        '<circle cx="50" cy="56" r="26" fill="#fbe7cd" stroke="#e7c8a4" stroke-width="1.4"/>' +
        '<ellipse cx="50" cy="66" rx="13" ry="10" fill="#fff7ec"/>' +
        face(50, 54, {}) +
        '<ellipse cx="50" cy="62" rx="3.6" ry="2.8" fill="#7a5c53"/>' +
        '<path d="M50 65 v4 M46 70 q4 3 8 0" stroke="#b98b6a" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
        '<path d="M41 38 q9 -6 18 0" stroke="#e5a95f" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>';
    }
  };

  window.YOYANG_CHARS = CHARS;

  window.characterSVG = function (opts) {
    var o = opts || {};
    var id = ART[o.id] ? o.id : 'dami';
    var size = o.size || 80;
    return '<svg class="ychar" viewBox="0 0 100 100" width="' + size + '" height="' + size +
      '" role="img" aria-label="' + CHARS[id].name + '">' + ART[id]() + '</svg>';
  };

  window.characterById = function (id) {
    return CHARS[id] ? Object.assign({ id: id }, CHARS[id]) : Object.assign({ id: 'dami' }, CHARS.dami);
  };
})();
