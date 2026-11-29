/* characters.js — 11명의 오리지널 치비 해적 캐릭터 + 펫·무기·패기·의상 SVG 레이어
   160x160 viewBox 안에서 머리·몸통·팔·다리 좌표를 고정해 두고,
   캐릭터별 팔레트/머리/모자/표정만 바꿔 그립니다.
   상점 아이템은 같은 좌표계 위에 얹히므로 11명 모두에게 똑같이 그려집니다. */
(function () {
  'use strict';

  var UID = 0;
  var nextUid = function (p) { UID += 1; return (p || 'hp') + UID; };

  var FONT = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";

  /* ---------------- 캐릭터 정의 ---------------- */
  var CHARACTERS = [
    {
      id: 'luffy', name: '루피', role: '밀짚 선장', tag: '고무고무 열혈 선장',
      skin: '#f8d0a8', blush: '#ff9d8a',
      hair: { style: 'spiky', color: '#221c1a', color2: null },
      eye: { color: '#3b2418', style: 'round' },
      mouth: 'grin', body: { bulk: 1, h: 1 },
      outfit: { main: '#d8402f', sub: '#2f6ea8', trim: '#f2c14e' },
      pants: '#2f6ea8', shoe: '#6b4a2f',
      hat: 'straw', extra: '', accent: '#f2c14e'
    },
    {
      id: 'zoro', name: '조로', role: '삼도류 검사', tag: '길 잃기 대장',
      skin: '#f3c79c', blush: '#ffae9a',
      hair: { style: 'short', color: '#3f7f3a', color2: null },
      eye: { color: '#25401f', style: 'sharp' },
      mouth: 'smirk', body: { bulk: 1.08, h: 1 },
      outfit: { main: '#2f5d43', sub: '#1d3527', trim: '#d9c27a' },
      pants: '#22352a', shoe: '#2a2a2a',
      hat: 'none', extra: 'trisword', accent: '#9fd18a'
    },
    {
      id: 'sanji', name: '상디', role: '요리사', tag: '발차기 셰프',
      skin: '#f8d5b0', blush: '#ffa79a',
      hair: { style: 'swept', color: '#e9c46a', color2: null },
      eye: { color: '#3b4f7a', style: 'sharp' },
      mouth: 'smile', body: { bulk: 0.95, h: 1.02 },
      outfit: { main: '#232733', sub: '#f4f1e6', trim: '#b9c2d0' },
      pants: '#232733', shoe: '#1a1a1a',
      hat: 'none', extra: 'curlBrow', accent: '#e9c46a'
    },
    {
      id: 'nami', name: '나미', role: '항해사', tag: '바다를 읽는 항해사',
      skin: '#fbd9b8', blush: '#ff9f9f',
      hair: { style: 'long', color: '#e8813c', color2: null },
      eye: { color: '#a3562b', style: 'round' },
      mouth: 'smile', body: { bulk: 0.92, h: 1 },
      outfit: { main: '#f2f6fa', sub: '#2f7fbf', trim: '#f2c14e' },
      pants: '#2f7fbf', shoe: '#e8e8e8',
      hat: 'none', extra: 'compassPin', accent: '#2f7fbf'
    },
    {
      id: 'usopp', name: '우솝', role: '저격수', tag: '용감한 거짓말쟁이',
      skin: '#e8b483', blush: '#f79a86',
      hair: { style: 'curly', color: '#2b2320', color2: null },
      eye: { color: '#3a2a1c', style: 'round' },
      mouth: 'open', body: { bulk: 0.98, h: 1.03 },
      outfit: { main: '#8a6a34', sub: '#d9c27a', trim: '#4a3a1e' },
      pants: '#6b5227', shoe: '#4a3a1e',
      hat: 'none', extra: 'goggles+nose', accent: '#d9c27a'
    },
    {
      id: 'chopper', name: '초파', role: '의사', tag: '사랑받고 싶은 순록',
      skin: '#c98a5b', blush: '#ff9f9f',
      hair: { style: 'short', color: '#a86e42', color2: null },
      eye: { color: '#2e201a', style: 'round' },
      mouth: 'open', body: { bulk: 0.88, h: 0.92 },
      outfit: { main: '#c0483f', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#3a5f8a', shoe: '#3a5f8a',
      hat: 'pinkhat', extra: 'antler+bluenose', accent: '#f28bb3'
    },
    {
      id: 'jinbe', name: '징베', role: '키잡이', tag: '바다를 아는 어인',
      skin: '#6fa8c8', blush: '#4f88a8',
      hair: { style: 'topknot', color: '#1f3346', color2: null },
      eye: { color: '#12222e', style: 'sharp' },
      mouth: 'smile', body: { bulk: 1.22, h: 1.04 },
      outfit: { main: '#2b3d55', sub: '#d98b3a', trim: '#e8c66a' },
      pants: '#1f2c3d', shoe: '#1a1a1a',
      hat: 'none', extra: 'gill', accent: '#d98b3a'
    },
    {
      id: 'robin', name: '니코 로빈', role: '고고학자', tag: '고요한 지성',
      skin: '#f0c9a6', blush: '#f49a9a',
      hair: { style: 'long', color: '#241f26', color2: null },
      eye: { color: '#4b3a5a', style: 'sharp' },
      mouth: 'smile', body: { bulk: 0.94, h: 1.01 },
      outfit: { main: '#6b4a8f', sub: '#2a2130', trim: '#c9a24f' },
      pants: '#2a2130', shoe: '#3a2b45',
      hat: 'none', extra: 'cowlick', accent: '#c9a24f'
    },
    {
      id: 'uta', name: '우타', role: '가수', tag: '노래하는 아이돌',
      skin: '#f8d3b3', blush: '#ff9cab',
      hair: { style: 'half', color: '#e8415f', color2: '#f4f1e6' },
      eye: { color: '#c0304b', style: 'star' },
      mouth: 'open', body: { bulk: 0.92, h: 1 },
      outfit: { main: '#e8415f', sub: '#f4f1e6', trim: '#2b2b3a' },
      pants: '#2b2b3a', shoe: '#2b2b3a',
      hat: 'headphone', extra: 'starPin', accent: '#e8415f'
    },
    {
      id: 'vivi', name: '비비', role: '왕녀', tag: '사막의 왕녀',
      skin: '#f7d2ac', blush: '#ff9f9f',
      hair: { style: 'long', color: '#7cc6e8', color2: null },
      eye: { color: '#2f6fa8', style: 'round' },
      mouth: 'smile', body: { bulk: 0.93, h: 1 },
      outfit: { main: '#f6f1e2', sub: '#5fa8d3', trim: '#f2c14e' },
      pants: '#5fa8d3', shoe: '#f2f6fa',
      hat: 'none', extra: 'ribbon', accent: '#5fa8d3'
    },
    {
      id: 'bonney', name: '보니', role: '대식가', tag: '무한 리필 대식가',
      skin: '#fbd5b4', blush: '#ff9c9c',
      hair: { style: 'bob', color: '#f08bb0', color2: null },
      eye: { color: '#7a3b6a', style: 'round' },
      mouth: 'grin', body: { bulk: 0.9, h: 0.96 },
      outfit: { main: '#7cc47f', sub: '#f4f1e6', trim: '#f2c14e' },
      pants: '#4a8a52', shoe: '#4a8a52',
      hat: 'greenhat', extra: 'frekle', accent: '#7cc47f'
    }
  ];

  function byId(id) {
    for (var i = 0; i < CHARACTERS.length; i++) if (CHARACTERS[i].id === id) return CHARACTERS[i];
    return CHARACTERS[0];
  }

  /* ---------------- 몸 그리기 ---------------- */
  function bodySVG(c) {
    var s = '';
    var b = c.body || { bulk: 1, h: 1 };
    var bulk = b.bulk || 1;
    var hh = b.h || 1;
    var torsoW = 44 * bulk;
    var torsoX = 80 - torsoW / 2;
    var torsoY = 92;
    var torsoH = 34;
    var legW = 11 * (bulk > 1.1 ? 1.15 : 1);
    var legY = torsoY + torsoH - 6;
    var legH = 22 * hh;
    var shoeY = legY + legH - 4;

    // 그림자
    s += '<ellipse cx="80" cy="149" rx="' + (40 * bulk).toFixed(1) + '" ry="6" fill="#04131f" opacity="0.22"/>';
    // 다리
    s += '<rect x="' + (70 - legW).toFixed(1) + '" y="' + legY + '" width="' + legW.toFixed(1) + '" height="' + legH.toFixed(1) + '" rx="' + (legW / 2).toFixed(1) + '" fill="' + c.pants + '"/>';
    s += '<rect x="' + (90 - legW * 0.15).toFixed(1) + '" y="' + legY + '" width="' + legW.toFixed(1) + '" height="' + legH.toFixed(1) + '" rx="' + (legW / 2).toFixed(1) + '" fill="' + c.pants + '"/>';
    // 신발
    s += '<ellipse cx="' + (70 - legW / 2 + 0.5).toFixed(1) + '" cy="' + (shoeY + 3).toFixed(1) + '" rx="8" ry="5" fill="' + c.shoe + '"/>';
    s += '<ellipse cx="' + (90 + legW / 2 - 0.5).toFixed(1) + '" cy="' + (shoeY + 3).toFixed(1) + '" rx="8" ry="5" fill="' + c.shoe + '"/>';
    // 몸통
    s += '<rect x="' + torsoX.toFixed(1) + '" y="' + torsoY + '" width="' + torsoW.toFixed(1) + '" height="' + torsoH + '" rx="13" fill="' + c.outfit.main + '"/>';
    // 옷깃
    s += '<path d="M' + (80 - 8 * bulk).toFixed(1) + ',93 L80,110 L' + (80 + 8 * bulk).toFixed(1) + ',93 Z" fill="' + c.outfit.sub + '"/>';
    // 허리띠
    s += '<rect x="' + torsoX.toFixed(1) + '" y="116" width="' + torsoW.toFixed(1) + '" height="6" rx="3" fill="' + c.outfit.trim + '"/>';
    // 팔 (소매 + 살색)
    var armY = 94;
    var armH = 30;
    s += '<rect x="' + (torsoX - 12).toFixed(1) + '" y="' + armY + '" width="14" height="' + armH + '" rx="7" fill="' + c.skin + '"/>';
    s += '<rect x="' + (torsoX + torsoW - 2).toFixed(1) + '" y="' + armY + '" width="14" height="' + armH + '" rx="7" fill="' + c.skin + '"/>';
    s += '<rect x="' + (torsoX - 12).toFixed(1) + '" y="' + armY + '" width="14" height="15" rx="7" fill="' + c.outfit.main + '"/>';
    s += '<rect x="' + (torsoX + torsoW - 2).toFixed(1) + '" y="' + armY + '" width="14" height="15" rx="7" fill="' + c.outfit.main + '"/>';
    // 손
    s += '<circle cx="' + (torsoX - 5).toFixed(1) + '" cy="' + (armY + armH).toFixed(1) + '" r="7.5" fill="' + c.skin + '"/>';
    s += '<circle cx="' + (torsoX + torsoW + 5).toFixed(1) + '" cy="' + (armY + armH).toFixed(1) + '" r="7.5" fill="' + c.skin + '"/>';
    return s;
  }

  function hairBack(c, uid) {
    var h = c.hair;
    if (h.style === 'long' || h.style === 'wavy') {
      var back = '<path d="M44,56 C44,24 60,13 80,13 C100,13 116,24 116,56 L116,104 C116,112 110,114 106,108 L104,70 L56,70 L54,108 C50,114 44,112 44,104 Z" fill="' + h.color + '"/>';
      if (h.style === 'wavy') {
        back += '<path d="M46,96 Q38,104 46,112 Q54,120 46,126" stroke="' + h.color + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
        back += '<path d="M114,96 Q122,104 114,112 Q106,120 114,126" stroke="' + h.color + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
      }
      if (h.color2) {
        var cid = uid + 'half';
        back = '<defs><clipPath id="' + cid + '"><rect x="80" y="0" width="80" height="160"/></clipPath></defs>' + back +
          '<g clip-path="url(#' + cid + ')"><path d="M44,56 C44,24 60,13 80,13 C100,13 116,24 116,56 L116,104 C116,112 110,114 106,108 L104,70 L56,70 L54,108 C50,114 44,112 44,104 Z" fill="' + h.color2 + '"/></g>';
      }
      return back;
    }
    if (h.style === 'bob') {
      return '<path d="M44,58 C44,24 60,13 80,13 C100,13 116,24 116,58 L116,86 C116,92 110,94 108,88 L106,60 L54,60 L52,88 C50,94 44,92 44,86 Z" fill="' + h.color + '"/>';
    }
    // 짧은 머리 뒤통수
    return '<path d="M44,60 C44,26 60,14 80,14 C100,14 116,26 116,60 L116,72 C112,64 104,58 96,58 L64,58 C56,58 48,64 44,72 Z" fill="' + h.color + '"/>';
  }

  function hairFront(c) {
    var h = c.hair;
    var col = h.color;
    var st = h.style;
    if (st === 'spiky') {
      return '<path d="M43,66 C41,34 56,17 80,17 C104,17 119,34 117,66 L108,49 L100,65 L91,45 L83,63 L75,43 L67,63 L58,45 L50,65 Z" fill="' + col + '"/>';
    }
    if (st === 'short') {
      return '<path d="M44,66 C44,32 60,18 80,18 C100,18 116,32 116,66 C112,49 104,41 95,41 C89,52 71,52 65,41 C56,41 48,49 44,66 Z" fill="' + col + '"/>';
    }
    if (st === 'bob') {
      return '<path d="M44,68 C44,30 60,18 80,18 C100,18 116,30 116,68 C112,48 102,40 94,42 L94,60 C94,64 88,64 88,60 L88,44 C84,48 76,48 72,44 L72,60 C72,64 66,64 66,60 L66,42 C58,40 48,48 44,68 Z" fill="' + col + '"/>';
    }
    if (st === 'swept') {
      return '<path d="M44,66 C44,30 60,17 80,17 C100,17 116,30 116,66 C114,47 106,38 95,36 C85,42 73,51 61,51 C53,53 47,58 44,66 Z" fill="' + col + '"/>' +
        '<path d="M96,19 C105,26 110,36 109,49 C104,40 100,33 94,27 Z" fill="' + col + '"/>';
    }
    if (st === 'curly') {
      return '<path d="M44,66 C40,42 50,22 70,19 C74,12 86,12 90,19 C110,22 120,42 116,66 C112,50 104,43 95,43 C89,51 71,51 65,43 C56,43 48,50 44,66 Z" fill="' + col + '"/>' +
        '<circle cx="56" cy="28" r="9" fill="' + col + '"/><circle cx="72" cy="20" r="10" fill="' + col + '"/>' +
        '<circle cx="90" cy="20" r="10" fill="' + col + '"/><circle cx="105" cy="29" r="9" fill="' + col + '"/>';
    }
    if (st === 'topknot') {
      return '<path d="M46,60 C46,30 62,20 80,20 C98,20 114,30 114,60 C110,45 100,38 92,40 C84,47 76,47 68,40 C60,38 50,45 46,60 Z" fill="' + col + '"/>' +
        '<circle cx="80" cy="15" r="9" fill="' + col + '"/><rect x="73" y="19" width="14" height="5" rx="2.5" fill="#e8c66a"/>';
    }
    // long / wavy / half
    var front = '<path d="M44,64 C44,30 60,17 80,17 C100,17 116,30 116,64 C112,45 102,38 92,40 C86,48 74,48 68,40 C58,38 48,45 44,64 Z" fill="' + col + '"/>';
    if (st === 'half') {
      front += '<path d="M80,17 C100,17 116,30 116,64 C112,45 102,38 92,40 C88,44 84,46 80,46 Z" fill="' + (h.color2 || col) + '"/>';
    }
    return front;
  }

  function hatSVG(c, state) {
    var hat = c.hat;
    // 상점에서 모자를 착용하면 기본 모자는 벗습니다
    if (state && state.skipHat) return '';
    if (hat === 'straw') {
      return '<ellipse cx="80" cy="31" rx="47" ry="9.5" fill="#e6c479"/>' +
        '<ellipse cx="80" cy="30" rx="47" ry="8" fill="#f2d99a"/>' +
        '<path d="M56,31 C56,15 64,7 80,7 C96,7 104,15 104,31 Z" fill="#f2d99a"/>' +
        '<path d="M56,29 Q80,37 104,29 L104,24 Q80,32 56,24 Z" fill="#c0392b"/>' +
        '<path d="M56,29 Q80,37 104,29" stroke="#a83224" stroke-width="1" fill="none"/>';
    }
    if (hat === 'pinkhat') {
      return '<path d="M50,42 C50,20 64,9 80,9 C96,9 110,20 110,42 Z" fill="#f28bb3"/>' +
        '<rect x="50" y="38" width="60" height="8" rx="4" fill="#fbe3ec"/>' +
        '<circle cx="80" cy="26" r="7" fill="#fbe3ec"/>' +
        '<path d="M80,21 L80,31 M76,24 L84,24" stroke="#e8415f" stroke-width="2" stroke-linecap="round"/>';
    }
    if (hat === 'greenhat') {
      return '<path d="M52,40 C52,20 64,11 80,11 C96,11 108,20 108,40 Z" fill="#7cc47f"/>' +
        '<ellipse cx="80" cy="40" rx="30" ry="6" fill="#5fa862"/>' +
        '<path d="M80,16 l2.6,5.6 6.1,0.7 -4.5,4.2 1.2,6 -5.4,-3 -5.4,3 1.2,-6 -4.5,-4.2 6.1,-0.7 Z" fill="#f2c14e"/>';
    }
    if (hat === 'headphone') {
      return '<path d="M40,54 C40,20 58,7 80,7 C102,7 120,20 120,54" stroke="#e8415f" stroke-width="7" fill="none" stroke-linecap="round"/>' +
        '<path d="M40,54 C40,20 58,7 80,7 C102,7 120,20 120,54" stroke="#f4f1e6" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '<rect x="31" y="48" width="16" height="22" rx="8" fill="#2b2b3a"/>' +
        '<rect x="113" y="48" width="16" height="22" rx="8" fill="#2b2b3a"/>' +
        '<circle cx="39" cy="59" r="4" fill="#e8415f"/><circle cx="121" cy="59" r="4" fill="#e8415f"/>';
    }
    return '';
  }

  function extraSVG(c) {
    var e = c.extra || '';
    var s = '';
    if (e.indexOf('goggles') >= 0) {
      s += '<rect x="50" y="28" width="60" height="7" rx="3.5" fill="#5a3f28"/>';
      s += '<circle cx="64" cy="32" r="9" fill="#8ed0e8" stroke="#5a3f28" stroke-width="3"/>';
      s += '<circle cx="96" cy="32" r="9" fill="#8ed0e8" stroke="#5a3f28" stroke-width="3"/>';
      s += '<path d="M60,29 Q64,26 68,29" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/>';
      s += '<path d="M92,29 Q96,26 100,29" stroke="#fff" stroke-width="2" fill="none" opacity="0.8"/>';
    }
    if (e.indexOf('nose') >= 0 && c.id === 'usopp') {
      s += '<path d="M80,66 Q98,63 106,69 Q97,73 80,72 Z" fill="' + c.skin + '" stroke="#c99a6a" stroke-width="1"/>';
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
        '<rect x="-3" y="-3" width="6" height="5" rx="1.5" fill="#e8c66a"/>' +
        '<rect x="4" y="2" width="4" height="20" rx="2" fill="#3a3a3a" transform="rotate(12)"/>' +
        '<rect x="-8" y="2" width="4" height="20" rx="2" fill="#3a3a3a" transform="rotate(-12)"/>' +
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
      s += '<path d="M92,20 C100,14 108,16 106,24" stroke="' + c.hair.color + '" stroke-width="4" fill="none" stroke-linecap="round"/>';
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
      s += '<circle cx="58" cy="72" r="1.4" fill="#d98b6a"/><circle cx="63" cy="76" r="1.3" fill="#d98b6a"/>' +
        '<circle cx="97" cy="72" r="1.4" fill="#d98b6a"/><circle cx="93" cy="76" r="1.3" fill="#d98b6a"/>';
    }
    return s;
  }

  function faceSVG(c) {
    var s = '';
    var st = c.eye.style;
    var ec = c.eye.color;
    var eyes = [[67, 62], [93, 62]];
    for (var i = 0; i < eyes.length; i++) {
      var x = eyes[i][0], y = eyes[i][1];
      s += '<ellipse cx="' + x + '" cy="' + y + '" rx="5.6" ry="6.6" fill="#ffffff"/>';
      if (st === 'star') {
        s += '<path d="M' + x + ',' + (y - 5.4) + ' l1.7,3.6 4,0.5 -2.9,2.7 0.7,4 -3.5,-2 -3.5,2 0.7,-4 -2.9,-2.7 4,-0.5 Z" fill="' + ec + '"/>';
      } else if (st === 'sharp') {
        s += '<circle cx="' + x + '" cy="' + (y + 0.6) + '" r="3.5" fill="' + ec + '"/>';
        s += '<circle cx="' + (x + 1.2) + '" cy="' + (y - 0.8) + '" r="1.3" fill="#ffffff"/>';
        s += '<path d="M' + (x - 6) + ',' + (y - 3.4) + ' Q' + x + ',' + (y - 7) + ' ' + (x + 6) + ',' + (y - 3.4) + '" fill="#ffffff" opacity="0.95"/>';
        s += '<path d="M' + (x - 6.4) + ',' + (y - 3.6) + ' L' + (x + 6.4) + ',' + (y - 3.6) + '" stroke="' + (c.hair.color) + '" stroke-width="1.6" stroke-linecap="round"/>';
      } else if (st === 'sleepy') {
        s += '<circle cx="' + x + '" cy="' + (y + 1.4) + '" r="3.4" fill="' + ec + '"/>';
        s += '<rect x="' + (x - 6) + '" y="' + (y - 6.6) + '" width="12" height="7" rx="3" fill="' + c.skin + '"/>';
        s += '<path d="M' + (x - 6) + ',' + (y - 1.4) + ' Q' + x + ',' + (y + 1.6) + ' ' + (x + 6) + ',' + (y - 1.4) + '" stroke="' + c.hair.color + '" stroke-width="1.6" fill="none"/>';
      } else {
        s += '<circle cx="' + x + '" cy="' + (y + 0.4) + '" r="3.7" fill="' + ec + '"/>';
        s += '<circle cx="' + (x + 1.3) + '" cy="' + (y - 1.2) + '" r="1.6" fill="#ffffff"/>';
        s += '<circle cx="' + (x - 1.3) + '" cy="' + (y + 2.2) + '" r="0.8" fill="#ffffff" opacity="0.85"/>';
      }
    }
    // 눈썹
    var browY = st === 'sharp' ? 50 : 51;
    var browH = c.id === 'jinbe' ? 3.4 : 2.4;
    s += '<path d="M60,' + (browY + 1) + ' Q67,' + (browY - 2.6) + ' 74,' + (browY + 1) + '" stroke="' + c.hair.color + '" stroke-width="' + browH + '" fill="none" stroke-linecap="round"/>';
    s += '<path d="M86,' + (browY + 1) + ' Q93,' + (browY - 2.6) + ' 100,' + (browY + 1) + '" stroke="' + c.hair.color + '" stroke-width="' + browH + '" fill="none" stroke-linecap="round"/>';
    // 볼
    s += '<ellipse cx="57" cy="74" rx="6.4" ry="3.6" fill="' + c.blush + '" opacity="0.55"/>';
    s += '<ellipse cx="103" cy="74" rx="6.4" ry="3.6" fill="' + c.blush + '" opacity="0.55"/>';
    // 입
    if (c.mouth === 'grin') {
      s += '<path d="M69,79 Q80,91 91,79 Q80,84 69,79 Z" fill="#8c3a3a"/>';
      s += '<path d="M69,79 Q80,83 91,79" stroke="#ffffff" stroke-width="2.2" fill="none"/>';
    } else if (c.mouth === 'open') {
      s += '<ellipse cx="80" cy="83" rx="7" ry="5.4" fill="#8c3a3a"/>';
      s += '<ellipse cx="80" cy="86" rx="4" ry="2.4" fill="#e8778a"/>';
    } else if (c.mouth === 'smirk') {
      s += '<path d="M71,81 Q81,87 90,78" stroke="#8c3a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    } else {
      s += '<path d="M72,80 Q80,86.5 88,80" stroke="#8c3a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    return s;
  }

  function headSVG(c) {
    var s = '';
    // 목
    s += '<rect x="74" y="84" width="12" height="12" rx="4" fill="' + c.skin + '"/>';
    // 귀
    s += '<circle cx="44" cy="64" r="6.4" fill="' + c.skin + '"/>';
    s += '<circle cx="116" cy="64" r="6.4" fill="' + c.skin + '"/>';
    s += '<circle cx="80" cy="58" r="36" fill="' + c.skin + '"/>';
    s += '<path d="M44,50 C52,26 66,18 80,18" stroke="#ffffff" stroke-opacity="0.22" stroke-width="4" fill="none" stroke-linecap="round"/>';
    s += faceSVG(c);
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
    s += hairBack(c, uid);
    s += headSVG(c);
    s += hairFront(c);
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

  /* ---------------- 해적선 ---------------- */
  function shipInner(opts) {
    opts = opts || {};
    var cid = nextUid('ship');
    var s = '';
    // 돛대
    s += '<rect x="150" y="26" width="7" height="126" rx="3" fill="#7a5230"/>';
    s += '<rect x="150" y="26" width="3" height="126" fill="#96683c"/>';
    // 큰 돛
    s += '<path d="M154,34 C210,44 224,96 210,124 L158,118 Z" fill="#f4ecd8"/>';
    s += '<path d="M154,34 C210,44 224,96 210,124 L158,118 Z" fill="none" stroke="#d9cbb0" stroke-width="2"/>';
    s += '<path d="M160,40 C196,50 208,90 200,112" stroke="#e3d8c0" stroke-width="2" fill="none"/>';
    // 해골 표식
    s += '<g transform="translate(178,70) scale(0.8)">' +
      '<circle cx="0" cy="0" r="14" fill="#1b2230"/>' +
      '<circle cx="-5" cy="-2" r="4" fill="#f4ecd8"/><circle cx="5" cy="-2" r="4" fill="#f4ecd8"/>' +
      '<path d="M-6,8 L-6,14 M0,9 L0,15 M6,8 L6,14" stroke="#f4ecd8" stroke-width="3" stroke-linecap="round"/>' +
      '<path d="M-12,18 L12,18" stroke="#f4ecd8" stroke-width="3"/>' +
      '</g>';
    // 깃발
    s += '<path d="M153,26 L196,32 L153,44 Z" fill="#141821"/>';
    s += '<circle cx="163" cy="33" r="3" fill="#f4ecd8"/>';
    // 캐릭터 (갑판 위)
    var scale = 0.72;
    var tx = 225 - 80 * scale;
    var ty = 152 - 146 * scale;
    s += '<g transform="translate(' + tx.toFixed(1) + ',' + ty.toFixed(1) + ') scale(' + scale + ')">' + characterInner(opts) + '</g>';
    // 선체
    s += '<path d="M56,146 L300,146 L276,190 Q180,206 80,190 Z" fill="#8a5a2f"/>';
    s += '<path d="M56,146 L300,146 L296,158 L60,158 Z" fill="#a9743f"/>';
    s += '<path d="M70,160 L286,160 L272,184 Q180,196 84,184 Z" fill="#6f4524"/>';
    s += '<circle cx="140" cy="172" r="7" fill="#f2c14e" stroke="#a8802f" stroke-width="2"/>';
    s += '<circle cx="200" cy="172" r="7" fill="#f2c14e" stroke="#a8802f" stroke-width="2"/>';
    s += '<path d="M296,146 Q320,150 318,138 Q306,142 296,138 Z" fill="#8a5a2f"/>';
    s += '<path d="M56,146 Q32,150 34,138 Q46,142 56,138 Z" fill="#8a5a2f"/>';
    // 난간
    s += '<rect x="62" y="140" width="232" height="6" rx="3" fill="#c9a24f"/>';
    // 파도
    s += '<path d="M0,190 Q28,178 56,190 T112,190 T168,190 T224,190 T280,190 T336,190 L336,210 L0,210 Z" fill="#123a5a" opacity="0.35"/>';
    s += '<path d="M0,196 Q28,186 56,196 T112,196 T168,196 T224,196 T280,196 T336,196 L336,210 L0,210 Z" fill="#0d2c46" opacity="0.35"/>';
    return s;
  }

  function shipSVG(opts) {
    return '<svg viewBox="0 0 340 210" xmlns="http://www.w3.org/2000/svg" class="ship-svg" aria-label="해적선">' +
      shipInner(opts) + '</svg>';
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
})();
