/* characters.js — 14명 해적 캐릭터 (애니 실사화 6등신 영웅 비율) + 펫·무기·패기·의상·해적선 SVG
   160x240 캔버스에 발끝(y=232) 기준으로 정수리 y=13, 턱 y=52, 어깨 y=66, 허리 y=108, 무릎 y=172 좌표를 고정.
   캐릭터별 팔레트·머리·눈·수염·흉터만 바꿔 그립니다.
   상점 아이템(레이어)도 같은 좌표계에 얹히므로 14명 모두에게 똑같이 어울립니다. */
(function () {
  'use strict';

  var UID = 0;
  var nextUid = function (p) { UID += 1; return (p || 'hp') + UID; };

  /* 몸 좌표계 — 이 값들만 고치면 전신이 함께 움직입니다 */
  var G = {
    cx: 80,
    crown: 13, chin: 52, eyeY: 34.4, browY: 29, noseY: 41, mouthY: 45,
    neck: 44, shoulder: 60, chest: 74, waist: 104, hip: 118,
    knee: 172, ankle: 224, sole: 232,
    faceL: 63.5, faceR: 96.5
  };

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

  /* ---------------- 캐릭터 정의 ---------------- */
  var CHARACTERS = [
    {
      id: 'luffy', name: '루피', role: '밀짚 선장', tag: '고무고무 열혈 선장',
      skin: '#f6c9a0', blush: '#e08b6a',
      hair: { style: 'spiky', color: '#221c1a', color2: null },
      eye: { color: '#3b2418', style: 'round' }, brow: 'cheer', jaw: 'sharp',
      mouth: 'grin', body: { bulk: 1.02, h: 1 },
      outfit: { main: '#c9402f', sub: '#2f6ea8', trim: '#e8c25a' },
      pants: '#2f6ea8', shoe: '#6b4a2f',
      hat: 'straw', extra: '', accent: '#f2c14e'
    },
    {
      id: 'zoro', name: '조로', role: '삼도류 검사', tag: '길 잃기 대장',
      skin: '#f0c298', blush: '#d9785e',
      hair: { style: 'short', color: '#3f7f3a', color2: '#2b5b29' },
      eye: { color: '#25401f', style: 'sharp' }, brow: 'angry', jaw: 'sharp',
      mouth: 'smirk', body: { bulk: 1.14, h: 1 },
      outfit: { main: '#2b5640', sub: '#1d3527', trim: '#d9c27a' },
      pants: '#22352a', shoe: '#2a2a2a',
      hat: 'none', extra: 'trisword+scarEye', accent: '#9fd18a'
    },
    {
      id: 'sanji', name: '상디', role: '요리사', tag: '발차기 셰프',
      skin: '#f6d0ab', blush: '#de8268',
      hair: { style: 'swept', color: '#e9c46a', color2: '#c9a03e' },
      eye: { color: '#3b4f7a', style: 'sharp' }, brow: 'calm', jaw: 'sharp',
      mouth: 'smile', body: { bulk: 0.98, h: 1.03 },
      outfit: { main: '#21242f', sub: '#f4f1e6', trim: '#b9c2d0' },
      pants: '#21242f', shoe: '#1a1a1a',
      hat: 'none', extra: 'curlBrow', accent: '#e9c46a'
    },
    {
      id: 'nami', name: '나미', role: '항해사', tag: '바다를 읽는 항해사',
      skin: '#f9d5b2', blush: '#e4827a',
      hair: { style: 'long', color: '#e8813c', color2: '#c4652a' },
      eye: { color: '#a3562b', style: 'round' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.86, h: 1 },
      outfit: { main: '#f4f8fb', sub: '#2f7fbf', trim: '#f2c14e' },
      pants: '#2f7fbf', shoe: '#e8e8e8',
      hat: 'none', extra: 'compassPin', accent: '#2f7fbf'
    },
    {
      id: 'usopp', name: '우솝', role: '저격수', tag: '용감한 거짓말쟁이',
      skin: '#e2ae7d', blush: '#d1775c',
      hair: { style: 'curly', color: '#2b2320', color2: '#1a1410' },
      eye: { color: '#3a2a1c', style: 'round' }, brow: 'cheer', jaw: 'sharp',
      mouth: 'open', body: { bulk: 0.98, h: 1.04 },
      outfit: { main: '#8a6a34', sub: '#d9c27a', trim: '#4a3a1e' },
      pants: '#6b5227', shoe: '#4a3a1e',
      hat: 'none', extra: 'goggles+nose', accent: '#d9c27a'
    },
    {
      id: 'chopper', name: '초파', role: '의사', tag: '사랑받고 싶은 순록',
      skin: '#c98a5b', blush: '#d97a6a',
      hair: { style: 'short', color: '#a86e42', color2: '#82502c' },
      eye: { color: '#2e201a', style: 'round' }, brow: 'cheer', jaw: 'soft',
      mouth: 'open', body: { bulk: 0.9, h: 0.94 },
      outfit: { main: '#b8443c', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#3a5f8a', shoe: '#3a5f8a',
      hat: 'pinkhat', extra: 'antler+bluenose', accent: '#f28bb3'
    },
    {
      id: 'jinbe', name: '징베', role: '키잡이', tag: '바다를 아는 어인',
      skin: '#6fa8c8', blush: '#3f7396',
      hair: { style: 'topknot', color: '#1f3346', color2: '#152330' },
      eye: { color: '#12222e', style: 'sharp' }, brow: 'angry', jaw: 'sharp',
      mouth: 'smile', body: { bulk: 1.32, h: 1.02 },
      outfit: { main: '#2b3d55', sub: '#d98b3a', trim: '#e8c66a' },
      pants: '#1f2c3d', shoe: '#1a1a1a',
      hat: 'none', extra: 'gill', accent: '#d98b3a'
    },
    {
      id: 'robin', name: '니코 로빈', role: '고고학자', tag: '고요한 지성',
      skin: '#eec4a0', blush: '#d1837c',
      hair: { style: 'long', color: '#241f26', color2: '#15111a' },
      eye: { color: '#4b3a5a', style: 'sharp' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.9, h: 1.01 },
      outfit: { main: '#6b4a8f', sub: '#2a2130', trim: '#c9a24f' },
      pants: '#2a2130', shoe: '#3a2b45',
      hat: 'none', extra: 'cowlick', accent: '#c9a24f'
    },
    {
      id: 'uta', name: '우타', role: '가수', tag: '노래하는 아이돌',
      skin: '#f7d0ae', blush: '#e5859a',
      hair: { style: 'half', color: '#e8415f', color2: '#f4f1e6' },
      eye: { color: '#c0304b', style: 'star' }, brow: 'cheer', jaw: 'soft',
      mouth: 'open', body: { bulk: 0.86, h: 1 },
      outfit: { main: '#e8415f', sub: '#f4f1e6', trim: '#2b2b3a' },
      pants: '#2b2b3a', shoe: '#2b2b3a',
      hat: 'headphone', extra: 'starPin', accent: '#e8415f'
    },
    {
      id: 'vivi', name: '비비', role: '왕녀', tag: '사막의 왕녀',
      skin: '#f5cfaa', blush: '#de8268',
      hair: { style: 'long', color: '#7cc6e8', color2: '#5a9cc4' },
      eye: { color: '#2f6fa8', style: 'round' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.88, h: 1 },
      outfit: { main: '#f4efe0', sub: '#5fa8d3', trim: '#f2c14e' },
      pants: '#5fa8d3', shoe: '#f2f6fa',
      hat: 'none', extra: 'ribbon', accent: '#5fa8d3'
    },
    {
      id: 'bonney', name: '보니', role: '대식가', tag: '무한 리필 대식가',
      skin: '#f9d1ae', blush: '#e4837c',
      hair: { style: 'bob', color: '#f08bb0', color2: '#cf6d92' },
      eye: { color: '#7a3b6a', style: 'round' }, brow: 'cheer', jaw: 'soft',
      mouth: 'grin', body: { bulk: 0.84, h: 0.96 },
      outfit: { main: '#6cbb74', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#4a8a52', shoe: '#4a8a52',
      hat: 'greenhat', extra: 'frekle', accent: '#7cc47f'
    },
    {
      id: 'kaido', name: '카이도', role: '백수 해적', tag: '하늘을 나는 사황',
      skin: '#d2a077', blush: '#a06248',
      hair: { style: 'mane', color: '#1b1a22', color2: '#2c2b3a' },
      eye: { color: '#d9b44a', style: 'fierce' }, brow: 'angry', jaw: 'sharp',
      mouth: 'rage', body: { bulk: 1.5, h: 1.1 },
      outfit: { main: '#3a2a2f', sub: '#7a1f28', trim: '#c9a24f' },
      pants: '#241a1e', shoe: '#1a1416',
      hat: 'none', extra: 'horns+mustache+scales', accent: '#c9a24f',
      horns: '#e8dcc0', cloak: '#2a2028', cloakFur: '#4a3a44', beard: '#1b1a22'
    },
    {
      id: 'bigmom', name: '빅맘', role: '샬롯 가문', tag: '혼혼 열매의 여왕',
      skin: '#f0c8aa', blush: '#d9748f',
      hair: { style: 'bigwave', color: '#f0679a', color2: '#c94a7a' },
      eye: { color: '#8a2f5a', style: 'fierce' }, brow: 'angry', jaw: 'soft',
      mouth: 'rage', body: { bulk: 1.42, h: 1.12 },
      outfit: { main: '#8f1f3a', sub: '#f4d6a8', trim: '#f2c14e' },
      pants: '#5a1226', shoe: '#3a0d1a',
      hat: 'bigmom', extra: 'jewel', accent: '#f2c14e'
    },
    {
      id: 'shanks', name: '샹크스', role: '사황', tag: '빨간 머리의 사황',
      skin: '#f2c8a2', blush: '#d98068',
      hair: { style: 'swept', color: '#a8332a', color2: '#78201a' },
      eye: { color: '#4a3a34', style: 'sharp' }, brow: 'calm', jaw: 'sharp',
      mouth: 'smirk', body: { bulk: 1.12, h: 1.04 },
      outfit: { main: '#f4efe2', sub: '#20242e', trim: '#c9a24f' },
      pants: '#20242e', shoe: '#171717',
      hat: 'none', extra: 'scar+stubble', accent: '#a8332a',
      cloak: '#1c1f26', cloakLining: '#6d1c22', beard: '#a8332a'
    }
  ];

  function byId(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  /* ---------------- 몸 ---------------- */
  function bodySVG(c) {
    var b = (c.body && c.body.bulk) || 1;
    function W(x) { return n1(G.cx + (x - G.cx) * b); }
    var main = c.outfit.main, sub = c.outfit.sub, trim = c.outfit.trim;
    var dark = sh(main, -0.26), darker = sh(main, -0.44), light = sh(main, 0.3);
    var skin = c.skin, skinDark = sh(c.skin, -0.22);
    var s = '';

    // 바닥 그림자
    s += '<ellipse cx="80" cy="232" rx="' + n1(30 * b) + '" ry="5.4" fill="#03121f" opacity="0.4"/>';

    // 망토 (카이도 · 빅맘 · 샹크스)
    if (c.cloak) {
      s += '<path d="M' + W(68) + ',68 C' + W(54) + ',80 ' + W(44) + ',112 ' + W(39) + ',150 L' + W(34) + ',216 C' + W(54) + ',226 ' + W(106) + ',226 ' + W(126) + ',216 L' + W(121) + ',150 C' + W(116) + ',112 ' + W(106) + ',80 ' + W(92) + ',68 Z" fill="' + c.cloak + '"/>';
      s += '<path d="M80,70 L80,222" stroke="' + sh(c.cloak, -0.32) + '" stroke-width="1.8" opacity="0.75"/>';
      s += '<path d="M' + W(60) + ',80 C' + W(52) + ',112 ' + W(47) + ',166 ' + W(45) + ',212" stroke="' + sh(c.cloak, 0.18) + '" stroke-width="2.2" fill="none" opacity="0.5"/>';
      s += '<path d="M' + W(100) + ',80 C' + W(108) + ',112 ' + W(113) + ',166 ' + W(115) + ',212" stroke="' + sh(c.cloak, -0.36) + '" stroke-width="2.2" fill="none" opacity="0.55"/>';
      if (c.cloakLining) {
        s += '<path d="M' + W(70) + ',72 C' + W(62) + ',90 ' + W(58) + ',124 ' + W(56) + ',156" stroke="' + c.cloakLining + '" stroke-width="3.6" fill="none" opacity="0.6"/>';
        s += '<path d="M' + W(90) + ',72 C' + W(98) + ',90 ' + W(102) + ',124 ' + W(104) + ',156" stroke="' + c.cloakLining + '" stroke-width="3.6" fill="none" opacity="0.45"/>';
      }
      if (c.cloakFur) {
        s += '<path d="M' + W(64) + ',68 C' + W(72) + ',60 ' + W(88) + ',60 ' + W(96) + ',68 C' + W(88) + ',76 ' + W(72) + ',76 ' + W(64) + ',68 Z" fill="' + c.cloakFur + '"/>';
        for (var fi = 0; fi < 6; fi++) {
          s += '<circle cx="' + W(66 + fi * 5.5) + '" cy="' + n1(66 + (fi % 2) * 2) + '" r="3" fill="' + c.cloakFur + '"/>';
        }
      }
    }

    // 다리 — 허벅지에서 발목으로 좁아지는 실루엣
    s += '<path d="M' + W(58) + ',118 L' + W(78) + ',118 L' + W(76) + ',172 L' + W(74) + ',224 L' + W(63) + ',224 L' + W(61) + ',172 Z" fill="' + c.pants + '"/>';
    s += '<path d="M' + W(82) + ',118 L' + W(102) + ',118 L' + W(99) + ',172 L' + W(97) + ',224 L' + W(86) + ',224 L' + W(84) + ',172 Z" fill="' + c.pants + '"/>';
    s += '<path d="M' + W(72) + ',124 L' + W(76) + ',124 L' + W(74.6) + ',222 L' + W(70.6) + ',222 Z" fill="' + sh(c.pants, -0.32) + '" opacity="0.8"/>';
    s += '<path d="M' + W(86) + ',124 L' + W(90) + ',124 L' + W(92) + ',222 L' + W(88) + ',222 Z" fill="' + sh(c.pants, -0.32) + '" opacity="0.45"/>';
    s += '<path d="M' + W(62) + ',124 L' + W(65) + ',124 L' + W(64) + ',170 L' + W(61.6) + ',170 Z" fill="' + sh(c.pants, 0.18) + '" opacity="0.45"/>';
    // 무릎 · 밑단 주름
    s += '<path d="M' + W(62) + ',166 Q' + W(68) + ',171 ' + W(75) + ',166" stroke="' + sh(c.pants, -0.35) + '" stroke-width="1.2" fill="none" opacity="0.6"/>';
    s += '<path d="M' + W(85) + ',166 Q' + W(91) + ',171 ' + W(98) + ',166" stroke="' + sh(c.pants, -0.35) + '" stroke-width="1.2" fill="none" opacity="0.6"/>';
    s += '<path d="M' + W(64) + ',196 Q' + W(69) + ',200 ' + W(74) + ',196" stroke="' + sh(c.pants, 0.24) + '" stroke-width="1" fill="none" opacity="0.45"/>';
    s += '<path d="M' + W(86) + ',196 Q' + W(91) + ',200 ' + W(96) + ',196" stroke="' + sh(c.pants, 0.24) + '" stroke-width="1" fill="none" opacity="0.45"/>';
    // 구두
    s += '<path d="M' + W(61) + ',218 L' + W(75) + ',218 L' + W(78) + ',230 C' + W(78.6) + ',233.6 ' + W(61.6) + ',233.6 ' + W(60) + ',230 Z" fill="' + c.shoe + '"/>';
    s += '<path d="M' + W(85) + ',218 L' + W(99) + ',218 L' + W(100) + ',230 C' + W(98.4) + ',233.6 ' + W(81.4) + ',233.6 ' + W(82) + ',230 Z" fill="' + c.shoe + '"/>';
    s += '<path d="M' + W(61.4) + ',229 L' + W(77) + ',229" stroke="' + sh(c.shoe, -0.5) + '" stroke-width="1.8"/>';
    s += '<path d="M' + W(83) + ',229 L' + W(98.6) + ',229" stroke="' + sh(c.shoe, -0.5) + '" stroke-width="1.8"/>';
    s += '<path d="M' + W(63) + ',221 L' + W(74) + ',221" stroke="' + sh(c.shoe, 0.32) + '" stroke-width="1.4" opacity="0.55"/>';
    s += '<path d="M' + W(86) + ',221 L' + W(97) + ',221" stroke="' + sh(c.shoe, 0.32) + '" stroke-width="1.4" opacity="0.55"/>';

    // 몸통 — 넓은 어깨 · 좁은 허리
    s += '<path d="M' + W(66) + ',60 C' + W(57) + ',62 ' + W(46) + ',67 ' + W(43.4) + ',76 C' + W(42) + ',85 ' + W(47) + ',93 ' + W(50) + ',99 C' + W(52) + ',104 ' + W(53) + ',107 ' + W(53) + ',110 L' + W(53) + ',119 C' + W(62) + ',126 ' + W(98) + ',126 ' + W(107) + ',119 L' + W(107) + ',110 C' + W(107) + ',107 ' + W(108) + ',104 ' + W(110) + ',99 C' + W(113) + ',93 ' + W(118) + ',85 ' + W(116.6) + ',76 C' + W(114) + ',67 ' + W(103) + ',62 ' + W(94) + ',60 Z" fill="' + main + '"/>';
    // 오른쪽 면 그늘 (입체감)
    s += '<path d="M80,62 C' + W(90) + ',62 ' + W(102) + ',66 ' + W(108) + ',72 C' + W(114) + ',81 ' + W(112) + ',94 ' + W(108) + ',104 C' + W(106) + ',112 ' + W(105) + ',119 ' + W(104) + ',124 C' + W(96) + ',128 ' + W(88) + ',128 ' + W(80) + ',127 Z" fill="' + dark + '" opacity="0.42"/>';
    // 왼쪽 하이라이트
    s += '<path d="M' + W(49.6) + ',74 C' + W(54) + ',66 ' + W(61) + ',62 ' + W(69) + ',61" stroke="' + light + '" stroke-width="2.4" fill="none" opacity="0.5" stroke-linecap="round"/>';
    s += '<path d="M' + W(55) + ',90 C' + W(57) + ',99 ' + W(57) + ',107 ' + W(57) + ',113" stroke="' + light + '" stroke-width="1.4" fill="none" opacity="0.28"/>';
    // 가슴근 · 복근 · 옷 주름
    s += '<path d="M' + W(58) + ',76 C' + W(66) + ',82 ' + W(74) + ',83 ' + W(80) + ',80 C' + W(86) + ',83 ' + W(94) + ',82 ' + W(102) + ',76" stroke="' + darker + '" stroke-width="1.5" fill="none" opacity="0.5"/>';
    s += '<path d="M80,81 L80,104" stroke="' + darker + '" stroke-width="1" opacity="0.28"/>';
    s += '<path d="M' + W(68) + ',87 C' + W(73) + ',90 ' + W(77) + ',90 ' + W(80) + ',88" stroke="' + darker + '" stroke-width="0.9" fill="none" opacity="0.22"/>';
    s += '<path d="M' + W(92) + ',87 C' + W(87) + ',90 ' + W(83) + ',90 ' + W(80) + ',88" stroke="' + darker + '" stroke-width="0.9" fill="none" opacity="0.22"/>';
    s += '<path d="M' + W(55) + ',94 C' + W(58) + ',100 ' + W(58) + ',106 ' + W(58) + ',112" stroke="' + darker + '" stroke-width="1.2" fill="none" opacity="0.4"/>';
    s += '<path d="M' + W(105) + ',94 C' + W(102) + ',100 ' + W(102) + ',106 ' + W(102) + ',112" stroke="' + darker + '" stroke-width="1.2" fill="none" opacity="0.35"/>';

    // 깃 · 라펠
    s += '<path d="M' + W(67) + ',60 L80,71 L' + W(93) + ',60 L' + W(90.6) + ',73 L80,81 L' + W(69.4) + ',73 Z" fill="' + sub + '"/>';
    s += '<path d="M' + W(67) + ',60 L80,71 L' + W(74.6) + ',73 L' + W(69) + ',65 Z" fill="' + sh(sub, -0.3) + '" opacity="0.65"/>';
    s += '<path d="M80,71 L80,81" stroke="' + sh(sub, -0.35) + '" stroke-width="0.9" opacity="0.5"/>';
    // 목 · 쇄골 그늘
    s += '<path d="M' + W(67) + ',60 C' + W(73) + ',64.4 ' + W(87) + ',64.4 ' + W(93) + ',60 C' + W(87) + ',67 ' + W(73) + ',67 ' + W(67) + ',60 Z" fill="#000000" opacity="0.16"/>';

    // 팔 — 몸통과 구분되도록 살짝 어둡게 + 경계선
    s += '<path d="M' + W(55) + ',62 C' + W(46) + ',64 ' + W(40) + ',72 ' + W(39) + ',84 C' + W(38) + ',98 ' + W(39) + ',116 ' + W(41) + ',132 C' + W(42) + ',138 ' + W(44) + ',142 ' + W(48) + ',142 L' + W(56) + ',141 C' + W(54) + ',134 ' + W(53) + ',126 ' + W(53) + ',116 C' + W(53) + ',102 ' + W(54) + ',88 ' + W(57) + ',78 C' + W(58) + ',72 ' + W(59) + ',66 ' + W(61) + ',62 Z" fill="' + sh(main, -0.1) + '"/>';
    s += '<path d="M' + W(105) + ',62 C' + W(114) + ',64 ' + W(120) + ',72 ' + W(121) + ',84 C' + W(122) + ',98 ' + W(121) + ',116 ' + W(119) + ',132 C' + W(118) + ',138 ' + W(116) + ',142 ' + W(112) + ',142 L' + W(104) + ',141 C' + W(106) + ',134 ' + W(107) + ',126 ' + W(107) + ',116 C' + W(107) + ',102 ' + W(106) + ',88 ' + W(103) + ',78 C' + W(102) + ',72 ' + W(101) + ',66 ' + W(99) + ',62 Z" fill="' + sh(main, -0.06) + '"/>';
    // 팔 바깥 그늘 · 안쪽 경계
    s += '<path d="M' + W(41) + ',82 C' + W(40) + ',104 ' + W(41) + ',124 ' + W(43) + ',138" stroke="' + dark + '" stroke-width="2.4" fill="none" opacity="0.5"/>';
    s += '<path d="M' + W(119) + ',82 C' + W(120) + ',104 ' + W(119) + ',124 ' + W(117) + ',138" stroke="' + dark + '" stroke-width="2.4" fill="none" opacity="0.45"/>';
    s += '<path d="M' + W(55) + ',64 C' + W(53) + ',86 ' + W(53) + ',116 ' + W(56) + ',140" stroke="' + darker + '" stroke-width="1.3" fill="none" opacity="0.5"/>';
    s += '<path d="M' + W(105) + ',64 C' + W(107) + ',86 ' + W(107) + ',116 ' + W(104) + ',140" stroke="' + darker + '" stroke-width="1.3" fill="none" opacity="0.45"/>';
    // 소매 커프스
    s += '<path d="M' + W(40.6) + ',132 L' + W(56) + ',131 L' + W(56.6) + ',142 L' + W(41.6) + ',143 Z" fill="' + sh(main, -0.2) + '"/>';
    s += '<path d="M' + W(119.4) + ',132 L' + W(104) + ',131 L' + W(103.4) + ',142 L' + W(118.4) + ',143 Z" fill="' + sh(main, -0.2) + '"/>';
    // 손
    s += '<path d="M' + W(42) + ',142 C' + W(40) + ',148 ' + W(41) + ',156 ' + W(47) + ',157 C' + W(53) + ',158 ' + W(55) + ',152 ' + W(54) + ',144 Z" fill="' + skin + '"/>';
    s += '<path d="M' + W(118) + ',142 C' + W(120) + ',148 ' + W(119) + ',156 ' + W(113) + ',157 C' + W(107) + ',158 ' + W(105) + ',152 ' + W(106) + ',144 Z" fill="' + skin + '"/>';
    s += '<path d="M' + W(44) + ',147 L' + W(51) + ',148 M' + W(44) + ',151 L' + W(51) + ',152" stroke="' + skinDark + '" stroke-width="0.8" opacity="0.5"/>';
    s += '<path d="M' + W(116) + ',147 L' + W(109) + ',148 M' + W(116) + ',151 L' + W(109) + ',152" stroke="' + skinDark + '" stroke-width="0.8" opacity="0.5"/>';

    // 허리띠
    s += '<path d="M' + W(53.4) + ',104 L' + W(106.6) + ',104 L' + W(106.6) + ',110.4 L' + W(53.4) + ',110.4 Z" fill="' + sh(trim, -0.08) + '"/>';
    s += '<path d="M' + W(53.4) + ',104 L' + W(106.6) + ',104 L' + W(106.6) + ',106 L' + W(53.4) + ',106 Z" fill="' + sh(trim, 0.3) + '" opacity="0.7"/>';
    s += '<rect x="' + W(75) + '" y="103.6" width="' + n1(10 * b) + '" height="7.6" rx="1.8" fill="' + sh(trim, -0.35) + '"/>';
    s += '<circle cx="80" cy="107.4" r="1.7" fill="' + sh(trim, 0.45) + '"/>';
    return s;
  }

  /* ---------------- 머리카락 (뒤) ---------------- */
  function hairBack(c, uid) {
    var h = c.hair;
    var col = h.color;
    var dark = sh(col, -0.34);
    var st = h.style;
    var s = '';

    if (st === 'long' || st === 'wavy' || st === 'half' || st === 'bigwave' || st === 'mane') {
      // 어깨를 덮고 등으로 흐르는 장발
      s += '<path d="M64,40 C64,20 70,11 80,11 C90,11 96,20 96,40 L99,112 C100,132 94,146 85,144 L84,58 L76,58 L75,144 C66,146 60,132 61,112 Z" fill="' + col + '"/>';
      s += '<path d="M64,40 C64,20 70,11 80,11 C90,11 96,20 96,40" fill="none" stroke="' + dark + '" stroke-width="1.6" opacity="0.5"/>';
      s += '<path d="M66,38 C65,68 65,100 65,128" stroke="' + sh(col, 0.28) + '" stroke-width="2.6" fill="none" opacity="0.5" stroke-linecap="round"/>';
      s += '<path d="M94,38 C95,68 95,100 95,128" stroke="' + dark + '" stroke-width="3" fill="none" opacity="0.55" stroke-linecap="round"/>';
      s += '<path d="M70,52 C69,82 69,110 69,138" stroke="' + dark + '" stroke-width="1.6" fill="none" opacity="0.4"/>';
      s += '<path d="M90,52 C91,82 91,110 91,138" stroke="' + sh(col, 0.22) + '" stroke-width="1.4" fill="none" opacity="0.35"/>';
      if (st === 'bigwave' || st === 'wavy') {
        s += '<path d="M62,104 Q52,118 62,130 Q70,140 62,150" stroke="' + col + '" stroke-width="8.4" fill="none" stroke-linecap="round"/>';
        s += '<path d="M98,104 Q108,118 98,130 Q90,140 98,150" stroke="' + col + '" stroke-width="8.4" fill="none" stroke-linecap="round"/>';
        s += '<path d="M63,110 Q56,122 63,132" stroke="' + sh(col, -0.28) + '" stroke-width="3.2" fill="none" opacity="0.6" stroke-linecap="round"/>';
        s += '<path d="M97,110 Q104,122 97,132" stroke="' + sh(col, 0.24) + '" stroke-width="2.8" fill="none" opacity="0.5" stroke-linecap="round"/>';
      }
      if (st === 'mane') {
        s += '<path d="M58,46 C50,72 56,100 48,126 M102,46 C110,72 104,100 112,126" stroke="' + col + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
        s += '<path d="M60,72 C54,92 60,110 54,130 M100,72 C106,92 100,110 106,130" stroke="' + sh(col, -0.4) + '" stroke-width="4" fill="none" opacity="0.7" stroke-linecap="round"/>';
      }
      if (st === 'half') {
        var cid = uid + 'half';
        s = '<defs><clipPath id="' + cid + '"><rect x="80" y="0" width="80" height="240"/></clipPath></defs>' + s +
          '<g clip-path="url(#' + cid + ')"><path d="M64,40 C64,20 70,11 80,11 C90,11 96,20 96,40 L99,112 C100,132 94,146 85,144 L84,58 L76,58 L75,144 C66,146 60,132 61,112 Z" fill="' + (h.color2 || col) + '"/></g>';
      }
      return s;
    }
    if (st === 'bob') {
      return '<path d="M63,42 C63,20 70,10 80,10 C90,10 97,20 97,42 L99,70 C99,78 92,80 90,74 L88,54 L72,54 L70,74 C68,80 61,78 61,70 Z" fill="' + col + '"/>' +
        '<path d="M66,26 C65,48 65,64 65,74" stroke="' + sh(col, -0.3) + '" stroke-width="3" opacity="0.45" fill="none" stroke-linecap="round"/>' +
        '<path d="M72,50 C76,53 84,53 88,50" stroke="' + sh(col, 0.3) + '" stroke-width="2" fill="none" opacity="0.5"/>';
    }
    // 짧은 머리 — 뒤통수 볼륨
    return '<path d="M63,40 C63,20 70,11 80,11 C90,11 97,20 97,40 L96,46 C92,40 86,38 80,38 C74,38 68,40 64,46 Z" fill="' + col + '"/>';
  }

  /* ---------------- 머리카락 (앞) ----------------
     이마선(y≈24~28)을 지켜 눈썹과 눈을 가리지 않습니다. */
  function hairFront(c) {
    var h = c.hair;
    var col = h.color;
    var dark = sh(col, -0.32);
    var lite = sh(col, 0.34);
    var st = h.style;

    if (st === 'spiky') {
      return '<path d="M63.6,32 C62,21 68,13 80,11.6 C92,13 98,21 96.4,32 L93.4,25 L90,31 L86.6,23.4 L82.6,30 L80,22.4 L77.4,30 L73.4,23.4 L70,31 L66.6,25 Z" fill="' + col + '"/>' +
        '<path d="M63.6,32 C62,21 68,13 80,11.6 C92,13 98,21 96.4,32 L93.4,25 L90,31 L86.6,23.4 L82.6,30 L80,22.4 L77.4,30 L73.4,23.4 L70,31 L66.6,25 Z" fill="none" stroke="' + dark + '" stroke-width="1.2"/>' +
        '<path d="M70,21 C74,16 77,14 82,13.6" stroke="' + lite + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.6"/>' +
        '<path d="M64.6,30 C64.6,38 64,42 62.6,44.6" stroke="' + col + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>' +
        '<path d="M95.4,30 C95.4,38 96,42 97.4,44.6" stroke="' + col + '" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    }
    if (st === 'short') {
      return '<path d="M63.6,31 C63.6,20 69,13.4 80,13.4 C91,13.4 96.4,20 96.4,31 C94,23 89.6,20.6 85.6,21 C82.4,26 77.6,26 74.4,21 C70.4,20.6 66,23 63.6,31 Z" fill="' + col + '"/>' +
        '<path d="M63.6,31 C63.6,20 69,13.4 80,13.4 C91,13.4 96.4,20 96.4,31" fill="none" stroke="' + dark + '" stroke-width="1.2" opacity="0.75"/>' +
        '<path d="M66.6,24 C70.6,16.6 74.6,14.2 80,13.8" stroke="' + (h.color2 || lite) + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.5"/>' +
        '<path d="M64.4,29 C64.2,36 63.8,40 62.8,42.6" stroke="' + col + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M95.6,29 C95.8,36 96.2,40 97.2,42.6" stroke="' + dark + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>';
    }
    if (st === 'bob') {
      return '<path d="M63.6,32 C63.6,19 70,12 80,12 C90,12 96.4,19 96.4,32 C94,24 90,21 86.6,22 L86.6,30 C86.6,32.6 83.4,32.6 83.4,30 L83.4,23 C81,25.4 79,25.4 76.6,23 L76.6,30 C76.6,32.6 73.4,32.6 73.4,30 L73.4,22 C70,21 66,24 63.6,32 Z" fill="' + col + '"/>' +
        '<path d="M67,22 C71,16 75,14 80,13.6" stroke="' + lite + '" stroke-width="2.2" fill="none" stroke-linecap="round" opacity="0.55"/>' +
        '<path d="M62.8,32 C62.4,40 62,46 61,50" stroke="' + col + '" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M97.2,32 C97.6,40 98,46 99,50" stroke="' + col + '" stroke-width="4.6" fill="none" stroke-linecap="round"/>';
    }
    if (st === 'swept') {
      // 오른쪽에서 왼쪽으로 흘러내리는 옆머리 — 눈은 가리지 않습니다
      return '<path d="M63.6,32 C62.4,20 69,12.6 80,12.2 C90.4,12.6 96.6,19 96.4,30 C94.6,24 91,21 87,20 C82,24 74,27 68,27.6 C65.8,28.6 64.4,30 63.6,32 Z" fill="' + col + '"/>' +
        '<path d="M90.6,12.8 C95.4,17 96.8,23 96.2,29 C94,23 92,19.6 88.6,17 Z" fill="' + dark + '"/>' +
        '<path d="M70,25 C76,22 83,19.4 89,18.6" stroke="' + lite + '" stroke-width="2" fill="none" stroke-linecap="round" opacity="0.6"/>' +
        '<path d="M64.4,31 C66,38 66.2,42 65.2,46" stroke="' + col + '" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M88,20 C91,23 93,26 94,29.6" stroke="' + dark + '" stroke-width="1.2" fill="none" opacity="0.45"/>';
    }
    if (st === 'curly') {
      return '<path d="M63.6,31 C62,21 66.4,14.6 74,12.6 C77.4,9 84,9 87,12.6 C94,14.6 97.6,21 96.4,31 C93.6,23 89.6,20.6 85.6,20.6 C82,24.6 77.4,24.6 74,20.6 C70,20.6 66,23 63.6,31 Z" fill="' + col + '"/>' +
        '<circle cx="67.4" cy="19" r="5.2" fill="' + col + '"/><circle cx="75.4" cy="14" r="5.6" fill="' + col + '"/>' +
        '<circle cx="85" cy="14.6" r="5.6" fill="' + col + '"/><circle cx="92.4" cy="20" r="4.8" fill="' + col + '"/>' +
        '<circle cx="71" cy="16" r="2" fill="' + lite + '" opacity="0.45"/><circle cx="81" cy="12" r="2.2" fill="' + lite + '" opacity="0.4"/>' +
        '<circle cx="89.4" cy="17" r="1.8" fill="' + lite + '" opacity="0.35"/>';
    }
    if (st === 'topknot') {
      return '<path d="M64.6,30 C64.6,19 70,14 80,14 C90,14 95.4,19 95.4,30 C92.6,23.4 88,20 84.6,21.4 C81.4,25.6 78.6,25.6 75.4,21.4 C72,20 67.4,23.4 64.6,30 Z" fill="' + col + '"/>' +
        '<path d="M63.8,32 C63.8,19 70,12 80,12 C90,12 96.2,19 96.2,32" fill="none" stroke="' + dark + '" stroke-width="1.2" opacity="0.6"/>' +
        '<circle cx="80" cy="10.6" r="5" fill="' + col + '"/><circle cx="78.4" cy="9" r="1.6" fill="' + lite + '" opacity="0.55"/>' +
        '<rect x="75.4" y="13" width="9.2" height="3.2" rx="1.6" fill="#e8c66a"/>' +
        '<path d="M69,23 C72,17.6 76,15 80,14.4" stroke="' + lite + '" stroke-width="1.8" fill="none" opacity="0.45" stroke-linecap="round"/>';
    }
    if (st === 'mane') {
      return '<path d="M62.6,32 C60.6,20 68,12.4 80,11 C92,12.4 99.4,20 97.4,32 C94.6,23.6 90,20.6 86,20.6 C82.6,25 77.4,25 74,20.6 C70,20.6 65.4,23.6 62.6,32 Z" fill="' + col + '"/>' +
        '<path d="M62.6,32 C60.6,20 68,12.4 80,11 C92,12.4 99.4,20 97.4,32 L94.4,24 L91,31 L87.4,22.6 L83.4,29.6 L80,21.6 L76.6,29.6 L72.6,22.6 L69,31 L65.6,24 Z" fill="' + col + '"/>' +
        '<path d="M65,30 C62.6,42 62,50 58,58 M95,30 C97.4,42 98,50 102,58" stroke="' + col + '" stroke-width="6.4" fill="none" stroke-linecap="round"/>' +
        '<path d="M72,20 C76,14.6 81,13 86,13.6" stroke="' + lite + '" stroke-width="2.2" fill="none" opacity="0.4" stroke-linecap="round"/>';
    }
    if (st === 'bigwave') {
      return '<path d="M62.6,32 C61,20 69,12.6 80,12 C91,12.6 99,20 97.4,32 C94.6,23.6 90,20.6 86.4,22 C83.4,26.6 79.4,28 80,24.4 C76.4,27.4 72.4,26.4 70,21.6 C66.6,22.6 64.2,26 62.6,32 Z" fill="' + col + '"/>' +
        '<path d="M66,23 C70,15.6 75,12.4 83,12" stroke="' + lite + '" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.55"/>' +
        '<path d="M63.6,30 C61.6,40 60.6,48 58,56 M96.4,30 C98.4,40 99.4,48 102,56" stroke="' + col + '" stroke-width="5.4" fill="none" stroke-linecap="round"/>';
    }
    // long / wavy / half
    var front = '<path d="M62.6,32 C62.6,20 69.4,12.6 80,12.6 C90.6,12.6 97.4,20 97.4,32 C94.6,23.6 90,20.6 86.4,21.4 C82.6,25.4 77.4,25.4 73.6,21.4 C70,20.6 65.4,23.6 62.6,32 Z" fill="' + col + '"/>' +
      '<path d="M62.6,32 C62.6,20 69.4,12.6 80,12.6 C90.6,12.6 97.4,20 97.4,32" fill="none" stroke="' + dark + '" stroke-width="1.2" opacity="0.55"/>' +
      '<path d="M67.4,22 C72,15 76.6,13 83,12.8" stroke="' + lite + '" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.55"/>' +
      // 얼굴 바깥으로 흐르는 가닥 (얼굴을 덮지 않게 바깥쪽에)
      '<path d="M63.4,33 C61,48 60.4,66 61.6,84" stroke="' + col + '" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M96.6,33 C99,48 99.6,66 98.4,84" stroke="' + col + '" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
      '<path d="M64.2,38 C62.8,52 62.6,68 63.4,80" stroke="' + sh(col, 0.24) + '" stroke-width="1.4" fill="none" opacity="0.4"/>';
    if (h.style === 'half') {
      front += '<path d="M80,12.6 C90.6,12.6 97.4,20 97.4,32 C94.6,23.6 90,20.6 86.4,21.4 C84.4,24 82.4,25.2 80,25.2 Z" fill="' + (h.color2 || col) + '"/>';
    }
    return front;
  }

  /* ---------------- 얼굴 ----------------
     눈썹 y=29, 눈 y=35, 코 y=41, 입 y=46 — 실제 얼굴 비율에 가깝게 */
  function eyeSVG(c, x, y, sd) {
    var ec = c.eye.color;
    var st = c.eye.style;
    var female = c.jaw === 'soft';
    var narrow = st === 'sharp' || st === 'fierce';
    var rx = female ? 5 : 4.8;
    var ry = narrow ? 2.8 : 3.1;
    var s = '';
    // 흰자
    s += '<path d="M' + n1(x - rx) + ',' + n1(y) + ' C' + n1(x - rx + 0.6) + ',' + n1(y - ry) + ' ' + n1(x + rx - 0.6) + ',' + n1(y - ry) + ' ' + n1(x + rx) + ',' + n1(y - 0.2) +
      ' C' + n1(x + rx - 1.1) + ',' + n1(y + ry) + ' ' + n1(x - rx + 1.1) + ',' + n1(y + ry) + ' ' + n1(x - rx) + ',' + n1(y) + ' Z" fill="#fbf7ef"/>';
    if (st === 'star') {
      s += '<path d="M' + x + ',' + n1(y - 2.8) + ' l1.1,2.4 2.5,0.3 -1.8,1.8 0.4,2.5 -2.2,-1.2 -2.2,1.2 0.4,-2.5 -1.8,-1.8 2.5,-0.3 Z" fill="' + ec + '"/>';
      s += '<circle cx="' + n1(x - 0.8) + '" cy="' + n1(y - 1.4) + '" r="0.6" fill="#ffffff"/>';
    } else {
      s += '<ellipse cx="' + x + '" cy="' + n1(y + 0.2) + '" rx="2.5" ry="' + n1(ry - 0.4) + '" fill="' + ec + '"/>';
      s += '<ellipse cx="' + x + '" cy="' + n1(y + 0.8) + '" rx="1.3" ry="' + n1(ry - 0.9) + '" fill="' + sh(ec, -0.6) + '"/>';
      s += '<circle cx="' + n1(x - 1) + '" cy="' + n1(y - 1.1) + '" r="0.95" fill="#ffffff"/>';
      s += '<circle cx="' + n1(x + 1) + '" cy="' + n1(y + 1.2) + '" r="0.5" fill="#ffffff" opacity="0.7"/>';
      s += '<path d="M' + n1(x - 2.2) + ',' + n1(y - ry + 0.7) + ' C' + n1(x - 0.8) + ',' + n1(y - ry) + ' ' + n1(x + 0.8) + ',' + n1(y - ry) + ' ' + n1(x + 2.2) + ',' + n1(y - ry + 0.6) + '" stroke="#000000" stroke-width="0.9" opacity="0.25" fill="none"/>';
      if (st === 'fierce') {
        s += '<ellipse cx="' + x + '" cy="' + n1(y + 0.2) + '" rx="0.8" ry="' + n1(ry - 0.3) + '" fill="#140b09"/>';
      }
    }
    // 위 눈꺼풀 — 눈 폭 안에서만
    s += '<path d="M' + n1(x - rx + 0.2) + ',' + n1(y - 0.2) + ' C' + n1(x - rx + 1.6) + ',' + n1(y - ry - 1.5) + ' ' + n1(x + rx - 1.4) + ',' + n1(y - ry - 1.3) + ' ' + n1(x + rx - 0.2) + ',' + n1(y - 1.1) + '" fill="none" stroke="#241a16" stroke-width="' + (female ? 1.5 : 1.7) + '" stroke-linecap="round"/>';
    // 속눈썹
    s += '<path d="M' + n1(x + sd * (rx - 0.4)) + ',' + n1(y - 1.2) + ' L' + n1(x + sd * (rx + 1.8)) + ',' + n1(y - 2.8) + '" stroke="#241a16" stroke-width="1.2" stroke-linecap="round"/>';
    // 아래 눈꺼풀 (눈 아래만)
    s += '<path d="M' + n1(x - 2.4) + ',' + n1(y + ry) + ' C' + n1(x - 0.8) + ',' + n1(y + ry + 0.8) + ' ' + n1(x + 0.8) + ',' + n1(y + ry + 0.8) + ' ' + n1(x + 2.4) + ',' + n1(y + ry) + '" fill="none" stroke="#4a3a30" stroke-width="0.6" stroke-linecap="round" opacity="0.35"/>';
    if (narrow) {
      s += '<path d="M' + n1(x - sd * (rx - 0.6)) + ',' + n1(y - 0.6) + ' L' + n1(x - sd * (rx + 1.6)) + ',' + n1(y - 2.2) + '" stroke="#241a16" stroke-width="1" stroke-linecap="round" opacity="0.6"/>';
    }
    return s;
  }

  function faceSVG(c) {
    var s = '';
    var brow = c.brow || 'calm';
    var skinDark = sh(c.skin, -0.3);
    var dark2 = sh(c.skin, -0.44);
    var ey = G.eyeY;

    s += eyeSVG(c, 72.4, ey, -1);
    s += eyeSVG(c, 87.6, ey, 1);

    // 눈썹
    var bc = sh(c.hair.color, -0.3);
    if (brow === 'angry') {
      s += '<path d="M68.6,27.6 C71,26.4 73.8,26.2 76,27.2 L75.8,28.5 C73.6,27.8 71,28 69.2,29.3 Z" fill="' + bc + '"/>';
      s += '<path d="M91.4,27.6 C89,26.4 86.2,26.2 84,27.2 L84.2,28.5 C86.4,27.8 89,28 90.8,29.3 Z" fill="' + bc + '"/>';
    } else if (brow === 'cheer') {
      s += '<path d="M68.4,26.2 C71,24.6 74.2,24.6 76.2,25.8 L75.8,27.2 C73.6,26.2 71,26.4 69,28 Z" fill="' + bc + '"/>';
      s += '<path d="M91.6,26.2 C89,24.6 85.8,24.6 83.8,25.8 L84.2,27.2 C86.4,26.2 89,26.4 91,28 Z" fill="' + bc + '"/>';
    } else {
      s += '<path d="M68.2,26.8 C70.8,25.2 74,25.2 76.2,26.2 L75.8,27.6 C73.6,26.8 71,26.8 68.8,28.6 Z" fill="' + bc + '"/>';
      s += '<path d="M91.8,26.8 C89.2,25.2 86,25.2 83.8,26.2 L84.2,27.6 C86.4,26.8 89,26.8 91.2,28.6 Z" fill="' + bc + '"/>';
    }

    // 코
    s += '<path d="M79.8,33.6 C79.6,36.6 79.4,38.6 79,39.8" fill="none" stroke="' + dark2 + '" stroke-width="1" stroke-linecap="round" opacity="0.55"/>';
    s += '<path d="M78.4,40.8 C79.2,41.8 80.8,41.8 81.6,40.6" fill="none" stroke="' + dark2 + '" stroke-width="0.9" stroke-linecap="round" opacity="0.7"/>';

    // 볼
    s += '<ellipse cx="68.8" cy="40.2" rx="3" ry="1.6" fill="' + c.blush + '" opacity="0.13"/>';
    s += '<ellipse cx="91.2" cy="40.2" rx="3" ry="1.6" fill="' + c.blush + '" opacity="0.13"/>';

    // 입
    var mc = '#8a4a44';
    var lip = '#a5504f';
    if (c.mouth === 'grin') {
      s += '<path d="M76.2,44.6 C78.2,44 81.8,44 83.8,44.6 C82.4,47.8 77.6,47.8 76.2,44.6 Z" fill="' + mc + '"/>';
      s += '<path d="M76.2,44.6 C78.2,44 81.8,44 83.8,44.6" stroke="' + lip + '" stroke-width="0.9" fill="none"/>';
      s += '<path d="M77.2,44.8 C78.6,46 81.4,46 82.8,44.8" stroke="#ffffff" stroke-width="1" fill="none"/>';
    } else if (c.mouth === 'open') {
      s += '<path d="M77.2,44.6 C78.6,44 81.4,44 82.8,44.6 C82.4,47.2 77.6,47.2 77.2,44.6 Z" fill="' + mc + '"/>';
      s += '<path d="M78.2,46 C79,46.8 81,46.8 81.8,46" stroke="#d4747f" stroke-width="1" fill="none" stroke-linecap="round"/>';
    } else if (c.mouth === 'smirk') {
      s += '<path d="M76.4,45.2 C78.6,46.6 81.6,46.2 83.8,44.6" fill="none" stroke="' + mc + '" stroke-width="1.4" stroke-linecap="round"/>';
      s += '<path d="M83.8,44.6 L85.2,43.6" stroke="' + mc + '" stroke-width="1" stroke-linecap="round"/>';
    } else if (c.mouth === 'rage') {
      s += '<path d="M76.4,44.8 C78.4,43.6 81.6,43.6 83.6,44.8 C83.2,47.8 76.8,47.8 76.4,44.8 Z" fill="#4e1116"/>';
      s += '<path d="M77,44.8 L77.9,46.8 M78.8,44.2 L79,46.4 M81.2,44.2 L81,46.4 M83,44.8 L82.1,46.8" stroke="#f4ecd8" stroke-width="0.9" stroke-linecap="round"/>';
    } else {
      s += '<path d="M76.6,44.8 C78.6,46.4 81.4,46.4 83.4,44.8" fill="none" stroke="' + mc + '" stroke-width="1.3" stroke-linecap="round"/>';
      s += '<path d="M76.6,44.8 C78.6,45.3 81.4,45.3 83.4,44.8" stroke="' + lip + '" stroke-width="0.7" fill="none" opacity="0.55"/>';
    }
    s += '<path d="M77.4,48.4 C78.6,49.2 81.4,49.2 82.6,48.4" fill="none" stroke="' + skinDark + '" stroke-width="0.7" opacity="0.2"/>';

    // 수염
    if (c.beard && c.id === 'kaido') {
      s += '<path d="M67.4,39.4 C65.4,44 65.4,48.6 67.2,52 C69.8,49.4 71,45.6 71,41 Z" fill="' + c.beard + '" opacity="0.85"/>';
      s += '<path d="M92.6,39.4 C94.6,44 94.6,48.6 92.8,52 C90.2,49.4 89,45.6 89,41 Z" fill="' + c.beard + '" opacity="0.85"/>';
      s += '<path d="M71.4,42.4 C74.6,45 85.4,45 88.6,42.4 C87.6,47.6 72.4,47.6 71.4,42.4 Z" fill="' + c.beard + '" opacity="0.85"/>';
    }
    if (c.beard && c.id === 'shanks') {
      s += '<path d="M71.6,45.6 C74.4,48.4 85.6,48.4 88.4,45.6 C87.4,49.6 72.6,50 71.6,45.6 Z" fill="' + c.beard + '" opacity="0.3"/>';
    }
    return s;
  }

  function headSVG(c) {
    var jaw = c.jaw || 'soft';
    var skinDark = sh(c.skin, -0.42);
    var s = '';

    // 목
    s += '<path d="M74,42 L86,42 L89.8,60 C84,64 76,64 70.2,60 Z" fill="' + c.skin + '"/>';
    s += '<path d="M74,42 L86,42 L86.4,48.4 C82,51.4 78,51.4 73.6,48.4 Z" fill="#000000" opacity="0.2"/>';
    s += '<path d="M70.6,56 C75,60 85,60 89.4,56" stroke="' + sh(c.skin, -0.18) + '" stroke-width="1" fill="none" opacity="0.35"/>';

    // 귀
    s += '<path d="M65.4,31.4 C62.4,31.4 61.4,34.6 61.8,37.6 C62.2,40 64.6,40.4 65.6,38 Z" fill="' + c.skin + '" stroke="' + skinDark + '" stroke-width="0.6"/>';
    s += '<path d="M94.6,31.4 C97.6,31.4 98.6,34.6 98.2,37.6 C97.8,40 95.4,40.4 94.4,38 Z" fill="' + c.skin + '" stroke="' + skinDark + '" stroke-width="0.6"/>';
    s += '<path d="M64,34.4 C63.4,35.8 63.6,37 64.4,37.8" stroke="' + sh(c.skin, -0.16) + '" stroke-width="0.6" fill="none"/>';
    s += '<path d="M96,34.4 C96.6,35.8 96.4,37 95.6,37.8" stroke="' + sh(c.skin, -0.16) + '" stroke-width="0.6" fill="none"/>';

    // 얼굴 윤곽 — 좁은 이마, 또렷한 광대, 각진 턱
    if (jaw === 'sharp') {
      s += '<path d="M80,12.4 C86.6,12.4 92,16.4 94.4,23 C96.8,30 96.2,37.2 93.4,42.4 C91.2,46.6 86.4,52 80,52 C73.6,52 68.8,46.6 66.6,42.4 C63.8,37.2 63.2,30 65.6,23 C68,16.4 73.4,12.4 80,12.4 Z" fill="' + c.skin + '"/>';
    } else {
      s += '<path d="M80,12.8 C86.2,12.8 91.4,16.6 93.6,23 C95.8,29.8 95.4,36.8 92.6,42 C90.4,46 86,50.6 80,50.6 C74,50.6 69.6,46 67.4,42 C64.6,36.8 64.2,29.8 66.4,23 C68.6,16.6 73.8,12.8 80,12.8 Z" fill="' + c.skin + '"/>';
    }
    s += '<path d="M93.2,18 C96,24 96.6,32 94.6,39 C93,45 90,49 85.6,51.4" fill="none" stroke="' + sh(c.skin, -0.12) + '" stroke-width="7" opacity="0.6" stroke-linecap="round"/>';
    s += '<path d="M66,20 C64,26 63.6,33 65,39" fill="none" stroke="' + sh(c.skin, 0.16) + '" stroke-width="4.4" opacity="0.35" stroke-linecap="round"/>';
    s += '<path d="M66.6,24 C68.4,17.6 72.6,13.6 77.4,12.6" stroke="#ffffff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity="0.18"/>';
    s += '<path d="M69,37.6 C70,43 71.8,46.6 74,48.8" stroke="' + sh(c.skin, -0.18) + '" stroke-width="1" fill="none" opacity="0.28"/>';
    s += '<path d="M91,37.6 C90,43 88.2,46.6 86,48.8" stroke="' + skinDark + '" stroke-width="1" fill="none" opacity="0.32"/>';
    s += '<path d="M76.4,50.4 C78,51.4 82,51.4 83.6,50.4" stroke="' + skinDark + '" stroke-width="0.8" fill="none" opacity="0.22"/>';

    s += faceSVG(c);

    if (jaw === 'sharp') {
      s += '<path d="M80,12.4 C86.6,12.4 92,16.4 94.4,23 C96.8,30 96.2,37.2 93.4,42.4 C91.2,46.6 86.4,52 80,52 C73.6,52 68.8,46.6 66.6,42.4 C63.8,37.2 63.2,30 65.6,23 C68,16.4 73.4,12.4 80,12.4 Z" fill="none" stroke="' + skinDark + '" stroke-width="0.9" opacity="0.45"/>';
    } else {
      s += '<path d="M80,12.8 C86.2,12.8 91.4,16.6 93.6,23 C95.8,29.8 95.4,36.8 92.6,42 C90.4,46 86,50.6 80,50.6 C74,50.6 69.6,46 67.4,42 C64.6,36.8 64.2,29.8 66.4,23 C68.6,16.6 73.8,12.8 80,12.8 Z" fill="none" stroke="' + skinDark + '" stroke-width="0.85" opacity="0.4"/>';
    }
    return s;
  }

  /* ---------------- 모자 ---------------- */
  function hatSVG(c, state) {
    var hat = c.hat;
    if (state && state.skipHat) return '';
    if (hat === 'straw') {
      return '<ellipse cx="80" cy="17" rx="34" ry="6.4" fill="#c9a05c"/>' +
        '<ellipse cx="80" cy="15.8" rx="34" ry="5.8" fill="#f0d492"/>' +
        '<path d="M64,16 C64,5 71,0 80,0 C89,0 96,5 96,16 Z" fill="#f7e3ac"/>' +
        '<path d="M64,14.8 Q80,22 96,14.8 L96,10.4 Q80,17.4 64,10.4 Z" fill="#c0392b"/>' +
        '<path d="M64,14.8 Q80,22 96,14.8" stroke="#8f2a1f" stroke-width="0.9" fill="none"/>' +
        '<path d="M69,7 C73,4 78,2.6 83,3.2" stroke="#fff3cf" stroke-width="2" fill="none" opacity="0.6" stroke-linecap="round"/>' +
        '<path d="M52,16 C60,12 100,12 108,16" stroke="#b8892f" stroke-width="0.8" fill="none" opacity="0.45"/>';
    }
    if (hat === 'pinkhat') {
      return '<path d="M64,26 C64,10 71,2 80,2 C89,2 96,10 96,26 Z" fill="#f28bb3"/>' +
        '<rect x="64" y="22" width="32" height="6" rx="3" fill="#fbe3ec"/>' +
        '<circle cx="80" cy="13" r="4.6" fill="#fbe3ec"/>' +
        '<path d="M80,10 L80,16 M77.6,13 L82.4,13" stroke="#e8415f" stroke-width="1.4" stroke-linecap="round"/>' +
        '<path d="M68,22 C68,12 73,7 79,5.4" stroke="#ffd0e0" stroke-width="2" fill="none" opacity="0.7" stroke-linecap="round"/>';
    }
    if (hat === 'greenhat') {
      return '<path d="M66,26 C66,10 72,3 80,3 C88,3 94,10 94,26 Z" fill="#7cc47f"/>' +
        '<ellipse cx="80" cy="26" rx="19" ry="4" fill="#5fa862"/>' +
        '<path d="M80,7 l1.7,3.8 4.2,0.5 -3,2.9 0.8,4.1 -3.7,-2 -3.7,2 0.8,-4.1 -3,-2.9 4.2,-0.5 Z" fill="#f2c14e"/>' +
        '<path d="M68,21 C68,11 73,6 79,4.6" stroke="#a8e0a8" stroke-width="2" fill="none" opacity="0.7" stroke-linecap="round"/>';
    }
    if (hat === 'headphone') {
      return '<path d="M54,32 C54,8 65,0 80,0 C95,0 106,8 106,32" stroke="#e8415f" stroke-width="4.6" fill="none" stroke-linecap="round"/>' +
        '<path d="M54,32 C54,8 65,0 80,0 C95,0 106,8 106,32" stroke="#f4f1e6" stroke-width="1.5" fill="none" stroke-linecap="round"/>' +
        '<rect x="46" y="27" width="11" height="15" rx="5" fill="#2b2b3a"/>' +
        '<rect x="103" y="27" width="11" height="15" rx="5" fill="#2b2b3a"/>' +
        '<circle cx="51.5" cy="34.5" r="2.6" fill="#e8415f"/><circle cx="108.5" cy="34.5" r="2.6" fill="#e8415f"/>';
    }
    if (hat === 'bigmom') {
      return '<path d="M44,22 C54,2 106,2 116,22 C104,17 56,17 44,22 Z" fill="#5a1226"/>' +
        '<path d="M48,23 C57,7 103,7 112,23 C100,19 60,19 48,23 Z" fill="#7c1f38"/>' +
        '<ellipse cx="80" cy="22" rx="36" ry="5" fill="#5a1226"/>' +
        '<path d="M83,17 L86,10 L89,17 L96,15.6 L91,20 L93.6,26 L88,22 L82,26 L84.6,20 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="0.9"/>' +
        '<circle cx="80" cy="10" r="4.4" fill="#f2c14e" stroke="#b8892f" stroke-width="0.9"/>' +
        '<circle cx="80" cy="10" r="1.8" fill="#8f1f3a"/>' +
        '<path d="M52,21 C62,11 74,6 86,4.6" stroke="#a83450" stroke-width="2" fill="none" opacity="0.75" stroke-linecap="round"/>';
    }
    return '';
  }

  /* ---------------- 캐릭터별 장식 ---------------- */
  function extraSVG(c) {
    var e = c.extra || '';
    var s = '';
    if (e.indexOf('horns') >= 0) {
      var hc = c.horns || '#e8dcc0';
      s += '<path d="M66,22 C58,15 50,4 53,-2 C60,2 66,9 70,17 Z" fill="' + hc + '" stroke="' + sh(hc, -0.35) + '" stroke-width="1.4"/>';
      s += '<path d="M94,22 C102,15 110,4 107,-2 C100,2 94,9 90,17 Z" fill="' + hc + '" stroke="' + sh(hc, -0.35) + '" stroke-width="1.4"/>';
      s += '<path d="M62,17 C58,10 55,5 54,1" stroke="' + sh(hc, -0.2) + '" stroke-width="1.2" fill="none" opacity="0.75"/>';
      s += '<path d="M98,17 C102,10 105,5 106,1" stroke="' + sh(hc, -0.2) + '" stroke-width="1.2" fill="none" opacity="0.75"/>';
    }
    if (e.indexOf('scales') >= 0) {
      var sc = '#7a8f6a';
      s += '<path d="M66,74 q4,-4 8,0 q-4,4 -8,0 M74,72 q4,-4 8,0 q-4,4 -8,0 M82,74 q4,-4 8,0 q-4,4 -8,0" fill="none" stroke="' + sc + '" stroke-width="1.3" opacity="0.7"/>';
      s += '<path d="M64,80 q5,-5 10,0 M75,80 q5,-5 10,0" fill="none" stroke="' + sc + '" stroke-width="1.2" opacity="0.55"/>';
    }
    if (e.indexOf('mustache') >= 0) {
      s += '<path d="M68.4,42 C72.4,38.6 77.6,39.6 80,42 C82.4,39.6 87.6,38.6 91.6,42 C87.6,46.4 83,46.4 80,44 C77,46.4 72.4,46.4 68.4,42 Z" fill="' + (c.beard || '#1b1a22') + '"/>';
      s += '<path d="M70.6,42.2 C74.6,41 77,42 80,43.4" stroke="' + sh(c.beard || '#1b1a22', 0.3) + '" stroke-width="0.9" fill="none" opacity="0.5"/>';
    }
    if (e.indexOf('jewel') >= 0) {
      s += '<path d="M70,72 Q80,80 90,72" stroke="#f2c14e" stroke-width="1.6" fill="none"/>';
      s += '<circle cx="74.6" cy="76.6" r="2.4" fill="#e8415f" stroke="#b8892f" stroke-width="0.8"/>';
      s += '<circle cx="80" cy="79" r="2.8" fill="#5fa8d3" stroke="#b8892f" stroke-width="0.8"/>';
      s += '<circle cx="85.4" cy="76.6" r="2.4" fill="#e8415f" stroke="#b8892f" stroke-width="0.8"/>';
      s += '<circle cx="80" cy="69" r="2.8" fill="#f2c14e" stroke="#b8892f" stroke-width="0.9"/>';
    }
    if (e.indexOf('goggles') >= 0) {
      s += '<rect x="62" y="14" width="36" height="4.4" rx="2.2" fill="#5a3f28"/>';
      s += '<circle cx="71" cy="16.2" r="5.8" fill="#8ed0e8" stroke="#5a3f28" stroke-width="2"/>';
      s += '<circle cx="89" cy="16.2" r="5.8" fill="#8ed0e8" stroke="#5a3f28" stroke-width="2"/>';
      s += '<path d="M68,14.4 Q71,12.6 74,14.4" stroke="#fff" stroke-width="1.4" fill="none" opacity="0.8"/>';
      s += '<path d="M86,14.4 Q89,12.6 92,14.4" stroke="#fff" stroke-width="1.4" fill="none" opacity="0.8"/>';
    }
    if (e.indexOf('nose') >= 0 && c.id === 'usopp') {
      s += '<path d="M80,38 Q92,36 97,41 Q91,44.6 80,43.4 Z" fill="' + c.skin + '" stroke="' + sh(c.skin, -0.3) + '" stroke-width="1.1"/>';
      s += '<path d="M83.4,39.4 Q88.6,38.8 93,40.4" stroke="#ffffff" stroke-width="0.9" fill="none" opacity="0.35"/>';
    }
    if (e.indexOf('antler') >= 0) {
      s += '<path d="M66,20 C62,12 57,9 52,7 M66,15 L58,13" stroke="#b98a4e" stroke-width="3" fill="none" stroke-linecap="round"/>';
      s += '<path d="M94,20 C98,12 103,9 108,7 M94,15 L102,13" stroke="#b98a4e" stroke-width="3" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('bluenose') >= 0) {
      s += '<circle cx="80" cy="41" r="3.2" fill="#3f7fd6"/>';
      s += '<circle cx="79" cy="40" r="1.1" fill="#a8d0ff"/>';
    }
    if (e.indexOf('gill') >= 0) {
      s += '<path d="M66.6,40 Q69.6,44 66.6,48 M93.4,40 Q90.4,44 93.4,48" stroke="#3f7f9f" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('trisword') >= 0) {
      s += '<g transform="translate(52,158) rotate(-22)">' +
        '<rect x="-1.6" y="0" width="3.2" height="18" rx="1.6" fill="#2b2b2b"/>' +
        '<rect x="-9" y="-3" width="18" height="4" rx="2" fill="#e8c66a"/>' +
        '<path d="M-1.6,-3 L0,-30 L1.6,-3 Z" fill="#dfe9f2"/>' +
        '<path d="M3,1 L5,-25 L6.6,1 Z" fill="#c9d6e8" transform="rotate(12)"/>' +
        '<path d="M-6,1 L-8,-25 L-4.6,1 Z" fill="#c9d6e8" transform="rotate(-12)"/>' +
        '</g>';
    }
    if (e.indexOf('scarEye') >= 0 && c.id === 'zoro') {
      s += '<path d="M92.6,30.4 C90.6,35 90,39 90.6,43.4" stroke="#a8503f" stroke-width="1.3" fill="none" opacity="0.85"/>';
      s += '<path d="M95.6,28.6 C93.6,33.4 93,37.6 93.6,42" stroke="#a8503f" stroke-width="1.1" fill="none" opacity="0.7"/>';
    }
    if (e.indexOf('scar') >= 0 && c.id === 'shanks') {
      // 왼쪽 눈을 가로지르는 세 줄 흉터
      s += '<path d="M86,24.6 C88.4,29.6 89,34.6 88.4,40.6" stroke="#b4584a" stroke-width="1.5" fill="none" opacity="0.9"/>';
      s += '<path d="M89.2,23.8 C91.6,28.8 92.2,33.8 91.6,39.6" stroke="#b4584a" stroke-width="1.3" fill="none" opacity="0.8"/>';
      s += '<path d="M92.4,24 C94.4,28.8 95,33.4 94.4,38.8" stroke="#b4584a" stroke-width="1.1" fill="none" opacity="0.7"/>';
      s += '<path d="M86.4,26 C88,30 88.4,34 88,38" stroke="#d68a78" stroke-width="0.6" fill="none" opacity="0.6"/>';
    }
    if (e.indexOf('stubble') >= 0) {
      var stc = '#8d5a4a';
      s += '<path d="M69,44 C72,50 75,52 80,52 C85,52 88,50 91,44 C89.6,49 86.6,53.4 80,53.4 C73.4,53.4 70.4,49 69,44 Z" fill="' + stc + '" opacity="0.26"/>';
      s += '<circle cx="72.4" cy="47" r="0.6" fill="' + stc + '" opacity="0.5"/><circle cx="75.4" cy="49.4" r="0.6" fill="' + stc + '" opacity="0.45"/>';
      s += '<circle cx="84.6" cy="49.4" r="0.6" fill="' + stc + '" opacity="0.45"/><circle cx="87.6" cy="47" r="0.6" fill="' + stc + '" opacity="0.5"/>';
      s += '<circle cx="80" cy="50.6" r="0.6" fill="' + stc + '" opacity="0.4"/>';
    }
    if (e.indexOf('curlBrow') >= 0) {
      s += '<path d="M65.6,27.6 C63,25 66.8,22.4 69,24.8" stroke="#c9a24f" stroke-width="1.4" fill="none"/>';
      s += '<path d="M94.4,27.6 C97,25 93.2,22.4 91,24.8" stroke="#c9a24f" stroke-width="1.4" fill="none"/>';
    }
    if (e.indexOf('compassPin') >= 0) {
      s += '<circle cx="93.4" cy="80" r="4" fill="#f2c14e" stroke="#b8892f" stroke-width="1.1"/>' +
        '<path d="M93.4,77.4 L94.6,80 L93.4,82.6 L92.2,80 Z" fill="#c0392b"/>';
    }
    if (e.indexOf('cowlick') >= 0) {
      s += '<path d="M89,13.4 C95,8.6 101,10.4 99.6,16.4" stroke="' + c.hair.color + '" stroke-width="2.8" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('starPin') >= 0) {
      s += '<path d="M99,74 l1.4,3 3.4,0.4 -2.5,2.4 0.6,3.3 -2.9,-1.6 -2.9,1.6 0.6,-3.3 -2.5,-2.4 3.4,-0.4 Z" fill="#f2c14e"/>';
    }
    if (e.indexOf('ribbon') >= 0) {
      s += '<path d="M94,16 C101,10 107,13 104,19 C101,25 94,22 94,16 Z" fill="#5fa8d3"/>' +
        '<path d="M94,16 C87,10 81,13 84,19 C87,25 94,22 94,16 Z" fill="#5fa8d3"/>' +
        '<circle cx="94" cy="16.6" r="2.4" fill="#f2f6fa"/>';
    }
    if (e.indexOf('frekle') >= 0) {
      s += '<circle cx="68" cy="40" r="0.9" fill="#c97a5a"/><circle cx="71" cy="42" r="0.8" fill="#c97a5a"/>' +
        '<circle cx="92" cy="40" r="0.9" fill="#c97a5a"/><circle cx="89" cy="42" r="0.8" fill="#c97a5a"/>';
    }
    return s;
  }

  /* ---------------- 상점 아이템 레이어 (160x240 좌표계) ---------------- */
  function petLizard() {
    return '<g transform="translate(0,198) scale(1.28)">' +
      '<path d="M6,34 Q-2,36 2,28 Q6,32 12,32 Z" fill="#5aa64a"/>' +
      '<ellipse cx="24" cy="30" rx="15" ry="8.4" fill="#6dbf5b"/>' +
      '<path d="M12,26 Q24,32 36,26" stroke="#4f9a42" stroke-width="1.4" fill="none"/>' +
      '<circle cx="38" cy="22" r="8.4" fill="#6dbf5b"/>' +
      '<circle cx="41" cy="20" r="2.4" fill="#22301c"/>' +
      '<circle cx="41.8" cy="19.2" r="0.9" fill="#ffffff"/>' +
      '<circle cx="16" cy="28" r="2.4" fill="#3f7f36"/><circle cx="24" cy="31" r="2" fill="#3f7f36"/><circle cx="31" cy="27" r="1.8" fill="#3f7f36"/>' +
      '<path d="M45,24 L50,25" stroke="#e8415f" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M18,37 L14,42 M28,38 L26,43" stroke="#4f9a42" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>';
  }
  function petChicken() {
    return '<g transform="translate(2,198) scale(1.28)">' +
      '<ellipse cx="22" cy="31" rx="13" ry="10" fill="#fbf7ee"/>' +
      '<path d="M10,34 Q4,30 6,24 Q10,30 16,30 Z" fill="#efe7d8"/>' +
      '<circle cx="31" cy="19" r="8.6" fill="#fbf7ee"/>' +
      '<path d="M27,12 C27,6 30,4 30,9 C32,3 35,5 33,10 C36,6 38,9 34,13 Z" fill="#e8415f"/>' +
      '<path d="M38,20 L45,22 L38,24 Z" fill="#f2a03c"/>' +
      '<circle cx="33" cy="17" r="2.2" fill="#2b2b2b"/>' +
      '<circle cx="33.7" cy="16.3" r="0.8" fill="#ffffff"/>' +
      '<ellipse cx="22" cy="31" rx="8" ry="5" fill="#efe7d8"/>' +
      '<path d="M18,40 L18,45 M26,40 L26,45" stroke="#f2a03c" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>';
  }
  function petDog() {
    return '<g transform="translate(2,198) scale(1.28)">' +
      '<path d="M8,32 Q0,28 4,22 Q8,28 14,28 Z" fill="#c98a52"/>' +
      '<ellipse cx="24" cy="30" rx="14" ry="9" fill="#d99a62"/>' +
      '<circle cx="33" cy="18" r="10" fill="#d99a62"/>' +
      '<path d="M26,10 C20,8 18,16 24,18 Z" fill="#a8703f"/>' +
      '<path d="M40,10 C46,8 48,16 42,18 Z" fill="#a8703f"/>' +
      '<ellipse cx="33" cy="23" rx="7" ry="5" fill="#f6e2c8"/>' +
      '<circle cx="33" cy="20.5" r="2.6" fill="#3a2a1c"/>' +
      '<circle cx="29.5" cy="16" r="1.9" fill="#2b2b2b"/><circle cx="37" cy="16" r="1.9" fill="#2b2b2b"/>' +
      '<path d="M33,23 L33,25.5" stroke="#3a2a1c" stroke-width="1.6"/>' +
      '<path d="M18,39 L18,44 M28,39 L28,44" stroke="#a8703f" stroke-width="2.6" stroke-linecap="round"/>' +
      '</g>';
  }
  function petParrot() {
    return '<g transform="translate(2,194) scale(1.28)">' +
      '<path d="M12,40 Q4,34 8,26 Q12,34 18,34 Z" fill="#2f8f8f"/>' +
      '<ellipse cx="24" cy="30" rx="12" ry="13" fill="#38b0a8"/>' +
      '<path d="M16,22 Q24,30 18,40 Q26,34 26,22 Z" fill="#e8415f"/>' +
      '<circle cx="30" cy="15" r="9" fill="#45c6bc"/>' +
      '<path d="M37,15 C44,13 44,20 38,19 Z" fill="#f2c14e"/>' +
      '<circle cx="32" cy="13" r="2.3" fill="#123"/>' +
      '<circle cx="32.8" cy="12.2" r="0.9" fill="#ffffff"/>' +
      '<path d="M22,42 L20,46 M28,42 L26,46" stroke="#f2a03c" stroke-width="2.4" stroke-linecap="round"/>' +
      '</g>';
  }
  function petTurtle() {
    return '<g transform="translate(2,202) scale(1.28)">' +
      '<ellipse cx="20" cy="28" rx="15" ry="11" fill="#4f8f4a"/>' +
      '<path d="M8,28 Q20,10 32,28 Z" fill="#7cc47f"/>' +
      '<path d="M20,16 L20,28 M12,22 L28,22" stroke="#4f8f4a" stroke-width="1.6"/>' +
      '<circle cx="35" cy="24" r="7.4" fill="#8fd08f"/>' +
      '<circle cx="38" cy="22" r="1.9" fill="#22301c"/>' +
      '<circle cx="38.6" cy="21.4" r="0.7" fill="#ffffff"/>' +
      '<ellipse cx="8" cy="32" rx="5" ry="3" fill="#8fd08f"/>' +
      '<ellipse cx="32" cy="34" rx="5" ry="3" fill="#8fd08f"/>' +
      '</g>';
  }
  function petCat() {
    return '<g transform="translate(2,198) scale(1.28)">' +
      '<path d="M10,34 Q0,30 3,20 Q6,28 13,28 Z" fill="#2b2b33"/>' +
      '<ellipse cx="24" cy="30" rx="13" ry="9" fill="#33333d"/>' +
      '<circle cx="32" cy="18" r="9.6" fill="#33333d"/>' +
      '<path d="M24,10 L22,2 L30,7 Z" fill="#33333d"/>' +
      '<path d="M40,10 L42,2 L34,7 Z" fill="#33333d"/>' +
      '<ellipse cx="28" cy="17" rx="2.2" ry="2.8" fill="#f2c14e"/><ellipse cx="36" cy="17" rx="2.2" ry="2.8" fill="#f2c14e"/>' +
      '<path d="M30,22 Q32,24 34,22" stroke="#f2c14e" stroke-width="1.4" fill="none"/>' +
      '<path d="M18,39 L18,44 M28,39 L28,44" stroke="#33333d" stroke-width="2.6" stroke-linecap="round"/>' +
      '</g>';
  }
  function petPanda() {
    return '<g transform="translate(0,196) scale(1.28)">' +
      '<ellipse cx="24" cy="31" rx="15" ry="11" fill="#f7f4ee"/>' +
      '<circle cx="24" cy="18" r="11" fill="#f7f4ee"/>' +
      '<circle cx="15" cy="9" r="4.6" fill="#2b2b2b"/><circle cx="33" cy="9" r="4.6" fill="#2b2b2b"/>' +
      '<ellipse cx="19" cy="17" rx="3.4" ry="4" fill="#2b2b2b" transform="rotate(-16 19 17)"/>' +
      '<ellipse cx="29" cy="17" rx="3.4" ry="4" fill="#2b2b2b" transform="rotate(16 29 17)"/>' +
      '<circle cx="19" cy="17" r="1.4" fill="#ffffff"/><circle cx="29" cy="17" r="1.4" fill="#ffffff"/>' +
      '<ellipse cx="24" cy="23" rx="2.6" ry="1.9" fill="#2b2b2b"/>' +
      '<ellipse cx="12" cy="34" rx="5" ry="6" fill="#2b2b2b"/><ellipse cx="36" cy="34" rx="5" ry="6" fill="#2b2b2b"/>' +
      '</g>';
  }

  function weaponSword() {
    return '<g transform="translate(112,156) rotate(14)">' +
      '<rect x="-2.4" y="-6" width="4.8" height="17" rx="2.4" fill="#6b4a2f"/>' +
      '<rect x="-1.6" y="9" width="3.2" height="3.2" rx="1.6" fill="#f2c14e"/>' +
      '<rect x="-8.6" y="-9.4" width="17.2" height="4.8" rx="2.4" fill="#e8c66a"/>' +
      '<path d="M-3.2,-11 L0,-58 L3.2,-11 Z" fill="#dfe9f2"/>' +
      '<path d="M0,-11 L0,-58" stroke="#ffffff" stroke-width="1.3"/>' +
      '<path d="M-3.2,-11 L0,-58 L-1.2,-13 Z" fill="#a8bccd"/>' +
      '</g>';
  }
  function weaponTwin() {
    return '<g transform="translate(112,156) rotate(14)">' +
      '<g transform="rotate(-24)">' +
      '<rect x="-2.1" y="-3" width="4.2" height="14" rx="2.1" fill="#2f3f6b"/>' +
      '<rect x="-7.2" y="-7.2" width="14.4" height="4" rx="2" fill="#c9d6e8"/>' +
      '<path d="M-2.7,-8.8 L0,-46 L2.7,-8.8 Z" fill="#e6eef8"/></g>' +
      '<g transform="rotate(26) translate(5,2)">' +
      '<rect x="-2.1" y="-3" width="4.2" height="14" rx="2.1" fill="#2f3f6b"/>' +
      '<rect x="-7.2" y="-7.2" width="14.4" height="4" rx="2" fill="#c9d6e8"/>' +
      '<path d="M-2.7,-8.8 L0,-46 L2.7,-8.8 Z" fill="#e6eef8"/></g>' +
      '</g>';
  }
  function weaponPistol() {
    return '<g transform="translate(105,152) rotate(-14)">' +
      '<rect x="-1.6" y="0" width="8" height="17" rx="3.2" fill="#5a3f28"/>' +
      '<rect x="-4.8" y="-8" width="32" height="8.8" rx="3.2" fill="#6b7280"/>' +
      '<rect x="16" y="-6.4" width="17.6" height="5.6" rx="2.4" fill="#8b94a3"/>' +
      '<circle cx="3.2" cy="-3.6" r="4" fill="#4b5563"/>' +
      '<rect x="-4.8" y="-8" width="12.8" height="3.2" rx="1.6" fill="#9aa4b2"/>' +
      '<path d="M33.6,-4.8 L40,-3.6 L33.6,-2.4" fill="#f2c14e"/>' +
      '</g>';
  }
  function weaponRifle() {
    return '<g transform="translate(112,156) rotate(18)">' +
      '<rect x="-2.4" y="-8" width="5.6" height="22" rx="2.4" fill="#4a3a28"/>' +
      '<rect x="-4" y="-42" width="9.6" height="35" rx="2.4" fill="#6b7280"/>' +
      '<rect x="-1.6" y="-75" width="4.8" height="37" rx="2.4" fill="#8b94a3"/>' +
      '<rect x="-6.4" y="-37" width="14.4" height="6.4" rx="3.2" fill="#2f3f4b"/>' +
      '<circle cx="0.8" cy="-53" r="4.3" fill="#3b4a58" stroke="#c9d6e8" stroke-width="1.1"/>' +
      '<rect x="-11.2" y="-6.4" width="6.4" height="9.6" rx="2.4" fill="#4a3a28"/>' +
      '</g>';
  }
  function weaponTrident() {
    return '<g transform="translate(112,156) rotate(12)">' +
      '<rect x="-2" y="-58" width="4" height="68" rx="2" fill="#c9a24f"/>' +
      '<path d="M-9.6,-58 L0,-78 L9.6,-58 L5.6,-58 L0,-69 L-5.6,-58 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1"/>' +
      '<path d="M-16,-53 L-16,-77 L-11.2,-77 L-11.2,-53 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1"/>' +
      '<path d="M11.2,-53 L11.2,-77 L16,-77 L16,-53 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1"/>' +
      '<path d="M-16,-53 Q0,-46 16,-53" stroke="#f2c14e" stroke-width="3.2" fill="none"/>' +
      '</g>';
  }
  function weaponAxe() {
    return '<g transform="translate(112,156) rotate(12)">' +
      '<rect x="-2.1" y="-50" width="4.2" height="58" rx="2.1" fill="#6b4a2f"/>' +
      '<path d="M-1.6,-46 C-17.6,-43 -20.8,-29 -16,-19.2 C-9.6,-24 -4.8,-30.4 -1.6,-36.8 Z" fill="#c9d6e8" stroke="#8b9ab0" stroke-width="1.1"/>' +
      '<path d="M1.6,-46 C17.6,-43 20.8,-29 16,-19.2 C9.6,-24 4.8,-30.4 1.6,-36.8 Z" fill="#c9d6e8" stroke="#8b9ab0" stroke-width="1.1"/>' +
      '<circle cx="0" cy="-42" r="2.8" fill="#f2c14e"/>' +
      '</g>';
  }

  function hakiBuso(uid) {
    var gid = uid + 'metal';
    return '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#3a1f26"/><stop offset="0.45" stop-color="#7c2531"/>' +
      '<stop offset="0.7" stop-color="#2a161c"/><stop offset="1" stop-color="#5d1c26"/></linearGradient></defs>' +
      '<path d="M104,82 Q118,84 119.6,102 Q120,120 112,122 Q104,122 104,108 Z" fill="url(#' + gid + ')" stroke="#1b0f13" stroke-width="1.1"/>' +
      '<circle cx="112" cy="115" r="6.6" fill="#3a1f26" stroke="#1b0f13" stroke-width="1"/>' +
      '<path d="M106,91 Q111,94 116,91 M105,98 Q111,101 118,98" stroke="#e06a6a" stroke-width="1.1" fill="none" opacity="0.7"/>';
  }
  function hakiKenbun(uid) {
    var gid = uid + 'ken';
    return '<defs><radialGradient id="' + gid + '"><stop offset="0.5" stop-color="#7fd8ff" stop-opacity="0"/>' +
      '<stop offset="0.85" stop-color="#7fd8ff" stop-opacity="0.5"/><stop offset="1" stop-color="#7fd8ff" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="80" cy="104" r="90" fill="url(#' + gid + ')"/>' +
      '<circle cx="80" cy="104" r="84" fill="none" stroke="#9fe4ff" stroke-width="1.5" stroke-dasharray="5 7" opacity="0.85"/>' +
      '<circle cx="80" cy="104" r="72" fill="none" stroke="#9fe4ff" stroke-width="1.1" stroke-dasharray="3 9" opacity="0.6"/>' +
      '<circle cx="71.6" cy="35.5" r="3" fill="#d8f6ff" opacity="0.6"/><circle cx="88.4" cy="35.5" r="3" fill="#d8f6ff" opacity="0.6"/>';
  }
  function hakiHaoshokuBehind(uid) {
    var gid = uid + 'haou';
    return '<defs><radialGradient id="' + gid + '"><stop offset="0.35" stop-color="#5a0d1a" stop-opacity="0"/>' +
      '<stop offset="0.72" stop-color="#7d1226" stop-opacity="0.32"/>' +
      '<stop offset="0.92" stop-color="#2a0610" stop-opacity="0.45"/>' +
      '<stop offset="1" stop-color="#14030a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="80" cy="110" r="96" fill="url(#' + gid + ')"/>' +
      '<path d="M12,84 L26,72 L22,92 L38,80 L32,106 L18,100 Z" fill="#a8102a" opacity="0.6"/>' +
      '<path d="M148,84 L134,72 L138,92 L122,80 L128,106 L142,100 Z" fill="#a8102a" opacity="0.6"/>';
  }
  function hakiHaoshokuFront(uid) {
    return '<g stroke="#ff2f4a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.95">' +
      '<path d="M20,58 L30,74 L22,80 L34,98"/>' +
      '<path d="M140,56 L130,72 L138,78 L126,96"/>' +
      '<path d="M24,138 L36,128 L31,118 L43,110"/>' +
      '<path d="M136,142 L124,132 L129,122 L117,114"/>' +
      '<path d="M12,92 L22,88" stroke="#1b0f13" stroke-width="3.2"/>' +
      '<path d="M148,90 L138,86" stroke="#1b0f13" stroke-width="3.2"/>' +
      '</g>' +
      '<g fill="#ff6a7a"><circle cx="30" cy="102" r="2.2"/><circle cx="130" cy="100" r="2"/>' +
      '<circle cx="22" cy="82" r="1.8"/><circle cx="138" cy="80" r="2"/><circle cx="80" cy="4" r="1.6"/></g>';
  }

  function outfitCaptainHat() {
    return '<g>' +
      '<path d="M45,20 C56,0 104,0 115,20 C104,15 56,15 45,20 Z" fill="#1b2a44"/>' +
      '<path d="M48,21.6 C58,4 102,4 112,21.6 C100,17.6 60,17.6 48,21.6 Z" fill="#243a5c"/>' +
      '<ellipse cx="80" cy="21" rx="35" ry="4.6" fill="#1b2a44"/>' +
      '<path d="M74,15 L80,10 L86,15 L80,20 Z" fill="#f2c14e"/>' +
      '<circle cx="77.4" cy="14.6" r="1.1" fill="#1b2a44"/><circle cx="82.6" cy="14.6" r="1.1" fill="#1b2a44"/>' +
      '<path d="M77.8,17.6 Q80,19.2 82.2,17.6" stroke="#1b2a44" stroke-width="0.9" fill="none"/>' +
      '</g>';
  }
  function outfitBandana() {
    return '<g>' +
      '<path d="M63,33 C63,15 70,7 80,7 C90,7 97,15 97,33 C91,27 85,25 80,25 C75,25 69,27 63,33 Z" fill="#c0392b"/>' +
      '<path d="M63,33 C69,27 75,25.6 80,25.6 C85,25.6 91,27 97,33" stroke="#8f2a1f" stroke-width="1.4" fill="none"/>' +
      '<path d="M95,18 L106,12 L103,24 Z" fill="#c0392b"/><path d="M96,21 L108,24 L100,28 Z" fill="#a83224"/>' +
      '<circle cx="95" cy="19.6" r="2.8" fill="#8f2a1f"/>' +
      '</g>';
  }
  function outfitCape() {
    return '<path d="M62,68 L34,206 Q80,220 126,206 L98,68 Q80,80 62,68 Z" fill="#6d1b1b" stroke="#f2c14e" stroke-width="2"/>' +
      '<path d="M64,74 L46,200 M96,74 L114,200" stroke="#a83224" stroke-width="1.8" fill="none"/>' +
      '<path d="M62,68 Q80,80 98,68" stroke="#f2c14e" stroke-width="1.8" fill="none"/>' +
      '<circle cx="80" cy="76" r="3" fill="#f2c14e"/>';
  }
  function outfitFlag() {
    return '<g>' +
      '<rect x="26" y="44" width="3.4" height="176" rx="1.7" fill="#6b4a2f"/>' +
      '<path d="M29.4,46 L70,56 L29.4,72 Z" fill="#141821"/>' +
      '<path d="M29.4,46 L70,56 L29.4,72 Z" fill="none" stroke="#f2c14e" stroke-width="1.1" opacity="0.6"/>' +
      '<circle cx="43" cy="57.6" r="4" fill="#f4f1e6"/>' +
      '<circle cx="41.6" cy="56.8" r="1.1" fill="#141821"/><circle cx="44.4" cy="56.8" r="1.1" fill="#141821"/>' +
      '<path d="M40.4,60.8 L45.6,60.8 M42.4,62.4 L41,64.8 M43.6,62.4 L45,64.8" stroke="#f4f1e6" stroke-width="1.1"/>' +
      '</g>';
  }
  function outfitCompass() {
    return '<g>' +
      '<path d="M68,74 Q80,86 92,74" stroke="#f2c14e" stroke-width="1.6" fill="none"/>' +
      '<circle cx="80" cy="88" r="6.6" fill="#f2c14e" stroke="#b8892f" stroke-width="1.3"/>' +
      '<circle cx="80" cy="88" r="4" fill="#fff6dd"/>' +
      '<path d="M80,85 L81.6,88 L80,91 L78.4,88 Z" fill="#c0392b"/>' +
      '<path d="M80,85 L81.6,88 L80,88 Z" fill="#7a2a1f"/>' +
      '</g>';
  }
  function outfitCrown() {
    return '<g>' +
      '<path d="M61,17 L68,0 L75,12 L80,-3 L85,12 L92,0 L99,17 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
      '<rect x="60" y="15.4" width="40" height="5.2" rx="2.6" fill="#e8c66a" stroke="#b8892f" stroke-width="0.9"/>' +
      '<circle cx="68" cy="2" r="1.9" fill="#e8415f"/><circle cx="80" cy="0" r="2.1" fill="#5fa8d3"/><circle cx="92" cy="2" r="1.9" fill="#e8415f"/>' +
      '<circle cx="73" cy="18" r="1.5" fill="#c0392b"/><circle cx="87" cy="18" r="1.5" fill="#c0392b"/>' +
      '</g>';
  }

  /* 레이어 표: z = back | front | top */
  var LAYERS = {
    pet_lizard: { z: 'front', cat: 'pet', draw: petLizard },
    pet_chicken: { z: 'front', cat: 'pet', draw: petChicken },
    pet_dog: { z: 'front', cat: 'pet', draw: petDog },
    pet_parrot: { z: 'front', cat: 'pet', draw: petParrot },
    pet_turtle: { z: 'front', cat: 'pet', draw: petTurtle },
    pet_cat: { z: 'front', cat: 'pet', draw: petCat },
    pet_panda: { z: 'front', cat: 'pet', draw: petPanda },

    weapon_sword: { z: 'front', cat: 'weapon', draw: weaponSword },
    weapon_twin: { z: 'front', cat: 'weapon', draw: weaponTwin },
    weapon_pistol: { z: 'front', cat: 'weapon', draw: weaponPistol },
    weapon_rifle: { z: 'front', cat: 'weapon', draw: weaponRifle },
    weapon_trident: { z: 'front', cat: 'weapon', draw: weaponTrident },
    weapon_axe: { z: 'front', cat: 'weapon', draw: weaponAxe },

    haki_buso: { z: 'front', cat: 'haki', draw: hakiBuso },
    haki_kenbun: { z: 'front', cat: 'haki', draw: hakiKenbun },
    haki_haoshoku: { z: 'front', cat: 'haki', draw: hakiHaoshokuFront, back: hakiHaoshokuBehind, hat: true },

    outfit_captain: { z: 'top', cat: 'outfit', draw: outfitCaptainHat, hat: true },
    outfit_bandana: { z: 'top', cat: 'outfit', draw: outfitBandana, hat: true },
    outfit_cape: { z: 'back', cat: 'outfit', draw: outfitCape },
    outfit_flag: { z: 'back', cat: 'outfit', draw: outfitFlag },
    outfit_compass: { z: 'front', cat: 'outfit', draw: outfitCompass },
    outfit_crown: { z: 'top', cat: 'outfit', draw: outfitCrown, hat: true }
  };

  function drawLayer(id, uid, phase) {
    var L = LAYERS[id];
    if (!L) return '';
    var out = '';
    if (phase === 'back') {
      if (L.back) out = L.back(uid);
      else if (L.z === 'back') out = L.draw(uid);
    } else if (phase === 'front') {
      if (L.z !== 'back') out = L.draw(uid);
    } else if (phase === 'top') {
      if (L.z === 'top') out = L.draw(uid);
    }
    // 점검에서 "이 레이어가 실제로 그려졌는지" 확인할 수 있게 표시를 남깁니다
    return out ? '<g data-item="' + id + '">' + out + '</g>' : '';
  }

  /* ---------------- 조립 ---------------- */
  // 동료 배치표 — 160x240 좌표계에서 각 동료의 가운데(cx)와 발끝(foot).
  // 어디에 세우든 이 두 점만 맞추면 갑판·발치에 자연스럽게 섭니다.
  var PET_ANCHOR = {
    pet_lizard: { cx: 30.7, foot: 253.0 },
    pet_chicken: { cx: 33.4, foot: 255.6 },
    pet_dog: { cx: 32.7, foot: 254.3 },
    pet_parrot: { cx: 32.7, foot: 252.9 },
    pet_turtle: { cx: 31.1, foot: 251.9 },
    pet_cat: { cx: 28.9, foot: 254.3 },
    pet_panda: { cx: 30.7, foot: 249.8 }
  };

  // 착용한 동료 전부 — equip.pets 배열이 기준, 예전 저장본(equip.pet 하나)도 읽습니다
  function petIds(equip) {
    var out = [];
    if (!equip) return out;
    var arr = equip.pets;
    var i;
    if (Object.prototype.toString.call(arr) === '[object Array]') {
      for (i = 0; i < arr.length; i++) {
        var id = arr[i];
        if (typeof id === 'string' && LAYERS[id] && LAYERS[id].cat === 'pet' && out.indexOf(id) < 0) out.push(id);
      }
    }
    if (!out.length && typeof equip.pet === 'string' && LAYERS[equip.pet] && LAYERS[equip.pet].cat === 'pet') out.push(equip.pet);
    return out;
  }

  // 동료 한 마리를 (x, footY)에 발끝을 맞춰 세웁니다
  function petAt(id, x, footY, scale) {
    var a = PET_ANCHOR[id] || { cx: 32, foot: 250 };
    var tx = x - a.cx * scale;
    var ty = footY - a.foot * scale;
    return '<g class="ship-pet" data-ship-pet="' + id + '" data-pet-x="' + x.toFixed(1) + '" ' +
      'data-pet-foot="' + footY.toFixed(1) + '" data-pet-scale="' + scale.toFixed(2) + '" ' +
      'transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + scale + ')">' +
      drawLayer(id, 'p', 'front') + '</g>';
  }

  // 캐릭터 초상화 — 발치에 동료를 나란히 세웁니다 (한 마리면 예전 그대로 발옆에)
  function petRowInner(equip) {
    var ids = petIds(equip);
    if (!ids.length) return '';
    if (ids.length === 1) return '<g class="pet-row" data-pet-count="1">' + drawLayer(ids[0], 'p', 'front') + '</g>';
    var x0 = 26, x1 = 134, ground = 234;
    var gap = (x1 - x0) / (ids.length - 1);
    var scale = Math.min(0.72, gap / 66);
    var out = '';
    for (var i = 0; i < ids.length; i++) out += petAt(ids[i], x0 + gap * i, ground, scale);
    return '<g class="pet-row" data-pet-count="' + ids.length + '">' + out + '</g>';
  }

  function equipList(equip) {
    if (!equip) return [];
    // 동료는 수가 가변이라 petRowInner 가 따로 그리고, 나머지 부위는 하나씩입니다
    return [equip.weapon, equip.haki, equip.outfit].filter(Boolean);
  }

  function characterInner(opts) {
    opts = opts || {};
    var c = byId(opts.id || (window.HP_STATE && window.HP_STATE.charId));
    var equip = opts.equip !== undefined ? opts.equip : (window.HP_STATE && window.HP_STATE.equip) || {};
    var uid = nextUid('c');
    var items = equipList(equip);
    var wearHat = items.some(function (id) { return LAYERS[id] && LAYERS[id].hat && LAYERS[id].z === 'top'; });

    var s = '';
    var i;
    // 뒤 레이어 (망토 · 깃발 · 패왕색 오라)
    for (i = 0; i < items.length; i++) s += drawLayer(items[i], uid, 'back');
    // 뒤 머리카락
    s += hairBack(c, uid);
    // 몸 · 머리
    s += bodySVG(c);
    s += headSVG(c);
    s += hairFront(c);
    s += extraSVG(c);
    s += hatSVG(c, { skipHat: wearHat });
    // 동료 — 발치에 (여러 마리면 나란히)
    if (!opts.noPets) s += petRowInner(equip);
    // 무기 · 의상 앞면
    for (i = 0; i < items.length; i++) {
      var L = LAYERS[items[i]];
      if (L && L.z === 'front' && L.cat !== 'haki') s += drawLayer(items[i], uid, 'front');
    }
    // 패기는 무기 위에
    for (i = 0; i < items.length; i++) {
      var L2 = LAYERS[items[i]];
      if (L2 && L2.cat === 'haki' && L2.z === 'front') s += drawLayer(items[i], uid, 'front');
    }
    // 맨 위 레이어 (모자 · 왕관)
    for (i = 0; i < items.length; i++) s += drawLayer(items[i], uid, 'top');
    return s;
  }

  function characterSVG(opts) {
    opts = opts || {};
    var w = opts.size ? Math.round(opts.size * 2 / 3) : 160;
    var hh = opts.size ? Math.round(opts.size) : 240;
    var size = opts.size ? ' width="' + w + '" height="' + hh + '"' : '';
    return '<svg viewBox="0 0 160 240"' + size + ' preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
      byId(opts.id).name + ' 해적 캐릭터" class="char-svg' + (opts.cls ? ' ' + opts.cls : '') + '">' +
      characterInner(opts) + '</svg>';
  }

  /* ---------------- 해적선 (업그레이드) ---------------- */
  var SHIP_STYLES = {
    base: { hull: '#8a5a2f', stripe: '#a9743f', lower: '#6f4524', trim: '#c9a24f', sail: '#f4ecd8', shade: '#e3d8c0', flag: '#141821', emblem: '#1b2230', wake: '#123a5a' },
    ship_brig: { hull: '#8a5a2f', stripe: '#b07c46', lower: '#6f4524', trim: '#d9b45a', sail: '#f8f1de', shade: '#e6dac2', flag: '#141821', emblem: '#1b2230', wake: '#123a5a' },
    ship_lion: { hull: '#7d4a2a', stripe: '#c08a4a', lower: '#5c341c', trim: '#f2c14e', sail: '#f4ecd8', shade: '#e3d8c0', flag: '#141821', emblem: '#1b2230', wake: '#1d4a6b' },
    ship_dragon: { hull: '#5b1f22', stripe: '#7c2c30', lower: '#3d1418', trim: '#e0b45a', sail: '#8f2f33', shade: '#742328', flag: '#2a0d10', emblem: '#2a0d10', wake: '#3d1418' },
    ship_blackpearl: { hull: '#1b2230', stripe: '#2c3648', lower: '#10151f', trim: '#c0c8d4', sail: '#2a3140', shade: '#202634', flag: '#0c1018', emblem: '#0c1018', wake: '#0c1018' },
    ship_golden: { hull: '#c99a2e', stripe: '#e8c25a', lower: '#9a7420', trim: '#fff0b8', sail: '#ffe9a8', shade: '#f0cd72', flag: '#8a5a12', emblem: '#8a5a12', wake: '#f0cd72' }
  };

  function shipEmblem(style, uid) {
    if (style === 'ship_golden') {
      return '<g transform="translate(180,68)"><path d="M-13,6 L-10,-10 L-4,-2 L0,-13 L4,-2 L10,-10 L13,6 Z" fill="#8a5a12"/>' +
        '<rect x="-14" y="6" width="28" height="5" rx="2" fill="#8a5a12"/><circle cx="0" cy="-13" r="2.4" fill="#c99a2e"/></g>';
    }
    if (style === 'ship_dragon') {
      return '<g transform="translate(180,68)"><path d="M-12,10 C-4,-2 4,-2 12,10 C4,6 -4,6 -12,10 Z" fill="#e0b45a"/>' +
        '<path d="M0,-12 L4,0 L-4,0 Z" fill="#e0b45a"/><circle cx="0" cy="4" r="3" fill="#7c2c30"/></g>';
    }
    return '<g transform="translate(178,70) scale(0.8)">' +
      '<circle cx="0" cy="0" r="14" fill="' + (style === 'ship_blackpearl' ? '#c0c8d4' : '#1b2230') + '"/>' +
      '<circle cx="-5" cy="-2" r="4" fill="#f4ecd8"/><circle cx="5" cy="-2" r="4" fill="#f4ecd8"/>' +
      '<path d="M-6,8 L-6,14 M0,9 L0,15 M6,8 L6,14" stroke="#f4ecd8" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M-12,18 L12,18" stroke="#f4ecd8" stroke-width="3"/></g>';
  }

  function shipUpgrade(up, uid, phase) {
    if (!up) return '';
    var s = '';
    if (up === 'ship_brig' && phase === 'back') {
      // 삼단 돛대 — 앞뒤에 돛대 두 개를 더 세웁니다
      s += '<rect x="102" y="58" width="6" height="94" rx="3" fill="#7a5230"/>';
      s += '<path d="M108,64 C136,72 146,102 138,126 L111,120 Z" fill="#f8f1de" stroke="#ddd0b4" stroke-width="2"/>';
      s += '<path d="M108,64 C136,72 146,102 138,126" fill="none" stroke="#efe6d0" stroke-width="2" opacity="0.9"/>';
      s += '<rect x="246" y="76" width="5" height="76" rx="2.5" fill="#7a5230"/>';
      s += '<path d="M249,82 C274,88 282,112 274,132 L251,126 Z" fill="#f8f1de" stroke="#ddd0b4" stroke-width="2"/>';
      s += '<path d="M102,58 L122,52 L102,46 Z" fill="#c0392b"/>';
      s += '<path d="M246,76 L264,70 L246,64 Z" fill="#c0392b"/>';
    }
    if (up === 'ship_brig' && phase === 'front') {
      s += '<path d="M56,146 C40,142 26,132 18,120" stroke="#c9a24f" stroke-width="4" fill="none"/>';
    }
    if (up === 'ship_lion' && phase === 'front') {
      // 황금 사자 뱃머리
      s += '<g transform="translate(306,140)">' +
        '<path d="M-6,8 C-26,-4 -22,-24 -2,-22 C14,-20 20,-6 14,6 Z" fill="#e8b23c"/>' +
        '<path d="M-18,-14 L-26,-22 L-14,-22 Z" fill="#f2c14e"/><path d="M-4,-24 L-2,-34 L8,-24 Z" fill="#f2c14e"/>' +
        '<path d="M14,-16 L24,-22 L18,-8 Z" fill="#f2c14e"/>' +
        '<circle cx="0" cy="-8" r="11" fill="#ffe9a8" stroke="#b8892f" stroke-width="2"/>' +
        '<circle cx="-4" cy="-11" r="2" fill="#5a3a10"/><circle cx="5" cy="-11" r="2" fill="#5a3a10"/>' +
        '<path d="M-6,2 Q0,6 6,2" stroke="#5a3a10" stroke-width="2" fill="none"/>' +
        '<path d="M-10,0 L-18,4 M10,0 L18,4" stroke="#b8892f" stroke-width="1.6"/>' +
        '<path d="M-6,8 L0,20 L6,8 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.4"/>' +
        '</g>';
      s += '<path d="M62,140 L296,140" stroke="#f2c14e" stroke-width="2.4" opacity="0.85"/>';
      s += '<circle cx="74" cy="140" r="3" fill="#ffe9a8"/><circle cx="288" cy="140" r="3" fill="#ffe9a8"/>';
    }
    if (up === 'ship_dragon' && phase === 'front') {
      // 용머리 뱃머리 + 비늘
      s += '<g transform="translate(304,138)">' +
        '<path d="M-14,10 C-16,-6 -4,-18 10,-16 C22,-14 26,-2 20,8 C14,16 0,16 -6,14 Z" fill="#2f6b3a"/>' +
        '<path d="M-6,-16 L-12,-30 L0,-24 Z" fill="#1f4a2a"/><path d="M12,-16 L18,-30 L22,-18 Z" fill="#1f4a2a"/>' +
        '<circle cx="6" cy="-6" r="3.2" fill="#e0b45a"/><circle cx="6" cy="-6" r="1.2" fill="#2a0d10"/>' +
        '<path d="M-8,4 Q6,10 20,4" stroke="#e0b45a" stroke-width="2.2" fill="none"/>' +
        '<path d="M-16,12 C-26,16 -32,10 -34,2" stroke="#2f6b3a" stroke-width="5" fill="none"/>' +
        '</g>';
      s += '<path d="M70,166 l8,-6 8,6 -8,6 Z M94,166 l8,-6 8,6 -8,6 Z M118,166 l8,-6 8,6 -8,6 Z M142,166 l8,-6 8,6 -8,6 Z" fill="#e0b45a" opacity="0.5"/>';
    }
    if (up === 'ship_blackpearl' && phase === 'front') {
      // 흑진주 — 은빛 테두리와 진주
      s += '<path d="M62,142 L294,142" stroke="#c0c8d4" stroke-width="2" opacity="0.9"/>';
      s += '<circle cx="272" cy="136" r="7" fill="#e8eef6" stroke="#8b97a3" stroke-width="2"/>';
      s += '<circle cx="270" cy="134" r="2.4" fill="#ffffff"/>';
      s += '<path d="M74,158 L96,158 L92,170 L78,170 Z" fill="#2c3648"/>';
      s += '<circle cx="85" cy="164" r="2.4" fill="#c0392b"/>';
    }
    if (up === 'ship_golden' && phase === 'front') {
      // 패왕의 황금 기함 — 왕관 뱃머리와 황금 물결
      s += '<g transform="translate(306,134)">' +
        '<path d="M-12,10 L-9,-10 L-3,-2 L0,-14 L3,-2 L9,-10 L12,10 Z" fill="#fff0b8" stroke="#b8892f" stroke-width="1.6"/>' +
        '<rect x="-13" y="10" width="26" height="6" rx="3" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
        '<circle cx="0" cy="-14" r="2.6" fill="#c0392b"/>' +
        '</g>';
      s += '<path d="M0,200 Q28,188 56,198 T112,198 T168,198 T224,198 T280,198 T336,198" fill="none" stroke="#ffe9a8" stroke-width="4" opacity="0.75"/>';
      s += '<path d="M0,206 Q28,196 56,204 T112,204 T168,204 T224,204 T280,204 T336,204" fill="none" stroke="#f2c14e" stroke-width="3" opacity="0.55"/>';
    }
    return s ? '<g data-ship="' + up + '">' + s + '</g>' : '';
  }

  /* 갑판 위 동료 자리 — 2마리부터는 난간을 따라 고르게 폭을 나눠 섭니다.
     마릿수가 늘면 조금씩 작아져 340x210 그림 밖으로 나가지 않습니다. */
  function petDeckPlan(n) {
    var plan = [];
    if (n <= 0) return plan;
    var DECK_Y = 155;
    if (n === 1) return [{ x: 214, y: DECK_Y, s: 0.62 }];
    var s = Math.min(0.62, 222 / (n * 70));
    var gap = 66 * s * 1.06;
    var mid = 176;
    for (var i = 0; i < n; i++) {
      // 짝수 번째는 살짝 뒤(위)로 — 한 줄로 붙어 서도 답답하지 않게
      plan.push({ x: mid + (i - (n - 1) / 2) * gap, y: DECK_Y - (i % 2 ? 3 : 0), s: s });
    }
    return plan;
  }

  function shipInner(opts) {
    opts = opts || {};
    var equip = opts.equip || (window.HP_STATE && window.HP_STATE.equip) || {};
    var up = equip.ship || null;
    var st = SHIP_STYLES[up] || SHIP_STYLES.base;
    var uid = nextUid('ship');
    var s = '';

    s += shipUpgrade(up, uid, 'back');

    // 돛대
    s += '<rect x="150" y="26" width="7" height="126" rx="3" fill="#7a5230"/>';
    s += '<rect x="150" y="26" width="3" height="126" fill="#96683c"/>';
    // 큰 돛
    s += '<path d="M154,34 C210,44 224,96 210,124 L158,118 Z" fill="' + st.sail + '"/>';
    s += '<path d="M154,34 C210,44 224,96 210,124 L158,118 Z" fill="none" stroke="' + sh(st.sail, -0.22) + '" stroke-width="2"/>';
    s += '<path d="M160,40 C196,50 208,90 200,112" stroke="' + st.shade + '" stroke-width="2" fill="none"/>';
    s += '<path d="M154,86 L216,94" stroke="' + sh(st.sail, -0.14) + '" stroke-width="1.6" opacity="0.7"/>';
    // 해골 표식
    s += shipEmblem(up, uid);
    // 깃발
    s += '<path d="M153,26 L196,32 L153,44 Z" fill="' + st.flag + '"/>';
    s += '<circle cx="163" cy="33" r="3" fill="#f4ecd8"/>';

    // 캐릭터 (갑판 위) — 발끝(y=232)이 갑판(y=150)에 닿도록
    // 0.62배: 배 위에서도 무기·펫·모자·패기가 한눈에 보이는 크기 (정수리 y≈8 → viewBox 안)
    var crewXf = '';
    var deckPets = opts.noCrew ? [] : petIds(equip);
    if (!opts.noCrew) {
      var scale = 0.62;
      var tx = 245 - 80 * scale;
      var ty = 152 - 232 * scale;
      crewXf = 'translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + scale + ')';
      // 펫은 발밑(캐릭터 좌표 y≈195~240)에 그려져 선체에 가려집니다.
      // 배 위에서는 펫만 따로 떼어 선체 난간 앞에 그려 갑판 위 모습이 보이게 합니다.
      s += '<g class="ship-crew" data-crew="' + scale + '" transform="' + crewXf + '">' +
        characterInner({ id: opts.id, equip: { pets: [], pet: null, weapon: equip.weapon || null, haki: equip.haki || null, outfit: equip.outfit || null }, noPets: true }) +
        '</g>';
    }

    // 선체
    s += '<path d="M56,146 L300,146 L276,190 Q180,206 80,190 Z" fill="' + st.hull + '"/>';
    s += '<path d="M56,146 L300,146 L296,158 L60,158 Z" fill="' + st.stripe + '"/>';
    s += '<path d="M70,160 L286,160 L272,184 Q180,196 84,184 Z" fill="' + st.lower + '"/>';
    s += '<path d="M84,168 L272,168" stroke="' + st.trim + '" stroke-width="1.8" opacity="0.55"/>';
    s += '<circle cx="140" cy="172" r="7" fill="' + st.trim + '" stroke="' + sh(st.trim, -0.35) + '" stroke-width="2"/>';
    s += '<circle cx="200" cy="172" r="7" fill="' + st.trim + '" stroke="' + sh(st.trim, -0.35) + '" stroke-width="2"/>';
    s += '<path d="M296,146 Q320,150 318,138 Q306,142 296,138 Z" fill="' + st.hull + '"/>';
    s += '<path d="M56,146 Q32,150 34,138 Q46,142 56,138 Z" fill="' + st.hull + '"/>';
    // 난간
    s += '<rect x="62" y="140" width="232" height="6" rx="3" fill="' + st.trim + '"/>';

    // 갑판 위 동료 — 난간 앞에 선체를 가리며 서서 같이 항해합니다 (발끝을 갑판 선 아래로)
    if (deckPets.length) {
      var plan = petDeckPlan(deckPets.length);
      for (var dp = 0; dp < deckPets.length; dp++) {
        s += petAt(deckPets[dp], plan[dp].x, plan[dp].y, plan[dp].s);
      }
    }

    s += shipUpgrade(up, uid, 'front');

    // 파도
    s += '<path d="M0,190 Q28,178 56,190 T112,190 T168,190 T224,190 T280,190 T336,190 L336,210 L0,210 Z" fill="' + st.wake + '" opacity="0.35"/>';
    s += '<path d="M0,196 Q28,186 56,196 T112,196 T168,196 T224,196 T280,196 T336,196 L336,210 L0,210 Z" fill="#0d2c46" opacity="0.35"/>';
    return s;
  }

  function shipSVG(opts) {
    return '<svg viewBox="0 0 340 210" xmlns="http://www.w3.org/2000/svg" class="ship-svg" aria-label="해적선">' +
      shipInner(opts) + '</svg>';
  }

  function shipOnlySVG(id) {
    return '<svg viewBox="0 0 340 210" xmlns="http://www.w3.org/2000/svg" class="char-svg" aria-label="해적선 업그레이드">' +
      shipInner({ equip: { ship: id }, noCrew: true }) + '</svg>';
  }

  /* ---------------- 상점 썸네일 ---------------- */
  function petOnlySVG(id) {
    var L = LAYERS[id];
    if (!L) return '';
    var body = L.back ? L.back('p') : L.draw('p');
    return '<svg viewBox="0 192 70 46" xmlns="http://www.w3.org/2000/svg" class="char-svg" aria-label="동물 동료">' +
      '<g>' + body + '</g></svg>';
  }

  window.CHARACTERS = CHARACTERS;
  window.characterById = byId;
  window.CHAR_LAYERS = LAYERS;
  window.characterInner = characterInner;
  window.characterSVG = characterSVG;
  window.petOnlySVG = petOnlySVG;
  window.shipSVG = shipSVG;
  window.shipOnlySVG = shipOnlySVG;
  window.SHIP_STYLES = SHIP_STYLES;
})();
