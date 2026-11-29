/* characters.js — 13명의 만화풍 해적 캐릭터 + 펫·무기·패기·의상·해적선 SVG 레이어
   160x160 viewBox 안에서 머리·몸통·팔·다리 좌표를 고정해 두고,
   캐릭터별 팔레트/머리/모자/표정만 바꿔 그립니다.
   상점 아이템은 같은 좌표계 위에 얹히므로 13명 모두에게 똑같이 그려집니다. */
(function () {
  'use strict';

  var UID = 0;
  var nextUid = function (p) { UID += 1; return (p || 'hp') + UID; };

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

  /* ---------------- 캐릭터 정의 ---------------- */
  var CHARACTERS = [
    {
      id: 'luffy', name: '루피', role: '밀짚 선장', tag: '고무고무 열혈 선장',
      skin: '#f8d0a8', blush: '#e8836a',
      hair: { style: 'spiky', color: '#221c1a', color2: null },
      eye: { color: '#3b2418', style: 'round' }, brow: 'cheer', jaw: 'soft',
      mouth: 'grin', body: { bulk: 1, h: 1 },
      outfit: { main: '#d8402f', sub: '#2f6ea8', trim: '#f2c14e' },
      pants: '#2f6ea8', shoe: '#6b4a2f',
      hat: 'straw', extra: '', accent: '#f2c14e'
    },
    {
      id: 'zoro', name: '조로', role: '삼도류 검사', tag: '길 잃기 대장',
      skin: '#f3c79c', blush: '#df7f63',
      hair: { style: 'short', color: '#3f7f3a', color2: '#2b5b29' },
      eye: { color: '#25401f', style: 'sharp' }, brow: 'angry', jaw: 'sharp',
      mouth: 'smirk', body: { bulk: 1.1, h: 1 },
      outfit: { main: '#2f5d43', sub: '#1d3527', trim: '#d9c27a' },
      pants: '#22352a', shoe: '#2a2a2a',
      hat: 'none', extra: 'trisword', accent: '#9fd18a'
    },
    {
      id: 'sanji', name: '상디', role: '요리사', tag: '발차기 셰프',
      skin: '#f8d5b0', blush: '#e08a72',
      hair: { style: 'swept', color: '#e9c46a', color2: '#c9a03e' },
      eye: { color: '#3b4f7a', style: 'sharp' }, brow: 'calm', jaw: 'sharp',
      mouth: 'smile', body: { bulk: 0.97, h: 1.03 },
      outfit: { main: '#232733', sub: '#f4f1e6', trim: '#b9c2d0' },
      pants: '#232733', shoe: '#1a1a1a',
      hat: 'none', extra: 'curlBrow', accent: '#e9c46a'
    },
    {
      id: 'nami', name: '나미', role: '항해사', tag: '바다를 읽는 항해사',
      skin: '#fbd9b8', blush: '#e88a7f',
      hair: { style: 'long', color: '#e8813c', color2: '#c4652a' },
      eye: { color: '#a3562b', style: 'round' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.9, h: 1 },
      outfit: { main: '#f2f6fa', sub: '#2f7fbf', trim: '#f2c14e' },
      pants: '#2f7fbf', shoe: '#e8e8e8',
      hat: 'none', extra: 'compassPin', accent: '#2f7fbf'
    },
    {
      id: 'usopp', name: '우솝', role: '저격수', tag: '용감한 거짓말쟁이',
      skin: '#e8b483', blush: '#d97e60',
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
      mouth: 'open', body: { bulk: 0.86, h: 0.9 },
      outfit: { main: '#c0483f', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#3a5f8a', shoe: '#3a5f8a',
      hat: 'pinkhat', extra: 'antler+bluenose', accent: '#f28bb3'
    },
    {
      id: 'jinbe', name: '징베', role: '키잡이', tag: '바다를 아는 어인',
      skin: '#6fa8c8', blush: '#3f7396',
      hair: { style: 'topknot', color: '#1f3346', color2: '#152330' },
      eye: { color: '#12222e', style: 'sharp' }, brow: 'angry', jaw: 'sharp',
      mouth: 'smile', body: { bulk: 1.24, h: 1.04 },
      outfit: { main: '#2b3d55', sub: '#d98b3a', trim: '#e8c66a' },
      pants: '#1f2c3d', shoe: '#1a1a1a',
      hat: 'none', extra: 'gill', accent: '#d98b3a'
    },
    {
      id: 'robin', name: '니코 로빈', role: '고고학자', tag: '고요한 지성',
      skin: '#f0c9a6', blush: '#d98a83',
      hair: { style: 'long', color: '#241f26', color2: '#15111a' },
      eye: { color: '#4b3a5a', style: 'sharp' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.92, h: 1.01 },
      outfit: { main: '#6b4a8f', sub: '#2a2130', trim: '#c9a24f' },
      pants: '#2a2130', shoe: '#3a2b45',
      hat: 'none', extra: 'cowlick', accent: '#c9a24f'
    },
    {
      id: 'uta', name: '우타', role: '가수', tag: '노래하는 아이돌',
      skin: '#f8d3b3', blush: '#e8859a',
      hair: { style: 'half', color: '#e8415f', color2: '#f4f1e6' },
      eye: { color: '#c0304b', style: 'star' }, brow: 'cheer', jaw: 'soft',
      mouth: 'open', body: { bulk: 0.9, h: 1 },
      outfit: { main: '#e8415f', sub: '#f4f1e6', trim: '#2b2b3a' },
      pants: '#2b2b3a', shoe: '#2b2b3a',
      hat: 'headphone', extra: 'starPin', accent: '#e8415f'
    },
    {
      id: 'vivi', name: '비비', role: '왕녀', tag: '사막의 왕녀',
      skin: '#f7d2ac', blush: '#e08a72',
      hair: { style: 'long', color: '#7cc6e8', color2: '#5a9cc4' },
      eye: { color: '#2f6fa8', style: 'round' }, brow: 'calm', jaw: 'soft',
      mouth: 'smile', body: { bulk: 0.9, h: 1 },
      outfit: { main: '#f6f1e2', sub: '#5fa8d3', trim: '#f2c14e' },
      pants: '#5fa8d3', shoe: '#f2f6fa',
      hat: 'none', extra: 'ribbon', accent: '#5fa8d3'
    },
    {
      id: 'bonney', name: '보니', role: '대식가', tag: '무한 리필 대식가',
      skin: '#fbd5b4', blush: '#e8867f',
      hair: { style: 'bob', color: '#f08bb0', color2: '#cf6d92' },
      eye: { color: '#7a3b6a', style: 'round' }, brow: 'cheer', jaw: 'soft',
      mouth: 'grin', body: { bulk: 0.88, h: 0.96 },
      outfit: { main: '#7cc47f', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#4a8a52', shoe: '#4a8a52',
      hat: 'greenhat', extra: 'frekle', accent: '#7cc47f'
    },
    {
      id: 'kaido', name: '카이도', role: '백수 해적', tag: '하늘을 나는 사황',
      skin: '#d7a882', blush: '#a86a52',
      hair: { style: 'mane', color: '#1b1a22', color2: '#2c2b3a' },
      eye: { color: '#d9b44a', style: 'fierce' }, brow: 'angry', jaw: 'sharp',
      mouth: 'rage', body: { bulk: 1.3, h: 1.1 },
      outfit: { main: '#3a2a2f', sub: '#7a1f28', trim: '#c9a24f' },
      pants: '#241a1e', shoe: '#1a1416',
      hat: 'none', extra: 'horns+mustache+scales', accent: '#c9a24f',
      horns: '#e8dcc0', cloak: '#2a2028', cloakFur: '#4a3a44', beard: '#1b1a22'
    },
    {
      id: 'bigmom', name: '빅맘', role: '샬롯 가문', tag: '혼혼 열매의 여왕',
      skin: '#f2cdb0', blush: '#d9748f',
      hair: { style: 'bigwave', color: '#f0679a', color2: '#c94a7a' },
      eye: { color: '#8a2f5a', style: 'fierce' }, brow: 'angry', jaw: 'soft',
      mouth: 'rage', body: { bulk: 1.28, h: 1.12 },
      outfit: { main: '#8f1f3a', sub: '#f4d6a8', trim: '#f2c14e' },
      pants: '#5a1226', shoe: '#3a0d1a',
      hat: 'bigmom', extra: 'jewel', accent: '#f2c14e'
    }
  ];

  function byId(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  /* ---------------- 몸 그리기 (만화풍) ---------------- */
  function bodySVG(c) {
    var b = c.body || { bulk: 1, h: 1 };
    var bulk = b.bulk || 1;
    var hh = b.h || 1;
    var w = 46 * bulk;
    var x = 80 - w / 2;
    var top = 88;
    var waist = 118;
    var main = c.outfit.main, sub = c.outfit.sub, trim = c.outfit.trim;
    var s = '';

    // 바닥 그림자
    s += '<ellipse cx="80" cy="150" rx="' + (33 * bulk).toFixed(1) + '" ry="5.5" fill="#03121f" opacity="0.34"/>';

    // 망토/털 (카이도·빅맘)
    if (c.cloak) {
      s += '<path d="M' + (x - 14).toFixed(1) + ',92 C' + (x - 24).toFixed(1) + ',118 ' + (x - 20).toFixed(1) + ',142 ' + (x - 2).toFixed(1) + ',150 L' +
        (x + w + 2).toFixed(1) + ',150 C' + (x + w + 20).toFixed(1) + ',142 ' + (x + w + 24).toFixed(1) + ',118 ' + (x + w + 14).toFixed(1) + ',92 Z" fill="' + c.cloak + '"/>';
      if (c.cloakFur) {
        s += '<path d="M' + (x - 12).toFixed(1) + ',92 C' + (x - 6).toFixed(1) + ',86 ' + (x + w + 6).toFixed(1) + ',86 ' + (x + w + 12).toFixed(1) + ',92 C' +
          (x + w + 2).toFixed(1) + ',100 ' + (x - 2).toFixed(1) + ',100 ' + (x - 12).toFixed(1) + ',92 Z" fill="' + c.cloakFur + '"/>';
      }
    }

    // 다리
    var legW = 12.5 * bulk, gap = 5;
    var legTop = waist - 3, legBottom = legTop + 30 * hh;
    s += '<path d="M' + (80 - gap / 2 - legW).toFixed(1) + ',' + legTop + ' L' + (80 - gap / 2).toFixed(1) + ',' + legTop +
      ' L' + (80 - gap / 2 - 0.5).toFixed(1) + ',' + legBottom.toFixed(1) + ' L' + (80 - gap / 2 - legW + 2).toFixed(1) + ',' + legBottom.toFixed(1) + ' Z" fill="' + c.pants + '"/>';
    s += '<path d="M' + (80 + gap / 2).toFixed(1) + ',' + legTop + ' L' + (80 + gap / 2 + legW).toFixed(1) + ',' + legTop +
      ' L' + (80 + gap / 2 + legW - 2).toFixed(1) + ',' + legBottom.toFixed(1) + ' L' + (80 + gap / 2 + 0.5).toFixed(1) + ',' + legBottom.toFixed(1) + ' Z" fill="' + c.pants + '"/>';
    // 다리 음영
    s += '<path d="M' + (80 - gap / 2 - legW + 3).toFixed(1) + ',' + (legTop + 3) + ' L' + (80 - gap / 2 - legW + 6).toFixed(1) + ',' + (legTop + 3) +
      ' L' + (80 - gap / 2 - legW + 5).toFixed(1) + ',' + (legBottom - 2) + ' L' + (80 - gap / 2 - legW + 2.5).toFixed(1) + ',' + (legBottom - 2) + ' Z" fill="' + sh(c.pants, -0.3) + '" opacity="0.55"/>';
    // 신발
    s += '<path d="M' + (80 - gap / 2 - legW - 3).toFixed(1) + ',' + (legBottom - 3).toFixed(1) + ' L' + (80 - gap / 2 + 1).toFixed(1) + ',' + (legBottom - 3).toFixed(1) +
      ' L' + (80 - gap / 2 + 2).toFixed(1) + ',' + (legBottom + 4).toFixed(1) + ' L' + (80 - gap / 2 - legW - 4).toFixed(1) + ',' + (legBottom + 4).toFixed(1) + ' Z" fill="' + c.shoe + '"/>';
    s += '<path d="M' + (80 + gap / 2 - 1).toFixed(1) + ',' + (legBottom - 3).toFixed(1) + ' L' + (80 + gap / 2 + legW + 3).toFixed(1) + ',' + (legBottom - 3).toFixed(1) +
      ' L' + (80 + gap / 2 + legW + 4).toFixed(1) + ',' + (legBottom + 4).toFixed(1) + ' L' + (80 + gap / 2 - 2).toFixed(1) + ',' + (legBottom + 4).toFixed(1) + ' Z" fill="' + c.shoe + '"/>';

    // 몸통 (어깨에서 허리로 좁아지는 만화풍 실루엣)
    s += '<path d="M' + (x + 2).toFixed(1) + ',' + top + ' C' + (x - 3).toFixed(1) + ',' + (top + 9) + ' ' + (x - 1).toFixed(1) + ',' + (waist - 9) + ' ' + (x + 3).toFixed(1) + ',' + waist +
      ' L' + (x + w - 3).toFixed(1) + ',' + waist + ' C' + (x + w + 1).toFixed(1) + ',' + (waist - 9) + ' ' + (x + w + 3).toFixed(1) + ',' + (top + 9) + ' ' + (x + w - 2).toFixed(1) + ',' + top + ' Z" fill="' + main + '"/>';
    // 가슴·옆구리 명암
    s += '<path d="M' + (x + w - 12).toFixed(1) + ',' + (top + 2) + ' C' + (x + w - 4).toFixed(1) + ',' + (top + 10) + ' ' + (x + w - 4).toFixed(1) + ',' + (waist - 12) + ' ' + (x + w - 8).toFixed(1) + ',' + waist +
      ' L' + (x + w - 3).toFixed(1) + ',' + waist + ' C' + (x + w + 1).toFixed(1) + ',' + (waist - 9) + ' ' + (x + w + 3).toFixed(1) + ',' + (top + 9) + ' ' + (x + w - 2).toFixed(1) + ',' + top + ' Z" fill="' + sh(main, -0.32) + '" opacity="0.5"/>';
    // 어깨 하이라이트
    s += '<path d="M' + (x + 4).toFixed(1) + ',' + (top + 1) + ' C' + (x + 10).toFixed(1) + ',' + (top - 2) + ' ' + (x + 20).toFixed(1) + ',' + (top - 2) + ' ' + (x + 24).toFixed(1) + ',' + (top + 2) + '" stroke="' + sh(main, 0.35) + '" stroke-width="2.4" fill="none" opacity="0.55"/>';

    // 깃 · 라펠
    s += '<path d="M' + (80 - 10 * bulk).toFixed(1) + ',90 L80,107 L' + (80 + 10 * bulk).toFixed(1) + ',90 L' + (80 + 14 * bulk).toFixed(1) + ',95 L80,118 L' + (80 - 14 * bulk).toFixed(1) + ',95 Z" fill="' + sub + '"/>';
    s += '<path d="M' + (80 - 10 * bulk).toFixed(1) + ',90 L80,107 L' + (80 - 3).toFixed(1) + ',98 L' + (80 - 6).toFixed(1) + ',92 Z" fill="' + sh(sub, -0.3) + '" opacity="0.7"/>';
    // 목 그림자
    s += '<path d="M' + (80 - 8).toFixed(1) + ',88 L80,97 L' + (80 + 8).toFixed(1) + ',88 Z" fill="#000000" opacity="0.18"/>';
    // 주름
    s += '<path d="M' + (x + 8).toFixed(1) + ',' + (waist - 16) + ' Q' + (x + 14).toFixed(1) + ',' + (waist - 12) + ' ' + (x + 9).toFixed(1) + ',' + (waist - 6) + '" stroke="' + sh(main, -0.35) + '" stroke-width="1.4" fill="none" opacity="0.5"/>';
    s += '<path d="M' + (x + w - 7).toFixed(1) + ',' + (waist - 18) + ' Q' + (x + w - 13).toFixed(1) + ',' + (waist - 12) + ' ' + (x + w - 8).toFixed(1) + ',' + (waist - 5) + '" stroke="' + sh(main, -0.35) + '" stroke-width="1.4" fill="none" opacity="0.5"/>';
    // 허리띠
    s += '<path d="M' + (x + 3).toFixed(1) + ',' + (waist - 9) + ' L' + (x + w - 3).toFixed(1) + ',' + (waist - 9) + ' L' + (x + w - 3).toFixed(1) + ',' + (waist - 2) + ' L' + (x + 3).toFixed(1) + ',' + (waist - 2) + ' Z" fill="' + trim + '"/>';
    s += '<rect x="' + (80 - 5).toFixed(1) + '" y="' + (waist - 9) + '" width="10" height="7" rx="2" fill="' + sh(trim, -0.2) + '"/>';

    // 팔
    var armW = 13 * bulk;
    var lx = x - armW + 1;
    var rx = x + w - 1;
    var armTop = top + 3;
    s += '<path d="M' + lx.toFixed(1) + ',' + armTop + ' L' + (lx + armW).toFixed(1) + ',' + (armTop + 2) + ' L' + (lx + armW - 1).toFixed(1) + ',' + (armTop + 15) + ' L' + (lx + 1).toFixed(1) + ',' + (armTop + 14) + ' Z" fill="' + main + '"/>';
    s += '<path d="M' + rx.toFixed(1) + ',' + (armTop + 2) + ' L' + (rx + armW).toFixed(1) + ',' + armTop + ' L' + (rx + armW - 1).toFixed(1) + ',' + (armTop + 14) + ' L' + (rx + 1).toFixed(1) + ',' + (armTop + 15) + ' Z" fill="' + main + '"/>';
    // 소매 끝 그림자
    s += '<path d="M' + lx.toFixed(1) + ',' + (armTop + 12) + ' L' + (lx + armW - 1).toFixed(1) + ',' + (armTop + 13) + ' L' + (lx + armW - 1).toFixed(1) + ',' + (armTop + 16) + ' L' + (lx + 1).toFixed(1) + ',' + (armTop + 15) + ' Z" fill="' + sh(main, -0.35) + '"/>';
    s += '<path d="M' + rx.toFixed(1) + ',' + (armTop + 13) + ' L' + (rx + armW - 1).toFixed(1) + ',' + (armTop + 12) + ' L' + (rx + armW - 1).toFixed(1) + ',' + (armTop + 15) + ' L' + (rx + 1).toFixed(1) + ',' + (armTop + 16) + ' Z" fill="' + sh(main, -0.35) + '"/>';
    // 팔뚝
    s += '<path d="M' + (lx + 1).toFixed(1) + ',' + (armTop + 15) + ' L' + (lx + armW - 1).toFixed(1) + ',' + (armTop + 16) + ' L' + (lx + armW - 2).toFixed(1) + ',' + (armTop + 28) + ' L' + (lx + 3).toFixed(1) + ',' + (armTop + 27) + ' Z" fill="' + c.skin + '"/>';
    s += '<path d="M' + rx.toFixed(1) + ',' + (armTop + 16) + ' L' + (rx + armW - 1).toFixed(1) + ',' + (armTop + 15) + ' L' + (rx + armW - 2).toFixed(1) + ',' + (armTop + 27) + ' L' + (rx + 3).toFixed(1) + ',' + (armTop + 28) + ' Z" fill="' + c.skin + '"/>';
    // 팔 근육선
    s += '<path d="M' + (lx + armW - 4).toFixed(1) + ',' + (armTop + 19) + ' Q' + (lx + armW - 6).toFixed(1) + ',' + (armTop + 23) + ' ' + (lx + armW - 4).toFixed(1) + ',' + (armTop + 26) + '" stroke="' + sh(c.skin, -0.22) + '" stroke-width="1.3" fill="none"/>';
    s += '<path d="M' + (rx + 4).toFixed(1) + ',' + (armTop + 19) + ' Q' + (rx + 6).toFixed(1) + ',' + (armTop + 23) + ' ' + (rx + 4).toFixed(1) + ',' + (armTop + 26) + '" stroke="' + sh(c.skin, -0.22) + '" stroke-width="1.3" fill="none"/>';
    // 손
    s += '<circle cx="' + (lx + armW / 2).toFixed(1) + '" cy="' + (armTop + 31) + '" r="7.2" fill="' + c.skin + '"/>';
    s += '<circle cx="' + (rx + armW / 2).toFixed(1) + '" cy="' + (armTop + 31) + '" r="7.2" fill="' + c.skin + '"/>';
    s += '<path d="M' + (lx + armW / 2 - 4).toFixed(1) + ',' + (armTop + 34) + ' L' + (lx + armW / 2 + 4).toFixed(1) + ',' + (armTop + 34) + '" stroke="' + sh(c.skin, -0.28) + '" stroke-width="1.2" opacity="0.7"/>';
    s += '<path d="M' + (rx + armW / 2 - 4).toFixed(1) + ',' + (armTop + 34) + ' L' + (rx + armW / 2 + 4).toFixed(1) + ',' + (armTop + 34) + '" stroke="' + sh(c.skin, -0.28) + '" stroke-width="1.2" opacity="0.7"/>';
    return s;
  }

  function hairBack(c, uid) {
    var h = c.hair;
    var s = '';
    if (h.style === 'long' || h.style === 'wavy' || h.style === 'half' || h.style === 'bigwave' || h.style === 'mane') {
      s += '<path d="M42,58 C42,24 58,12 80,12 C102,12 118,24 118,58 L118,106 C118,116 110,118 106,110 L104,70 L56,70 L54,110 C50,118 42,116 42,106 Z" fill="' + h.color + '"/>';
      if (h.style === 'bigwave' || h.style === 'wavy') {
        s += '<path d="M46,92 Q34,102 44,112 Q54,122 44,130" stroke="' + h.color + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
        s += '<path d="M114,92 Q126,102 116,112 Q106,122 116,130" stroke="' + h.color + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
        s += '<path d="M50,96 Q40,106 48,116" stroke="' + sh(h.color, -0.28) + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>';
        s += '<path d="M110,96 Q120,106 112,116" stroke="' + sh(h.color, -0.28) + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>';
      }
      if (h.style === 'mane') {
        s += '<path d="M40,54 C34,74 40,96 34,112 M120,54 C126,74 120,96 126,112" stroke="' + h.color + '" stroke-width="9" fill="none" stroke-linecap="round"/>';
        s += '<path d="M46,84 Q40,100 46,114 M114,84 Q120,100 114,114" stroke="' + sh(h.color, -0.35) + '" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.8"/>';
      }
      if (h.color2 && h.style !== 'half') {
        s += '<path d="M42,58 C42,24 58,12 80,12 L80,120 L54,110 L56,70 L104,70 L106,110 L80,120 L80,12" fill="' + sh(h.color, -0.25) + '" opacity="0.35"/>';
      }
      if (h.style === 'half') {
        var cid = uid + 'half';
        s = '<defs><clipPath id="' + cid + '"><rect x="80" y="0" width="80" height="160"/></clipPath></defs>' + s +
          '<g clip-path="url(#' + cid + ')"><path d="M42,58 C42,24 58,12 80,12 C102,12 118,24 118,58 L118,106 C118,116 110,118 106,110 L104,70 L56,70 L54,110 C50,118 42,116 42,106 Z" fill="' + (h.color2 || h.color) + '"/></g>';
      }
      return s;
    }
    if (h.style === 'bob') {
      return '<path d="M42,58 C42,24 58,12 80,12 C102,12 118,24 118,58 L118,88 C118,94 110,96 108,90 L106,60 L54,60 L52,90 C50,96 42,94 42,88 Z" fill="' + h.color + '"/>' +
        '<path d="M50,30 L50,86" stroke="' + sh(h.color, -0.3) + '" stroke-width="5" opacity="0.5" stroke-linecap="round"/>';
    }
    return '<path d="M43,60 C43,24 59,12 80,12 C101,12 117,24 117,60 L117,74 C112,64 104,58 96,58 L64,58 C56,58 48,64 43,74 Z" fill="' + h.color + '"/>';
  }

  function hairFront(c) {
    var h = c.hair;
    var col = h.color;
    var dark = sh(col, -0.32);
    var lite = sh(col, 0.32);
    var st = h.style;

    if (st === 'spiky') {
      return '<path d="M40,68 C38,34 54,15 80,15 C106,15 122,34 120,68 L111,48 L103,66 L93,44 L85,64 L76,42 L68,64 L58,44 L50,66 Z" fill="' + col + '"/>' +
        '<path d="M40,68 C38,34 54,15 80,15 C106,15 122,34 120,68 L111,48 L103,66 L93,44 L85,64 L76,42 L68,64 L58,44 L50,66 Z" fill="none" stroke="' + dark + '" stroke-width="2"/>' +
        '<path d="M56,30 C62,22 72,19 82,20" stroke="' + lite + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.75"/>' +
        '<path d="M50,56 L58,44 L62,58" fill="' + dark + '" opacity="0.55"/>' +
        '<path d="M96,54 L102,42 L108,56" fill="' + dark + '" opacity="0.45"/>';
    }
    if (st === 'short') {
      return '<path d="M42,66 C42,28 58,16 80,16 C102,16 118,28 118,66 C114,48 106,38 96,38 C90,50 70,50 64,38 C54,38 46,48 42,66 Z" fill="' + col + '"/>' +
        '<path d="M42,66 C42,28 58,16 80,16 C102,16 118,28 118,66" fill="none" stroke="' + dark + '" stroke-width="2" opacity="0.8"/>' +
        '<path d="M50,44 C56,28 66,21 78,20" stroke="' + (h.color2 || lite) + '" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.6"/>' +
        '<path d="M96,38 C104,42 110,52 112,62" stroke="' + dark + '" stroke-width="4" fill="none" opacity="0.45" stroke-linecap="round"/>';
    }
    if (st === 'bob') {
      return '<path d="M42,68 C42,28 58,16 80,16 C102,16 118,28 118,68 C114,46 102,38 94,40 L94,60 C94,64 88,64 88,60 L88,42 C84,46 76,46 72,42 L72,60 C72,64 66,64 66,60 L66,40 C58,38 46,46 42,68 Z" fill="' + col + '"/>' +
        '<path d="M50,40 C56,26 66,20 76,20" stroke="' + lite + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.7"/>' +
        '<path d="M64,44 L64,60" stroke="' + dark + '" stroke-width="2" opacity="0.5"/>';
    }
    if (st === 'swept') {
      return '<path d="M42,66 C42,28 58,15 80,15 C102,15 118,28 118,66 C116,46 108,36 96,34 C86,40 74,50 62,50 C54,52 46,58 42,66 Z" fill="' + col + '"/>' +
        '<path d="M98,17 C107,24 112,35 111,50 C106,40 102,32 96,26 Z" fill="' + dark + '"/>' +
        '<path d="M60,40 C70,34 82,30 94,30" stroke="' + lite + '" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0.8"/>' +
        '<path d="M46,62 C48,48 56,40 66,38" stroke="' + dark + '" stroke-width="2.4" fill="none" opacity="0.5"/>';
    }
    if (st === 'curly') {
      return '<path d="M42,66 C38,40 48,20 68,17 C72,10 86,10 90,17 C110,20 122,40 118,66 C114,48 106,41 96,41 C90,49 70,49 64,41 C54,41 46,48 42,66 Z" fill="' + col + '"/>' +
        '<circle cx="55" cy="27" r="9" fill="' + col + '"/><circle cx="71" cy="18" r="10" fill="' + col + '"/>' +
        '<circle cx="89" cy="18" r="10" fill="' + col + '"/><circle cx="105" cy="27" r="9" fill="' + col + '"/>' +
        '<circle cx="61" cy="22" r="4" fill="' + lite + '" opacity="0.55"/><circle cx="80" cy="14" r="4.4" fill="' + lite + '" opacity="0.5"/>' +
        '<circle cx="99" cy="22" r="3.6" fill="' + lite + '" opacity="0.45"/>';
    }
    if (st === 'topknot') {
      return '<path d="M46,60 C46,28 62,18 80,18 C98,18 114,28 114,60 C110,44 100,36 92,38 C84,46 76,46 68,38 C60,36 50,44 46,60 Z" fill="' + col + '"/>' +
        '<path d="M44,58 C44,28 60,14 80,14 C100,14 116,28 116,58" fill="none" stroke="' + dark + '" stroke-width="2" opacity="0.7"/>' +
        '<circle cx="80" cy="13" r="9" fill="' + col + '"/><circle cx="77" cy="10" r="3" fill="' + lite + '" opacity="0.6"/>' +
        '<rect x="73" y="18" width="14" height="5" rx="2.5" fill="#e8c66a"/>' +
        '<path d="M52,34 C58,24 66,20 74,19" stroke="' + lite + '" stroke-width="3" fill="none" opacity="0.55" stroke-linecap="round"/>';
    }
    if (st === 'mane') {
      // 카이도 — 사자 갈기처럼 어깨까지 흘러내리는 장발
      return '<path d="M40,64 C36,30 54,12 80,12 C106,12 124,30 120,64 C116,44 108,34 98,34 C92,46 68,46 62,34 C52,34 44,44 40,64 Z" fill="' + col + '"/>' +
        '<path d="M40,64 C36,30 54,12 80,12 C106,12 124,30 120,64 L112,44 L104,62 L96,38 L88,58 L80,36 L72,58 L64,38 L56,62 L48,44 Z" fill="' + col + '"/>' +
        '<path d="M48,60 C46,80 44,96 40,104 M112,60 C114,80 116,96 120,104" stroke="' + col + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
        '<path d="M56,36 C66,24 78,20 90,22" stroke="' + lite + '" stroke-width="4" fill="none" opacity="0.5" stroke-linecap="round"/>' +
        '<path d="M66,44 L96,44" stroke="' + dark + '" stroke-width="2" opacity="0.5"/>';
    }
    if (st === 'bigwave') {
      return '<path d="M40,66 C36,28 56,14 80,14 C104,14 124,28 120,66 C116,48 108,40 98,42 C94,54 86,58 80,52 C72,60 62,56 58,44 C50,44 44,52 40,66 Z" fill="' + col + '"/>' +
        '<path d="M44,56 C48,34 62,22 82,20" stroke="' + lite + '" stroke-width="5" fill="none" stroke-linecap="round" opacity="0.7"/>' +
        '<path d="M60,46 Q70,54 80,46 Q90,38 100,46" stroke="' + dark + '" stroke-width="2.4" fill="none" opacity="0.55"/>' +
        '<path d="M46,62 C44,74 42,84 38,92 M114,62 C116,74 118,84 122,92" stroke="' + col + '" stroke-width="8" fill="none" stroke-linecap="round"/>';
    }
    // long / wavy / half
    var front = '<path d="M42,64 C42,28 58,15 80,15 C102,15 118,28 118,64 C114,44 104,36 92,38 C86,47 74,47 68,38 C58,36 48,44 42,64 Z" fill="' + col + '"/>' +
      '<path d="M42,64 C42,28 58,15 80,15 C102,15 118,28 118,64" fill="none" stroke="' + dark + '" stroke-width="1.8" opacity="0.65"/>' +
      '<path d="M52,40 C58,26 68,19 80,18" stroke="' + lite + '" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.65"/>' +
      '<path d="M64,40 C70,46 76,47 82,44" stroke="' + dark + '" stroke-width="2.2" fill="none" opacity="0.5"/>';
    if (h.style === 'half' || st === 'half') {
      front += '<path d="M80,15 C102,15 118,28 118,64 C114,44 104,36 92,38 C88,43 84,46 80,46 Z" fill="' + (h.color2 || col) + '"/>';
    }
    return front;
  }

  /* ---------------- 얼굴 (만화풍) ---------------- */
  function eyeSVG(c, x, y, side) {
    var ec = c.eye.color;
    var st = c.eye.style;
    var narrow = st === 'sharp' || st === 'fierce';
    var rx = narrow ? 5.8 : 6.3;
    var ry = narrow ? 4.8 : 5.6;
    var sd = side || 1;
    var s = '';
    // 흰자 — 위쪽이 각진 만화 눈
    s += '<path d="M' + (x - rx) + ',' + (y + 1) + ' C' + (x - rx + 0.6) + ',' + (y - ry - 0.4) + ' ' + (x + rx - 0.6) + ',' + (y - ry - 0.4) + ' ' + (x + rx) + ',' + (y + 1) +
      ' C' + (x + rx - 1.6) + ',' + (y + ry + 0.4) + ' ' + (x - rx + 1.6) + ',' + (y + ry + 0.4) + ' ' + (x - rx) + ',' + (y + 1) + ' Z" fill="#fdfbf4"/>';
    if (st === 'star') {
      s += '<path d="M' + x + ',' + (y - 4.6) + ' l1.6,3.3 3.6,0.5 -2.6,2.5 0.6,3.6 -3.2,-1.8 -3.2,1.8 0.6,-3.6 -2.6,-2.5 3.6,-0.5 Z" fill="' + ec + '"/>';
    } else {
      s += '<ellipse cx="' + x + '" cy="' + (y + 0.7) + '" rx="3.9" ry="4.8" fill="' + ec + '"/>';
      s += '<ellipse cx="' + x + '" cy="' + (y + 1.5) + '" rx="1.9" ry="3.2" fill="' + sh(ec, -0.6) + '"/>';
      s += '<circle cx="' + (x - 1.7) + '" cy="' + (y - 2.2) + '" r="1.7" fill="#ffffff"/>';
      s += '<circle cx="' + (x + 1.9) + '" cy="' + (y + 2.9) + '" r="0.8" fill="#ffffff" opacity="0.75"/>';
      s += '<path d="M' + (x - rx + 0.8) + ',' + (y + 2.4) + ' C' + (x - 2) + ',' + (y + 6) + ' ' + (x + 3) + ',' + (y + 5) + ' ' + (x + rx - 1.4) + ',' + (y + 0.6) + '" fill="none" stroke="' + sh(ec, -0.45) + '" stroke-width="1" opacity="0.7"/>';
      if (st === 'fierce') {
        s += '<ellipse cx="' + x + '" cy="' + (y + 0.7) + '" rx="1.1" ry="4" fill="#160c0a"/>';
      }
    }
    // 위 눈꺼풀 라인
    s += '<path d="M' + (x - rx - 1.2) + ',' + (y - 1.4) + ' C' + (x - rx + 1) + ',' + (y - ry - 2.8) + ' ' + (x + rx - 1.6) + ',' + (y - ry - 2.8) + ' ' + (x + rx + 1.2) + ',' + (y - 3.2) + '" fill="none" stroke="#211812" stroke-width="2.7" stroke-linecap="round"/>';
    // 속눈썹
    s += '<path d="M' + (x + sd * (rx + 0.6)) + ',' + (y - 3) + ' L' + (x + sd * (rx + 3.6)) + ',' + (y - 5.4) + '" stroke="#211812" stroke-width="2" stroke-linecap="round"/>';
    // 아래 라인
    s += '<path d="M' + (x - rx + 1.6) + ',' + (y + ry) + ' C' + (x - 1.6) + ',' + (y + ry + 1.8) + ' ' + (x + 1.6) + ',' + (y + ry + 1.8) + ' ' + (x + rx - 1.6) + ',' + (y + ry) + '" fill="none" stroke="#4a3a30" stroke-width="1" stroke-linecap="round" opacity="0.55"/>';
    // 눈꼬리 보조선
    if (narrow) {
      s += '<path d="M' + (x - sd * (rx + 0.4)) + ',' + (y - 1.8) + ' L' + (x - sd * (rx + 3.4)) + ',' + (y - 4.4) + '" stroke="#211812" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>';
    }
    return s;
  }

  function faceSVG(c) {
    var s = '';
    var brow = c.brow || 'calm';
    var skinDark = sh(c.skin, -0.28);
    // 눈
    s += eyeSVG(c, 69, 60, -1);
    s += eyeSVG(c, 91, 60, 1);

    // 눈썹 (각도로 성격을 만듭니다)
    var bc = sh(c.hair.color, -0.08);
    if (brow === 'angry') {
      s += '<path d="M58,49 C64,45 70,43 77,43 L77,46 C70,46 64,48 59,52 Z" fill="' + bc + '"/>';
      s += '<path d="M102,49 C96,45 90,43 83,43 L83,46 C90,46 96,48 101,52 Z" fill="' + bc + '"/>';
    } else if (brow === 'cheer') {
      s += '<path d="M58,47 C64,41 71,40 77,44 L76,47 C70,44 64,45 60,50 Z" fill="' + bc + '"/>';
      s += '<path d="M102,47 C96,41 89,40 83,44 L84,47 C90,44 96,45 100,50 Z" fill="' + bc + '"/>';
    } else {
      s += '<path d="M56,48 C62,43 70,42 76,45 L75,48 C69,45 63,46 58,51 Z" fill="' + bc + '"/>';
      s += '<path d="M104,48 C98,43 90,42 84,45 L85,48 C91,45 97,46 102,51 Z" fill="' + bc + '"/>';
    }

    // 코 — 콧대 그림자와 콧방울
    s += '<path d="M80.6,64 C81.4,68 80.6,71.6 78.4,73.4" fill="none" stroke="' + skinDark + '" stroke-width="1.7" stroke-linecap="round"/>';
    s += '<path d="M77.4,74.6 C79,76 82,76 83.4,74.6" fill="none" stroke="' + skinDark + '" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>';

    // 볼 · 턱 · 광대 음영
    s += '<ellipse cx="56" cy="73" rx="5.6" ry="2.8" fill="' + c.blush + '" opacity="0.42"/>';
    s += '<ellipse cx="104" cy="73" rx="5.6" ry="2.8" fill="' + c.blush + '" opacity="0.42"/>';
    s += '<path d="M50,58 C52,70 58,80 66,85" fill="none" stroke="' + skinDark + '" stroke-width="1.4" opacity="0.35"/>';
    s += '<path d="M110,58 C108,70 102,80 94,85" fill="none" stroke="' + skinDark + '" stroke-width="1.4" opacity="0.35"/>';
    // 이마 그늘 (앞머리 아래)
    s += '<path d="M52,40 C60,48 68,51 80,51 C92,51 100,48 108,40 C104,52 94,56 80,56 C66,56 56,52 52,40 Z" fill="#000000" opacity="0.1"/>';

    // 입
    var mc = '#8c3a3a';
    var lip = '#a5504f';
    if (c.mouth === 'grin') {
      s += '<path d="M67,79 C72,78 88,78 93,79 C89,91 71,91 67,79 Z" fill="' + mc + '"/>';
      s += '<path d="M67,79 C72,78 88,78 93,79" stroke="' + lip + '" stroke-width="1.6" fill="none"/>';
      s += '<path d="M70,79 C74,83 86,83 90,79" stroke="#ffffff" stroke-width="2.2" fill="none"/>';
      s += '<path d="M73,87 C77,89 83,89 87,87" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.55"/>';
    } else if (c.mouth === 'open') {
      s += '<path d="M72,80 C76,78 84,78 88,80 C87,89 73,89 72,80 Z" fill="' + mc + '"/>';
      s += '<path d="M75,85 C78,88 82,88 85,85" stroke="#e8778a" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    } else if (c.mouth === 'smirk') {
      s += '<path d="M70,81 C76,85 86,85 91,79" fill="none" stroke="' + mc + '" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<path d="M91,79 L94,77" stroke="' + mc + '" stroke-width="1.8" stroke-linecap="round"/>';
    } else if (c.mouth === 'rage') {
      s += '<path d="M69,80 C74,77 86,77 91,80 C90,90 70,90 69,80 Z" fill="#521216"/>';
      s += '<path d="M71,80 L74,87 M78,78.6 L79,86 M83,78.6 L82,86 M89,80 L86,87" stroke="#f4ecd8" stroke-width="2" stroke-linecap="round"/>';
      s += '<path d="M69,80 C74,77 86,77 91,80" stroke="' + lip + '" stroke-width="1.6" fill="none"/>';
    } else {
      s += '<path d="M71,81 C76,86 84,86 89,81" fill="none" stroke="' + mc + '" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<path d="M71,81 C76,82 84,82 89,81" stroke="' + lip + '" stroke-width="1.2" fill="none" opacity="0.7"/>';
    }
    // 턱 밑 그림자
    s += '<path d="M70,88 C75,91 85,91 90,88" fill="none" stroke="' + skinDark + '" stroke-width="1.2" opacity="0.35"/>';

    // 수염 (카이도)
    if (c.beard) {
      s += '<path d="M66,85 C62,90 61,96 65,100 C71,97 74,92 75,87 Z" fill="' + c.beard + '"/>';
      s += '<path d="M94,85 C98,90 99,96 95,100 C89,97 86,92 85,87 Z" fill="' + c.beard + '"/>';
      s += '<path d="M70,86 C76,89 84,89 90,86" stroke="' + c.beard + '" stroke-width="3.4" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  function headSVG(c) {
    var jaw = c.jaw || 'soft';
    var skinDark = sh(c.skin, -0.42);
    var s = '';
    // 목 + 목 그림자
    s += '<path d="M73,80 L87,80 L89,96 L71,96 Z" fill="' + c.skin + '"/>';
    s += '<path d="M73,80 L87,80 L87,86 C83,89 77,89 73,86 Z" fill="#000000" opacity="0.16"/>';
    // 귀
    s += '<path d="M50,53 C45,53 43,60 44,66 C45,71 50,72 52,67 Z" fill="' + c.skin + '" stroke="' + skinDark + '" stroke-width="1.2"/>';
    s += '<path d="M110,53 C115,53 117,60 116,66 C115,71 110,72 108,67 Z" fill="' + c.skin + '" stroke="' + skinDark + '" stroke-width="1.2"/>';
    // 얼굴 — 턱으로 좁아지는 만화풍 윤곽
    if (jaw === 'sharp') {
      s += '<path d="M80,10 C96,10 107,19 109,42 C111,60 105,76 96,85 C90,90 85,92 80,92 C75,92 70,90 64,85 C55,76 49,60 51,42 C53,19 64,10 80,10 Z" fill="' + c.skin + '"/>';
    } else {
      s += '<path d="M80,11 C95,11 106,20 108,42 C110,61 104,76 95,84 C89,89 85,91 80,91 C75,91 71,89 65,84 C56,76 50,61 52,42 C54,20 65,11 80,11 Z" fill="' + c.skin + '"/>';
    }
    // 얼굴 오른쪽 면 음영
    s += '<path d="M80,11 C95,11 106,20 108,42 C110,61 104,76 95,84 C89,89 85,91 80,91 L80,11 Z" fill="' + sh(c.skin, -0.16) + '" opacity="0.6"/>';
    // 얼굴 광택
    s += '<path d="M52,42 C55,27 65,18 78,15" stroke="#ffffff" stroke-width="3.4" fill="none" stroke-linecap="round" opacity="0.24"/>';
    s += faceSVG(c);
    // 만화풍 테두리
    if (jaw === 'sharp') {
      s += '<path d="M80,10 C96,10 107,19 109,42 C111,60 105,76 96,85 C90,90 85,92 80,92 C75,92 70,90 64,85 C55,76 49,60 51,42 C53,19 64,10 80,10 Z" fill="none" stroke="' + skinDark + '" stroke-width="1.5" opacity="0.55"/>';
    } else {
      s += '<path d="M80,11 C95,11 106,20 108,42 C110,61 104,76 95,84 C89,89 85,91 80,91 C75,91 71,89 65,84 C56,76 50,61 52,42 C54,20 65,11 80,11 Z" fill="none" stroke="' + skinDark + '" stroke-width="1.4" opacity="0.5"/>';
    }
    return s;
  }

  function hatSVG(c, state) {
    var hat = c.hat;
    if (state && state.skipHat) return '';
    if (hat === 'straw') {
      return '<ellipse cx="80" cy="32" rx="49" ry="10" fill="#d9b06a"/>' +
        '<ellipse cx="80" cy="30.5" rx="49" ry="9" fill="#f2d99a"/>' +
        '<path d="M55,31 C55,14 64,6 80,6 C96,6 105,14 105,31 Z" fill="#f7e3ac"/>' +
        '<path d="M55,29 Q80,38 105,29 L105,23 Q80,32 55,23 Z" fill="#c0392b"/>' +
        '<path d="M55,29 Q80,38 105,29" stroke="#8f2a1f" stroke-width="1.2" fill="none"/>' +
        '<path d="M62,14 C68,9 76,7 84,8" stroke="#fff3cf" stroke-width="3" fill="none" opacity="0.6" stroke-linecap="round"/>';
    }
    if (hat === 'pinkhat') {
      return '<path d="M49,43 C49,19 64,8 80,8 C96,8 111,19 111,43 Z" fill="#f28bb3"/>' +
        '<rect x="49" y="38" width="62" height="9" rx="4.5" fill="#fbe3ec"/>' +
        '<circle cx="80" cy="25" r="7.4" fill="#fbe3ec"/>' +
        '<path d="M80,20 L80,30 M76,23 L84,23" stroke="#e8415f" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M58,36 C58,20 66,12 76,10" stroke="#ffd0e0" stroke-width="3" fill="none" opacity="0.7" stroke-linecap="round"/>';
    }
    if (hat === 'greenhat') {
      return '<path d="M51,41 C51,19 64,10 80,10 C96,10 109,19 109,41 Z" fill="#7cc47f"/>' +
        '<ellipse cx="80" cy="41" rx="31" ry="6" fill="#5fa862"/>' +
        '<path d="M80,15 l2.6,5.6 6.1,0.7 -4.5,4.2 1.2,6 -5.4,-3 -5.4,3 1.2,-6 -4.5,-4.2 6.1,-0.7 Z" fill="#f2c14e"/>' +
        '<path d="M58,34 C58,19 66,12 76,10" stroke="#a8e0a8" stroke-width="3" fill="none" opacity="0.7" stroke-linecap="round"/>';
    }
    if (hat === 'headphone') {
      return '<path d="M40,54 C40,18 58,5 80,5 C102,5 120,18 120,54" stroke="#e8415f" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M40,54 C40,18 58,5 80,5 C102,5 120,18 120,54" stroke="#f4f1e6" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<rect x="29" y="47" width="17" height="23" rx="8" fill="#2b2b3a"/>' +
        '<rect x="114" y="47" width="17" height="23" rx="8" fill="#2b2b3a"/>' +
        '<circle cx="37" cy="58" r="4" fill="#e8415f"/><circle cx="123" cy="58" r="4" fill="#e8415f"/>';
    }
    if (hat === 'bigmom') {
      // 빅맘 — 문장이 달린 이각모
      return '<path d="M26,34 C40,6 120,6 134,34 C118,26 42,26 26,34 Z" fill="#5a1226"/>' +
        '<path d="M30,35 C44,13 116,13 130,35 C112,29 48,29 30,35 Z" fill="#7c1f38"/>' +
        '<ellipse cx="80" cy="34" rx="52" ry="8" fill="#5a1226"/>' +
        '<path d="M84,28 L88,18 L92,28 L102,26 L94,32 L98,42 L90,36 L82,42 L86,32 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
        '<circle cx="80" cy="20" r="6.4" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
        '<circle cx="80" cy="20" r="2.6" fill="#8f1f3a"/>' +
        '<path d="M36,32 C50,18 66,12 84,11" stroke="#a83450" stroke-width="3" fill="none" opacity="0.8" stroke-linecap="round"/>';
    }
    return '';
  }

  function extraSVG(c) {
    var e = c.extra || '';
    var s = '';
    if (e.indexOf('horns') >= 0) {
      var hc = c.horns || '#e8dcc0';
      s += '<path d="M56,26 C44,18 36,4 40,-2 C48,4 54,12 58,20 Z" fill="' + hc + '" stroke="' + sh(hc, -0.35) + '" stroke-width="2"/>';
      s += '<path d="M104,26 C116,18 124,4 120,-2 C112,4 106,12 102,20 Z" fill="' + hc + '" stroke="' + sh(hc, -0.35) + '" stroke-width="2"/>';
      s += '<path d="M52,22 C48,14 44,8 42,4" stroke="' + sh(hc, -0.2) + '" stroke-width="1.6" fill="none" opacity="0.8"/>';
      s += '<path d="M108,22 C112,14 116,8 118,4" stroke="' + sh(hc, -0.2) + '" stroke-width="1.6" fill="none" opacity="0.8"/>';
    }
    if (e.indexOf('scales') >= 0) {
      var sc = '#7a8f6a';
      s += '<path d="M56,96 q5,-5 10,0 q-5,5 -10,0 M66,94 q5,-5 10,0 q-5,5 -10,0 M76,96 q5,-5 10,0 q-5,5 -10,0" fill="none" stroke="' + sc + '" stroke-width="1.6" opacity="0.75"/>';
      s += '<path d="M52,102 q6,-6 12,0 M66,102 q6,-6 12,0 M80,102 q6,-6 12,0" fill="none" stroke="' + sc + '" stroke-width="1.5" opacity="0.6"/>';
      s += '<path d="M104,94 q8,2 12,8" stroke="' + sc + '" stroke-width="2" fill="none" opacity="0.6"/>';
    }
    if (e.indexOf('mustache') >= 0) {
      s += '<path d="M56,84 C64,78 74,80 80,84 C86,80 96,78 104,84 C96,92 86,92 80,88 C74,92 64,92 56,84 Z" fill="' + (c.beard || '#1b1a22') + '"/>';
    }
    if (e.indexOf('jewel') >= 0) {
      s += '<path d="M62,92 Q80,104 98,92" stroke="#f2c14e" stroke-width="2.4" fill="none"/>';
      s += '<circle cx="70" cy="99" r="3.2" fill="#e8415f" stroke="#b8892f" stroke-width="1"/>';
      s += '<circle cx="80" cy="103" r="3.8" fill="#5fa8d3" stroke="#b8892f" stroke-width="1"/>';
      s += '<circle cx="90" cy="99" r="3.2" fill="#e8415f" stroke="#b8892f" stroke-width="1"/>';
      s += '<circle cx="80" cy="87" r="4" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>';
    }
    if (e.indexOf('goggles') >= 0) {
      s += '<rect x="50" y="27" width="60" height="7" rx="3.5" fill="#5a3f28"/>';
      s += '<circle cx="64" cy="31" r="9" fill="#8ed0e8" stroke="#5a3f28" stroke-width="3"/>';
      s += '<circle cx="96" cy="31" r="9" fill="#8ed0e8" stroke="#5a3f28" stroke-width="3"/>';
      s += '<path d="M60,28 Q64,25 68,28" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/>';
      s += '<path d="M92,28 Q96,25 100,28" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/>';
    }
    if (e.indexOf('nose') >= 0 && c.id === 'usopp') {
      s += '<path d="M80,66 Q99,62 108,69 Q98,74 80,72 Z" fill="' + c.skin + '" stroke="#b98a5a" stroke-width="1.4"/>';
    }
    if (e.indexOf('antler') >= 0) {
      s += '<path d="M54,30 C50,20 44,16 38,14 M54,24 L44,22" stroke="#b98a4e" stroke-width="4" fill="none" stroke-linecap="round"/>';
      s += '<path d="M106,30 C110,20 116,16 122,14 M106,24 L116,22" stroke="#b98a4e" stroke-width="4" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('bluenose') >= 0) {
      s += '<circle cx="80" cy="69" r="5" fill="#3f7fd6"/>';
      s += '<circle cx="78.4" cy="67.4" r="1.6" fill="#a8d0ff"/>';
    }
    if (e.indexOf('gill') >= 0) {
      s += '<path d="M56,74 Q60,79 56,84 M104,74 Q100,79 104,84" stroke="#3f7f9f" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('trisword') >= 0) {
      s += '<g transform="translate(46,112) rotate(-26)">' +
        '<rect x="-2" y="0" width="4" height="22" rx="2" fill="#2b2b2b"/>' +
        '<rect x="-11" y="-4" width="22" height="5" rx="2" fill="#e8c66a"/>' +
        '<path d="M-2,-4 L0,-34 L2,-4 Z" fill="#dfe9f2"/>' +
        '<path d="M4,2 L6,-30 L8,2 Z" fill="#c9d6e8" transform="rotate(12)"/>' +
        '<path d="M-8,2 L-10,-30 L-6,2 Z" fill="#c9d6e8" transform="rotate(-12)"/>' +
        '</g>';
    }
    if (e.indexOf('curlBrow') >= 0) {
      s += '<path d="M60,50 C56,46 62,42 66,46" stroke="#c9a24f" stroke-width="2" fill="none"/>';
      s += '<path d="M100,50 C104,46 98,42 94,46" stroke="#c9a24f" stroke-width="2" fill="none"/>';
    }
    if (e.indexOf('compassPin') >= 0) {
      s += '<circle cx="97" cy="103" r="6" fill="#f2c14e" stroke="#b8892f" stroke-width="1.4"/>' +
        '<path d="M97,99 L99,103 L97,107 L95,103 Z" fill="#c0392b"/>';
    }
    if (e.indexOf('cowlick') >= 0) {
      s += '<path d="M92,18 C100,12 108,14 106,22" stroke="' + c.hair.color + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
    }
    if (e.indexOf('starPin') >= 0) {
      s += '<path d="M108,96 l1.8,3.8 4.2,0.5 -3.1,2.9 0.8,4.1 -3.7,-2 -3.7,2 0.8,-4.1 -3.1,-2.9 4.2,-0.5 Z" fill="#f2c14e"/>';
    }
    if (e.indexOf('ribbon') >= 0) {
      s += '<path d="M104,26 C114,18 122,22 118,30 C114,38 104,34 104,26 Z" fill="#5fa8d3"/>' +
        '<path d="M104,26 C96,18 88,22 92,30 C96,38 104,34 104,26 Z" fill="#5fa8d3"/>' +
        '<circle cx="104" cy="27" r="3.4" fill="#f2f6fa"/>';
    }
    if (e.indexOf('frekle') >= 0) {
      s += '<circle cx="58" cy="72" r="1.4" fill="#c97a5a"/><circle cx="63" cy="76" r="1.3" fill="#c97a5a"/>' +
        '<circle cx="97" cy="72" r="1.4" fill="#c97a5a"/><circle cx="93" cy="76" r="1.3" fill="#c97a5a"/>';
    }
    return s;
  }

  /* ---------------- 상점 아이템 레이어 ---------------- */
  function petLizard() {
    return '<g transform="translate(-4,94) scale(1.2)">' +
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
    return '<g transform="translate(-2,94) scale(1.2)">' +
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
    return '<g transform="translate(-2,94) scale(1.2)">' +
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
    return '<g transform="translate(-2,90) scale(1.2)">' +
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
    return '<g transform="translate(-2,98) scale(1.2)">' +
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
    return '<g transform="translate(-2,94) scale(1.2)">' +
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
    return '<g transform="translate(-4,92) scale(1.2)">' +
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
    return '<g transform="translate(115,131) rotate(16)">' +
      '<rect x="-3" y="-6" width="6" height="20" rx="3" fill="#6b4a2f"/>' +
      '<rect x="-2" y="12" width="4" height="4" rx="2" fill="#f2c14e"/>' +
      '<rect x="-11" y="-10" width="22" height="6" rx="3" fill="#e8c66a"/>' +
      '<path d="M-4,-12 L0,-64 L4,-12 Z" fill="#dfe9f2"/>' +
      '<path d="M0,-12 L0,-64" stroke="#ffffff" stroke-width="1.6"/>' +
      '<path d="M-4,-12 L0,-64 L-1.4,-14 Z" fill="#a8bccd"/>' +
      '</g>';
  }
  function weaponTwin() {
    return '<g transform="translate(115,131) rotate(16)">' +
      '<g transform="rotate(-24)">' +
      '<rect x="-2.6" y="-4" width="5.2" height="16" rx="2.6" fill="#2f3f6b"/>' +
      '<rect x="-9" y="-8" width="18" height="5" rx="2.5" fill="#c9d6e8"/>' +
      '<path d="M-3.4,-10 L0,-50 L3.4,-10 Z" fill="#e6eef8"/></g>' +
      '<g transform="rotate(26) translate(6,2)">' +
      '<rect x="-2.6" y="-4" width="5.2" height="16" rx="2.6" fill="#2f3f6b"/>' +
      '<rect x="-9" y="-8" width="18" height="5" rx="2.5" fill="#c9d6e8"/>' +
      '<path d="M-3.4,-10 L0,-50 L3.4,-10 Z" fill="#e6eef8"/></g>' +
      '</g>';
  }
  function weaponPistol() {
    return '<g transform="translate(106,128) rotate(-16)">' +
      '<rect x="-2" y="0" width="10" height="22" rx="4" fill="#5a3f28"/>' +
      '<rect x="-6" y="-10" width="40" height="11" rx="4" fill="#6b7280"/>' +
      '<rect x="20" y="-8" width="22" height="7" rx="3" fill="#8b94a3"/>' +
      '<circle cx="4" cy="-4.5" r="5" fill="#4b5563"/>' +
      '<rect x="-6" y="-10" width="16" height="4" rx="2" fill="#9aa4b2"/>' +
      '<path d="M42,-6 L50,-4.5 L42,-3" fill="#f2c14e"/>' +
      '</g>';
  }
  function weaponRifle() {
    return '<g transform="translate(114,131) rotate(20)">' +
      '<rect x="-3" y="-10" width="7" height="26" rx="3" fill="#4a3a28"/>' +
      '<rect x="-5" y="-46" width="12" height="38" rx="3" fill="#6b7280"/>' +
      '<rect x="-2" y="-84" width="6" height="42" rx="3" fill="#8b94a3"/>' +
      '<rect x="-8" y="-40" width="18" height="8" rx="4" fill="#2f3f4b"/>' +
      '<circle cx="1" cy="-58" r="5.4" fill="#3b4a58" stroke="#c9d6e8" stroke-width="1.4"/>' +
      '<rect x="-14" y="-8" width="8" height="12" rx="3" fill="#4a3a28"/>' +
      '</g>';
  }
  function weaponTrident() {
    return '<g transform="translate(114,131) rotate(14)">' +
      '<rect x="-2.4" y="-64" width="4.8" height="76" rx="2.4" fill="#c9a24f"/>' +
      '<path d="M-12,-64 L0,-88 L12,-64 L7,-64 L0,-78 L-7,-64 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
      '<path d="M-20,-58 L-20,-86 L-14,-86 L-14,-58 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
      '<path d="M14,-58 L14,-86 L20,-86 L20,-58 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.2"/>' +
      '<path d="M-20,-58 Q0,-50 20,-58" stroke="#f2c14e" stroke-width="4" fill="none"/>' +
      '</g>';
  }
  function weaponAxe() {
    return '<g transform="translate(114,131) rotate(14)">' +
      '<rect x="-2.6" y="-56" width="5.2" height="66" rx="2.6" fill="#6b4a2f"/>' +
      '<path d="M-2,-52 C-22,-48 -26,-30 -20,-18 C-12,-24 -6,-32 -2,-40 Z" fill="#c9d6e8" stroke="#8b9ab0" stroke-width="1.4"/>' +
      '<path d="M2,-52 C22,-48 26,-30 20,-18 C12,-24 6,-32 2,-40 Z" fill="#c9d6e8" stroke="#8b9ab0" stroke-width="1.4"/>' +
      '<circle cx="0" cy="-46" r="3.4" fill="#f2c14e"/>' +
      '</g>';
  }

  function hakiBuso(uid) {
    var gid = uid + 'metal';
    return '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#3a1f26"/><stop offset="0.45" stop-color="#7c2531"/>' +
      '<stop offset="0.7" stop-color="#2a161c"/><stop offset="1" stop-color="#5d1c26"/></linearGradient></defs>' +
      '<path d="M99,95 Q118,96 120,116 Q120,133 110,134 Q100,134 100,120 Z" fill="url(#' + gid + ')" stroke="#1b0f13" stroke-width="1.4"/>' +
      '<circle cx="110" cy="128" r="8.6" fill="#3a1f26" stroke="#1b0f13" stroke-width="1.2"/>' +
      '<path d="M104,104 Q110,108 116,104 M103,112 Q110,116 118,112" stroke="#e06a6a" stroke-width="1.4" fill="none" opacity="0.7"/>' +
      '<path d="M118,110 L124,104 M118,118 L125,116" stroke="#ff9f9f" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>';
  }
  function hakiKenbun(uid) {
    var gid = uid + 'ken';
    return '<defs><radialGradient id="' + gid + '"><stop offset="0.5" stop-color="#7fd8ff" stop-opacity="0"/>' +
      '<stop offset="0.85" stop-color="#7fd8ff" stop-opacity="0.5"/><stop offset="1" stop-color="#7fd8ff" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="80" cy="60" r="60" fill="url(#' + gid + ')"/>' +
      '<circle cx="80" cy="60" r="56" fill="none" stroke="#9fe4ff" stroke-width="1.6" stroke-dasharray="5 7" opacity="0.85"/>' +
      '<circle cx="80" cy="60" r="48" fill="none" stroke="#9fe4ff" stroke-width="1.2" stroke-dasharray="3 9" opacity="0.6"/>' +
      '<circle cx="67" cy="62" r="4" fill="#d8f6ff" opacity="0.55"/><circle cx="93" cy="62" r="4" fill="#d8f6ff" opacity="0.55"/>';
  }
  function hakiHaoshokuBehind(uid) {
    var gid = uid + 'haou';
    return '<defs><radialGradient id="' + gid + '"><stop offset="0.35" stop-color="#5a0d1a" stop-opacity="0"/>' +
      '<stop offset="0.72" stop-color="#7d1226" stop-opacity="0.32"/>' +
      '<stop offset="0.92" stop-color="#2a0610" stop-opacity="0.45"/>' +
      '<stop offset="1" stop-color="#14030a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="80" cy="64" r="64" fill="url(#' + gid + ')"/>' +
      '<path d="M12,50 L24,40 L21,56 L34,46 L29,68 L18,64 Z" fill="#a8102a" opacity="0.6"/>' +
      '<path d="M148,50 L136,40 L139,56 L126,46 L131,68 L142,64 Z" fill="#a8102a" opacity="0.6"/>';
  }
  function hakiHaoshokuFront(uid) {
    return '<g stroke="#ff2f4a" stroke-width="2.6" fill="none" stroke-linecap="round" opacity="0.95">' +
      '<path d="M22,38 L30,52 L24,56 L34,70"/>' +
      '<path d="M138,36 L130,50 L136,54 L126,68"/>' +
      '<path d="M26,98 L36,90 L32,82 L42,76"/>' +
      '<path d="M134,102 L124,94 L128,86 L118,80"/>' +
      '<path d="M14,66 L22,62" stroke="#1b0f13" stroke-width="3.4"/>' +
      '<path d="M146,64 L138,60" stroke="#1b0f13" stroke-width="3.4"/>' +
      '</g>' +
      '<g fill="#ff6a7a"><circle cx="30" cy="74" r="2.4"/><circle cx="130" cy="72" r="2.2"/>' +
      '<circle cx="24" cy="58" r="2"/><circle cx="136" cy="56" r="2.2"/><circle cx="80" cy="12" r="1.8"/></g>';
  }

  function outfitCaptainHat() {
    return '<g>' +
      '<path d="M30,34 C44,8 116,8 130,34 C116,28 44,28 30,34 Z" fill="#1b2a44"/>' +
      '<path d="M34,36 C48,14 112,14 126,36 C110,31 50,31 34,36 Z" fill="#243a5c"/>' +
      '<ellipse cx="80" cy="35" rx="50" ry="7" fill="#1b2a44"/>' +
      '<path d="M72,26 L80,19 L88,26 L80,33 Z" fill="#f2c14e"/>' +
      '<circle cx="76.5" cy="25" r="1.6" fill="#1b2a44"/><circle cx="83.5" cy="25" r="1.6" fill="#1b2a44"/>' +
      '<path d="M77,30 Q80,32 83,30" stroke="#1b2a44" stroke-width="1.2" fill="none"/>' +
      '</g>';
  }
  function outfitBandana() {
    return '<g>' +
      '<path d="M42,50 C42,22 60,12 80,12 C100,12 118,22 118,50 C108,40 94,37 80,37 C66,37 52,40 42,50 Z" fill="#c0392b"/>' +
      '<path d="M42,50 C52,41 66,38 80,38 C94,38 108,41 118,50" stroke="#8f2a1f" stroke-width="2" fill="none"/>' +
      '<path d="M114,26 L128,18 L124,34 Z" fill="#c0392b"/><path d="M116,30 L130,34 L120,40 Z" fill="#a83224"/>' +
      '<circle cx="114" cy="28" r="4" fill="#8f2a1f"/>' +
      '</g>';
  }
  function outfitCape() {
    return '<path d="M56,92 L34,146 Q80,156 126,146 L104,92 Q80,102 56,92 Z" fill="#6d1b1b" stroke="#f2c14e" stroke-width="2.4"/>' +
      '<path d="M60,96 L44,142 M100,96 L116,142" stroke="#a83224" stroke-width="2" fill="none"/>' +
      '<circle cx="80" cy="96" r="4" fill="#f2c14e"/>';
  }
  function outfitFlag() {
    return '<g>' +
      '<rect x="22" y="34" width="4" height="116" rx="2" fill="#6b4a2f"/>' +
      '<path d="M26,38 L74,48 L26,66 Z" fill="#141821"/>' +
      '<path d="M26,38 L74,48 L26,66 Z" fill="none" stroke="#f2c14e" stroke-width="1.4" opacity="0.6"/>' +
      '<circle cx="42" cy="48" r="5" fill="#f4f1e6"/>' +
      '<circle cx="40" cy="47" r="1.4" fill="#141821"/><circle cx="44" cy="47" r="1.4" fill="#141821"/>' +
      '<path d="M38,52 L46,52 M41,54 L39,57 M43,54 L45,57" stroke="#f4f1e6" stroke-width="1.4"/>' +
      '</g>';
  }
  function outfitCompass() {
    return '<g>' +
      '<path d="M62,92 Q80,104 98,92" stroke="#f2c14e" stroke-width="2" fill="none"/>' +
      '<circle cx="80" cy="106" r="9" fill="#f2c14e" stroke="#b8892f" stroke-width="1.6"/>' +
      '<circle cx="80" cy="106" r="5.6" fill="#fff6dd"/>' +
      '<path d="M80,101.6 L82.2,106 L80,110.4 L77.8,106 Z" fill="#c0392b"/>' +
      '<path d="M80,101.6 L82.2,106 L80,106 Z" fill="#7a2a1f"/>' +
      '</g>';
  }
  function outfitCrown() {
    return '<g>' +
      '<path d="M56,26 L64,4 L73,20 L80,2 L87,20 L96,4 L104,26 Z" fill="#f2c14e" stroke="#b8892f" stroke-width="1.6"/>' +
      '<rect x="55" y="24" width="50" height="7" rx="3.5" fill="#e8c66a" stroke="#b8892f" stroke-width="1.2"/>' +
      '<circle cx="64" cy="6" r="2.6" fill="#e8415f"/><circle cx="80" cy="4" r="2.8" fill="#5fa8d3"/><circle cx="96" cy="6" r="2.6" fill="#e8415f"/>' +
      '<circle cx="72" cy="27" r="2" fill="#c0392b"/><circle cx="88" cy="27" r="2" fill="#c0392b"/>' +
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
  function equipList(equip) {
    if (!equip) return [];
    return ['pet', 'weapon', 'haki', 'outfit'].map(function (k) { return equip[k]; }).filter(Boolean);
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
    s += bodySVG(c);
    s += '<g transform="translate(0,-5)">' + hairBack(c, uid) + '</g>';
    s += headSVG(c);
    s += '<g transform="translate(0,-5)">' + hairFront(c) + '</g>';
    s += extraSVG(c);
    s += hatSVG(c, { skipHat: wearHat });
    // 펫 · 무기 · 의상 앞면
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
    var size = opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '';
    return '<svg viewBox="0 0 160 160"' + size + ' xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' +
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

    // 캐릭터 (갑판 위)
    if (!opts.noCrew) {
      var scale = 0.72;
      var tx = 225 - 80 * scale;
      var ty = 152 - 146 * scale;
      s += '<g transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + scale + ')">' + characterInner(opts) + '</g>';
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
    return '<svg viewBox="0 86 60 68" xmlns="http://www.w3.org/2000/svg" class="char-svg" aria-label="동물 동료">' +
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
