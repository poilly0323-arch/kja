/* =========================================================
   characters.js — 오리지널 마스코트 '모찌' & '코코'
   (특정 작품의 캐릭터가 아닌, 이 앱만의 창작 캐릭터입니다)
   ========================================================= */
(function () {
  'use strict';

  var COLORS = {
    mochi: {
      body: '#FFFDF8',
      body2: '#FDF3E6',
      line: '#E7D9C9',
      ear: '#D9EEFB',
      accent: '#9FD3F2',
      accent2: '#7FC0E8',
      blush: '#FFC2CF'
    },
    coco: {
      body: '#FFEDE1',
      body2: '#FFE0CF',
      line: '#F4CEB8',
      ear: '#FFC4D2',
      accent: '#FFAFC4',
      accent2: '#FF93AE',
      blush: '#FFA8B8'
    }
  };

  function eyes(mood, c) {
    var dark = '#5B4A42';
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

  function mouth(mood) {
    var dark = '#5B4A42';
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

  function blush(c) {
    return '<ellipse cx="38" cy="58" rx="7.5" ry="5" fill="' + c.blush + '" opacity="0.75"/>' +
      '<ellipse cx="84" cy="58" rx="7.5" ry="5" fill="' + c.blush + '" opacity="0.75"/>';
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

  function extras(id, mood, c) {
    var out = '';
    if (mood === 'think') {
      out += '<g class="ch-bubble">' +
        '<circle cx="100" cy="30" r="13" fill="#fff" stroke="' + c.line + '" stroke-width="2"/>' +
        '<text x="100" y="36" text-anchor="middle" font-size="16" font-weight="800" fill="#8A7A70">?</text>' +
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

  function mochi(mood) {
    var c = COLORS.mochi;
    return '' +
      '<ellipse cx="60" cy="108" rx="30" ry="6" fill="#5B4A42" opacity="0.07"/>' +
      /* ears */
      '<ellipse cx="33" cy="27" rx="13" ry="13.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="87" cy="27" rx="13" ry="13.5" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="33" cy="28" rx="7" ry="7.5" fill="' + c.ear + '"/>' +
      '<ellipse cx="87" cy="28" rx="7" ry="7.5" fill="' + c.ear + '"/>' +
      arms(mood, c) +
      /* body */
      '<ellipse cx="60" cy="82" rx="33" ry="27" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="20" ry="16" fill="' + c.body2 + '" opacity="0.85"/>' +
      /* scarf */
      '<path d="M30 70 q30 12 60 0 q2 7 -2 10 q-28 9 -56 0 q-4 -3 -2 -10Z" fill="' + c.accent + '"/>' +
      '<path d="M30 70 q30 12 60 0" fill="none" stroke="' + c.accent2 + '" stroke-width="2" opacity="0.7"/>' +
      /* head */
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="24" ry="19" fill="#FFF9F0" opacity="0.65"/>' +
      blush(c) +
      eyes(mood, c) +
      mouth(mood) +
      extras('mochi', mood, c);
  }

  function coco(mood) {
    var c = COLORS.coco;
    return '' +
      '<ellipse cx="60" cy="108" rx="30" ry="6" fill="#5B4A42" opacity="0.07"/>' +
      /* long ears */
      '<ellipse cx="41" cy="18" rx="9.5" ry="21" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(-9 41 18)"/>' +
      '<ellipse cx="79" cy="18" rx="9.5" ry="21" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6" transform="rotate(9 79 18)"/>' +
      '<ellipse cx="41" cy="19" rx="5" ry="14" fill="' + c.ear + '" transform="rotate(-9 41 19)"/>' +
      '<ellipse cx="79" cy="19" rx="5" ry="14" fill="' + c.ear + '" transform="rotate(9 79 19)"/>' +
      arms(mood, c) +
      /* body */
      '<ellipse cx="60" cy="82" rx="33" ry="27" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="88" rx="20" ry="16" fill="#FFF7F1" opacity="0.9"/>' +
      /* collar */
      '<path d="M33 71 q27 10 54 0" fill="none" stroke="' + c.accent + '" stroke-width="4.5" stroke-linecap="round"/>' +
      '<circle cx="60" cy="76" r="5.2" fill="' + c.accent2 + '"/>' +
      '<circle cx="60" cy="76" r="2" fill="#fff" opacity="0.75"/>' +
      /* head */
      '<circle cx="60" cy="50" r="33" fill="' + c.body + '" stroke="' + c.line + '" stroke-width="2.6"/>' +
      '<ellipse cx="60" cy="60" rx="24" ry="19" fill="#FFF9F5" opacity="0.6"/>' +
      blush(c) +
      eyes(mood, c) +
      mouth(mood) +
      /* bow */
      '<g transform="translate(88 26) rotate(18)">' +
      '<path d="M0 0 q-11 -8 -13 1 q2 9 13 4Z" fill="' + c.accent2 + '"/>' +
      '<path d="M0 0 q11 -8 13 1 q-2 9 -13 4Z" fill="' + c.accent + '"/>' +
      '<circle cx="0" cy="2.5" r="3.4" fill="#FF7C9C"/>' +
      '</g>' +
      extras('coco', mood, c);
  }

  function svg(id, mood) {
    mood = mood || 'idle';
    var inner = id === 'coco' ? coco(mood) : mochi(mood);
    var label = id === 'coco' ? '코코' : '모찌';
    return '<svg class="char-svg char-' + mood + '" viewBox="0 0 120 120" role="img" aria-label="' + label + '">' + inner + '</svg>';
  }

  function name(id) {
    return id === 'coco' ? '코코' : '모찌';
  }

  window.Chars = { svg: svg, name: name, ids: ['mochi', 'coco'] };
})();
