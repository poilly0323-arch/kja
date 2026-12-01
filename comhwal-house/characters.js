/* characters.js — 컴활 하우스 오리지널 동물 친구 8명 · 반려동물 8종 · 가구 10종 · 우리 집(외관 6단계 · 공부방) SVG
   저작권 안전: 모든 그림은 이 앱을 위해 새로 그린 오리지널 도형 캐릭터입니다.
   캐릭터는 120×140 캔버스, 발끝(y=137) 기준으로 머리(y=62, r=36)·몸통(y=112) 좌표를 공유합니다. */
(function () {
  'use strict';

  var UID = 0;
  function uid(p) { UID += 1; return (p || 'h') + UID; }
  function n1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function sh(hex, amt) {
    var h = String(hex || '#888888').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    function f(v) {
      var n = amt >= 0 ? v + (255 - v) * amt : v * (1 + amt);
      n = Math.max(0, Math.min(255, Math.round(n)));
      return ('0' + n.toString(16)).slice(-2);
    }
    return '#' + f(r) + f(g) + f(b);
  }
  var EYE = '#4a3a33';

  /* ---------------- 캐릭터 정의 ---------------- */
  var CHARACTERS = [
    {
      id: 'popo', name: '포포', role: '흑백 판다', kind: 'panda',
      tag: '느긋하게 오답을 정리하는 판다', body: '#fffdf8', shade: '#e3d9cc', ear: '#3d3835',
      cheek: '#ffc0cc', accent: '#6fc2a4', acc: 'glasses'
    },
    {
      id: 'lala', name: '라라', role: '살구빛 여우', kind: 'fox',
      tag: '함수 문제만 보면 눈이 반짝이는 여우', body: '#ffd2ab', shade: '#e8b183', ear: '#ffc196',
      cheek: '#ff9cb0', accent: '#ef8a5c', acc: 'bow'
    },
    {
      id: 'bori', name: '보리', role: '크림 햄스터', kind: 'hamster',
      tag: '볼주머니에 단축키를 넣고 다니는 햄스터', body: '#f8dfb3', shade: '#ddbd8b', ear: '#ffdda6',
      cheek: '#ffb1a6', accent: '#d9a441', acc: 'pencil'
    },
    {
      id: 'dubu', name: '두부', role: '노란 아기 오리', kind: 'duck',
      tag: '셀 참조를 첨벙첨벙 헤엄치는 오리', body: '#ffe985', shade: '#edcf58', ear: '#ffe14f',
      cheek: '#ffabab', accent: '#f2a93b', acc: 'sprout'
    },
    {
      id: 'momo', name: '모모', role: '연갈색 아기 사슴', kind: 'deer',
      tag: '차트를 숲처럼 그려 내는 사슴', body: '#e9d0b0', shade: '#d2b28a', ear: '#ffd8c0',
      cheek: '#f7a89f', accent: '#b98a5c', acc: 'scarf'
    },
    {
      id: 'kongi', name: '콩이', role: '민트 개구리', kind: 'frog',
      tag: 'SQL을 폴짝폴짝 따라가는 개구리', body: '#b9ebc9', shade: '#93d3a7', ear: '#a6e0b6',
      cheek: '#ffb0c4', accent: '#6cc08c', acc: 'headphone'
    },
    {
      id: 'ruru', name: '루루', role: '라벤더 토끼', kind: 'rabbit',
      tag: '정규화 단계를 세는 토끼', body: '#e8dfff', shade: '#ccbdf1', ear: '#f6c3da',
      cheek: '#ffb0c8', accent: '#a68ce0', acc: 'star'
    },
    {
      id: 'buong', name: '부엉', role: '회갈색 아기 올빼미', kind: 'owl',
      tag: '밤새 도감을 읽는 올빼미', body: '#dccbaf', shade: '#bfa98c', ear: '#cdb795',
      cheek: '#f0b6a0', accent: '#9c7b52', acc: 'cap'
    }
  ];

  function byId(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  /* ---------------- 얼굴 ---------------- */
  function oneEye(x, ey, color) {
    var c = color || EYE;
    return '<ellipse cx="' + x + '" cy="' + ey + '" rx="6.6" ry="8.2" fill="' + c + '"/>' +
      '<circle cx="' + n1(x + 2.4) + '" cy="' + n1(ey - 3.4) + '" r="2.7" fill="#ffffff"/>' +
      '<circle cx="' + n1(x - 2) + '" cy="' + n1(ey + 3.6) + '" r="1.4" fill="#ffffff" opacity="0.85"/>';
  }
  function bigEyes(lx, rx, ey) { return oneEye(lx, ey) + oneEye(rx, ey); }
  function arcEye(x, ey) {
    return '<path d="M' + (x - 6) + ' ' + ey + ' q6 -7 12 0" stroke="' + EYE + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
  }
  function lineEye(x, ey) {
    return '<path d="M' + (x - 6) + ' ' + ey + ' h12" stroke="' + EYE + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
  }
  function heartEye(x, ey) {
    return '<path d="M' + x + ' ' + (ey + 5) + ' c-7 -5 -8 -11 -4 -12.6 c2 -0.9 3.6 0.6 4 2 c0.4 -1.4 2 -2.9 4 -2 c4 1.6 3 7.6 -4 12.6 z" fill="#ff7f9f"/>';
  }

  function faceSVG(c, mood) {
    var m = mood || 'happy';
    var ey = 68;
    var lx = 46, rx = 74;
    var out = '';

    if (c.kind !== 'frog') {
      if (m === 'joy') out += arcEye(lx, ey) + arcEye(rx, ey);
      else if (m === 'sleep') out += lineEye(lx, ey) + lineEye(rx, ey);
      else if (m === 'love') out += heartEye(lx, ey) + heartEye(rx, ey);
      else if (m === 'wink') out += arcEye(lx, ey) + oneEye(rx, ey);
      else out += bigEyes(lx, rx, ey);
    }

    // 볼터치
    out += '<ellipse cx="33" cy="80" rx="6.4" ry="4" fill="' + c.cheek + '" opacity="0.72"/>' +
      '<ellipse cx="87" cy="80" rx="6.4" ry="4" fill="' + c.cheek + '" opacity="0.72"/>';

    // 부리 (오리)
    if (c.kind === 'duck') {
      out += '<path d="M50 81 q10 -3 20 0 q-2 9 -10 9 q-8 0 -10 -9 z" fill="#f7a636" stroke="#e08f1f" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M52 85 q8 2 16 0" stroke="#e08f1f" stroke-width="1.1" fill="none"/>';
      return out;
    }
    // 부리 (올빼미)
    if (c.kind === 'owl') {
      out += '<path d="M54 79 L66 79 L60 89 Z" fill="#f2b23e" stroke="#d9952a" stroke-width="1.4" stroke-linejoin="round"/>';
      return out;
    }
    // 코 (사슴·여우·강아지 계열)
    if (c.kind === 'deer' || c.kind === 'fox') {
      out += '<ellipse cx="60" cy="80" rx="4.2" ry="3.2" fill="' + sh(c.shade, -0.18) + '"/>';
    }

    if (m === 'joy') {
      out += '<path d="M52 83 q8 10 16 0 q-8 7 -16 0 z" fill="#e2748a" stroke="#e2748a" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="87" rx="3.4" ry="2" fill="#ffb3c0"/>';
    } else if (m === 'sleep') {
      out += '<ellipse cx="60" cy="85" rx="2.6" ry="3" fill="#e2748a"/>';
    } else if (m === 'love') {
      out += '<path d="M54 83 q6 7 12 0" stroke="#c96b7c" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    } else if (m === 'wink') {
      out += '<path d="M54 83 q6 6 12 0" stroke="#c96b7c" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    } else {
      out += '<path d="M55 83 q5 5 10 0" stroke="#c96b7c" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    }
    return out;
  }

  /* ---------------- 귀 · 뿔 · 꼬리 ---------------- */
  function earsSVG(c) {
    var k = c.kind, out = '';
    if (k === 'panda') {
      out += '<circle cx="30" cy="31" r="14" fill="' + c.ear + '"/>' +
        '<circle cx="90" cy="31" r="14" fill="' + c.ear + '"/>';
    } else if (k === 'fox') {
      out += '<path d="M27 46 L23 12 L55 30 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M32 40 L30 20 L49 31 Z" fill="' + c.ear + '"/>' +
        '<path d="M93 46 L97 12 L65 30 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M88 40 L90 20 L71 31 Z" fill="' + c.ear + '"/>';
    } else if (k === 'hamster') {
      out += '<circle cx="33" cy="33" r="11" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="33" cy="34" r="5.6" fill="' + c.ear + '"/>' +
        '<circle cx="87" cy="33" r="11" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="87" cy="34" r="5.6" fill="' + c.ear + '"/>';
    } else if (k === 'duck') {
      out += '<path d="M54 28 q-8 -14 1 -18 q1 9 7 10 q7 1 7 9" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M80 32 q8 -9 13 -2 q-8 0 -10 6" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>';
    } else if (k === 'deer') {
      out += '<g stroke="' + c.accent + '" stroke-width="4" stroke-linecap="round" fill="none">' +
        '<path d="M40 30 L34 8"/><path d="M34 16 L24 10"/><path d="M36 23 L27 20"/>' +
        '<path d="M80 30 L86 8"/><path d="M86 16 L96 10"/><path d="M84 23 L93 20"/></g>' +
        '<g transform="rotate(-26 28 54)"><ellipse cx="28" cy="54" rx="9.5" ry="16" fill="' + c.ear + '" stroke="' + c.shade + '" stroke-width="2"/></g>' +
        '<g transform="rotate(26 92 54)"><ellipse cx="92" cy="54" rx="9.5" ry="16" fill="' + c.ear + '" stroke="' + c.shade + '" stroke-width="2"/></g>';
    } else if (k === 'frog') {
      out += '<circle cx="40" cy="31" r="14" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="80" cy="31" r="14" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="40" cy="31" r="8.4" fill="#ffffff"/>' +
        '<circle cx="80" cy="31" r="8.4" fill="#ffffff"/>' +
        '<circle cx="41" cy="32" r="4.6" fill="' + EYE + '"/><circle cx="81" cy="32" r="4.6" fill="' + EYE + '"/>' +
        '<circle cx="42.6" cy="30" r="1.6" fill="#ffffff"/><circle cx="82.6" cy="30" r="1.6" fill="#ffffff"/>';
    } else if (k === 'rabbit') {
      out += '<g transform="rotate(-12 45 20)"><ellipse cx="45" cy="20" rx="10.5" ry="23" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<ellipse cx="45" cy="21" rx="5.4" ry="16" fill="' + c.ear + '"/></g>' +
        '<g transform="rotate(12 75 20)"><ellipse cx="75" cy="20" rx="10.5" ry="23" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<ellipse cx="75" cy="21" rx="5.4" ry="16" fill="' + c.ear + '"/></g>';
    } else if (k === 'owl') {
      out += '<path d="M31 34 L26 13 L48 26 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M89 34 L94 13 L72 26 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>';
    }
    return out;
  }

  function headDecoSVG(c) {
    var k = c.kind, out = '';
    if (k === 'panda') {
      out += '<ellipse cx="46" cy="67" rx="11.5" ry="13" fill="' + c.ear + '" transform="rotate(-8 46 67)"/>' +
        '<ellipse cx="74" cy="67" rx="11.5" ry="13" fill="' + c.ear + '" transform="rotate(8 74 67)"/>' +
        '<ellipse cx="46" cy="68" rx="6.8" ry="8.2" fill="#fffaf6" opacity="0.95"/>' +
        '<ellipse cx="74" cy="68" rx="6.8" ry="8.2" fill="#fffaf6" opacity="0.95"/>';
    }
    if (k === 'owl') {
      out += '<circle cx="46" cy="66" r="15" fill="#fff8ec" stroke="' + c.shade + '" stroke-width="1.6"/>' +
        '<circle cx="74" cy="66" r="15" fill="#fff8ec" stroke="' + c.shade + '" stroke-width="1.6"/>';
    }
    if (k === 'fox') {
      out += '<path d="M44 79 q16 14 32 0 q-6 12 -16 12 q-10 0 -16 -12 z" fill="#fff6ec" opacity="0.95"/>';
    }
    if (k === 'deer') {
      out += '<circle cx="40" cy="50" r="3" fill="#fff4e2" opacity="0.85"/><circle cx="80" cy="50" r="3" fill="#fff4e2" opacity="0.85"/>' +
        '<circle cx="60" cy="40" r="2.6" fill="#fff4e2" opacity="0.85"/>';
    }
    return out;
  }

  function tailSVG(c) {
    var k = c.kind;
    if (k === 'fox') {
      return '<path d="M86 116 q34 -6 28 -40 q-4 -18 -18 -14 q10 8 8 22 q-2 20 -20 24 z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M96 96 q8 -18 2 -28" stroke="#fff6ec" stroke-width="7" fill="none" stroke-linecap="round" opacity="0.9"/>';
    }
    if (k === 'hamster') {
      return '<circle cx="90" cy="118" r="7" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    }
    if (k === 'deer') {
      return '<path d="M88 112 q12 -2 10 -12 q-1 -7 -7 -6 q5 5 2 10 q-2 5 -8 5 z" fill="#fff4e2" stroke="' + c.shade + '" stroke-width="1.6"/>';
    }
    if (k === 'rabbit') {
      return '<circle cx="92" cy="118" r="7.5" fill="#fffaff" stroke="' + c.shade + '" stroke-width="1.8"/>';
    }
    return '';
  }

  function accSVG(c) {
    var a = c.acc, out = '';
    if (a === 'glasses') {
      out += '<g fill="#eaf6ff" fill-opacity="0.28" stroke="#7d6a5c" stroke-width="2">' +
        '<rect x="35" y="59" width="21" height="17" rx="6"/>' +
        '<rect x="64" y="59" width="21" height="17" rx="6"/>' +
        '<path d="M56 67 q4 -2 8 0" fill="none"/><path d="M35 65 l-7 -4" fill="none"/><path d="M85 65 l7 -4" fill="none"/></g>' +
        '<path d="M40 62 l4 -3" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>';
    } else if (a === 'bow') {
      out += '<g transform="translate(86 42) rotate(12)">' +
        '<path d="M0 0 q-11 -8 -13 1 q2 9 13 3 z" fill="' + c.accent + '"/>' +
        '<path d="M0 0 q11 -8 13 1 q-2 9 -13 3 z" fill="' + c.accent + '"/>' +
        '<circle cx="0" cy="2" r="3.2" fill="#fff0f5" stroke="' + c.accent + '" stroke-width="1.1"/></g>';
    } else if (a === 'pencil') {
      out += '<g transform="translate(84 38) rotate(34)">' +
        '<rect x="-3" y="-14" width="6" height="24" rx="1.6" fill="#ffcf6b" stroke="#dfa53c" stroke-width="1.2"/>' +
        '<path d="M-3 10 L0 16 L3 10 Z" fill="#f6d9b0" stroke="#dfa53c" stroke-width="1"/>' +
        '<path d="M-1.2 13 L0 16 L1.2 13 Z" fill="#5b4a44"/>' +
        '<rect x="-3" y="-16" width="6" height="3" fill="#ff9db4"/></g>';
    } else if (a === 'sprout') {
      out += '<g transform="translate(60 12)"><path d="M0 8 q-1 -9 2 -12" stroke="#6fae6b" stroke-width="2" fill="none"/>' +
        '<path d="M1 -1 q-8 -4 -8 -9 q8 0 8 9 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.1"/>' +
        '<path d="M2 -3 q8 -5 9 -10 q-9 1 -9 10 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.1"/></g>';
    } else if (a === 'scarf') {
      out += '<path d="M38 96 q22 12 44 0 q-2 8 -4 10 q-18 8 -36 0 q-2 -2 -4 -10 z" fill="' + c.accent + '" opacity="0.92"/>' +
        '<path d="M78 104 q8 4 6 14 l-8 -3 q3 -5 2 -11 z" fill="' + c.accent + '"/>';
    } else if (a === 'headphone') {
      out += '<path d="M26 58 q0 -36 34 -36 q34 0 34 36" fill="none" stroke="' + c.accent + '" stroke-width="4" stroke-linecap="round"/>' +
        '<rect x="18" y="54" width="12" height="20" rx="6" fill="' + c.accent + '"/>' +
        '<rect x="90" y="54" width="12" height="20" rx="6" fill="' + c.accent + '"/>';
    } else if (a === 'star') {
      out += '<path d="M86 76 l2.4 4.8 5.3 0.8 -3.8 3.7 0.9 5.2 -4.8 -2.5 -4.8 2.5 0.9 -5.2 -3.8 -3.7 5.3 -0.8 z" fill="#ffe9a3" stroke="#f0c25a" stroke-width="1.2"/>';
    } else if (a === 'cap') {
      out += '<g transform="translate(60 24) rotate(-6)">' +
        '<path d="M-30 0 L0 -16 L30 0 Z" fill="#6b5a86" stroke="#54456b" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<rect x="-30" y="-1" width="60" height="5" rx="2.4" fill="#54456b"/>' +
        '<path d="M0 -16 v-8" stroke="#ffd166" stroke-width="2.4"/><circle cx="0" cy="-26" r="3.4" fill="#ffd166"/></g>';
    }
    return out;
  }

  function moodSparkles(mood, accent) {
    if (mood === 'love' || mood === 'joy') {
      return '<g opacity="0.95">' +
        '<path d="M100 32 c-4 -4 -5 -7 -2.5 -8.4 c1.4 -0.8 2.6 0.6 2.5 2 c0 -1.4 1.2 -2.8 2.6 -2 c2.4 1.4 1.4 4.4 -2.6 8.4 z" fill="#ff8fa8"/>' +
        '<path d="M16 46 l1.8 3.6 4 0.6 -2.9 2.8 0.7 4 -3.6 -1.9 -3.6 1.9 0.7 -4 -2.9 -2.8 4 -0.6 z" fill="' + (accent || '#ffd166') + '"/>' +
        '</g>';
    }
    if (mood === 'sleep') {
      return '<g fill="#b0a0cc" font-size="11" font-weight="700" font-family="sans-serif">' +
        '<text x="94" y="26">z</text><text x="102" y="14" font-size="8">z</text></g>';
    }
    return '';
  }

  function characterInner(opts) {
    opts = opts || {};
    var c = byId(opts.id);
    var mood = opts.mood || 'happy';
    var g = uid('cb');
    var out = '';
    out += '<defs><radialGradient id="' + g + '" cx="42%" cy="30%" r="78%">' +
      '<stop offset="0%" stop-color="' + sh(c.body, 0.15) + '"/>' +
      '<stop offset="100%" stop-color="' + c.body + '"/></radialGradient></defs>';
    out += '<ellipse cx="60" cy="137" rx="40" ry="6" fill="#6b5a7a" opacity="0.12"/>';
    out += tailSVG(c);
    // 몸통
    out += '<ellipse cx="60" cy="112" rx="29" ry="24" fill="url(#' + g + ')" stroke="' + c.shade + '" stroke-width="2"/>';
    out += '<ellipse cx="60" cy="120" rx="15" ry="11" fill="#ffffff" opacity="0.3"/>';
    // 팔 · 발
    out += '<ellipse cx="31" cy="108" rx="9" ry="11.5" transform="rotate(-14 31 108)" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    out += '<ellipse cx="89" cy="108" rx="9" ry="11.5" transform="rotate(14 89 108)" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    out += '<ellipse cx="46" cy="132" rx="12" ry="7.4" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    out += '<ellipse cx="74" cy="132" rx="12" ry="7.4" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    // 머리
    out += earsSVG(c);
    out += '<circle cx="60" cy="62" r="36" fill="url(#' + g + ')" stroke="' + c.shade + '" stroke-width="2"/>';
    out += headDecoSVG(c);
    out += accSVG(c);
    out += faceSVG(c, mood);
    out += moodSparkles(mood, c.accent);
    if (c.kind === 'duck' || c.kind === 'owl') {
      out += '<ellipse cx="60" cy="112" rx="18" ry="14" fill="' + sh(c.body, 0.06) + '" opacity="0.75"/>';
    }
    return out;
  }

  function characterSVG(opts) {
    opts = opts || {};
    var c = byId(opts.id);
    var size = opts.size || 120;
    var h = Math.round(size * 140 / 120);
    return '<svg class="char-svg' + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 120 140" width="' + size + '" height="' + h +
      '" role="img" aria-label="' + c.name + ' 캐릭터">' + characterInner(opts) + '</svg>';
  }

  /* ---------------- 반려동물 8종 (80×80) ---------------- */
  var PETS = [
    { id: 'pet_dog', name: '콩떡 강아지', emoji: '🐶', price: 80, desc: '책상 밑에서 발등을 포근하게 올려놓는 강아지.' },
    { id: 'pet_cat', name: '치즈 고양이', emoji: '🐱', price: 100, desc: '모니터 앞에서 꼬리를 살랑이는 고양이.' },
    { id: 'pet_parrot', name: '말랑 앵무새', emoji: '🦜', price: 120, desc: '함수 이름을 따라 말하는 초록 앵무새.' },
    { id: 'pet_turtle', name: '느린 거북이', emoji: '🐢', price: 90, desc: '느려도 하루 한 단원씩 같이 가는 거북이.' },
    { id: 'pet_ham', name: '볼볼 햄스터', emoji: '🐹', price: 70, desc: '볼주머니에 지우개를 넣어 다니는 햄스터.' },
    { id: 'pet_rabbit', name: '솜솜 토끼', emoji: '🐰', price: 110, desc: '책장 위에서 깡총 뛰어 내려오는 토끼.' },
    { id: 'pet_fish', name: '파랑 금붕어', emoji: '🐟', price: 60, desc: '어항에서 빙글빙글 도는 파란 금붕어.' },
    { id: 'pet_hedge', name: '가시 고슴도치', emoji: '🦔', price: 130, desc: '가시는 뾰족해도 마음은 몽글한 고슴도치.' }
  ];

  function petById(id) {
    for (var i = 0; i < PETS.length; i++) if (PETS[i].id === id) return PETS[i];
    return null;
  }
  function pEye(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="' + EYE + '"/><circle cx="' + n1(x + 0.9) + '" cy="' + n1(y - 0.9) + '" r="0.9" fill="#fff"/>';
  }
  function pCheek(x, y, col) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="3.4" ry="2.2" fill="' + (col || '#ffb0b8') + '" opacity="0.85"/>'; }

  function petInner(id, mood) {
    var m = mood || 'happy';
    var out = '<ellipse cx="40" cy="73" rx="26" ry="4.4" fill="#6b5a7a" opacity="0.12"/>';
    if (id === 'pet_dog') {
      out += '<ellipse cx="44" cy="56" rx="21" ry="14" fill="#e7bc8d" stroke="#c99a68" stroke-width="2"/>' +
        '<circle cx="32" cy="35" r="15" fill="#f3cda3" stroke="#c99a68" stroke-width="2"/>' +
        '<ellipse cx="19" cy="41" rx="6" ry="10" transform="rotate(-16 19 41)" fill="#cf9f72" stroke="#b98659" stroke-width="1.6"/>' +
        '<ellipse cx="45" cy="41" rx="6" ry="10" transform="rotate(16 45 41)" fill="#cf9f72" stroke="#b98659" stroke-width="1.6"/>' +
        pEye(27, 33) + pEye(38, 33) + pCheek(22, 40) + pCheek(42, 40) +
        '<ellipse cx="32" cy="40" rx="2.8" ry="2.1" fill="#8a5a3a"/>' +
        '<path d="M32 42 q-2 4 1 4 q3 0 1 -4" fill="#ff9aa8"/>' +
        '<path d="M60 48 q8 -6 6 -12" stroke="#c99a68" stroke-width="3" fill="none" stroke-linecap="round"/>';
    } else if (id === 'pet_cat') {
      out += '<ellipse cx="42" cy="58" rx="22" ry="14" fill="#ffe08a" stroke="#e0b84e" stroke-width="2"/>' +
        '<circle cx="30" cy="35" r="14" fill="#ffe9a8" stroke="#e0b84e" stroke-width="2"/>' +
        '<path d="M19 27 L16 12 L30 22 Z" fill="#ffe08a" stroke="#e0b84e" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M41 27 L44 12 L30 22 Z" fill="#ffe08a" stroke="#e0b84e" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M34 24 q8 0 11 4 q-5 7 -11 3 z" fill="#f0b95c" opacity="0.85"/>' +
        pEye(25, 34) + pEye(37, 34) + pCheek(19, 40) + pCheek(42, 40) +
        '<path d="M30 38 l2 2 l2 -2" stroke="#c98b5a" stroke-width="1.4" fill="none"/>' +
        '<g stroke="#e0cf9a" stroke-width="1.1"><path d="M15 37 L7 35"/><path d="M15 40 L7 42"/><path d="M45 37 L53 35"/><path d="M45 40 L53 42"/></g>' +
        '<path d="M62 54 q10 -2 8 -14" stroke="#e0b84e" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    } else if (id === 'pet_parrot') {
      out += '<ellipse cx="40" cy="56" rx="18" ry="17" fill="#8fdcb0" stroke="#63bc8c" stroke-width="2"/>' +
        '<circle cx="34" cy="32" r="13" fill="#a6ebb9" stroke="#63bc8c" stroke-width="2"/>' +
        '<path d="M26 22 q5 -8 10 0 q-5 -2 -10 0 z" fill="#7fd3a2" stroke="#63bc8c" stroke-width="1.2"/>' +
        pEye(30, 30) + pEye(39, 30) + pCheek(25, 37) + pCheek(43, 37) +
        '<path d="M33 35 L45 37 L33 41 Z" fill="#f7b23b" stroke="#df9420" stroke-width="1"/>' +
        '<path d="M50 42 q10 8 4 22 q-8 -4 -6 -14 z" fill="#67c8e0" stroke="#4ba9c2" stroke-width="1.4"/>' +
        '<path d="M36 69 l-3 5 M44 69 l3 5" stroke="#e0a23a" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'pet_turtle') {
      out += '<ellipse cx="42" cy="50" rx="22" ry="16" fill="#8ed3a8" stroke="#69b289" stroke-width="2"/>' +
        '<path d="M23 50 q19 -22 38 0 q-8 14 -19 15 q-11 -1 -19 -15 z" fill="#63b98a" stroke="#4f9d72" stroke-width="2"/>' +
        '<path d="M34 38 l8 10 l-8 10 M50 38 l-8 10 l8 10 M23 48 h38" stroke="#9fe0b6" stroke-width="1.4" fill="none" opacity="0.9"/>' +
        '<circle cx="16" cy="45" r="8" fill="#a8e2bc" stroke="#69b289" stroke-width="2"/>' +
        pEye(13, 43) + pEye(20, 43) + pCheek(11, 48) + pCheek(23, 48) +
        '<path d="M14 49 q3 2 6 0" stroke="#4f9d72" stroke-width="1.3" fill="none"/>' +
        '<ellipse cx="24" cy="63" rx="5" ry="3.4" fill="#a8e2bc" stroke="#69b289" stroke-width="1.4"/>' +
        '<ellipse cx="56" cy="63" rx="5" ry="3.4" fill="#a8e2bc" stroke="#69b289" stroke-width="1.4"/>';
    } else if (id === 'pet_ham') {
      out += '<ellipse cx="40" cy="53" rx="23" ry="18" fill="#f2c268" stroke="#d8a544" stroke-width="2"/>' +
        '<circle cx="32" cy="35" r="14" fill="#f7cf84" stroke="#d8a544" stroke-width="2"/>' +
        '<circle cx="21" cy="28" r="5" fill="#f2c268" stroke="#d8a544" stroke-width="1.6"/>' +
        '<circle cx="43" cy="28" r="5" fill="#f2c268" stroke="#d8a544" stroke-width="1.6"/>' +
        pEye(27, 34) + pEye(38, 34) + '<ellipse cx="20" cy="41" rx="5" ry="4" fill="#ffcf9e"/><ellipse cx="45" cy="41" rx="5" ry="4" fill="#ffcf9e"/>' +
        '<ellipse cx="32" cy="40" rx="2" ry="1.6" fill="#a56b2e"/>' +
        '<path d="M30 42 q2 3 4 0" stroke="#a56b2e" stroke-width="1.2" fill="none"/>' +
        '<ellipse cx="40" cy="64" rx="12" ry="6" fill="#fff0cf" opacity="0.85"/>' +
        '<circle cx="62" cy="60" r="4" fill="#f7cf84" stroke="#d8a544" stroke-width="1.4"/>';
    } else if (id === 'pet_rabbit') {
      out += '<ellipse cx="42" cy="58" rx="20" ry="14" fill="#fff6ea" stroke="#e4d2bd" stroke-width="2"/>' +
        '<circle cx="32" cy="37" r="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="2"/>' +
        '<g transform="rotate(-10 27 19)"><ellipse cx="27" cy="19" rx="5" ry="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.8"/>' +
        '<ellipse cx="27" cy="20" rx="2.4" ry="9" fill="#ffd9e2"/></g>' +
        '<g transform="rotate(10 41 19)"><ellipse cx="41" cy="19" rx="5" ry="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.8"/>' +
        '<ellipse cx="41" cy="20" rx="2.4" ry="9" fill="#ffd9e2"/></g>' +
        pEye(27, 36) + pEye(38, 36) + pCheek(22, 42) + pCheek(43, 42) +
        '<path d="M31 41 l2 2 l2 -2" stroke="#e2859a" stroke-width="1.3" fill="none"/>' +
        '<circle cx="59" cy="59" r="4.6" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.6"/>';
    } else if (id === 'pet_fish') {
      out += '<ellipse cx="38" cy="44" rx="20" ry="15" fill="#9fd0f5" stroke="#79b2dd" stroke-width="2"/>' +
        '<path d="M58 44 q14 -10 18 0 q-4 10 -18 0 z" fill="#7fbfe8" stroke="#69a9d4" stroke-width="1.6"/>' +
        '<path d="M34 30 q6 -10 12 -2" fill="#9fd0f5" stroke="#79b2dd" stroke-width="1.4"/>' +
        pEye(30, 41) + pEye(41, 41) + pCheek(26, 48) + pCheek(46, 48) +
        '<path d="M35 50 q4 3 8 0" stroke="#4f86b5" stroke-width="1.4" fill="none"/>' +
        '<circle cx="22" cy="30" r="2.4" fill="#cfe9ff"/><circle cx="56" cy="26" r="1.8" fill="#cfe9ff"/>' +
        '<ellipse cx="40" cy="66" rx="18" ry="3" fill="#bfe0f7" opacity="0.9"/>';
    } else {
      // 고슴도치
      out += '<ellipse cx="42" cy="55" rx="22" ry="17" fill="#c9b39c" stroke="#a89179" stroke-width="2"/>' +
        '<path d="M22 52 l-6 -10 l10 4 l-2 -12 l9 8 l2 -12 l8 10 l5 -11 l5 11 l8 -10 l2 12 l9 -8 l-2 12 l10 -4 l-6 10" fill="#b29b83" stroke="#94806a" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<circle cx="36" cy="44" r="13" fill="#f0ddc6" stroke="#c9b39c" stroke-width="1.6"/>' +
        pEye(31, 42) + pEye(41, 42) + pCheek(26, 49) + pCheek(46, 49) +
        '<ellipse cx="36" cy="49" rx="2.4" ry="2" fill="#7d6a58"/>' +
        '<path d="M34 51 q2 3 4 0" stroke="#7d6a58" stroke-width="1.2" fill="none"/>' +
        '<ellipse cx="24" cy="66" rx="5" ry="3" fill="#f0ddc6" stroke="#c9b39c" stroke-width="1.3"/>' +
        '<ellipse cx="50" cy="66" rx="5" ry="3" fill="#f0ddc6" stroke="#c9b39c" stroke-width="1.3"/>';
    }
    if (m === 'love') {
      out += '<path d="M62 20 c-4 -4 -5 -7 -2.5 -8.4 c1.4 -0.8 2.6 0.6 2.5 2 c0 -1.4 1.2 -2.8 2.6 -2 c2.4 1.4 1.4 4.4 -2.6 8.4 z" fill="#ff8fa8"/>';
    }
    return out;
  }

  function petSVG(opts) {
    opts = opts || {};
    var id = opts.id || 'pet_dog';
    var info = petById(id);
    var size = opts.size || 64;
    return '<svg class="pet-svg" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" role="img" aria-label="' +
      (info ? info.name : '반려동물') + '">' + petInner(id, opts.mood) + '</svg>';
  }

  /* ---------------- 가구 10종 (80×80) ---------------- */
  var FURNITURE = [
    { id: 'furn_desk', name: '원목 책상', emoji: '🪵', price: 90, desc: '노트와 문제집을 펼치기 좋은 따뜻한 원목 책상.' },
    { id: 'furn_shelf', name: '책장', emoji: '📚', price: 110, desc: '문제집과 사전을 차곡차곡 꽂아 두는 책장.' },
    { id: 'furn_pc', name: '데스크톱 PC', emoji: '🖥️', price: 150, desc: '엑셀 실습을 하기 딱 좋은 모니터와 본체.' },
    { id: 'furn_lamp', name: '스탠드 조명', emoji: '💡', price: 70, desc: '늦은 밤 눈이 편한 노란 불빛.' },
    { id: 'furn_rug', name: '몽글 러그', emoji: '🧶', price: 60, desc: '발끝이 사르르 녹는 동그란 털 러그.' },
    { id: 'furn_sofa', name: '복숭아 소파', emoji: '🛋️', price: 130, desc: '쉬는 시간에 폭 떨어지는 복숭아색 소파.' },
    { id: 'furn_bed', name: '구름 침대', emoji: '🛏️', price: 170, desc: '구름처럼 몽글몽글한 하얀 침대.' },
    { id: 'furn_plant', name: '몬스테라 화분', emoji: '🪴', price: 65, desc: '초록 잎이 쑥쑥 자라는 화분.' },
    { id: 'furn_frame', name: '합격 액자', emoji: '🖼️', price: 85, desc: '합격을 다짐하는 예쁜 액자.' },
    { id: 'furn_clock', name: '뻐꾸기 시계', emoji: '🕰️', price: 95, desc: '공부 시간을 알려 주는 뻐꾸기 시계.' }
  ];

  function furnById(id) {
    for (var i = 0; i < FURNITURE.length; i++) if (FURNITURE[i].id === id) return FURNITURE[i];
    return null;
  }

  function furnitureInner(id) {
    var out = '';
    if (id === 'furn_desk') {
      out += '<rect x="8" y="40" width="64" height="8" rx="3" fill="#d9a86e" stroke="#b98a55" stroke-width="2"/>' +
        '<rect x="14" y="48" width="7" height="24" fill="#c69459" stroke="#b98a55" stroke-width="1.6"/>' +
        '<rect x="59" y="48" width="7" height="24" fill="#c69459" stroke="#b98a55" stroke-width="1.6"/>' +
        '<rect x="24" y="44" width="32" height="3" rx="1.5" fill="#b98a55" opacity="0.6"/>' +
        '<rect x="22" y="28" width="24" height="12" rx="2" fill="#fffdf6" stroke="#e2d3bd" stroke-width="1.4"/>' +
        '<path d="M25 32 h18 M25 35 h14" stroke="#dfd0bb" stroke-width="1.2"/>';
    } else if (id === 'furn_shelf') {
      out += '<rect x="16" y="12" width="48" height="58" rx="4" fill="#e7bd8d" stroke="#c69a66" stroke-width="2"/>' +
        '<rect x="21" y="18" width="38" height="12" fill="#fff8ea" stroke="#e0d0b6" stroke-width="1"/>' +
        '<rect x="21" y="34" width="38" height="12" fill="#fff8ea" stroke="#e0d0b6" stroke-width="1"/>' +
        '<rect x="21" y="50" width="38" height="12" fill="#fff8ea" stroke="#e0d0b6" stroke-width="1"/>' +
        '<g fill="#ffb3c8"><rect x="24" y="20" width="5" height="9"/><rect x="31" y="21" width="4" height="8"/></g>' +
        '<g fill="#9fd6ea"><rect x="40" y="19" width="5" height="10"/><rect x="47" y="21" width="4" height="8"/></g>' +
        '<g fill="#ffd980"><rect x="24" y="36" width="11" height="8"/><rect x="38" y="37" width="5" height="7"/></g>' +
        '<g fill="#c3b3ea"><rect x="46" y="36" width="9" height="8"/></g>' +
        '<g fill="#a8e0bd"><rect x="24" y="52" width="6" height="8"/><rect x="32" y="52" width="6" height="8"/><rect x="40" y="52" width="6" height="8"/></g>';
    } else if (id === 'furn_pc') {
      out += '<rect x="14" y="18" width="52" height="34" rx="4" fill="#5a5560" stroke="#403b45" stroke-width="2"/>' +
        '<rect x="18" y="22" width="44" height="26" rx="2" fill="#bfe4f7"/>' +
        '<g stroke="#8fc6e2" stroke-width="1"><path d="M18 30 h44 M18 38 h44 M34 22 v26 M46 22 v26"/></g>' +
        '<rect x="34" y="52" width="12" height="8" fill="#4a4550"/>' +
        '<rect x="24" y="60" width="32" height="5" rx="2.4" fill="#6b6472"/>' +
        '<rect x="60" y="56" width="10" height="12" rx="2" fill="#8a8290" stroke="#6b6472" stroke-width="1.4"/>';
    } else if (id === 'furn_lamp') {
      out += '<path d="M26 30 L54 30 L62 12 L18 12 Z" fill="#ffe6a3" stroke="#e8c265" stroke-width="2" stroke-linejoin="round"/>' +
        '<rect x="38" y="30" width="4" height="30" fill="#c9b189"/>' +
        '<ellipse cx="40" cy="64" rx="14" ry="5" fill="#c9b189" stroke="#a98d63" stroke-width="1.6"/>' +
        '<circle cx="40" cy="26" r="5" fill="#fff6cc" opacity="0.9"/>';
    } else if (id === 'furn_rug') {
      out += '<ellipse cx="40" cy="48" rx="32" ry="20" fill="#ffd4e0" stroke="#f0aebf" stroke-width="2"/>' +
        '<ellipse cx="40" cy="48" rx="22" ry="13" fill="#fff0f5" stroke="#f0aebf" stroke-width="1.4"/>' +
        '<g stroke="#f0aebf" stroke-width="1.2" opacity="0.8"><path d="M40 35 v26 M28 48 h24"/></g>';
    } else if (id === 'furn_sofa') {
      out += '<rect x="10" y="34" width="60" height="26" rx="8" fill="#ffb3c6" stroke="#e88ea8" stroke-width="2"/>' +
        '<rect x="16" y="24" width="48" height="16" rx="7" fill="#ffc7d6" stroke="#e88ea8" stroke-width="2"/>' +
        '<rect x="14" y="46" width="26" height="16" rx="5" fill="#ffd7e2" stroke="#e88ea8" stroke-width="1.4"/>' +
        '<rect x="42" y="46" width="26" height="16" rx="5" fill="#ffd7e2" stroke="#e88ea8" stroke-width="1.4"/>' +
        '<rect x="12" y="60" width="6" height="6" rx="2" fill="#c98b5a"/><rect x="62" y="60" width="6" height="6" rx="2" fill="#c98b5a"/>';
    } else if (id === 'furn_bed') {
      out += '<rect x="10" y="30" width="60" height="30" rx="8" fill="#fffdf8" stroke="#e0d4c2" stroke-width="2"/>' +
        '<rect x="10" y="38" width="60" height="22" rx="7" fill="#cfe2f7"/>' +
        '<rect x="16" y="26" width="20" height="14" rx="6" fill="#fff6ea" stroke="#e4d6c2" stroke-width="1.6"/>' +
        '<rect x="12" y="58" width="6" height="8" rx="2" fill="#c9a97e"/><rect x="62" y="58" width="6" height="8" rx="2" fill="#c9a97e"/>';
    } else if (id === 'furn_plant') {
      out += '<path d="M28 40 q-8 -20 2 -28 q6 10 2 28 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.6"/>' +
        '<path d="M40 40 q-2 -24 10 -30 q4 14 -6 30 z" fill="#a3dc9b" stroke="#6fae6b" stroke-width="1.6"/>' +
        '<path d="M52 40 q10 -16 18 -18 q-2 14 -14 20 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.6"/>' +
        '<path d="M24 40 h32 l-4 22 h-24 z" fill="#e9a86e" stroke="#c9894f" stroke-width="2" stroke-linejoin="round"/>';
    } else if (id === 'furn_frame') {
      out += '<rect x="14" y="16" width="52" height="44" rx="4" fill="#fffdf6" stroke="#c9a06c" stroke-width="4"/>' +
        '<rect x="20" y="22" width="40" height="32" fill="#fff6e4"/>' +
        '<path d="M28 46 l10 -14 l8 10 l6 -8 l6 12 z" fill="#a8e0bd"/>' +
        '<circle cx="52" cy="28" r="4" fill="#ffd166"/>';
    } else if (id === 'furn_clock') {
      out += '<circle cx="40" cy="34" r="22" fill="#fff6e4" stroke="#c99a68" stroke-width="3"/>' +
        '<circle cx="40" cy="34" r="17" fill="#fffdf8"/>' +
        '<path d="M40 34 v-10 M40 34 l8 6" stroke="#7a6250" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="40" cy="34" r="2.6" fill="#e88ea8"/>' +
        '<path d="M34 56 h12 v10 h-12 z" fill="#c99a68"/>' +
        '<circle cx="40" cy="58" r="2.4" fill="#8a6b4a"/>';
    }
    return out;
  }

  function furnitureSVG(opts) {
    opts = opts || {};
    var id = opts.id || 'furn_desk';
    var size = opts.size || 88;
    return '<svg class="furn-svg" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" role="img" aria-label="가구">' +
      furnitureInner(id) + '</svg>';
  }

  /* ---------------- 벽지 테마 ---------------- */
  var WALLPAPERS = [
    { id: 'wall_cream', name: '크림', price: 0, wall1: '#fffaf0', wall2: '#fff2df', floor: '#e6cbaa', accent: '#ffc98a' },
    { id: 'wall_mint', name: '민트', price: 40, wall1: '#f2fdf8', wall2: '#dff6ea', floor: '#dcc3a4', accent: '#8fd9bb' },
    { id: 'wall_lav', name: '라벤더', price: 50, wall1: '#f8f4ff', wall2: '#ece4ff', floor: '#ddc8ab', accent: '#bda8ee' },
    { id: 'wall_sky', name: '하늘', price: 60, wall1: '#f4fbff', wall2: '#dff1ff', floor: '#e2c9a8', accent: '#9ed3f2' },
    { id: 'wall_peach', name: '살구', price: 70, wall1: '#fff7f3', wall2: '#ffe9df', floor: '#e3c8a6', accent: '#f7b79a' },
    { id: 'wall_star', name: '별밤', price: 120, wall1: '#3b3557', wall2: '#2a2742', floor: '#6a5570', accent: '#ffe08a', night: true }
  ];

  function wallById(id) {
    for (var i = 0; i < WALLPAPERS.length; i++) if (WALLPAPERS[i].id === id) return WALLPAPERS[i];
    return WALLPAPERS[0];
  }

  /* ---------------- 우리 집 외관 6단계 ---------------- */
  var HOUSE_LEVELS = [
    { id: 'house_lv1', level: 1, name: '컴활 원룸', desc: '책상 하나, 스탠드 하나. 지금은 여기서 시작해요.', color: '#cfe9dd' },
    { id: 'house_lv2', level: 2, name: '햇살 오피스텔', desc: '창이 커지고 책장을 놓을 자리가 생겼어요.', color: '#e6f4c8' },
    { id: 'house_lv3', level: 3, name: '별빛 아파트', desc: '층이 하나 늘어 2층에 공부방이 생겼어요.', color: '#cfe4f7' },
    { id: 'house_lv4', level: 4, name: '구름 타운하우스', desc: '마당과 벤치가 있는 넓은 집이에요.', color: '#ffe6c2' },
    { id: 'house_lv5', level: 5, name: '무지개 저택', desc: '무지개 지붕과 작은 탑이 달린 저택이에요.', color: '#ffd6e6' },
    { id: 'house_lv6', level: 6, name: '컴활 성', desc: '합격 깃발이 펄럭이는, 꿈의 공부 성이에요.', color: '#e0d4ff' }
  ];

  function houseLevelInfo(lv) {
    for (var i = 0; i < HOUSE_LEVELS.length; i++) if (HOUSE_LEVELS[i].level === lv) return HOUSE_LEVELS[i];
    return HOUSE_LEVELS[0];
  }

  function houseSVG(opts) {
    opts = opts || {};
    var lv = Math.max(1, Math.min(6, opts.level || 1));
    var u = uid('hs');
    var sky1 = lv >= 6 ? '#ffe9f6' : '#eaf8ff';
    var sky2 = lv >= 6 ? '#fff6e4' : '#fdf7ff';
    var wall = lv >= 5 ? '#fff2f7' : (lv >= 3 ? '#fffdf6' : '#fffaf2');
    var roof = lv >= 5 ? '#ffb3c8' : (lv >= 3 ? '#f19bb4' : '#ffc2d1');
    var out = '<defs><linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + sky1 + '"/><stop offset="100%" stop-color="' + sky2 + '"/></linearGradient></defs>';
    out += '<rect x="0" y="0" width="360" height="220" rx="18" fill="url(#' + u + 'sky)"/>';

    // 해 / 달
    out += '<circle cx="306" cy="44" r="20" fill="#fff0b8" opacity="0.95"/>';
    out += '<g opacity="0.85"><ellipse cx="74" cy="40" rx="22" ry="10" fill="#ffffff"/><ellipse cx="92" cy="34" rx="16" ry="9" fill="#ffffff"/></g>';
    out += '<g opacity="0.7"><ellipse cx="252" cy="66" rx="16" ry="7" fill="#ffffff"/></g>';

    // 언덕
    out += '<ellipse cx="180" cy="214" rx="230" ry="52" fill="#d9f0d2"/>';

    var bodyW = lv >= 3 ? 172 : 148;
    var bodyH = lv >= 3 ? 96 : 86;
    var bx = 180 - bodyW / 2;
    var by = 196 - bodyH;

    // 2층 (Lv3 이상)
    if (lv >= 3) {
      out += '<rect x="' + (bx + 20) + '" y="' + (by - 44) + '" width="' + (bodyW - 40) + '" height="48" rx="8" fill="' + wall + '" stroke="#e6d5c8" stroke-width="3"/>' +
        '<rect x="' + (bx + 34) + '" y="' + (by - 34) + '" width="26" height="24" rx="4" fill="#cfeaff" stroke="#e6d5c8" stroke-width="2"/>' +
        '<rect x="' + (bx + bodyW - 52) + '" y="' + (by - 34) + '" width="26" height="24" rx="4" fill="#cfeaff" stroke="#e6d5c8" stroke-width="2"/>';
    }
    // 몸통
    out += '<rect x="' + bx + '" y="' + by + '" width="' + bodyW + '" height="' + bodyH + '" rx="10" fill="' + wall + '" stroke="#e6d5c8" stroke-width="3"/>';
    // 지붕
    out += '<path d="M' + (bx - 16) + ' ' + (by + 4) + ' L180 ' + (by - 66) + ' L' + (bx + bodyW + 16) + ' ' + (by + 4) + ' Z" fill="' + roof + '" stroke="#e08ba4" stroke-width="3" stroke-linejoin="round"/>';
    out += '<path d="M' + (bx + 4) + ' ' + (by + 2) + ' L180 ' + (by - 54) + ' L' + (bx + bodyW - 4) + ' ' + (by + 2) + ' Z" fill="#ffd3df"/>';
    // 굴뚝
    out += '<rect x="' + (bx + bodyW - 44) + '" y="' + (by - 52) + '" width="18" height="30" rx="4" fill="#ffe8d6" stroke="#e2c4ab" stroke-width="2"/>' +
      '<circle cx="' + (bx + bodyW - 35) + '" cy="' + (by - 60) + '" r="8" fill="#ffffff" opacity="0.9"/>' +
      '<circle cx="' + (bx + bodyW - 26) + '" cy="' + (by - 72) + '" r="6" fill="#ffffff" opacity="0.8"/>';

    // 창문
    var wy = by + 22;
    out += '<g><rect x="' + (bx + 18) + '" y="' + wy + '" width="34" height="30" rx="6" fill="#cfeaff" stroke="#ffffff" stroke-width="3"/>' +
      '<rect x="' + (bx + 18) + '" y="' + wy + '" width="34" height="30" rx="6" fill="none" stroke="#e6d5c8" stroke-width="1.6"/>' +
      '<path d="M' + (bx + 35) + ' ' + wy + ' v30 M' + (bx + 18) + ' ' + (wy + 15) + ' h34" stroke="#ffffff" stroke-width="2.4"/></g>';
    out += '<g><rect x="' + (bx + bodyW - 52) + '" y="' + wy + '" width="34" height="30" rx="6" fill="#cfeaff" stroke="#ffffff" stroke-width="3"/>' +
      '<rect x="' + (bx + bodyW - 52) + '" y="' + wy + '" width="34" height="30" rx="6" fill="none" stroke="#e6d5c8" stroke-width="1.6"/>' +
      '<path d="M' + (bx + bodyW - 35) + ' ' + wy + ' v30 M' + (bx + bodyW - 52) + ' ' + (wy + 15) + ' h34" stroke="#ffffff" stroke-width="2.4"/></g>';
    // 창문 속 눈 (귀여움)
    out += '<circle cx="' + (bx + 28) + '" cy="' + (wy + 12) + '" r="2.6" fill="#6b5a7a"/>' +
      '<circle cx="' + (bx + 41) + '" cy="' + (wy + 12) + '" r="2.6" fill="#6b5a7a"/>' +
      '<path d="M' + (bx + 31) + ' ' + (wy + 19) + ' q4 3 8 0" stroke="#6b5a7a" stroke-width="1.4" fill="none"/>';
    // 문
    out += '<rect x="' + (bx + bodyW / 2 - 17) + '" y="' + (by + bodyH - 44) + '" width="34" height="44" rx="8" fill="#d9a86e" stroke="#b98659" stroke-width="2.4"/>' +
      '<circle cx="' + (bx + bodyW / 2 + 8) + '" cy="' + (by + bodyH - 22) + '" r="3" fill="#ffe9a3"/>';

    // 단계별 장식
    if (lv >= 2) {
      out += '<rect x="' + (bx + 10) + '" y="' + (by + bodyH) + '" width="' + (bodyW - 20) + '" height="7" rx="3" fill="#e9c9a4"/>';
    }
    if (lv >= 4) {
      // 마당 울타리 + 벤치 + 꽃
      out += '<g stroke="#e3b98d" stroke-width="3" stroke-linecap="round">' +
        '<path d="M42 200 v-16 M58 200 v-16 M74 200 v-16 M90 200 v-16 M270 200 v-16 M286 200 v-16 M302 200 v-16 M318 200 v-16"/>' +
        '<path d="M40 190 h54 M268 190 h54"/></g>';
      out += '<rect x="246" y="188" width="34" height="6" rx="3" fill="#d9a86e"/><rect x="250" y="194" width="4" height="8" fill="#c69459"/><rect x="272" y="194" width="4" height="8" fill="#c69459"/>';
      out += '<g><circle cx="120" cy="204" r="6" fill="#ffb3c8"/><circle cx="132" cy="208" r="5" fill="#ffd166"/><circle cx="232" cy="206" r="6" fill="#c3b3ea"/></g>';
    }
    if (lv >= 5) {
      // 무지개
      out += '<g fill="none" stroke-width="7" opacity="0.75">' +
        '<path d="M56 118 a84 84 0 0 1 168 0" stroke="#ffb3c8"/>' +
        '<path d="M68 118 a72 72 0 0 1 144 0" stroke="#ffd166"/>' +
        '<path d="M80 118 a60 60 0 0 1 120 0" stroke="#a8e0bd"/>' +
        '<path d="M92 118 a48 48 0 0 1 96 0" stroke="#c3b3ea"/></g>';
    }
    if (lv >= 6) {
      // 탑 + 깃발
      out += '<rect x="' + (bx - 26) + '" y="' + (by + 24) + '" width="28" height="' + (bodyH - 24) + '" rx="6" fill="' + wall + '" stroke="#e6d5c8" stroke-width="3"/>' +
        '<path d="M' + (bx - 34) + ' ' + (by + 26) + ' L' + (bx - 12) + ' ' + (by - 6) + ' L' + (bx + 10) + ' ' + (by + 26) + ' Z" fill="' + roof + '" stroke="#e08ba4" stroke-width="2.6" stroke-linejoin="round"/>' +
        '<path d="M' + (bx - 12) + ' ' + (by - 6) + ' v-26" stroke="#c9a06c" stroke-width="3"/>' +
        '<path d="M' + (bx - 12) + ' ' + (by - 32) + ' q14 6 0 14 q-14 6 0 12 z" fill="#ffe08a" stroke="#e0b84e" stroke-width="1.4"/>';
      out += '<g><path d="M180 ' + (by - 66) + ' v-30" stroke="#c9a06c" stroke-width="3"/>' +
        '<path d="M180 ' + (by - 96) + ' l30 10 l-30 10 z" fill="#ffe08a" stroke="#e0b84e" stroke-width="1.4"/></g>';
      out += '<g fill="#ffe08a" opacity="0.9"><circle cx="62" cy="58" r="3"/><circle cx="120" cy="36" r="2.4"/><circle cx="250" cy="30" r="2.6"/></g>';
    }
    return '<svg class="house-svg" viewBox="0 0 360 220" width="100%" role="img" aria-label="Lv.' + lv + ' 우리 집">' + out + '</svg>';
  }

  /* ---------------- 방 (360×260) ---------------- */
  var ROOM_POS = {
    furn_rug: { x: 182, y: 216, s: 1.5 },
    furn_bed: { x: 302, y: 196, s: 1.1 },
    furn_sofa: { x: 66, y: 198, s: 1.1 },
    furn_desk: { x: 120, y: 166, s: 0.95 },
    furn_shelf: { x: 246, y: 160, s: 0.95 },
    furn_pc: { x: 74, y: 148, s: 0.8 },
    furn_lamp: { x: 330, y: 168, s: 0.85 },
    furn_plant: { x: 30, y: 210, s: 0.9 },
    furn_frame: { x: 150, y: 92, s: 0.6 },
    furn_clock: { x: 60, y: 62, s: 0.6 }
  };
  var PET_SPOTS = [258, 104, 300, 68, 228, 136, 182, 92];
  var FURN_ORDER = ['furn_rug', 'furn_bed', 'furn_sofa', 'furn_desk', 'furn_shelf', 'furn_pc', 'furn_plant', 'furn_lamp', 'furn_clock', 'furn_frame'];

  function wallpaperDeco(w, u) {
    var out = '';
    if (w.id === 'wall_star') {
      for (var i = 0; i < 16; i++) {
        var x = 20 + ((i * 71) % 330), y = 18 + ((i * 43) % 130);
        out += '<circle cx="' + x + '" cy="' + y + '" r="' + (i % 3 === 0 ? 2 : 1.4) + '" fill="#fff3c4" opacity="0.9"/>';
      }
      out += '<circle cx="316" cy="40" r="16" fill="#fff3c4" opacity="0.9"/><circle cx="310" cy="34" r="14" fill="' + w.wall2 + '"/>';
    } else {
      out += '<g opacity="0.55">' +
        '<circle cx="330" cy="34" r="3" fill="' + w.accent + '"/><circle cx="316" cy="52" r="2" fill="' + w.accent + '"/>' +
        '<circle cx="300" cy="26" r="2.2" fill="' + w.accent + '"/></g>';
      out += '<g opacity="0.4" stroke="' + w.accent + '" stroke-width="1.4" fill="none">' +
        '<path d="M20 104 q10 -8 20 0 q10 8 20 0"/><path d="M232 44 q8 -6 16 0 q8 6 16 0"/></g>';
    }
    return out;
  }

  function roomSVG(opts) {
    opts = opts || {};
    var w = wallById(opts.wallpaper);
    var u = uid('rm');
    var wallG = uid('wg');
    var floorG = uid('fg');
    var out = '<defs>' +
      '<linearGradient id="' + wallG + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + w.wall1 + '"/><stop offset="100%" stop-color="' + w.wall2 + '"/></linearGradient>' +
      '<linearGradient id="' + floorG + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + sh(w.floor, 0.08) + '"/><stop offset="100%" stop-color="' + sh(w.floor, -0.06) + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bfe6ff"/><stop offset="100%" stop-color="#eefaff"/></linearGradient>' +
      '</defs>';
    out += '<rect x="0" y="0" width="360" height="260" rx="18" fill="url(#' + wallG + ')"/>';
    out += wallpaperDeco(w, u);
    // 바닥
    out += '<rect x="0" y="170" width="360" height="90" fill="url(#' + floorG + ')"/>';
    out += '<g stroke="' + sh(w.floor, -0.14) + '" stroke-width="1.3" opacity="0.45">' +
      '<path d="M0 192 H360 M0 216 H360 M0 240 H360"/>' +
      '<path d="M60 170 v22 M150 170 v22 M240 170 v22 M320 170 v22 M100 192 v24 M200 192 v24 M290 192 v24 M50 216 v24 M140 216 v24 M230 216 v24"/>' +
      '</g>';
    out += '<rect x="0" y="166" width="360" height="6" fill="' + sh(w.wall2, -0.12) + '" opacity="0.75"/>';
    // 창문
    out += '<g><rect x="256" y="24" width="86" height="70" rx="8" fill="url(#' + u + 'sky)" stroke="#ffffff" stroke-width="4"/>' +
      '<rect x="256" y="24" width="86" height="70" rx="8" fill="none" stroke="' + sh(w.wall2, -0.22) + '" stroke-width="1.6"/>' +
      '<path d="M299 24 v70 M256 59 h86" stroke="#ffffff" stroke-width="3"/>' +
      '<circle cx="322" cy="40" r="8" fill="#fff4c9"/>' +
      '<ellipse cx="282" cy="78" rx="16" ry="6" fill="#ffffff" opacity="0.85"/></g>';
    // 기본 책상과 모니터 (공부방의 중심)
    out += '<g transform="translate(96 132)">' +
      '<rect x="0" y="30" width="86" height="9" rx="4" fill="#d9a86e" stroke="#b98a55" stroke-width="2"/>' +
      '<rect x="8" y="39" width="8" height="28" fill="#c69459" stroke="#b98a55" stroke-width="1.6"/>' +
      '<rect x="70" y="39" width="8" height="28" fill="#c69459" stroke="#b98a55" stroke-width="1.6"/>' +
      '<rect x="22" y="-8" width="40" height="28" rx="3" fill="#5a5560" stroke="#403b45" stroke-width="2"/>' +
      '<rect x="26" y="-4" width="32" height="20" rx="2" fill="#bfe4f7"/>' +
      '<g stroke="#8fc6e2" stroke-width="1"><path d="M26 2 h32 M26 9 h32 M39 -4 v20 M51 -4 v20"/></g>' +
      '<rect x="37" y="20" width="10" height="6" fill="#4a4550"/><rect x="30" y="26" width="24" height="5" rx="2" fill="#6b6472"/>' +
      '<g transform="translate(4 -1)"><rect x="0" y="0" width="16" height="20" rx="2" fill="#fffdf6" stroke="#e2d3bd" stroke-width="1.4" transform="rotate(-8 8 10)"/><path d="M3 5 h10 M3 9 h7" stroke="#dfd0bb" stroke-width="1.2"/></g>' +
      '<g transform="translate(66 6)"><path d="M0 14 q6 -12 12 0 z" fill="#ffd166"/><rect x="4" y="14" width="4" height="5" fill="#e0b04a"/></g>' +
      '</g>';
    // 가구 (뒤 → 앞)
    var placed = opts.furniture || [];
    FURN_ORDER.forEach(function (id) {
      if (placed.indexOf(id) < 0) return;
      if (id === 'furn_desk') return; // 기본 책상이 이미 있음
      var p = ROOM_POS[id];
      if (!p) return;
      var size = 80 * p.s;
      out += '<g class="room-furn" data-furn="' + id + '" transform="translate(' + n1(p.x - size / 2) + ' ' + n1(p.y - size / 2) + ') scale(' + p.s + ')">' +
        furnitureInner(id) + '</g>';
    });
    // 캐릭터
    var cs = 0.98;
    out += '<g transform="translate(' + n1(206 - 60 * cs) + ' 118) scale(' + cs + ')">' +
      '<g class="room-char">' + characterInner({ id: opts.charId, mood: opts.mood || 'happy' }) + '</g></g>';
    // 반려동물
    var pets = opts.pets || [];
    pets.forEach(function (pid, i) {
      var px = PET_SPOTS[i % PET_SPOTS.length];
      var ps = 0.7;
      var size = 80 * ps;
      out += '<g class="room-pet" data-act="pet-open" data-id="' + pid + '" transform="translate(' + n1(px - size / 2) + ' ' + n1(234 - size / 2) + ') scale(' + ps + ')">' +
        '<g class="pet-hop" style="animation-delay:' + (i * 0.35) + 's">' + petInner(pid, 'happy') + '</g></g>';
    });
    return '<svg class="room-svg" viewBox="0 0 360 260" width="100%" role="img" aria-label="우리 공부방">' + out + '</svg>';
  }

  window.CHARACTERS = CHARACTERS;
  window.characterById = byId;
  window.characterSVG = characterSVG;
  window.characterInner = characterInner;
  window.PETS = PETS;
  window.petById = petById;
  window.petSVG = petSVG;
  window.petInner = petInner;
  window.FURNITURE = FURNITURE;
  window.furnById = furnById;
  window.furnitureSVG = furnitureSVG;
  window.WALLPAPERS = WALLPAPERS;
  window.wallById = wallById;
  window.HOUSE_LEVELS = HOUSE_LEVELS;
  window.houseLevelInfo = houseLevelInfo;
  window.houseSVG = houseSVG;
  window.ROOM_POS = ROOM_POS;
  window.roomSVG = roomSVG;
})();
