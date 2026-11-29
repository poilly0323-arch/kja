/* characters.js — 먼작귀 감성 오리지널 캐릭터 8명 · 반려동물 8종 · 집꾸미기 가구 10종 · 우리 집(외관 6단계 · 방) SVG
   저작권 안전: 모든 그림은 이 앱을 위해 새로 그린 오리지널 도형 캐릭터입니다.
   캐릭터는 120×140 캔버스, 발끝(y=136) 기준으로 머리(y=62, r=36)·몸통(y=112) 좌표를 공유합니다. */
(function () {
  'use strict';

  var UID = 0;
  function uid(p) { UID += 1; return (p || 'h') + UID; }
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
  function n1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  var EYE = '#463229';

  /* ---------------- 캐릭터 정의 ---------------- */
  var CHARACTERS = [
    {
      id: 'mochi', name: '모찌', role: '하얀 동글 곰', kind: 'bear',
      tag: '말랑말랑 포근 요정', body: '#fffaf3', shade: '#ecdbca', ear: '#ffe4e6', cheek: '#ffb2c0',
      accent: '#f7a8c4', acc: 'berry'
    },
    {
      id: 'coco', name: '코코', role: '분홍 귀 토끼', kind: 'rabbit',
      tag: '깡총깡총 당근보다 너', body: '#ffdbe6', shade: '#f0bfd0', ear: '#ffc2d4', cheek: '#ff9fb4',
      accent: '#ff8fb1', acc: 'bow'
    },
    {
      id: 'cheese', name: '치즈', role: '노란 아기 고양이', kind: 'cat',
      tag: '햇살처럼 노란 고양이', body: '#ffe28a', shade: '#efc96b', ear: '#ffd166', cheek: '#ffa8a8',
      accent: '#f4b942', acc: 'whisker'
    },
    {
      id: 'pudding', name: '푸딩', role: '연갈색 강아지', kind: 'dog',
      tag: '꼬리 흔들기 대장', body: '#eccfae', shade: '#d6b189', ear: '#cf9f72', cheek: '#f39c8e',
      accent: '#c98b5a', acc: 'collar'
    },
    {
      id: 'mongle', name: '몽글', role: '하늘색 구름 요정', kind: 'cloud',
      tag: '둥실둥실 솜사탕 구름', body: '#d6edff', shade: '#b6d8f2', ear: '#f0f8ff', cheek: '#ffb3c7',
      accent: '#8ec5e8', acc: 'star'
    },
    {
      id: 'ppiyo', name: '삐요', role: '노란 병아리', kind: 'chick',
      tag: '삐약삐약 노래하는 병아리', body: '#ffe873', shade: '#f0d24d', ear: '#ffe14f', cheek: '#ffa6a6',
      accent: '#f2b705', acc: 'sprout'
    },
    {
      id: 'toto', name: '토토', role: '민트 아기 공룡', kind: 'dino',
      tag: '민트빛 아기 공룡', body: '#bff0dc', shade: '#9cd9c1', ear: '#a6e6cc', cheek: '#ffb0c8',
      accent: '#6fc9a8', acc: 'flower'
    },
    {
      id: 'byeori', name: '별이', role: '라벤더 다람쥐', kind: 'squirrel',
      tag: '별을 모으는 다람쥐', body: '#ded2f8', shade: '#c3b0e8', ear: '#cfc0f2', cheek: '#f7a8c0',
      accent: '#a98ce0', acc: 'blanketStar'
    }
  ];

  function byId(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  /* ---------------- 얼굴 ---------------- */
  function oneEye(x, ey, color) {
    var c = color || EYE;
    return '<ellipse cx="' + x + '" cy="' + ey + '" rx="7" ry="8.6" fill="' + c + '"/>' +
      '<circle cx="' + n1(x + 2.6) + '" cy="' + n1(ey - 3.6) + '" r="2.9" fill="#ffffff"/>' +
      '<circle cx="' + n1(x - 2.2) + '" cy="' + n1(ey + 4) + '" r="1.5" fill="#ffffff" opacity="0.8"/>';
  }
  function bigEyes(lx, rx, ey, color) {
    return oneEye(lx, ey, color) + oneEye(rx, ey, color);
  }
  function oneArcEye(x, ey) {
    return '<path d="M' + n1(x - 6) + ' ' + ey + ' q6 -8 12 0" stroke="' + EYE + '" stroke-width="3" fill="none" stroke-linecap="round"/>';
  }
  function arcEyes(lx, rx, ey) {
    return oneArcEye(lx, ey) + oneArcEye(rx, ey);
  }
  function lineEyes(lx, rx, ey) {
    function one(x) {
      return '<path d="M' + n1(x - 6) + ' ' + ey + ' q6 5 12 0" stroke="' + EYE + '" stroke-width="2.8" fill="none" stroke-linecap="round"/>';
    }
    return one(lx) + one(rx);
  }
  function heartEyes(lx, rx, ey) {
    function one(x) {
      return '<path d="M' + x + ' ' + n1(ey + 5) + ' c-7 -6 -8 -11 -4 -13 c2 -1 4 1 4 3 c0 -2 2 -4 4 -3 c4 2 3 7 -4 13 z" fill="#ff6f91"/>';
    }
    return one(lx) + one(rx);
  }

  function faceSVG(c, mood) {
    var m = mood || 'happy';
    var ey = 67;
    var out = '';
    if (m === 'joy') out += arcEyes(46, 74, ey);
    else if (m === 'sleep') out += lineEyes(46, 74, ey);
    else if (m === 'love') out += heartEyes(46, 74, ey);
    else if (m === 'wink') out += oneArcEye(46, ey) + oneEye(74, ey);
    else out += bigEyes(46, 74, ey);

    // 볼터치
    out += '<ellipse cx="36" cy="79" rx="6.2" ry="4" fill="' + c.cheek + '" opacity="0.75"/>' +
      '<ellipse cx="84" cy="79" rx="6.2" ry="4" fill="' + c.cheek + '" opacity="0.75"/>';

    // 입
    if (m === 'joy') {
      out += '<path d="M53 82 q7 9 14 0 q-7 6 -14 0 z" fill="#e2748a" stroke="#e2748a" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="86" rx="3.2" ry="2" fill="#ffb3c0"/>';
    } else if (m === 'sleep') {
      out += '<ellipse cx="60" cy="84" rx="2.6" ry="3" fill="#e2748a"/>';
    } else if (m === 'love') {
      out += '<path d="M54 82 q6 7 12 0" stroke="#c96b7c" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    } else {
      out += '<path d="M55 82 q5 5 10 0" stroke="#c96b7c" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    }
    return out;
  }

  /* ---------------- 귀 · 꼬리 · 액세서리 ---------------- */
  function earsSVG(c) {
    var k = c.kind;
    if (k === 'bear') {
      return '<circle cx="31" cy="36" r="13.5" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="31" cy="37" r="7.2" fill="' + c.ear + '"/>' +
        '<circle cx="89" cy="36" r="13.5" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="89" cy="37" r="7.2" fill="' + c.ear + '"/>';
    }
    if (k === 'rabbit') {
      return '<g transform="rotate(-11 45 20)"><ellipse cx="45" cy="20" rx="10.5" ry="23" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<ellipse cx="45" cy="21" rx="5.6" ry="16" fill="' + c.ear + '"/></g>' +
        '<g transform="rotate(11 75 20)"><ellipse cx="75" cy="20" rx="10.5" ry="23" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<ellipse cx="75" cy="21" rx="5.6" ry="16" fill="' + c.ear + '"/></g>';
    }
    if (k === 'cat') {
      return '<path d="M29 45 L27 13 L55 31 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M34 40 L33 21 L49 32 Z" fill="' + c.ear + '"/>' +
        '<path d="M91 45 L93 13 L65 31 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M86 40 L87 21 L71 32 Z" fill="' + c.ear + '"/>';
    }
    if (k === 'dog') {
      return '<g transform="rotate(-8 26 64)"><ellipse cx="26" cy="64" rx="11.5" ry="19" fill="' + c.ear + '" stroke="' + c.shade + '" stroke-width="2"/></g>' +
        '<g transform="rotate(8 94 64)"><ellipse cx="94" cy="64" rx="11.5" ry="19" fill="' + c.ear + '" stroke="' + c.shade + '" stroke-width="2"/></g>';
    }
    if (k === 'cloud') {
      return '<circle cx="26" cy="54" r="15" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="94" cy="54" r="15" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="37" cy="31" r="13" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="83" cy="31" r="13" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="60" cy="24" r="14" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    }
    if (k === 'chick') {
      return '<path d="M53 28 q-6 -13 3 -17 q0 8 6 9 q6 1 7 9" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M80 30 q7 -8 12 -2 q-7 0 -9 5" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>';
    }
    if (k === 'dino') {
      return '<path d="M36 34 L44 12 L52 30 Z" fill="' + c.accent + '" stroke="' + c.shade + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M55 30 L63 6 L71 28 Z" fill="' + c.accent + '" stroke="' + c.shade + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M72 32 L82 14 L86 34 Z" fill="' + c.accent + '" stroke="' + c.shade + '" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    if (k === 'squirrel') {
      return '<path d="M33 42 L30 16 L52 32 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M87 42 L90 16 L68 32 Z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M37 36 L35 23 L46 32 Z" fill="' + c.ear + '"/>' +
        '<path d="M83 36 L85 23 L74 32 Z" fill="' + c.ear + '"/>';
    }
    return '';
  }

  function backSVG(c) {
    var k = c.kind;
    if (k === 'squirrel') {
      return '<path d="M88 118 q34 -4 30 -44 q-2 -26 -22 -26 q-10 0 -12 8 q14 2 16 18 q3 24 -16 34 z" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M96 96 q10 -22 2 -38" stroke="' + c.shade + '" stroke-width="2" fill="none" opacity="0.6"/>';
    }
    if (k === 'dino') {
      return '<path d="M86 108 q22 6 26 -8 q-14 2 -18 -8 z" fill="' + c.accent + '" stroke="' + c.shade + '" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    if (k === 'cloud') {
      return '<circle cx="34" cy="118" r="17" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>' +
        '<circle cx="86" cy="118" r="17" fill="' + c.body + '" stroke="' + c.shade + '" stroke-width="2"/>';
    }
    return '';
  }

  function accSVG(c) {
    var a = c.acc;
    if (a === 'berry') {
      return '<g transform="translate(88 42) rotate(18)"><path d="M0 -6 q7 -4 8 4 q1 8 -8 10 q-9 -2 -8 -10 q1 -8 8 -4 z" fill="#ff7b93" stroke="#e2586f" stroke-width="1.4"/>' +
        '<path d="M-5 -7 q5 -6 10 0 q-5 -2 -10 0 z" fill="#7cc27a" stroke="#5aa35c" stroke-width="1.2"/>' +
        '<circle cx="-2.5" cy="1" r="0.9" fill="#fff"/><circle cx="2.5" cy="3" r="0.9" fill="#fff"/></g>';
    }
    if (a === 'bow') {
      return '<g transform="translate(86 40)"><path d="M0 0 q-11 -8 -13 1 q2 9 13 3 z" fill="' + c.accent + '"/>' +
        '<path d="M0 0 q11 -8 13 1 q-2 9 -13 3 z" fill="' + c.accent + '"/>' +
        '<circle cx="0" cy="2" r="3.4" fill="#fff0f5" stroke="' + c.accent + '" stroke-width="1.2"/></g>';
    }
    if (a === 'whisker') {
      return '<g stroke="' + c.shade + '" stroke-width="1.6" stroke-linecap="round">' +
        '<path d="M26 76 L12 73"/><path d="M26 81 L12 83"/><path d="M94 76 L108 73"/><path d="M94 81 L108 83"/></g>';
    }
    if (a === 'collar') {
      return '<path d="M40 96 q20 10 40 0" fill="none" stroke="' + c.accent + '" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="60" cy="102" r="4.2" fill="#ffd76e" stroke="#e0ae3a" stroke-width="1.2"/>';
    }
    if (a === 'star') {
      return '<path d="M86 74 l2.4 4.8 5.3 0.8 -3.8 3.7 0.9 5.2 -4.8 -2.5 -4.8 2.5 0.9 -5.2 -3.8 -3.7 5.3 -0.8 z" fill="#ffe9a3" stroke="#f0c25a" stroke-width="1.2"/>';
    }
    if (a === 'sprout') {
      return '<g transform="translate(60 12)"><path d="M0 8 q-1 -9 2 -12" stroke="#6fae6b" stroke-width="2" fill="none"/>' +
        '<path d="M1 -1 q-8 -4 -8 -9 q8 0 8 9 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.1"/>' +
        '<path d="M2 -3 q8 -5 9 -10 q-9 1 -9 10 z" fill="#8ed08a" stroke="#6fae6b" stroke-width="1.1"/></g>';
    }
    if (a === 'flower') {
      return '<g transform="translate(88 38)">' +
        [0, 72, 144, 216, 288].map(function (deg) {
          return '<ellipse cx="0" cy="-5.5" rx="3.2" ry="4.6" fill="#ffd3e6" stroke="#f7a8c4" stroke-width="0.9" transform="rotate(' + deg + ')"/>';
        }).join('') +
        '<circle cx="0" cy="0" r="2.8" fill="#ffe08a" stroke="#f0bf4a" stroke-width="0.9"/></g>';
    }
    if (a === 'blanketStar') {
      return '<path d="M58 30 l2.2 4.4 4.9 0.7 -3.5 3.4 0.8 4.8 -4.4 -2.3 -4.4 2.3 0.8 -4.8 -3.5 -3.4 4.9 -0.7 z" fill="#fff2b8" stroke="#e5c05a" stroke-width="1.1"/>';
    }
    return '';
  }

  function moodSparkles(mood, accent) {
    if (mood === 'love' || mood === 'joy') {
      return '<g opacity="0.9">' +
        '<path d="M98 34 c-4 -4 -5 -7 -2.5 -8.4 c1.4 -0.8 2.6 0.6 2.5 2 c0 -1.4 1.2 -2.8 2.6 -2 c2.4 1.4 1.4 4.4 -2.6 8.4 z" fill="#ff8fa8"/>' +
        '<path d="M18 48 l1.8 3.6 4 0.6 -2.9 2.8 0.7 4 -3.6 -1.9 -3.6 1.9 0.7 -4 -2.9 -2.8 4 -0.6 z" fill="' + (accent || '#ffd166') + '"/>' +
        '</g>';
    }
    if (mood === 'sleep') {
      return '<g fill="#b9a9d6" font-size="11" font-weight="700" font-family="sans-serif">' +
        '<text x="92" y="26">z</text><text x="100" y="15" font-size="8">z</text></g>';
    }
    return '';
  }

  /* ---------------- 캐릭터 SVG ---------------- */
  function characterInner(opts) {
    opts = opts || {};
    var c = byId(opts.id);
    var mood = opts.mood || 'happy';
    var g = uid('cb');
    var shade = c.shade;
    var out = '';
    out += '<defs><radialGradient id="' + g + '" cx="42%" cy="30%" r="78%">' +
      '<stop offset="0%" stop-color="' + sh(c.body, 0.14) + '"/>' +
      '<stop offset="100%" stop-color="' + c.body + '"/></radialGradient></defs>';
    out += '<ellipse cx="60" cy="137" rx="40" ry="6" fill="#6b5a7a" opacity="0.13"/>';
    out += backSVG(c);
    // 몸통
    out += '<ellipse cx="60" cy="112" rx="29" ry="24" fill="url(#' + g + ')" stroke="' + shade + '" stroke-width="2"/>';
    out += '<ellipse cx="60" cy="120" rx="15" ry="11" fill="#ffffff" opacity="0.28"/>';
    // 팔
    out += '<ellipse cx="31" cy="108" rx="9" ry="11.5" transform="rotate(-14 31 108)" fill="' + c.body + '" stroke="' + shade + '" stroke-width="2"/>';
    out += '<ellipse cx="89" cy="108" rx="9" ry="11.5" transform="rotate(14 89 108)" fill="' + c.body + '" stroke="' + shade + '" stroke-width="2"/>';
    // 발
    out += '<ellipse cx="46" cy="131" rx="12" ry="7.6" fill="' + c.body + '" stroke="' + shade + '" stroke-width="2"/>';
    out += '<ellipse cx="74" cy="131" rx="12" ry="7.6" fill="' + c.body + '" stroke="' + shade + '" stroke-width="2"/>';
    // 머리
    out += '<circle cx="60" cy="62" r="36" fill="url(#' + g + ')" stroke="' + shade + '" stroke-width="2"/>';
    out += earsSVG(c);
    out += accSVG(c);
    out += faceSVG(c, mood);
    out += moodSparkles(mood, c.accent);
    if (c.kind === 'chick') {
      out += '<path d="M52 80 L68 80 L60 89 Z" fill="#f7a636" stroke="#e08f1f" stroke-width="1.2" stroke-linejoin="round"/>';
      out += '<ellipse cx="27" cy="110" rx="8" ry="10" transform="rotate(-16 27 110)" fill="' + sh(c.body, -0.06) + '" stroke="' + shade + '" stroke-width="2"/>';
      out += '<ellipse cx="93" cy="110" rx="8" ry="10" transform="rotate(16 93 110)" fill="' + sh(c.body, -0.06) + '" stroke="' + shade + '" stroke-width="2"/>';
    }
    return out;
  }

  function characterSVG(opts) {
    opts = opts || {};
    var c = byId(opts.id || (window.__HH_STATE && window.__HH_STATE.charId));
    var size = opts.size || 120;
    var h = Math.round(size * 140 / 120);
    return '<svg class="char-svg' + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 120 140" width="' + size + '" height="' + h +
      '" role="img" aria-label="' + c.name + ' 캐릭터">' + characterInner(opts) + '</svg>';
  }

  /* ---------------- 반려동물 8종 ---------------- */
  var PETS = [
    { id: 'pet_lizard', name: '개코도마뱀', emoji: '🦎', price: 90, desc: '코끝이 반질반질, 종종종 달리는 초록 점박이 도마뱀.' },
    { id: 'pet_chicken', name: '꼬꼬 닭', emoji: '🐔', price: 70, desc: '아침을 알리는 흰 닭. 벼슬이 아주 자랑스러워요.' },
    { id: 'pet_dog', name: '복슬 강아지', emoji: '🐶', price: 80, desc: '꼬리를 흔들면 온 집이 흔들리는 복슬 강아지.' },
    { id: 'pet_cat', name: '삼색 고양이', emoji: '🐱', price: 120, desc: '세 가지 색 털을 가진, 창가 햇살을 좋아하는 고양이.' },
    { id: 'pet_rabbit', name: '아기 토끼', emoji: '🐰', price: 100, desc: '긴 귀를 쫑긋 세우고 당근을 기다리는 아기 토끼.' },
    { id: 'pet_hamster', name: '골든 햄스터', emoji: '🐹', price: 110, desc: '볼주머니에 간식을 가득 넣는 황금빛 햄스터.' },
    { id: 'pet_turtle', name: '아기 거북이', emoji: '🐢', price: 100, desc: '느려도 끝까지 함께 가는 등껍질 친구.' },
    { id: 'pet_bird', name: '파랑새', emoji: '🐦', price: 130, desc: '창가에서 노래하는 하늘색 파랑새.' }
  ];

  function petById(id) {
    for (var i = 0; i < PETS.length; i++) if (PETS[i].id === id) return PETS[i];
    return null;
  }
  function pEye(x, y) {
    return '<circle cx="' + x + '" cy="' + y + '" r="2.5" fill="' + EYE + '"/><circle cx="' + n1(x + 0.9) + '" cy="' + n1(y - 0.9) + '" r="0.9" fill="#fff"/>';
  }
  function pCheek(x, y, col) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="3.4" ry="2.2" fill="' + (col || '#ffb0b8') + '" opacity="0.8"/>'; }

  function petInner(id, mood) {
    var m = mood || 'happy';
    var out = '<ellipse cx="40" cy="72" rx="26" ry="4.4" fill="#6b5a7a" opacity="0.13"/>';
    if (id === 'pet_dog') {
      out += '<ellipse cx="42" cy="54" rx="21" ry="15" fill="#e2b98a" stroke="#c79a68" stroke-width="2"/>' +
        '<circle cx="30" cy="33" r="15" fill="#eec69b" stroke="#c79a68" stroke-width="2"/>' +
        '<ellipse cx="17" cy="40" rx="6" ry="10" transform="rotate(-14 17 40)" fill="#cf9f72" stroke="#b98659" stroke-width="1.6"/>' +
        '<ellipse cx="43" cy="40" rx="6" ry="10" transform="rotate(14 43 40)" fill="#cf9f72" stroke="#b98659" stroke-width="1.6"/>' +
        pEye(25, 31) + pEye(36, 31) + pCheek(20, 38) + pCheek(40, 38) +
        '<ellipse cx="30" cy="38" rx="2.6" ry="2" fill="#8a5a3a"/>' +
        '<path d="M30 40 q-2 4 1 4 q3 0 1 -4" fill="#ff9aa8"/>' +
        '<path d="M58 46 q8 -6 6 -12" stroke="#c79a68" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="42" cy="64" rx="9" ry="6" fill="#f6e3cb" opacity="0.7"/>';
    } else if (id === 'pet_cat') {
      out += '<ellipse cx="42" cy="56" rx="22" ry="14" fill="#fffdf8" stroke="#d9cbb8" stroke-width="2"/>' +
        '<circle cx="30" cy="34" r="14" fill="#fffdf8" stroke="#d9cbb8" stroke-width="2"/>' +
        '<path d="M20 26 L17 12 L30 21 Z" fill="#f7c58a" stroke="#d9a86e" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M40 26 L43 12 L30 21 Z" fill="#5a4a44" stroke="#3f322c" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M36 22 q8 0 12 5 q-6 8 -12 4 z" fill="#f7c58a" opacity="0.9"/>' +
        pEye(24, 33) + pEye(36, 33) + pCheek(19, 39) + pCheek(41, 39) +
        '<path d="M29 37 l2 2 l2 -2" stroke="#c98b5a" stroke-width="1.4" fill="none"/>' +
        '<g stroke="#cfc0ae" stroke-width="1.1"><path d="M14 36 L6 34"/><path d="M14 39 L6 41"/><path d="M46 36 L54 34"/><path d="M46 39 L54 41"/></g>' +
        '<path d="M62 52 q10 -2 8 -14" stroke="#d9cbb8" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    } else if (id === 'pet_rabbit') {
      out += '<ellipse cx="42" cy="56" rx="20" ry="14" fill="#fff6ea" stroke="#e4d2bd" stroke-width="2"/>' +
        '<circle cx="32" cy="36" r="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="2"/>' +
        '<g transform="rotate(-10 26 18)"><ellipse cx="26" cy="18" rx="5" ry="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.8"/><ellipse cx="26" cy="19" rx="2.4" ry="9" fill="#ffd9e2"/></g>' +
        '<g transform="rotate(10 41 18)"><ellipse cx="41" cy="18" rx="5" ry="13" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.8"/><ellipse cx="41" cy="19" rx="2.4" ry="9" fill="#ffd9e2"/></g>' +
        pEye(27, 35) + pEye(38, 35) + pCheek(22, 41) + pCheek(43, 41) +
        '<path d="M31 40 l2 2 l2 -2" stroke="#e2859a" stroke-width="1.3" fill="none"/>' +
        '<path d="M31 41 v2 M34 41 v2" stroke="#e4d2bd" stroke-width="1"/>' +
        '<circle cx="58" cy="58" r="4.6" fill="#fff6ea" stroke="#e4d2bd" stroke-width="1.6"/>';
    } else if (id === 'pet_hamster') {
      out += '<ellipse cx="40" cy="52" rx="23" ry="18" fill="#f2c268" stroke="#d8a544" stroke-width="2"/>' +
        '<circle cx="30" cy="34" r="14" fill="#f7cf84" stroke="#d8a544" stroke-width="2"/>' +
        '<circle cx="19" cy="27" r="5" fill="#f2c268" stroke="#d8a544" stroke-width="1.6"/>' +
        '<circle cx="41" cy="27" r="5" fill="#f2c268" stroke="#d8a544" stroke-width="1.6"/>' +
        pEye(25, 33) + pEye(36, 33) + '<ellipse cx="18" cy="40" rx="5" ry="4" fill="#ffcf9e" opacity="0.9"/><ellipse cx="43" cy="40" rx="5" ry="4" fill="#ffcf9e" opacity="0.9"/>' +
        '<ellipse cx="30" cy="39" rx="2" ry="1.6" fill="#a56b2e"/>' +
        '<path d="M28 41 q2 3 4 0" stroke="#a56b2e" stroke-width="1.2" fill="none"/>' +
        '<ellipse cx="40" cy="65" rx="12" ry="6" fill="#fff0cf" opacity="0.8"/>' +
        '<circle cx="61" cy="60" r="4" fill="#f7cf84" stroke="#d8a544" stroke-width="1.4"/>';
    } else if (id === 'pet_turtle') {
      out += '<ellipse cx="40" cy="52" rx="22" ry="16" fill="#8ed3a8" stroke="#69b289" stroke-width="2"/>' +
        '<path d="M22 52 q18 -22 36 0 q-8 14 -18 15 q-10 -1 -18 -15 z" fill="#63b98a" stroke="#4f9d72" stroke-width="2"/>' +
        '<path d="M32 40 l8 10 l-8 10 M48 40 l-8 10 l8 10 M22 50 h36" stroke="#9fe0b6" stroke-width="1.4" fill="none" opacity="0.9"/>' +
        '<circle cx="16" cy="46" r="8" fill="#a8e2bc" stroke="#69b289" stroke-width="2"/>' +
        pEye(13, 44) + pEye(20, 44) + pCheek(11, 49) + pCheek(23, 49) +
        '<path d="M14 50 q3 2 6 0" stroke="#4f9d72" stroke-width="1.3" fill="none"/>' +
        '<ellipse cx="22" cy="64" rx="5" ry="3.4" fill="#a8e2bc" stroke="#69b289" stroke-width="1.4"/>' +
        '<ellipse cx="52" cy="64" rx="5" ry="3.4" fill="#a8e2bc" stroke="#69b289" stroke-width="1.4"/>';
    } else if (id === 'pet_bird') {
      out += '<ellipse cx="42" cy="52" rx="19" ry="16" fill="#9fd0f5" stroke="#79b2dd" stroke-width="2"/>' +
        '<circle cx="30" cy="32" r="12" fill="#b6dcfb" stroke="#79b2dd" stroke-width="2"/>' +
        '<path d="M26 22 q5 -8 10 0" fill="#9fd0f5" stroke="#79b2dd" stroke-width="1.4"/>' +
        pEye(26, 31) + pEye(36, 31) + pCheek(21, 37) + pCheek(39, 37) +
        '<path d="M29 36 L40 38 L29 41 Z" fill="#f7b23b" stroke="#df9420" stroke-width="1"/>' +
        '<ellipse cx="48" cy="50" rx="10" ry="8" fill="#7fbfe8" stroke="#69a9d4" stroke-width="1.4"/>' +
        '<path d="M58 56 q14 -4 16 -18 q2 -8 -6 -8 q-6 0 -6 8 q0 12 -10 14 z" fill="#7fbfe8" stroke="#69a9d4" stroke-width="1.4"/>' +
        '<path d="M40 68 l-3 5 M46 68 l3 5" stroke="#e0a23a" stroke-width="2" stroke-linecap="round"/>';
    } else if (id === 'pet_chicken') {
      out += '<ellipse cx="40" cy="52" rx="19" ry="17" fill="#fffdf6" stroke="#e6dcc8" stroke-width="2"/>' +
        '<circle cx="38" cy="30" r="13" fill="#fffdf6" stroke="#e6dcc8" stroke-width="2"/>' +
        '<path d="M31 18 q2 -7 5 -1 q2 -8 5 -1 q2 -7 5 0" fill="#f26d6d" stroke="#d95151" stroke-width="1.3" stroke-linejoin="round"/>' +
        pEye(34, 29) + pEye(43, 29) + pCheek(28, 35) + pCheek(47, 35) +
        '<path d="M36 34 L45 36 L36 39 Z" fill="#f7b23b" stroke="#df9420" stroke-width="1"/>' +
        '<ellipse cx="53" cy="48" rx="9" ry="7" fill="#f4ecd8" stroke="#e0d4bb" stroke-width="1.4"/>' +
        '<path d="M36 68 l-3 5 M44 68 l3 5" stroke="#e0a23a" stroke-width="2.2" stroke-linecap="round"/>';
    } else {
      // 개코도마뱀
      out += '<path d="M58 52 q16 2 18 -10" stroke="#79c98d" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<ellipse cx="40" cy="52" rx="24" ry="12" fill="#9ad6a0" stroke="#76b97e" stroke-width="2"/>' +
        '<circle cx="20" cy="44" r="11" fill="#a8e0ad" stroke="#76b97e" stroke-width="2"/>' +
        '<circle cx="13" cy="41" r="1.5" fill="#5f9a68"/><circle cx="18" cy="40" r="1.5" fill="#5f9a68"/>' +
        pEye(17, 44) + pEye(25, 44) + pCheek(13, 49) + pCheek(28, 49) +
        '<path d="M17 50 q3 2 6 0" stroke="#5f9a68" stroke-width="1.2" fill="none"/>' +
        '<circle cx="38" cy="46" r="3" fill="#6fb878" opacity="0.8"/><circle cx="48" cy="54" r="2.4" fill="#6fb878" opacity="0.8"/>' +
        '<circle cx="28" cy="57" r="2.2" fill="#6fb878" opacity="0.8"/>' +
        '<ellipse cx="30" cy="64" rx="5" ry="3" fill="#a8e0ad" stroke="#76b97e" stroke-width="1.4"/>' +
        '<ellipse cx="50" cy="64" rx="5" ry="3" fill="#a8e0ad" stroke="#76b97e" stroke-width="1.4"/>';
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

  /* ---------------- 집꾸미기 가구 · 소품 10종 ---------------- */
  var FURNITURE = [
    { id: 'furn_sofa', name: '폭신 딸기 소파', emoji: '🛋️', price: 120, desc: '딸기 쿠션을 얹은 폭신폭신 분홍 소파.' },
    { id: 'furn_bed', name: '구름 침대', emoji: '🛏️', price: 160, desc: '구름처럼 몽글몽글한 하얀 침대. 꿈도 폭신해져요.' },
    { id: 'furn_desk', name: '원목 책상', emoji: '🪵', price: 90, desc: '한자 노트를 펼치기 좋은 따뜻한 원목 책상.' },
    { id: 'furn_rug', name: '몽글 러그', emoji: '🧶', price: 60, desc: '발끝이 사르르 녹는 동그란 털 러그.' },
    { id: 'furn_plant', name: '화분(몬스테라)', emoji: '🪴', price: 70, desc: '초록 잎이 쑥쑥 자라는 몬스테라 화분.' },
    { id: 'furn_lamp', name: '달빛 무드등', emoji: '🕯️', price: 80, desc: '밤에 은은하게 달빛을 흘리는 스탠드 조명.' },
    { id: 'furn_curtain', name: '별 커튼', emoji: '🪟', price: 100, desc: '별이 수놓아진 커튼. 바람에 살랑살랑.' },
    { id: 'furn_table', name: '티타임 테이블', emoji: '🍵', price: 110, desc: '따뜻한 차 한 잔을 올려 두는 작은 탁자.' },
    { id: 'furn_shelf', name: '미니 책장', emoji: '📚', price: 130, desc: '그림책과 한자 노트를 정리하는 작은 책장.' },
    { id: 'furn_teddy', name: '곰인형 선반', emoji: '🧸', price: 140, desc: '곰인형이 걸터앉은 벽걸이 선반.' }
  ];

  function furnById(id) {
    for (var i = 0; i < FURNITURE.length; i++) if (FURNITURE[i].id === id) return FURNITURE[i];
    return null;
  }

  function furnitureInner(id) {
    var out = '';
    if (id === 'furn_sofa') {
      out += '<ellipse cx="40" cy="72" rx="30" ry="4" fill="#6b5a7a" opacity="0.12"/>' +
        '<rect x="8" y="34" width="64" height="30" rx="12" fill="#ffafc5" stroke="#e58ba6" stroke-width="2"/>' +
        '<rect x="14" y="24" width="52" height="20" rx="9" fill="#ffc2d3" stroke="#e58ba6" stroke-width="2"/>' +
        '<rect x="16" y="48" width="24" height="16" rx="7" fill="#ffd5e0"/>' +
        '<rect x="42" y="48" width="22" height="16" rx="7" fill="#ffd5e0"/>' +
        '<circle cx="62" cy="46" r="7" fill="#ff8ba7" stroke="#e06a8a" stroke-width="1.4"/>' +
        '<path d="M62 41 q4 -4 5 0 q-2 3 -5 4 q-3 -1 -5 -4 q1 -4 5 0 z" fill="#7cc27a"/>' +
        '<rect x="12" y="64" width="6" height="8" rx="2" fill="#c98b5a"/><rect x="62" y="64" width="6" height="8" rx="2" fill="#c98b5a"/>';
    } else if (id === 'furn_bed') {
      out += '<ellipse cx="40" cy="72" rx="30" ry="4" fill="#6b5a7a" opacity="0.12"/>' +
        '<path d="M10 44 q-6 0 -6 -7 q0 -6 6 -7 q-1 -9 8 -9 q6 0 8 5 q4 -8 12 -6 q8 2 8 10 q8 -3 12 3 q4 6 -1 11 z" fill="#ffffff" stroke="#d9d0e6" stroke-width="2" transform="translate(0 8)"/>' +
        '<rect x="12" y="50" width="56" height="18" rx="9" fill="#eef2ff" stroke="#cdd6ef" stroke-width="2"/>' +
        '<rect x="18" y="44" width="20" height="12" rx="6" fill="#ffffff" stroke="#d9d0e6" stroke-width="1.6"/>' +
        '<rect x="16" y="56" width="48" height="10" rx="5" fill="#cfe0ff"/>' +
        '<path d="M56 54 l2.4 4.6 4.9 0.7 -3.5 3.4 0.8 4.8 -4.6 -2.4 -4.6 2.4 0.8 -4.8 -3.5 -3.4 4.9 -0.7 z" fill="#ffffff" opacity="0.9"/>' +
        '<rect x="14" y="68" width="5" height="6" rx="2" fill="#c9b6ee"/><rect x="61" y="68" width="5" height="6" rx="2" fill="#c9b6ee"/>';
    } else if (id === 'furn_desk') {
      out += '<ellipse cx="40" cy="72" rx="28" ry="4" fill="#6b5a7a" opacity="0.12"/>' +
        '<rect x="8" y="34" width="64" height="10" rx="4" fill="#d8a86e" stroke="#b5874f" stroke-width="2"/>' +
        '<rect x="12" y="44" width="6" height="26" rx="2" fill="#c1904f"/><rect x="62" y="44" width="6" height="26" rx="2" fill="#c1904f"/>' +
        '<rect x="18" y="24" width="20" height="12" rx="2" fill="#fff6e8" stroke="#cbb18c" stroke-width="1.4"/>' +
        '<path d="M22 27 h12 M22 31 h9" stroke="#c9b6a0" stroke-width="1"/>' +
        '<rect x="44" y="26" width="4" height="10" rx="1.6" fill="#f7b23b"/>' +
        '<circle cx="52" cy="28" r="5" fill="#9fd0f5" stroke="#79b2dd" stroke-width="1.2"/>' +
        '<path d="M20 60 q10 -4 20 0" stroke="#c1904f" stroke-width="1.4" fill="none" opacity="0.5"/>';
    } else if (id === 'furn_rug') {
      out += '<ellipse cx="40" cy="56" rx="34" ry="17" fill="#ffd7e6" stroke="#f0aec7" stroke-width="2"/>' +
        '<ellipse cx="40" cy="56" rx="24" ry="12" fill="#fff0f5" stroke="#f7c2d5" stroke-width="1.6"/>' +
        '<ellipse cx="40" cy="56" rx="13" ry="6.5" fill="#ffd7e6" stroke="#f0aec7" stroke-width="1.4"/>' +
        '<circle cx="26" cy="50" r="2" fill="#ffffff" opacity="0.9"/><circle cx="54" cy="60" r="2" fill="#ffffff" opacity="0.9"/>';
    } else if (id === 'furn_plant') {
      out += '<ellipse cx="40" cy="72" rx="22" ry="4" fill="#6b5a7a" opacity="0.12"/>' +
        '<path d="M30 56 h20 l-3 16 h-14 z" fill="#e7a978" stroke="#c98b5a" stroke-width="2" stroke-linejoin="round"/>' +
        '<path d="M30 56 h20" stroke="#c98b5a" stroke-width="3"/>' +
        '<path d="M40 54 q-2 -18 -16 -24 q-2 16 16 24 z" fill="#8ed08a" stroke="#5fa863" stroke-width="1.6"/>' +
        '<path d="M40 52 q4 -16 18 -18 q-2 14 -18 18 z" fill="#7cc27a" stroke="#5fa863" stroke-width="1.6"/>' +
        '<path d="M40 54 q-10 -8 -10 -20 q12 4 10 20 z" fill="#a5dca0" stroke="#5fa863" stroke-width="1.6"/>' +
        '<path d="M40 54 v-18" stroke="#5fa863" stroke-width="1.4" fill="none"/>';
    } else if (id === 'furn_lamp') {
      out += '<ellipse cx="40" cy="72" rx="18" ry="3.6" fill="#6b5a7a" opacity="0.12"/>' +
        '<path d="M40 64 v-22" stroke="#c9b6ee" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="40" cy="66" rx="12" ry="4" fill="#d9cdf5" stroke="#b9a4f0" stroke-width="1.6"/>' +
        '<path d="M24 40 q0 -20 16 -20 q16 0 16 20 z" fill="#fff4c9" stroke="#f0d98a" stroke-width="2"/>' +
        '<circle cx="40" cy="30" r="6" fill="#ffe9a3" opacity="0.9"/>' +
        '<g stroke="#f7d774" stroke-width="1.6" stroke-linecap="round" opacity="0.9"><path d="M22 44 l-4 3"/><path d="M58 44 l4 3"/><path d="M40 14 v-4"/></g>';
    } else if (id === 'furn_curtain') {
      out += '<rect x="4" y="10" width="72" height="4" rx="2" fill="#c9a97a"/>' +
        '<path d="M8 14 q10 24 4 46 q14 4 20 -2 q-8 -22 -2 -44 z" fill="#dfe6ff" stroke="#b9c6ef" stroke-width="1.6"/>' +
        '<path d="M72 14 q-10 24 -4 46 q-14 4 -20 -2 q8 -22 2 -44 z" fill="#dfe6ff" stroke="#b9c6ef" stroke-width="1.6"/>' +
        '<path d="M20 26 l1.6 3.2 3.4 0.5 -2.5 2.4 0.6 3.4 -3.1 -1.7 -3.1 1.7 0.6 -3.4 -2.5 -2.4 3.4 -0.5 z" fill="#fff2b8"/>' +
        '<path d="M58 34 l1.6 3.2 3.4 0.5 -2.5 2.4 0.6 3.4 -3.1 -1.7 -3.1 1.7 0.6 -3.4 -2.5 -2.4 3.4 -0.5 z" fill="#fff2b8"/>' +
        '<circle cx="40" cy="18" r="2.4" fill="#e6d2b0"/>';
    } else if (id === 'furn_table') {
      out += '<ellipse cx="40" cy="72" rx="24" ry="4" fill="#6b5a7a" opacity="0.12"/>' +
        '<ellipse cx="40" cy="44" rx="28" ry="9" fill="#f2d5b3" stroke="#cba878" stroke-width="2"/>' +
        '<path d="M40 52 v16 M28 66 l-4 4 M52 66 l4 4" stroke="#cba878" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="40" cy="54" rx="6" ry="2.4" fill="#e8c39a"/>' +
        '<path d="M26 40 q0 -8 6 -8 q6 0 6 8 z" fill="#a8e0bc" stroke="#7cc79a" stroke-width="1.4"/>' +
        '<circle cx="30" cy="30" r="1.6" fill="#7cc79a"/>' +
        '<path d="M48 42 q-2 -6 2 -8 q4 2 2 8 z" fill="#ffd9e2" stroke="#e9a9bc" stroke-width="1.2"/>' +
        '<ellipse cx="54" cy="42" rx="4" ry="2" fill="#fff" stroke="#d9cbb8" stroke-width="1"/>';
    } else if (id === 'furn_shelf') {
      out += '<rect x="12" y="14" width="56" height="56" rx="4" fill="#e0b988" stroke="#bf9463" stroke-width="2"/>' +
        '<rect x="16" y="18" width="48" height="20" fill="#f6e3cb"/>' +
        '<rect x="16" y="42" width="48" height="20" fill="#f6e3cb"/>' +
        '<rect x="18" y="22" width="6" height="16" rx="1.4" fill="#ffb3c8"/><rect x="26" y="20" width="6" height="18" rx="1.4" fill="#a8d8f0"/>' +
        '<rect x="34" y="23" width="6" height="15" rx="1.4" fill="#c9b6ee"/><rect x="42" y="21" width="6" height="17" rx="1.4" fill="#ffe08a"/>' +
        '<path d="M54 36 q6 -4 8 2" stroke="#7cc27a" stroke-width="2" fill="none"/>' +
        '<rect x="18" y="46" width="14" height="12" rx="2" fill="#d9cdf5"/><rect x="36" y="48" width="10" height="10" rx="2" fill="#ffd7e6"/>' +
        '<circle cx="54" cy="52" r="3.4" fill="#f7c58a" stroke="#d9a86e" stroke-width="1"/>' +
        '<rect x="12" y="60" width="56" height="4" rx="2" fill="#bf9463"/>';
    } else if (id === 'furn_teddy') {
      out += '<rect x="10" y="40" width="60" height="6" rx="3" fill="#d8a86e" stroke="#b5874f" stroke-width="1.6"/>' +
        '<path d="M16 46 l4 8 M64 46 l-4 8" stroke="#b5874f" stroke-width="2"/>' +
        '<circle cx="40" cy="22" r="11" fill="#dcb98f" stroke="#bd9a70" stroke-width="1.8"/>' +
        '<circle cx="32" cy="13" r="4.4" fill="#dcb98f" stroke="#bd9a70" stroke-width="1.4"/>' +
        '<circle cx="48" cy="13" r="4.4" fill="#dcb98f" stroke="#bd9a70" stroke-width="1.4"/>' +
        '<ellipse cx="40" cy="34" rx="9" ry="7" fill="#dcb98f" stroke="#bd9a70" stroke-width="1.6"/>' +
        '<circle cx="36" cy="21" r="1.6" fill="' + EYE + '"/><circle cx="44" cy="21" r="1.6" fill="' + EYE + '"/>' +
        '<ellipse cx="40" cy="26" rx="2" ry="1.4" fill="#a3764c"/>' +
        '<path d="M36 37 q4 3 8 0" stroke="#a3764c" stroke-width="1.2" fill="none"/>' +
        '<path d="M40 30 v3" stroke="#a3764c" stroke-width="1"/>' +
        '<circle cx="40" cy="30" r="4.6" fill="#ffc2d3" opacity="0.7"/>';
    }
    return out;
  }

  function furnitureSVG(opts) {
    opts = opts || {};
    var id = opts.id;
    var info = furnById(id);
    var size = opts.size || 72;
    return '<svg class="furn-svg" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" role="img" aria-label="' +
      (info ? info.name : '가구') + '">' + furnitureInner(id) + '</svg>';
  }

  /* ---------------- 벽지 테마 ---------------- */
  var WALLPAPERS = [
    { id: 'wall_pastel', name: '파스텔 벽지', wall1: '#fff3f7', wall2: '#ffe6ef', floor: '#f6ddc8', accent: '#ffc2d6', price: 0, desc: '기본으로 깔린 몽글몽글 파스텔 벽지.' },
    { id: 'wall_star', name: '별빛 밤 벽지', wall1: '#3b3f6b', wall2: '#2b2f52', floor: '#5b4a6b', accent: '#ffe9a3', price: 150, desc: '밤하늘 별이 총총, 포근한 야경 테마.' },
    { id: 'wall_sakura', name: '벚꽃 벽지', wall1: '#fff0f5', wall2: '#ffe0ea', floor: '#f8e2d0', accent: '#ffaec6', price: 130, desc: '벚꽃 잎이 흩날리는 봄날 테마.' },
    { id: 'wall_mint', name: '민트 숲 벽지', wall1: '#e9fbf3', wall2: '#d6f3e6', floor: '#e8d9c0', accent: '#8ed9b8', price: 140, desc: '초록 잎이 우거진 민트 숲 테마.' },
    { id: 'wall_sunset', name: '노을 구름 벽지', wall1: '#fff1e2', wall2: '#ffdfd0', floor: '#efd2b8', accent: '#ffb08a', price: 160, desc: '주황빛 노을이 번지는 따뜻한 테마.' },
    { id: 'wall_rainbow', name: '무지개 벽지', wall1: '#fdf1ff', wall2: '#eaf4ff', floor: '#ffe6ef', accent: '#c9b6ee', price: 200, desc: '일곱 빛깔 무지개가 흐르는 꿈같은 테마.' }
  ];
  function wallById(id) {
    for (var i = 0; i < WALLPAPERS.length; i++) if (WALLPAPERS[i].id === id) return WALLPAPERS[i];
    return WALLPAPERS[0];
  }

  /* ---------------- 우리 집 외관 (Lv.1~6) ---------------- */
  var HOUSE_LEVELS = [
    { level: 1, id: 'house_lv1', name: '포근한 아기 오두막', desc: '작고 아늑한 첫 집. 굴뚝에서 연기가 몽글몽글.' },
    { level: 2, id: 'house_lv2', name: '햇살 정원집', desc: '햇살 가득한 마당과 꽃밭이 생겼어요.' },
    { level: 3, id: 'house_lv3', name: '다락방 코티지', desc: '동그란 다락방 창과 나무 울타리가 생겼어요.' },
    { level: 4, id: 'house_lv4', name: '꽃테라스 이층집', desc: '이층과 꽃 테라스, 발코니가 있는 집.' },
    { level: 5, id: 'house_lv5', name: '별빛 저택', desc: '별이 내려앉은 탑과 금빛 지붕의 저택.' },
    { level: 6, id: 'house_lv6', name: '무지개 구름 성', desc: '구름 위 무지개 성. 우리 집의 마지막 모습!' }
  ];
  function houseLevelInfo(lv) {
    for (var i = 0; i < HOUSE_LEVELS.length; i++) if (HOUSE_LEVELS[i].level === lv) return HOUSE_LEVELS[i];
    return HOUSE_LEVELS[0];
  }

  function skyFor(level, uidStr) {
    var sky;
    if (level <= 2) sky = ['#cdeaff', '#eaf7ff'];
    else if (level === 3) sky = ['#ffe6cf', '#fff6e8'];
    else if (level === 4) sky = ['#dff0ff', '#ffeef6'];
    else if (level === 5) sky = ['#2e3560', '#5b4a7a'];
    else sky = ['#ffe0f0', '#e6f2ff'];
    return '<linearGradient id="' + uidStr + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0%" stop-color="' + sky[0] + '"/><stop offset="100%" stop-color="' + sky[1] + '"/></linearGradient>';
  }

  function houseSVG(opts) {
    opts = opts || {};
    var lv = Math.max(1, Math.min(6, opts.level || 1));
    var u = uid('hs');
    var out = '<defs>' + skyFor(lv, u) + '</defs>';
    out += '<rect x="0" y="0" width="360" height="220" rx="20" fill="url(#' + u + ')"/>';

    // 해 · 달 · 별 · 무지개
    if (lv === 5) {
      out += '<circle cx="300" cy="44" r="20" fill="#fff4c9" opacity="0.9"/>' +
        '<circle cx="292" cy="40" r="18" fill="#5b4a7a" opacity="0.9"/>';
      out += [[40, 30], [90, 54], [150, 24], [210, 40], [250, 20], [330, 74], [70, 84]].map(function (p) {
        return '<path d="M' + p[0] + ' ' + p[1] + ' l1.6 3.6 3.8 0.5 -2.8 2.7 0.7 3.8 -3.3 -1.9 -3.3 1.9 0.7 -3.8 -2.8 -2.7 3.8 -0.5 z" fill="#fff2b8"/>';
      }).join('');
    } else if (lv === 6) {
      out += '<circle cx="308" cy="42" r="20" fill="#ffe9a3"/>';
      out += '<g fill="none" stroke-width="7" opacity="0.75">' +
        '<path d="M20 96 q80 -70 170 0" stroke="#ffb3c8"/><path d="M26 104 q74 -62 158 0" stroke="#ffd9a0"/>' +
        '<path d="M32 112 q68 -54 146 0" stroke="#c9e8a8"/><path d="M38 120 q62 -46 134 0" stroke="#a8d8f0"/>' +
        '<path d="M44 128 q56 -38 122 0" stroke="#c9b6ee"/></g>';
      out += '<ellipse cx="60" cy="120" rx="34" ry="16" fill="#ffffff" opacity="0.9"/>' +
        '<ellipse cx="92" cy="126" rx="26" ry="12" fill="#ffffff" opacity="0.85"/>' +
        '<ellipse cx="300" cy="128" rx="30" ry="14" fill="#ffffff" opacity="0.9"/>';
    } else {
      out += '<circle cx="300" cy="46" r="22" fill="#fff0b8"/>' +
        '<circle cx="300" cy="46" r="28" fill="#fff0b8" opacity="0.35"/>';
      out += '<ellipse cx="60" cy="40" rx="34" ry="15" fill="#ffffff" opacity="0.85"/>' +
        '<ellipse cx="90" cy="46" rx="24" ry="11" fill="#ffffff" opacity="0.8"/>';
    }

    // 언덕
    out += '<path d="M0 168 q70 -34 150 -12 q80 22 210 -6 v70 H0 Z" fill="#bfe3b0"/>' +
      '<path d="M0 186 q90 -20 180 0 q90 20 180 -2 v36 H0 Z" fill="#a6d69a"/>';

    // 마당의 나무 · 우체통
    out += '<rect x="52" y="160" width="8" height="30" rx="3" fill="#b98a5e"/>' +
      '<circle cx="56" cy="150" r="18" fill="#9fd6a4" stroke="#7cbb84" stroke-width="2"/>' +
      '<circle cx="42" cy="160" r="12" fill="#b3e2b6" stroke="#7cbb84" stroke-width="2"/>' +
      '<circle cx="70" cy="160" r="12" fill="#b3e2b6" stroke="#7cbb84" stroke-width="2"/>' +
      '<circle cx="56" cy="140" r="9" fill="#c6ecc8" opacity="0.9"/>';
    if (lv >= 2) {
      out += '<rect x="306" y="168" width="6" height="24" rx="2" fill="#c9a37a"/>' +
        '<rect x="294" y="152" width="30" height="18" rx="6" fill="#ffb3c8" stroke="#e58ba6" stroke-width="2"/>' +
        '<path d="M294 158 h30" stroke="#e58ba6" stroke-width="1.6"/>' +
        '<path d="M322 154 v9" stroke="#c98b5a" stroke-width="2"/>';
    }

    // 집 몸통 크기
    var tall = lv >= 4;
    var bodyW = 110 + (lv >= 4 ? 16 : 0);
    var bodyH = 66 + (tall ? 30 : 0) + (lv === 6 ? 14 : 0);
    var bx = 180 - bodyW / 2;
    var by = 176 - bodyH;

    // 뒤쪽 탑 (Lv5·6)
    if (lv >= 5) {
      out += '<rect x="' + (bx - 30) + '" y="' + (by - 18) + '" width="34" height="' + (bodyH + 18) + '" rx="6" fill="#fff4e8" stroke="#e0c9b0" stroke-width="2"/>' +
        '<path d="M' + (bx - 36) + ' ' + (by - 18) + ' L' + (bx - 13) + ' ' + (by - 52) + ' L' + (bx + 10) + ' ' + (by - 18) + ' Z" fill="' + (lv === 6 ? '#ffb3c8' : '#ffe08a') + '" stroke="#e0b070" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="' + (bx - 13) + '" cy="' + (by + 6) + '" r="7" fill="#cfe9ff" stroke="#a8cee8" stroke-width="2"/>' +
        '<circle cx="' + (bx - 13) + '" cy="' + (by + 6) + '" r="3" fill="#fff4c9"/>';
      out += '<rect x="' + (bx + bodyW - 4) + '" y="' + (by - 8) + '" width="34" height="' + (bodyH + 8) + '" rx="6" fill="#fff4e8" stroke="#e0c9b0" stroke-width="2"/>' +
        '<path d="M' + (bx + bodyW - 10) + ' ' + (by - 8) + ' L' + (bx + bodyW + 13) + ' ' + (by - 42) + ' L' + (bx + bodyW + 36) + ' ' + (by - 8) + ' Z" fill="' + (lv === 6 ? '#b7e0ff' : '#ffe08a') + '" stroke="#e0b070" stroke-width="2" stroke-linejoin="round"/>' +
        '<circle cx="' + (bx + bodyW + 13) + '" cy="' + (by + 14) + '" r="7" fill="#cfe9ff" stroke="#a8cee8" stroke-width="2"/>' +
        '<circle cx="' + (bx + bodyW + 13) + '" cy="' + (by + 14) + '" r="3" fill="#fff4c9"/>';
    }

    // 몸통
    out += '<rect x="' + bx + '" y="' + by + '" width="' + bodyW + '" height="' + bodyH + '" rx="10" fill="#fffaf2" stroke="#e6d3bd" stroke-width="2.4"/>';
    // 지붕
    var roofPeakX = 180, roofPeakY = by - 44;
    out += '<path d="M' + (bx - 16) + ' ' + by + ' L' + roofPeakX + ' ' + roofPeakY + ' L' + (bx + bodyW + 16) + ' ' + by + ' Z" fill="' +
      (lv >= 5 ? '#f2c14e' : lv >= 4 ? '#f4a7a1' : lv >= 3 ? '#e58b8b' : '#d98b7a') + '" stroke="' +
      (lv >= 5 ? '#d1a132' : '#c97474') + '" stroke-width="2.4" stroke-linejoin="round"/>';
    if (lv >= 5) {
      out += '<path d="M' + (bx - 16) + ' ' + by + ' L180 ' + roofPeakY + ' L' + (bx + bodyW + 16) + ' ' + by + '" fill="none" stroke="#fff0b8" stroke-width="1.4" opacity="0.7"/>';
    }
    // 굴뚝 + 연기
    out += '<rect x="' + (bx + bodyW - 34) + '" y="' + (roofPeakY + 12) + '" width="14" height="26" rx="3" fill="#e8c9a8" stroke="#cba878" stroke-width="2"/>';
    if (lv >= 2) {
      out += '<g fill="#ffffff" opacity="0.85">' +
        '<circle cx="' + (bx + bodyW - 27) + '" cy="' + (roofPeakY - 2) + '" r="6"/>' +
        '<circle cx="' + (bx + bodyW - 34) + '" cy="' + (roofPeakY - 12) + '" r="7.5"/>' +
        '<circle cx="' + (bx + bodyW - 24) + '" cy="' + (roofPeakY - 22) + '" r="5.5"/></g>';
    }
    // 문
    var doorW = 28, doorH = 40;
    out += '<rect x="' + (180 - doorW / 2) + '" y="' + (by + bodyH - doorH) + '" width="' + doorW + '" height="' + doorH + '" rx="13" fill="#d8a86e" stroke="#b5874f" stroke-width="2.2"/>' +
      '<circle cx="' + (180 + doorW / 2 - 7) + '" cy="' + (by + bodyH - doorH / 2) + '" r="2.4" fill="#fff0b8"/>' +
      '<path d="M' + (180 - doorW / 2 + 6) + ' ' + (by + bodyH - 12) + ' h16" stroke="#b5874f" stroke-width="1.6"/>';
    // 창문
    var winY = by + 14;
    out += '<g>' +
      '<rect x="' + (bx + 12) + '" y="' + winY + '" width="26" height="24" rx="5" fill="#cfe9ff" stroke="#f2f7ff" stroke-width="3"/>' +
      '<rect x="' + (bx + 12) + '" y="' + winY + '" width="26" height="24" rx="5" fill="none" stroke="#b9a4f0" stroke-width="1.6"/>' +
      '<path d="M' + (bx + 25) + ' ' + winY + ' v24 M' + (bx + 12) + ' ' + (winY + 12) + ' h26" stroke="#b9a4f0" stroke-width="1.4"/>' +
      '</g>';
    if (lv >= 3) {
      out += '<circle cx="' + (bx + bodyW - 24) + '" cy="' + (winY + 12) + '" r="13" fill="#cfe9ff" stroke="#b9a4f0" stroke-width="2"/>' +
        '<path d="M' + (bx + bodyW - 37) + ' ' + (winY + 12) + ' h26 M' + (bx + bodyW - 24) + ' ' + (winY - 1) + ' v26" stroke="#b9a4f0" stroke-width="1.3"/>';
    }
    if (tall) {
      out += '<rect x="' + (bx + bodyW / 2 - 14) + '" y="' + (by + bodyH - 96) + '" width="28" height="22" rx="5" fill="#cfe9ff" stroke="#b9a4f0" stroke-width="1.8"/>' +
        '<path d="M' + (bx + bodyW / 2) + ' ' + (by + bodyH - 96) + ' v22 M' + (bx + bodyW / 2 - 14) + ' ' + (by + bodyH - 85) + ' h28" stroke="#b9a4f0" stroke-width="1.2"/>';
    }
    if (lv >= 6) {
      // 성 깃발과 별
      out += '<path d="M180 ' + (roofPeakY - 6) + ' v-22" stroke="#c98b5a" stroke-width="2.4"/>' +
        '<path d="M180 ' + (roofPeakY - 28) + ' l18 6 l-18 7 z" fill="#ffb3c8" stroke="#e58ba6" stroke-width="1.2"/>' +
        '<circle cx="180" cy="' + (roofPeakY - 32) + '" r="3" fill="#ffe08a"/>';
    }
    // 정원 · 꽃 (Lv2+)
    if (lv >= 2) {
      var flowers = [[bx - 26, 190], [bx - 44, 196], [bx + bodyW + 26, 190], [bx + bodyW + 44, 196], [150, 200], [212, 202]];
      out += flowers.map(function (f, i) {
        var col = ['#ffb3c8', '#ffe08a', '#c9b6ee', '#ffb3c8', '#a8d8f0', '#ffd9a0'][i % 6];
        return '<path d="M' + f[0] + ' ' + (f[1] + 8) + ' v-10" stroke="#6fae6b" stroke-width="1.8"/>' +
          '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="5" fill="#fff8ea" stroke="' + col + '" stroke-width="2"/>' +
          '<circle cx="' + f[0] + '" cy="' + f[1] + '" r="2" fill="' + col + '"/>';
      }).join('');
    }
    if (lv >= 3) {
      out += '<g stroke="#d8b48c" stroke-width="2.6" stroke-linecap="round">' +
        '<path d="M' + (bx - 34) + ' 196 v-16 M' + (bx - 20) + ' 196 v-16 M' + (bx - 6) + ' 196 v-16 M' + (bx + 8) + ' 196 v-16"/>' +
        '<path d="M' + (bx - 38) + ' 184 h52"/></g>';
    }
    if (lv >= 4) {
      // 발코니 꽃상자
      out += '<rect x="' + (bx + 8) + '" y="' + (by + bodyH - 64) + '" width="' + (bodyW - 16) + '" height="6" rx="3" fill="#e8c9a8" stroke="#cba878" stroke-width="1.4"/>' +
        '<g>' + [[bx + 18, '#ffb3c8'], [bx + 32, '#ffe08a'], [bx + 46, '#c9b6ee'], [bx + 60, '#ffb3c8']].map(function (f) {
          return '<circle cx="' + f[0] + '" cy="' + (by + bodyH - 68) + '" r="4" fill="' + f[1] + '"/>';
        }).join('') + '</g>';
    }
    // Lv6 구름 위
    if (lv >= 6) {
      out += '<ellipse cx="80" cy="200" rx="46" ry="16" fill="#ffffff" opacity="0.85"/>' +
        '<ellipse cx="290" cy="204" rx="40" ry="14" fill="#ffffff" opacity="0.85"/>';
    }
    return '<svg class="house-svg" viewBox="0 0 360 220" width="100%" role="img" aria-label="우리 집 Lv.' + lv + ' ' + houseLevelInfo(lv).name + '">' + out + '</svg>';
  }

  /* ---------------- 방 안 (캐릭터 · 반려동물 · 가구) ---------------- */
  function wallpaperDeco(w, u) {
    var out = '';
    var i;
    if (w.id === 'wall_star') {
      for (i = 0; i < 14; i++) {
        var x = 18 + (i * 47) % 330, y = 14 + (i * 29) % 130;
        out += '<path d="M' + x + ' ' + y + ' l1.7 3.6 3.9 0.5 -2.8 2.7 0.7 3.8 -3.5 -1.9 -3.5 1.9 0.7 -3.8 -2.8 -2.7 3.9 -0.5 z" fill="' + w.accent + '" opacity="0.85"/>';
      }
    } else if (w.id === 'wall_sakura') {
      for (i = 0; i < 12; i++) {
        var sx = 24 + (i * 53) % 320, sy = 18 + (i * 37) % 120;
        out += '<g transform="translate(' + sx + ' ' + sy + ') rotate(' + ((i * 37) % 360) + ')">' +
          '<ellipse cx="0" cy="-4" rx="3.4" ry="4.8" fill="' + w.accent + '" opacity="0.8"/>' +
          '<ellipse cx="3.8" cy="1" rx="3.4" ry="4.8" fill="' + w.accent + '" opacity="0.7"/>' +
          '<ellipse cx="-3.8" cy="1" rx="3.4" ry="4.8" fill="' + w.accent + '" opacity="0.7"/></g>';
      }
    } else if (w.id === 'wall_mint') {
      for (i = 0; i < 10; i++) {
        var lx = 22 + (i * 61) % 320, ly = 20 + (i * 41) % 120;
        out += '<path d="M' + lx + ' ' + ly + ' q-10 -12 2 -16 q12 4 2 16 z" fill="' + w.accent + '" opacity="0.55"/>' +
          '<path d="M' + (lx + 12) + ' ' + (ly + 14) + ' q10 -10 16 -1 q-8 10 -16 1 z" fill="' + w.accent + '" opacity="0.4"/>';
      }
    } else if (w.id === 'wall_sunset') {
      out += '<circle cx="300" cy="42" r="26" fill="#ffd9a0" opacity="0.7"/>' +
        '<ellipse cx="70" cy="50" rx="40" ry="14" fill="#ffffff" opacity="0.5"/>' +
        '<ellipse cx="110" cy="58" rx="26" ry="10" fill="#ffffff" opacity="0.4"/>';
    } else if (w.id === 'wall_rainbow') {
      out += '<g fill="none" stroke-width="6" opacity="0.4">' +
        '<path d="M20 168 q70 -96 170 -96 q100 0 150 96" stroke="#ffb3c8"/>' +
        '<path d="M32 168 q66 -84 158 -84 q92 0 140 84" stroke="#ffe08a"/>' +
        '<path d="M44 168 q62 -72 146 -72 q84 0 130 72" stroke="#a8e0c0"/>' +
        '<path d="M56 168 q58 -60 134 -60 q76 0 120 60" stroke="#a8d8f0"/>' +
        '<path d="M68 168 q54 -48 122 -48 q68 0 110 48" stroke="#c9b6ee"/></g>';
    } else {
      for (i = 0; i < 16; i++) {
        out += '<circle cx="' + (16 + (i * 43) % 332) + '" cy="' + (16 + (i * 31) % 128) + '" r="2.4" fill="' + w.accent + '" opacity="0.6"/>';
      }
    }
    return out;
  }

  // 방 안 좌표: viewBox 360×260, 벽 0~168, 바닥 168~260
  var ROOM_POS = {
    furn_rug: { x: 180, y: 205, s: 1.5 },
    furn_bed: { x: 298, y: 192, s: 1.15 },
    furn_sofa: { x: 66, y: 194, s: 1.15 },
    furn_desk: { x: 124, y: 160, s: 0.95 },
    furn_shelf: { x: 246, y: 158, s: 0.95 },
    furn_teddy: { x: 318, y: 112, s: 0.7 },
    furn_table: { x: 180, y: 212, s: 0.95 },
    furn_plant: { x: 32, y: 206, s: 0.9 },
    furn_lamp: { x: 340, y: 172, s: 0.85 },
    furn_curtain: { x: 56, y: 44, s: 0.95 }
  };
  // 반려동물이 서는 자리 — 가운데 캐릭터와 겹치지 않게 양옆으로
  var PET_SPOTS = [254, 104, 294, 66, 226, 134, 180, 90];

  function roomSVG(opts) {
    opts = opts || {};
    var w = wallById(opts.wallpaper);
    var u = uid('rm');
    var wallG = uid('wg');
    var floorG = uid('fg');
    var out = '<defs>' +
      '<linearGradient id="' + wallG + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + w.wall1 + '"/><stop offset="100%" stop-color="' + w.wall2 + '"/></linearGradient>' +
      '<linearGradient id="' + floorG + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="' + sh(w.floor, 0.08) + '"/><stop offset="100%" stop-color="' + sh(w.floor, -0.06) + '"/></linearGradient>' +
      '<linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#bfe6ff"/><stop offset="100%" stop-color="#eaf7ff"/></linearGradient>' +
      '</defs>';
    out += '<rect x="0" y="0" width="360" height="260" rx="18" fill="url(#' + wallG + ')"/>';
    out += wallpaperDeco(w, u);
    // 바닥
    out += '<rect x="0" y="168" width="360" height="92" fill="url(#' + floorG + ')"/>';
    out += '<g stroke="' + sh(w.floor, -0.14) + '" stroke-width="1.3" opacity="0.5">' +
      '<path d="M0 190 H360 M0 214 H360 M0 238 H360"/>' +
      '<path d="M60 168 v22 M150 168 v22 M240 168 v22 M320 168 v22 M100 190 v24 M200 190 v24 M290 190 v24 M50 214 v24 M140 214 v24 M230 214 v24"/>' +
      '</g>';
    out += '<rect x="0" y="164" width="360" height="7" fill="' + sh(w.wall2, -0.12) + '" opacity="0.8"/>';
    // 창문
    out += '<g><rect x="18" y="26" width="86" height="66" rx="8" fill="url(#' + u + 'sky)" stroke="#ffffff" stroke-width="4"/>' +
      '<rect x="18" y="26" width="86" height="66" rx="8" fill="none" stroke="' + sh(w.wall2, -0.22) + '" stroke-width="1.6"/>' +
      '<path d="M61 26 v66 M18 59 h86" stroke="#ffffff" stroke-width="3"/>' +
      '<circle cx="88" cy="42" r="8" fill="#fff4c9"/>' +
      '<ellipse cx="42" cy="72" rx="18" ry="7" fill="#ffffff" opacity="0.85"/></g>';

    // 뒤쪽 가구 → 앞쪽 순서
    var placed = opts.furniture || [];
    var behind = ['furn_rug', 'furn_curtain', 'furn_teddy', 'furn_desk', 'furn_shelf', 'furn_bed', 'furn_sofa', 'furn_table', 'furn_plant', 'furn_lamp'];
    behind.forEach(function (id) {
      if (placed.indexOf(id) < 0) return;
      var p = ROOM_POS[id];
      var size = 80 * p.s;
      out += '<g class="room-furn" data-furn="' + id + '" transform="translate(' + n1(p.x - size / 2) + ' ' + n1(p.y - size / 2) + ') scale(' + p.s + ')">' +
        furnitureInner(id) + '</g>';
    });

    // 캐릭터
    var cs = 1.02;
    out += '<g transform="translate(' + n1(180 - 60 * cs) + ' 112) scale(' + cs + ')">' +
      '<g class="room-char">' + characterInner({ id: opts.charId, mood: opts.mood || 'happy' }) + '</g></g>';

    // 반려동물 (바닥 앞줄)
    var pets = opts.pets || [];
    var n = pets.length;
    pets.forEach(function (pid, i) {
      var px = PET_SPOTS[i % PET_SPOTS.length];
      var ps = 0.72;
      var size = 80 * ps;
      out += '<g class="room-pet" data-act="pet-open" data-id="' + pid + '" transform="translate(' + n1(px - size / 2) + ' ' + n1(232 - size / 2) + ') scale(' + ps + ')">' +
        '<g class="pet-hop" style="animation-delay:' + (i * 0.35) + 's">' + petInner(pid, 'happy') + '</g></g>';
    });

    // 반짝이
    out += '<g opacity="0.8">' +
      '<path d="M120 132 l1.8 3.8 4.1 0.6 -3 2.9 0.8 4 -3.7 -2 -3.7 2 0.8 -4 -3 -2.9 4.1 -0.6 z" fill="' + w.accent + '"/>' +
      '<path d="M262 96 l1.5 3.2 3.4 0.5 -2.5 2.4 0.6 3.4 -3 -1.6 -3 1.6 0.6 -3.4 -2.5 -2.4 3.4 -0.5 z" fill="' + w.accent + '"/>' +
      '</g>';
    return '<svg class="room-svg" viewBox="0 0 360 260" width="100%" role="img" aria-label="우리 집 방">' + out + '</svg>';
  }

  window.CHARACTERS = CHARACTERS;
  window.characterById = byId;
  window.characterSVG = characterSVG;
  window.characterInner = characterInner;
  window.PETS = PETS;
  window.petById = petById;
  window.petSVG = petSVG;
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
