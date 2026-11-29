/* =========================================================
   characters.js — 오리지널 마스코트 6종
   모찌 · 코코 · 냥이 · 도리 · 퐁이 · 삐요
   (특정 작품의 캐릭터가 아닌, 이 앱만의 창작 캐릭터입니다)
   ========================================================= */
(function () {
  'use strict';

  var INK = '#5B4A42';

  var CHARS = {
    mochi: {
      defaultName: '모찌', tag: '곰', desc: '포근한 파스텔 블루 곰',
      c: {
        body: '#FFFDF8', body2: '#FDF3E6', line: '#E7D9C9', ear: '#D9EEFB',
        accent: '#9FD3F2', accent2: '#7FC0E8', blush: '#FFC2CF'
      }
    },
    coco: {
      defaultName: '코코', tag: '토끼', desc: '복숭아빛 긴 귀 토끼',
      c: {
        body: '#FFEDE1', body2: '#FFE0CF', line: '#F4CEB8', ear: '#FFC4D2',
        accent: '#FFAFC4', accent2: '#FF93AE', blush: '#FFA8B8'
      }
    },
    nyang: {
      defaultName: '냥이', tag: '고양이', desc: '라벤더빛 보들보들 고양이',
      c: {
        body: '#F4EEFF', body2: '#E9DFFF', line: '#D8C9F2', ear: '#FFD3E4',
        accent: '#B7A2F0', accent2: '#9A82E0', blush: '#FFB3CF', whisker: '#D9CBF2'
      }
    },
    dori: {
      defaultName: '도리', tag: '강아지', desc: '민트빛 쫑긋 처진 귀 강아지',
      c: {
        body: '#EAF9F1', body2: '#DCF3E7', line: '#C8E8D8', ear: '#B7E4CC',
        accent: '#7FD3AE', accent2: '#58BE91', blush: '#FFC0C8', spot: '#CDEFDE'
      }
    },
    pong: {
      defaultName: '퐁이', tag: '햄스터', desc: '크림빛 통통 볼 햄스터',
      c: {
        body: '#FFF8E8', body2: '#FBEECF', line: '#EBD9AE', ear: '#FFD9C2',
        accent: '#FFD68A', accent2: '#F2B95E', blush: '#FFB6C1'
      }
    },
    ppiyo: {
      defaultName: '삐요', tag: '병아리', desc: '레몬빛 삐약 병아리',
      c: {
        body: '#FFFBDA', body2: '#FFF3B0', line: '#EFE0A0', ear: '#FFE08A',
        accent: '#FFD166', accent2: '#F0B429', blush: '#FFB3C0'
      }
    }
  };

  var ORDER = ['mochi', 'coco', 'nyang', 'dori', 'pong', 'ppiyo'];

  /* ---------------- 공용 조각 ---------------- */
  function dot(cx, cy, r, fill) {
    return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/>';
  }

  function star(cx, cy, r, fill) {
    var p = '';
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + (Math.PI / 5) * i;
      var rad = i % 2 === 0 ? r : r * 0.45;
      p += (i === 0 ? 'M' : 'L') + (cx + Math.cos(ang) * rad).toFixed(2) + ' ' + (cy + Math.sin(ang) * rad).toFixed(2) + ' ';
    }
    return '<path d="' + p + 'Z" fill="' + fill + '"/>';
  }

  function eyes(mood) {
    var dark = INK;
    switch (mood) {
      case 'happy':
        return '' +
          '<path d="M44 47 q6 -7 12 0" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<path d="M66 47 q6 -7 12 0" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      case 'cheer':
        return '' +
          '<path d="M44 48 q6 -8 12 0" fill="none" stroke="' + dark + '" stroke-width="3.6" stroke-linecap="round"/>' +
          '<path d="M66 48 q6 -8 12 0" fill="none" stroke="' + dark + '" stroke-width="3.6" stroke-linecap="round"/>';
      case 'celebrate':
        return '' +
          star(50, 46, 7, '#FFB84D') +
          star(72, 44, 6.4, '#FFB84D');
      case 'think':
        return '' +
          dot(50, 47, 3.8, dark) +
          '<path d="M66 47 h12" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      case 'sad':
        return '' +
          '<path d="M44 49 q6 5 12 0" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>' +
          '<path d="M66 49 q6 5 12 0" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      case 'wink':
        return '' +
          dot(50, 47, 3.8, dark) +
          '<path d="M66 47 q6 -6 12 0" fill="none" stroke="' + dark + '" stroke-width="3.4" stroke-linecap="round"/>';
      default:
        return '' +
          dot(50, 47, 4.2, dark) +
          dot(72, 47, 4.2, dark) +
          '<circle cx="51.4" cy="45.6" r="1.3" fill="#fff"/>' +
          '<circle cx="73.4" cy="45.6" r="1.3" fill="#fff"/>';
    }
  }

  function mouth(mood) {
    var dark = INK;
    var tongue = '#F98396';
    switch (mood) {
      case 'cheer':
      case 'celebrate':
        return '<path d="M51 59 q9 13 18 0 q-9 5 -18 0Z" fill="' + tongue + '"/>' +
          '<path d="M51 59 q9 4 18 0" fill="none" stroke="' + dark + '" stroke-width="2.2" stroke-linecap="round"/>';
      case 'happy':
        return '<path d="M53 60 q7 7 14 0" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'think':
        return '<path d="M55 61 h10" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'sad':
        return '<path d="M54 63 q6 -6 12 0" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>';
      case 'wink':
        return '<path d="M53 60 q7 8 14 0" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>';
      default:
        return '<path d="M55 60 q5 5 10 0" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>';
    }
  }

  function blush(c, x1, x2, y, rx, ry) {
    x1 = x1 || 38; x2 = x2 || 84; y = y || 58; rx = rx || 7.5; ry = ry || 5;
    return '<ellipse cx="' + x1 + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + c.blush + '" opacity="0.75"/>' +
      '<ellipse cx="' + x2 + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + c.blush + '" opacity="0.75"/>';
  }

  function arms(mood, c) {
    if (mood === 'cheer' || mood === 'celebrate') {
      return '<ellipse cx="22" cy="64" rx="10.5" ry="7.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(-58 22 64)"/>' +
        '<ellipse cx="98" cy="64" rx="10.5" ry="7.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(58 98 64)"/>';
    }
    if (mood === 'sad') {
      return '<ellipse cx="24" cy="92" rx="10" ry="7.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(22 24 92)"/>' +
        '<ellipse cx="96" cy="92" rx="10" ry="7.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(-22 96 92)"/>';
    }
    return '<ellipse cx="25" cy="87" rx="10.5" ry="7.8" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(-18 25 87)"/>' +
      '<ellipse cx="95" cy="87" rx="10.5" ry="7.8" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.4" transform="rotate(18 95 87)"/>';
  }

  function wings(mood, c) {
    if (mood === 'cheer' || mood === 'celebrate') {
      return '<ellipse cx="23" cy="68" rx="9.5" ry="6.6" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.2" transform="rotate(-62 23 68)"/>' +
        '<ellipse cx="97" cy="68" rx="9.5" ry="6.6" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.2" transform="rotate(62 97 68)"/>';
    }
    return '<ellipse cx="30" cy="84" rx="8.5" ry="11" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.2" transform="rotate(16 30 84)"/>' +
      '<ellipse cx="90" cy="84" rx="8.5" ry="11" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.2" transform="rotate(-16 90 84)"/>';
  }

  function extras(mood) {
    var out = '';
    if (mood === 'think') {
      out += '<g class="ch-bubble">' +
        '<circle cx="102" cy="28" r="13" fill="#fff" stroke="#E7D9C9" stroke-width="2"/>' +
        '<text x="102" y="34" text-anchor="middle" font-size="16" font-weight="800" fill="#8A7A70">?</text>' +
        '</g>';
    }
    if (mood === 'celebrate') {
      out += star(18, 34, 6, '#FFD166') + star(104, 44, 5, '#FFB3C7') + star(30, 12, 4.4, '#9FD3F2') +
        '<circle cx="97" cy="16" r="3" fill="#FFB3C7"/><circle cx="13" cy="60" r="2.6" fill="#B7E4C7"/>';
    }
    if (mood === 'sad') {
      out += '<path d="M94 40 q5 7 0 11 q-5 -4 0 -11Z" fill="#9FD3F2" opacity="0.9"/>';
    }
    if (mood === 'cheer') {
      out += '<path d="M12 46 l3 6 -6 -2z" fill="#FFD166"/>' +
        '<path d="M108 52 l3 6 -6 -2z" fill="#FFB3C7"/>';
    }
    return out;
  }

  var SHADOW = '<ellipse cx="60" cy="108" rx="30" ry="6" fill="' + INK + '" opacity="0.07"/>';

  /* ---------------- 모찌 : 파스텔 블루 곰 ---------------- */
  function mochi(mood) {
    var c = CHARS.mochi.c;
    return '' +
      SHADOW +
      '<ellipse cx="33" cy="27" rx="13" ry="13.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="87" cy="27" rx="13" ry="13.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="33" cy="28" rx="7" ry="7.5" fill="' + c.ear + '"/>' +
      '<ellipse cx="87" cy="28" rx="7" ry="7.5" fill="' + c.ear + '"/>' +
      arms(mood, c) +
      '<ellipse cx="60" cy="82" rx="33" ry="27" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="20" ry="16" fill="' + c.body2 + '" opacity="0.85"/>' +
      '<path d="M30 70 q30 12 60 0 q2 7 -2 10 q-28 9 -56 0 q-4 -3 -2 -10Z" fill="' + c.accent + '"/>' +
      '<path d="M30 70 q30 12 60 0" fill="none" stroke="' + c.accent2 + '" stroke-width="2" opacity="0.7"/>' +
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="24" ry="19" fill="#FFF9F0" opacity="0.65"/>' +
      blush(c) +
      eyes(mood) +
      mouth(mood) +
      extras(mood);
  }

  /* ---------------- 코코 : 복숭아빛 토끼 ---------------- */
  function coco(mood) {
    var c = CHARS.coco.c;
    return '' +
      SHADOW +
      '<ellipse cx="41" cy="18" rx="9.5" ry="21" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(-9 41 18)"/>' +
      '<ellipse cx="79" cy="18" rx="9.5" ry="21" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(9 79 18)"/>' +
      '<ellipse cx="41" cy="19" rx="5" ry="14" fill="' + c.ear + '" transform="rotate(-9 41 19)"/>' +
      '<ellipse cx="79" cy="19" rx="5" ry="14" fill="' + c.ear + '" transform="rotate(9 79 19)"/>' +
      arms(mood, c) +
      '<ellipse cx="60" cy="82" rx="33" ry="27" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="20" ry="16" fill="#FFF7F1" opacity="0.9"/>' +
      '<path d="M33 71 q27 10 54 0" fill="none" stroke="' + c.accent + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="76" r="5.2" fill="' + c.accent2 + '"/>' +
      '<circle cx="60" cy="76" r="2" fill="#fff" opacity="0.75"/>' +
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="24" ry="19" fill="#FFF9F5" opacity="0.6"/>' +
      blush(c) +
      eyes(mood) +
      mouth(mood) +
      '<g transform="translate(88 26) rotate(18)">' +
      '<path d="M0 0 q-11 -8 -13 1 q2 9 13 4Z" fill="' + c.accent2 + '"/>' +
      '<path d="M0 0 q11 -8 13 1 q-2 9 -13 4Z" fill="' + c.accent + '"/>' +
      '<circle cx="0" cy="2.5" r="3.4" fill="#FF7C9C"/>' +
      '</g>' +
      extras(mood);
  }

  /* ---------------- 냥이 : 라벤더 고양이 ---------------- */
  function nyang(mood) {
    var c = CHARS.nyang.c;
    return '' +
      SHADOW +
      '<path d="M92 96 q17 -3 15 -18 q-1 -8 -9 -9" fill="none" stroke="' + c.body + '" stroke-width="11" stroke-linecap="round"/>' +
      '<path d="M92 96 q17 -3 15 -18 q-1 -8 -9 -9" fill="none" stroke="' + c.accent + '" stroke-width="2.6" stroke-linecap="round" opacity="0.5"/>' +
      '<path d="M31 33 L34 9 L53 23 Z" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M89 33 L86 9 L67 23 Z" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" stroke-linejoin="round"/>' +
      '<path d="M37.5 28 L38.8 16.5 L47 24.5 Z" fill="' + c.ear + '"/>' +
      '<path d="M82.5 28 L81.2 16.5 L73 24.5 Z" fill="' + c.ear + '"/>' +
      arms(mood, c) +
      '<ellipse cx="60" cy="82" rx="32" ry="27" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="89" rx="19" ry="15" fill="' + c.body2 + '" opacity="0.9"/>' +
      '<path d="M31 70 q29 11 58 0" fill="none" stroke="' + c.accent + '" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="60" cy="77" r="5.2" fill="#FFD166" stroke="#E7B84A" stroke-width="1.4"/>' +
      '<circle cx="58.8" cy="75.4" r="1.5" fill="#FFF7E0"/>' +
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="23" ry="18" fill="#FFFAFE" opacity="0.6"/>' +
      '<path d="M23 55 h10 M22 61 h10 M24 67 h9" fill="none" stroke="' + c.whisker + '" stroke-width="1.9" stroke-linecap="round"/>' +
      '<path d="M97 55 h-10 M98 61 h-10 M96 67 h-9" fill="none" stroke="' + c.whisker + '" stroke-width="1.9" stroke-linecap="round"/>' +
      blush(c, 36, 84, 60, 6.4, 4.4) +
      eyes(mood) +
      '<path d="M56 54.4 h8 l-4 5.2 Z" fill="#FF9FBB"/>' +
      mouth(mood) +
      extras(mood);
  }

  /* ---------------- 도리 : 민트 강아지 ---------------- */
  function dori(mood) {
    var c = CHARS.dori.c;
    return '' +
      SHADOW +
      '<ellipse cx="27" cy="50" rx="11.5" ry="23" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(12 27 50)"/>' +
      '<ellipse cx="93" cy="50" rx="11.5" ry="23" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(-12 93 50)"/>' +
      '<ellipse cx="27" cy="52" rx="5.5" ry="15" fill="' + c.ear + '" transform="rotate(12 27 52)"/>' +
      '<ellipse cx="93" cy="52" rx="5.5" ry="15" fill="' + c.ear + '" transform="rotate(-12 93 52)"/>' +
      arms(mood, c) +
      '<ellipse cx="60" cy="82" rx="32" ry="26" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="19" ry="15" fill="' + c.body2 + '" opacity="0.9"/>' +
      '<path d="M36 71 q24 8 48 0 q-8 15 -24 15 q-16 0 -24 -15Z" fill="' + c.accent + '"/>' +
      '<path d="M36 71 q24 8 48 0" fill="none" stroke="' + c.accent2 + '" stroke-width="2" opacity="0.7"/>' +
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="77" cy="38" rx="11" ry="9.5" fill="' + c.spot + '" opacity="0.95"/>' +
      '<ellipse cx="60" cy="60" rx="22" ry="17" fill="#FFFDF8" opacity="0.6"/>' +
      '<ellipse cx="60" cy="61" rx="17" ry="12" fill="#FFFDF6" opacity="0.95"/>' +
      blush(c) +
      '<ellipse cx="60" cy="55" rx="4.6" ry="3.6" fill="#6E5A4C"/>' +
      '<ellipse cx="58.6" cy="54" rx="1.4" ry="1" fill="#fff" opacity="0.7"/>' +
      eyes(mood) +
      mouth(mood) +
      extras(mood);
  }

  /* ---------------- 퐁이 : 크림 햄스터 ---------------- */
  function pong(mood) {
    var c = CHARS.pong.c;
    return '' +
      SHADOW +
      '<circle cx="44" cy="23" r="9.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<circle cx="76" cy="23" r="9.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<circle cx="44" cy="23" r="4.6" fill="' + c.ear + '"/>' +
      '<circle cx="76" cy="23" r="4.6" fill="' + c.ear + '"/>' +
      arms(mood, c) +
      '<ellipse cx="60" cy="82" rx="33" ry="26" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="21" ry="16" fill="' + c.body2 + '" opacity="0.9"/>' +
      '<g transform="translate(60 92)">' +
      '<ellipse rx="4.2" ry="6" fill="#D9A45E" stroke="#B9873F" stroke-width="1.4"/>' +
      '<path d="M0 -5.6 v11.2" stroke="#B9873F" stroke-width="1.2" stroke-linecap="round"/>' +
      '</g>' +
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="35" cy="61" rx="12" ry="10" fill="#FFF1C9" opacity="0.95"/>' +
      '<ellipse cx="85" cy="61" rx="12" ry="10" fill="#FFF1C9" opacity="0.95"/>' +
      '<ellipse cx="60" cy="58" rx="20" ry="15" fill="#FFFCF0" opacity="0.55"/>' +
      blush(c, 33, 87, 66, 5.4, 3.6) +
      eyes(mood) +
      dot(60, 55.5, 2.3, '#8A6A58') +
      mouth(mood) +
      '<path d="M56 19 q2 -7 8 -8 q-2 5 3 6" fill="none" stroke="' + c.line + '" stroke-width="3" stroke-linecap="round"/>' +
      extras(mood);
  }

  /* ---------------- 삐요 : 레몬 병아리 ---------------- */
  function ppiyo(mood) {
    var c = CHARS.ppiyo.c;
    var beak = (mood === 'cheer' || mood === 'celebrate')
      ? '<path d="M55 56 h10 l-5 10 Z" fill="#FFB347" stroke="#EFA93C" stroke-width="1.5" stroke-linejoin="round"/>'
      : '<path d="M55 56 h10 l-5 6.4 Z" fill="#FFC15E" stroke="#EFA93C" stroke-width="1.5" stroke-linejoin="round"/>';
    return '' +
      SHADOW +
      '<path d="M57 21 q-4 -9 3 -13 M60 20 q0 -9 6 -12" fill="none" stroke="' + c.accent2 + '" stroke-width="3" stroke-linecap="round"/>' +
      wings(mood, c) +
      '<ellipse cx="60" cy="86" rx="27" ry="20" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="92" rx="16" ry="12" fill="#FFFDF0" opacity="0.9"/>' +
      '<path d="M52 105 l-5 5 M52 106 l4 5" stroke="' + c.accent2 + '" stroke-width="2.8" stroke-linecap="round"/>' +
      '<path d="M68 105 l5 5 M68 106 l-4 5" stroke="' + c.accent2 + '" stroke-width="2.8" stroke-linecap="round"/>' +
      '<circle cx="60" cy="51" r="31" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="22" ry="17" fill="#FFFEF2" opacity="0.6"/>' +
      blush(c, 38, 82, 61, 6.4, 4.2) +
      eyes(mood) +
      beak +
      (mood === 'sad' ? '<path d="M57 66 q3 -3 6 0" fill="none" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>' : '') +
      extras(mood);
  }

  var DRAW = { mochi: mochi, coco: coco, nyang: nyang, dori: dori, pong: pong, ppiyo: ppiyo };
  var MOODS = ['default', 'happy', 'cheer', 'celebrate', 'think', 'sad', 'wink'];

  function has(id) { return !!(id && CHARS[id]); }

  /* 꾸미기 아이템: 캐릭터 뒤(배경·망토 등) → 캐릭터 → 앞(모자·얼굴 등) */
  function layersOf(equipped) {
    if (!equipped || !window.Shop) return { back: '', front: '' };
    try { return window.Shop.layers(equipped); } catch (e) { return { back: '', front: '' }; }
  }

  function svg(id, mood, equipped) {
    if (!has(id)) id = 'mochi';
    if (MOODS.indexOf(mood) < 0) mood = 'default';
    var label = CHARS[id].defaultName;
    var eq = layersOf(equipped);
    return '<svg class="char-svg char-' + id + ' char-' + mood + '" viewBox="0 0 120 120" role="img" aria-label="' + label + '">' +
      eq.back + DRAW[id](mood) + eq.front + '</svg>';
  }

  function name(id) {
    return has(id) ? CHARS[id].defaultName : CHARS.mochi.defaultName;
  }

  function list() {
    return ORDER.map(function (id) {
      return {
        id: id,
        defaultName: CHARS[id].defaultName,
        desc: CHARS[id].desc,
        tag: CHARS[id].tag
      };
    });
  }

  window.Chars = {
    svg: svg,
    name: name,
    has: has,
    list: list,
    ids: ORDER.slice(),
    moods: MOODS.slice()
  };
})();
