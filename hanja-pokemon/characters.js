/* characters.js — 한자몬 트레이너: 오리지널 몬스터 8종(3단계 진화) · 트레이너 캠프 · 캡슐볼 · 체육관 관장 · 배지 SVG
   저작권 안전: 실제 포켓몬의 이름·이미지를 쓰지 않고, 이 앱을 위해 새로 그린 도형 캐릭터입니다.
   몬스터는 120×120 캔버스, 캠프는 360×220 캔버스 기준입니다. */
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
  var EYE = '#3d3348';

  /* ---------------- 몬스터 8종 ---------------- */
  var MONSTERS = [
    {
      id: 'pyto', name: '파이토', attr: '불', attrColor: '#ff8a4c', emoji: '🔥',
      names: ['파이토', '파이룬', '이그니토'],
      role: '불꽃꼬마', skill: '불꽃 콧김', tag: '꼬리 불꽃이 파닥파닥',
      desc: '꼬리 끝 불꽃으로 마음을 밝히는 불꽃꼬마. 간식을 주면 코에서 작은 연기가 나요.',
      c1: '#ff9d5c', c2: '#f4713a', c3: '#ffe08a', belly: '#ffdfae', cheek: '#ff6d7f'
    },
    {
      id: 'purin', name: '푸링', attr: '물', attrColor: '#3fa8ea', emoji: '💧',
      names: ['푸링', '푸르미', '아쿠아루'],
      role: '물방울 요정', skill: '방울 물대포', tag: '물방울이 동글동글',
      desc: '머리 위 물방울로 날씨를 읽는 물방울 요정. 비 오는 날엔 더 신나요.',
      c1: '#82cdf2', c2: '#4a9fd6', c3: '#d8f4ff', belly: '#dff4ff', cheek: '#ff9fb4'
    },
    {
      id: 'ripi', name: '리피', attr: '풀', attrColor: '#54b96b', emoji: '🌿',
      names: ['리피', '리피나', '포레피아'],
      role: '새싹 몬스터', skill: '덩굴 휘두르기', tag: '머리 새싹이 쑥쑥',
      desc: '머리 위 새싹이 기분을 말해 주는 풀 몬스터. 기분이 좋으면 잎이 반짝여요.',
      c1: '#9adf84', c2: '#5fb85e', c3: '#e7ffb0', belly: '#e9ffd2', cheek: '#ff9fb4'
    },
    {
      id: 'pico', name: '피코', attr: '전기', attrColor: '#f5c227', emoji: '⚡',
      names: ['피코', '피코볼트', '볼테론'],
      role: '번개볼트', skill: '찌릿 번개',
      tag: '볼이 스파크 톡톡',
      desc: '뺨의 볼에서 지지직 전기가 튀는 장난꾸러기. 신나면 꼬리가 번개 모양이 돼요.',
      c1: '#ffe066', c2: '#e8b41f', c3: '#fff6b8', belly: '#fff3b0', cheek: '#ff7a5c'
    },
    {
      id: 'haru', name: '하루', attr: '바람', attrColor: '#7cc4d8', emoji: '🍃',
      names: ['하루', '하루윈드', '스톰윈'],
      role: '바람솜', skill: '솜바람 회오리', tag: '둥실둥실 바람타기',
      desc: '솜사탕 같은 몸으로 바람을 타는 몬스터. 하품하면 작은 회오리가 생겨요.',
      c1: '#d4eef6', c2: '#9cc9db', c3: '#ffffff', belly: '#f2fcff', cheek: '#ffb3c7'
    },
    {
      id: 'dolkong', name: '돌콩', attr: '바위', attrColor: '#a68a6d', emoji: '🪨',
      names: ['돌콩', '돌멩군', '록티탄'],
      role: '자갈 몬스터', skill: '돌덩이 굴리기', tag: '단단한 돌멩이 몸',
      desc: '돌처럼 단단하지만 마음은 콩처럼 여린 바위 몬스터. 쓰다듬으면 돌이 따뜻해져요.',
      c1: '#c2a583', c2: '#97795a', c3: '#f0dcc0', belly: '#e8d6bd', cheek: '#e58a7a'
    },
    {
      id: 'seori', name: '서리', attr: '얼음', attrColor: '#8fd6e8', emoji: '❄️',
      names: ['서리', '서리나', '빙하루'],
      role: '눈송이 요정', skill: '눈보라 숨결', tag: '눈송이가 사르르',
      desc: '숨을 불면 눈송이가 피어나는 얼음 요정. 손을 잡으면 시원해요.',
      c1: '#c3ecf7', c2: '#8ccfe2', c3: '#ffffff', belly: '#eafaff', cheek: '#ffa8c0'
    },
    {
      id: 'luna', name: '루나', attr: '별', attrColor: '#a98ce0', emoji: '⭐',
      names: ['루나', '루나미', '스텔루나'],
      role: '별가루 몬스터', skill: '별빛 샤워', tag: '반짝반짝 별가루',
      desc: '밤하늘 별가루를 모으는 몬스터. 기뻐하면 주변에 작은 별이 떠다녀요.',
      c1: '#c9b3ee', c2: '#9b7fd4', c3: '#fff0a8', belly: '#efe4ff', cheek: '#ff9fc0'
    }
  ];

  function monsterById(id) {
    for (var i = 0; i < MONSTERS.length; i++) if (MONSTERS[i].id === id) return MONSTERS[i];
    return MONSTERS[0];
  }
  function stageName(id, stage) {
    var m = monsterById(id);
    var s = Math.max(1, Math.min(3, stage || 1));
    return m.names[s - 1];
  }

  /* ---------------- 몬스터 얼굴 ---------------- */
  function eyesPair(mood, ey) {
    var out = '';
    function ball(x) {
      return '<ellipse cx="' + x + '" cy="' + ey + '" rx="4.6" ry="5.4" fill="' + EYE + '"/>' +
        '<circle cx="' + n1(x + 1.7) + '" cy="' + n1(ey - 2.2) + '" r="1.8" fill="#fff"/>' +
        '<circle cx="' + n1(x - 1.5) + '" cy="' + n1(ey + 2.4) + '" r="0.9" fill="#fff" opacity="0.75"/>';
    }
    function arc(x) {
      return '<path d="M' + n1(x - 4.4) + ' ' + ey + ' q4.4 -6 8.8 0" stroke="' + EYE + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>';
    }
    function line(x) {
      return '<path d="M' + n1(x - 4.2) + ' ' + ey + ' q4.2 4 8.4 0" stroke="' + EYE + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    }
    function heart(x) {
      return '<path d="M' + x + ' ' + n1(ey + 3.6) + ' c-5 -4.4 -5.6 -8 -2.8 -9.4 c1.4 -0.7 2.8 0.7 2.8 2.1 c0 -1.4 1.4 -2.8 2.8 -2.1 c2.8 1.4 2.2 5 -2.8 9.4 z" fill="#ff6f91"/>';
    }
    if (mood === 'joy') return arc(49) + arc(71);
    if (mood === 'sleep') return line(49) + line(71);
    if (mood === 'love') return heart(49) + heart(71);
    if (mood === 'wink') return arc(49) + ball(71);
    if (mood === 'battle') return '<path d="M44 53 l10 4 M54 53 l-10 4" stroke="' + EYE + '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M66 53 l10 4 M76 53 l-10 4" stroke="' + EYE + '" stroke-width="2.6" stroke-linecap="round"/>';
    return ball(49) + ball(71);
  }

  function mouth(mood) {
    if (mood === 'joy') return '<path d="M54 66 q6 7 12 0 q-6 5 -12 0 z" fill="#d95c76"/>';
    if (mood === 'battle') return '<path d="M53 65 q7 8 14 0 q-7 6 -14 0 z" fill="#b4465f"/>';
    if (mood === 'sleep') return '<ellipse cx="60" cy="67" rx="2" ry="2.4" fill="#d95c76"/>';
    if (mood === 'love') return '<path d="M55 65 q5 6 10 0" stroke="#d95c76" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return '<path d="M55 66 q5 4 10 0" stroke="#b8596e" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
  }

  /* ---------------- 종류별 귀·꼬리·장식 ---------------- */
  function headGear(m) {
    var id = m.id;
    if (id === 'pyto') {
      return '<path d="M46 30 q-2 -14 8 -18 q3 9 -1 15 z" fill="' + m.c2 + '"/>' +
        '<path d="M74 30 q2 -14 -8 -18 q-3 9 1 15 z" fill="' + m.c2 + '"/>' +
        '<path d="M52 30 q-1 -8 4 -12 q2 6 0 10 z" fill="' + m.c3 + '"/>';
    }
    if (id === 'purin') {
      return '<path d="M60 26 q-9 10 0 16 q9 -6 0 -16 z" fill="' + m.c3 + '" stroke="' + m.c2 + '" stroke-width="1.6"/>' +
        '<circle cx="60" cy="30" r="2.4" fill="#ffffff" opacity="0.9"/>';
    }
    if (id === 'ripi') {
      return '<path d="M58 28 q-12 -8 -16 -20 q13 0 18 15 z" fill="#66c96f" stroke="#3f9a4c" stroke-width="1.6"/>' +
        '<path d="M62 28 q12 -8 16 -20 q-13 0 -18 15 z" fill="#8bdc86" stroke="#3f9a4c" stroke-width="1.6"/>' +
        '<path d="M60 30 v-10" stroke="#3f9a4c" stroke-width="1.6"/>';
    }
    if (id === 'pico') {
      return '<path d="M44 32 q4 -16 14 -18 q-4 8 0 12 z" fill="' + m.c2 + '" stroke="#c99a12" stroke-width="1.4"/>' +
        '<path d="M76 32 q-4 -16 -14 -18 q4 8 0 12 z" fill="' + m.c2 + '" stroke="#c99a12" stroke-width="1.4"/>' +
        '<path d="M60 26 l-5 8 h6 l-3 7 9 -10 h-6 z" fill="#fff6b8" stroke="#d9a800" stroke-width="1"/>';
    }
    if (id === 'haru') {
      return '<path d="M38 34 q-6 -12 4 -14 q2 8 8 10 z" fill="#ffffff" opacity="0.95"/>' +
        '<path d="M82 34 q6 -12 -4 -14 q-2 8 -8 10 z" fill="#ffffff" opacity="0.95"/>' +
        '<path d="M50 28 q-4 -10 4 -12 q1 7 6 9 z" fill="#f2fcff"/>';
    }
    if (id === 'dolkong') {
      return '<path d="M38 34 l6 -12 7 8 5 -12 6 12 8 -8 4 14 z" fill="' + m.c2 + '" stroke="#7d6248" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="50" cy="34" r="2" fill="#7d6248" opacity="0.6"/>';
    }
    if (id === 'seori') {
      return '<path d="M44 30 l-6 -16 12 8 z" fill="' + m.c3 + '" stroke="' + m.c2 + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M76 30 l6 -16 -12 8 z" fill="' + m.c3 + '" stroke="' + m.c2 + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M60 24 l3 6 -3 6 -3 -6 z" fill="#ffffff" opacity="0.95"/>';
    }
    if (id === 'luna') {
      return '<path d="M60 10 l4 9 10 1 -7 7 2 10 -9 -5 -9 5 2 -10 -7 -7 10 -1 z" fill="' + m.c3 + '" stroke="' + m.c2 + '" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="60" cy="24" r="3" fill="#fff8d6"/>';
    }
    return '';
  }

  function tailFor(m, stage) {
    var id = m.id, c1 = m.c1, c2 = m.c2, c3 = m.c3;
    if (id === 'pyto') {
      return '<path d="M84 88 q14 -4 12 -16 q8 2 9 -8 q6 8 -2 14 q6 4 -2 10 q-4 8 -17 8 z" fill="' + c2 + '" stroke="#d95a24" stroke-width="1.6"/>' +
        '<path d="M95 66 q5 -2 5 -7 q4 4 -1 8 z" fill="' + c3 + '"/>';
    }
    if (id === 'purin') {
      return '<path d="M84 84 q16 -6 14 8 q-2 12 -16 8" fill="none" stroke="' + c2 + '" stroke-width="5" stroke-linecap="round"/>' +
        '<circle cx="98" cy="78" r="5" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="1.4"/>' +
        '<circle cx="104" cy="90" r="3.4" fill="#ffffff" opacity="0.85"/>';
    }
    if (id === 'ripi') {
      return '<path d="M84 88 q14 4 16 -8" fill="none" stroke="#4f9e51" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M96 74 q-6 -10 2 -14 q7 8 -2 14 z" fill="#8bdc86" stroke="#3f9a4c" stroke-width="1.4"/>';
    }
    if (id === 'pico') {
      return '<path d="M84 86 l10 2 -4 6 12 2 -4 5 10 3 -18 4 -8 -8 z" fill="' + c2 + '" stroke="#c99a12" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    if (id === 'haru') {
      return '<path d="M84 90 q12 10 22 0 q-4 12 -14 12 q-10 0 -8 -12 z" fill="#ffffff" opacity="0.9"/>' +
        '<path d="M90 96 q8 6 14 0" stroke="' + c2 + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    }
    if (id === 'dolkong') {
      return '<path d="M84 90 l16 -2 -2 10 -12 4 z" fill="' + c2 + '" stroke="#7d6248" stroke-width="1.6" stroke-linejoin="round"/>';
    }
    if (id === 'seori') {
      return '<path d="M86 86 l10 -4 4 8 -8 6 -10 -4 z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="1.4"/>' +
        '<path d="M96 82 l2 6 M92 90 l6 -2" stroke="' + c2 + '" stroke-width="1.2"/>';
    }
    if (id === 'luna') {
      return '<path d="M88 84 q10 -8 14 0 q-6 2 -4 8 q-8 0 -10 -8 z" fill="' + c3 + '" stroke="' + c2 + '" stroke-width="1.4"/>';
    }
    return '';
  }

  function wingsFor(m, stage) {
    if (stage < 3) return '';
    if (m.id === 'luna' || m.id === 'haru' || m.id === 'seori') {
      return '<path d="M32 70 q-22 -18 -24 4 q10 2 12 12 q6 -8 14 -6 z" fill="' + m.c3 + '" opacity="0.85" stroke="' + m.c2 + '" stroke-width="1.4"/>' +
        '<path d="M88 70 q22 -18 24 4 q-10 2 -12 12 q-6 -8 -14 -6 z" fill="' + m.c3 + '" opacity="0.85" stroke="' + m.c2 + '" stroke-width="1.4"/>';
    }
    return '';
  }

  function monsterInner(m, stage, mood, hanja) {
    var s = stage === 1 ? 0.9 : stage === 3 ? 1.06 : 1;
    var out = '<ellipse cx="60" cy="108" rx="30" ry="5" fill="#3d3348" opacity="0.12"/>';
    if (stage === 3) {
      out += '<circle cx="60" cy="66" r="46" fill="' + m.c3 + '" opacity="0.16"/>' +
        '<circle cx="60" cy="66" r="38" fill="none" stroke="' + m.c3 + '" stroke-width="1.4" opacity="0.5" stroke-dasharray="4 5"/>';
    }
    out += '<g transform="translate(60 66) scale(' + s + ') translate(-60 -66)">';
    out += tailFor(m, stage);
    out += wingsFor(m, stage);
    out += '<ellipse cx="60" cy="84" rx="27" ry="21" fill="' + m.c1 + '" stroke="' + m.c2 + '" stroke-width="2"/>';
    out += '<ellipse cx="60" cy="88" rx="16" ry="11" fill="' + (m.belly || sh(m.c1, 0.35)) + '" opacity="0.95"/>';
    out += '<circle cx="60" cy="52" r="26" fill="' + m.c1 + '" stroke="' + m.c2 + '" stroke-width="2"/>';
    out += headGear(m);
    if (stage === 1) {
      out += '<path d="M40 34 q20 8 40 0 l-3 -8 q-17 5 -34 0 z" fill="#fffaf0" stroke="#e0d3c0" stroke-width="1.6"/>';
    }
    out += '<ellipse cx="41" cy="62" rx="5" ry="3.2" fill="' + m.cheek + '" opacity="0.75"/>' +
      '<ellipse cx="79" cy="62" rx="5" ry="3.2" fill="' + m.cheek + '" opacity="0.75"/>';
    out += eyesPair(mood, 53);
    out += mouth(mood);
    if (m.id === 'pico') {
      out += '<path d="M34 60 l-6 -3 4 -3 -6 -4" stroke="' + m.cheek + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>' +
        '<path d="M86 60 l6 -3 -4 -3 6 -4" stroke="' + m.cheek + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    }
    if (m.id === 'dolkong') {
      out += '<path d="M46 78 q6 -4 12 0" stroke="#7d6248" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '<circle cx="74" cy="80" r="3" fill="#7d6248" opacity="0.35"/>';
    }
    if (hanja) {
      out += '<text x="60" y="94" text-anchor="middle" font-size="17" font-weight="700" fill="#4a3c2a" opacity="0.86" font-family="\'Noto Serif KR\',serif">' + hanja + '</text>';
    }
    if (stage === 3) {
      out += '<path d="M22 40 l1.8 3.6 4 0.6 -2.9 2.8 0.7 4 -3.6 -1.9 -3.6 1.9 0.7 -4 -2.9 -2.8 4 -0.6 z" fill="' + m.c3 + '" opacity="0.9"/>' +
        '<path d="M98 52 l1.4 2.8 3.2 0.5 -2.3 2.2 0.5 3.2 -2.8 -1.5 -2.8 1.5 0.5 -3.2 -2.3 -2.2 3.2 -0.5 z" fill="' + m.c3 + '" opacity="0.8"/>';
    }
    out += '</g>';
    return out;
  }

  function monsterSVG(opts) {
    opts = opts || {};
    var m = monsterById(opts.id);
    var stage = Math.max(1, Math.min(3, opts.stage || 1));
    var size = opts.size || 120;
    return '<svg class="mon-svg' + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 120 120" width="' + size + '" height="' + size +
      '" role="img" aria-label="' + stageName(m.id, stage) + '">' + monsterInner(m, stage, opts.mood || 'happy', opts.hanja) + '</svg>';
  }

  /* ---------------- 트레이너(관장) 얼굴 ---------------- */
  var GYMS = [
    {
      stage: 1, grade: 'g8', name: '모모', title: '새싹 체육관 관장', emoji: '🌱',
      monsterId: 'ripi', badge: '새싹 배지', badgeColor: '#6fcb7d', badgeShape: 'leaf',
      skin: '#ffdcc0', hair: '#6b4a34', cap: '#7ed08a', jersey: '#e9ffe3',
      taunt: '새싹처럼 쑥쑥! 내 리피를 이겨 봐!', cheer: '잎사귀처럼 시원한 답이야!'
    },
    {
      stage: 2, grade: 'g7', name: '라라', title: '꽃길 체육관 관장', emoji: '🍃',
      monsterId: 'haru', badge: '꽃바람 배지', badgeColor: '#8fd3e2', badgeShape: 'feather',
      skin: '#ffe1c9', hair: '#8a5a3c', cap: '#a9e4ef', jersey: '#f4fdff',
      taunt: '살랑살랑~ 바람을 읽는 사람만 이길 수 있어!', cheer: '바람결처럼 가볍게 맞혔네!'
    },
    {
      stage: 3, grade: 'g6', name: '마린', title: '구름항 체육관 관장', emoji: '💧',
      monsterId: 'purin', badge: '물방울 배지', badgeColor: '#5cb8ea', badgeShape: 'drop',
      skin: '#f3d2b6', hair: '#22344a', cap: '#5aa9dd', jersey: '#e2f4ff',
      taunt: '물결은 한 번에 밀려오지! 천천히 정확하게!', cheer: '물방울처럼 동글동글 정확해!'
    },
    {
      stage: 4, grade: 'g5', name: '록스', title: '돌산 체육관 관장', emoji: '🪨',
      monsterId: 'dolkong', badge: '바위 배지', badgeColor: '#b08a63', badgeShape: 'rock',
      skin: '#e8c3a3', hair: '#4a3828', cap: '#b08a63', jersey: '#f6ead9',
      taunt: '흔들리지 않는 돌처럼! 한 글자도 놓치지 마!', cheer: '돌덩이도 뚫는 집중력이야!'
    },
    {
      stage: 5, grade: 'g4', name: '시린', title: '서리 체육관 관장', emoji: '❄️',
      monsterId: 'seori', badge: '눈송이 배지', badgeColor: '#9bdeef', badgeShape: 'snow',
      skin: '#f6dfd2', hair: '#cfd8e8', cap: '#a9dcec', jersey: '#f2fdff',
      taunt: '차갑게 식은 머리로, 반짝이는 답을 보여 줘!', cheer: '눈송이처럼 정갈한 답이야!'
    },
    {
      stage: 6, grade: 'g3', name: '스텔라', title: '무지개 챔피언', emoji: '⭐',
      monsterId: 'luna', badge: '무지개 배지', badgeColor: '#b39bea', badgeShape: 'star',
      skin: '#f7d7c4', hair: '#3a2e56', cap: '#b39bea', jersey: '#f6f0ff',
      taunt: '별을 모은 자만 마지막 배지를 얻어!', cheer: '별빛처럼 빛나는 답이야!'
    }
  ];

  function gymByStage(stage) {
    for (var i = 0; i < GYMS.length; i++) if (GYMS[i].stage === stage) return GYMS[i];
    return GYMS[0];
  }
  function gymByGrade(key) {
    for (var i = 0; i < GYMS.length; i++) if (GYMS[i].grade === key) return GYMS[i];
    return GYMS[0];
  }

  function trainerBustSVG(opts) {
    opts = opts || {};
    var g = gymByStage(opts.stage || 1);
    var size = opts.size || 110;
    var out = '<ellipse cx="60" cy="112" rx="26" ry="4" fill="#3d3348" opacity="0.12"/>';
    out += '<path d="M32 116 q0 -22 28 -22 q28 0 28 22 z" fill="' + g.jersey + '" stroke="' + sh(g.jersey, -0.35) + '" stroke-width="2"/>';
    out += '<path d="M52 100 l8 12 8 -12" fill="' + g.cap + '" opacity="0.5"/>';
    out += '<circle cx="60" cy="62" r="25" fill="' + g.skin + '" stroke="' + sh(g.skin, -0.25) + '" stroke-width="2"/>';
    out += '<path d="M35 58 q0 -26 25 -26 q25 0 25 26 q-6 -12 -25 -10 q-16 1 -25 10 z" fill="' + g.hair + '"/>';
    out += '<path d="M31 44 q2 -16 29 -16 q27 0 29 16 z" fill="' + g.cap + '" stroke="' + sh(g.cap, -0.3) + '" stroke-width="2"/>' +
      '<path d="M30 44 q30 -6 60 0" fill="none" stroke="' + sh(g.cap, -0.3) + '" stroke-width="2"/>' +
      '<circle cx="60" cy="28" r="3.4" fill="#fff" opacity="0.9"/>';
    out += '<ellipse cx="50" cy="64" rx="3.6" ry="4.4" fill="' + EYE + '"/><ellipse cx="70" cy="64" rx="3.6" ry="4.4" fill="' + EYE + '"/>' +
      '<circle cx="51.4" cy="62" r="1.3" fill="#fff"/><circle cx="71.4" cy="62" r="1.3" fill="#fff"/>';
    out += '<ellipse cx="44" cy="72" rx="5" ry="3" fill="#ff9fb0" opacity="0.7"/><ellipse cx="76" cy="72" rx="5" ry="3" fill="#ff9fb0" opacity="0.7"/>';
    out += '<path d="M55 74 q5 4 10 0" stroke="#a35a4a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    return '<svg class="trainer-svg" viewBox="0 0 120 120" width="' + size + '" height="' + size + '" role="img" aria-label="' + g.name + ' 관장">' + out + '</svg>';
  }

  /* ---------------- 배지 ---------------- */
  function badgeInner(color, shape) {
    var out = '<circle cx="40" cy="40" r="30" fill="' + color + '" opacity="0.2"/>' +
      '<circle cx="40" cy="40" r="23" fill="#fffdf6" stroke="' + color + '" stroke-width="4"/>';
    if (shape === 'leaf') {
      out += '<path d="M40 52 q-14 -6 -12 -22 q16 2 20 16 q2 6 -8 6 z" fill="' + color + '"/><path d="M40 52 q0 -12 6 -18" stroke="#ffffff" stroke-width="2" fill="none"/>';
    } else if (shape === 'feather') {
      out += '<path d="M46 26 q4 16 -10 24 q-4 -18 10 -24 z" fill="' + color + '"/><path d="M44 28 q-6 12 -8 20" stroke="#fff" stroke-width="1.8" fill="none"/>';
    } else if (shape === 'drop') {
      out += '<path d="M40 24 q10 12 10 18 q0 9 -10 9 q-10 0 -10 -9 q0 -6 10 -18 z" fill="' + color + '"/><circle cx="37" cy="38" r="2.6" fill="#fff" opacity="0.85"/>';
    } else if (shape === 'rock') {
      out += '<path d="M28 44 l4 -12 10 -4 8 5 7 -2 6 13 -14 8 -12 -2 z" fill="' + color + '"/><path d="M32 32 l8 8 M49 33 l-6 9" stroke="#fff" stroke-width="1.6" opacity="0.7"/>';
    } else if (shape === 'snow') {
      out += '<g stroke="' + color + '" stroke-width="3" stroke-linecap="round"><path d="M40 26 v26 M29 33 l22 12 M51 33 l-22 12"/></g>' +
        '<circle cx="40" cy="39" r="3" fill="' + color + '"/>';
    } else {
      out += '<path d="M40 24 l4.6 10.4 11.4 1.2 -8.5 7.7 2.4 11.2 -9.9 -5.7 -9.9 5.7 2.4 -11.2 -8.5 -7.7 11.4 -1.2 z" fill="' + color + '"/>';
    }
    return out;
  }
  function badgeSVG(opts) {
    opts = opts || {};
    var shape = opts.shape || 'leaf';
    var color = opts.color || '#6fcb7d';
    var size = opts.size || 64;
    return '<svg class="badge-svg" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" role="img" aria-label="배지">' +
      badgeInner(color, shape) + '</svg>';
  }

  /* ---------------- 캡슐볼 ---------------- */
  /* 세로로 반 갈라진 오리지널 캡슐 — 왼쪽은 속성 색, 오른쪽은 크림색, 가운데 금색 띠와 별 엠블럼 */
  function ballSVG(opts) {
    opts = opts || {};
    var size = opts.size || 46;
    var tone = opts.tone || 'red';
    var top = tone === 'blue' ? '#5aa9dd' : tone === 'gold' ? '#f2c14e' : '#f2624f';
    var top2 = tone === 'blue' ? '#3d88bb' : tone === 'gold' ? '#d9a323' : '#d8452f';
    var open = !!opts.open;
    var u = 'ball' + (++UID);
    var out = '<defs><clipPath id="' + u + 'c"><circle cx="40" cy="42" r="31"/></clipPath></defs>';
    if (open) {
      out += '<g transform="translate(-7 -10) rotate(-12 22 30)">' +
        '<path d="M40 11 a31 31 0 0 0 0 62 z" fill="' + top + '" stroke="#3d3348" stroke-width="2.4"/>' +
        '<path d="M40 11 a31 31 0 0 0 0 62 z" fill="none"/></g>' +
        '<g transform="translate(7 8) rotate(10 58 54)">' +
        '<path d="M40 11 a31 31 0 0 1 0 62 z" fill="#fffdf6" stroke="#3d3348" stroke-width="2.4"/></g>' +
        '<ellipse cx="40" cy="44" rx="17" ry="7" fill="#fff3b0" opacity="0.95"/>' +
        '<path d="M26 44 l5 -6 5 6 5 -6 5 6 5 -6 4 6" stroke="#f7b93e" stroke-width="2.4" fill="none" stroke-linejoin="round"/>';
    } else {
      out += '<circle cx="40" cy="42" r="31" fill="#fffdf6" stroke="#3d3348" stroke-width="3"/>' +
        '<g clip-path="url(#' + u + 'c)">' +
        '<path d="M40 11 a31 31 0 0 0 0 62 z" fill="' + top + '"/>' +
        '<path d="M40 11 a31 31 0 0 0 0 62 z" fill="none" stroke="' + top2 + '" stroke-width="1.2" opacity="0.5"/>' +
        '<path d="M33 11 h14 v62 h-14 z" fill="' + (tone === 'gold' ? '#ffe08a' : '#f7b93e') + '"/>' +
        '<path d="M33 11 l3 6 -3 6 3 6 -3 6 3 6 -3 6 3 6 -3 6 3 6 -3 6" stroke="#d69417" stroke-width="1.4" fill="none" opacity="0.65"/>' +
        '<path d="M26 22 q6 -8 14 -9" stroke="#ffffff" stroke-width="4" fill="none" stroke-linecap="round" opacity="0.5"/>' +
        '</g>' +
        '<circle cx="40" cy="42" r="12.5" fill="#fffdf6" stroke="#d69417" stroke-width="3"/>' +
        '<path d="M40 33.5 l2.6 5.3 5.9 0.7 -4.4 4.1 1.2 5.9 -5.3 -3 -5.3 3 1.2 -5.9 -4.4 -4.1 5.9 -0.7 z" fill="' + top2 + '"/>' +
        '<circle cx="31" cy="30" r="3" fill="#ffffff" opacity="0.85"/>';
    }
    return '<svg class="ball-svg' + (opts.shake ? ' shake' + (opts.shake > 3 ? 3 : opts.shake) : '') + '" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" role="img" aria-label="캡슐볼">' + out + '</svg>';
  }

  /* ---------------- 트레이너 등급(캠프) 6단계 ---------------- */
  var TRAINER_RANKS = [
    { level: 1, name: '알 보육생', desc: '파트너의 알을 품고 첫 걸음을 준비하는 단계.' },
    { level: 2, name: '부화 트레이너', desc: '알이 깨어나 파트너와 인사하는 단계.' },
    { level: 3, name: '성장 트레이너', desc: '캠프에 모닥불이 피고 함께 단련하는 단계.' },
    { level: 4, name: '진화 트레이너', desc: '진화의 빛을 본 트레이너. 캠프에 깃발이 선다.' },
    { level: 5, name: '메가 파트너', desc: '파트너와 마음이 하나가 된 메가 단계.' },
    { level: 6, name: '마스터 관장', desc: '자기만의 체육관을 세운 마스터 트레이너.' }
  ];
  function rankInfo(lv) {
    var l = Math.max(1, Math.min(6, lv || 1));
    return TRAINER_RANKS[l - 1];
  }

  var CAMP_THEMES = [
    { id: 'theme_meadow', name: '햇살 들판', sky1: '#bfe9ff', sky2: '#eaf9d9', ground: '#a8d98a', accent: '#ffd76e', price: 0, desc: '기본으로 펼쳐진 따뜻한 햇살 들판.' },
    { id: 'theme_sunset', name: '노을 언덕', sky1: '#ffc49a', sky2: '#ffe7c9', ground: '#c9a87c', accent: '#ff8a5c', price: 240, desc: '해가 지는 노을빛 언덕 캠프.' },
    { id: 'theme_night', name: '별밤 초원', sky1: '#2c2a55', sky2: '#5a4d86', ground: '#4a5f6e', accent: '#ffe08a', price: 320, desc: '별이 쏟아지는 밤 초원. 파트너가 더 반짝여요.' },
    { id: 'theme_snow', name: '눈꽃 벌판', sky1: '#d9f2ff', sky2: '#ffffff', ground: '#e8f6ff', accent: '#9bdeef', price: 380, desc: '눈꽃이 내리는 하얀 벌판 캠프.' },
    { id: 'theme_volcano', name: '불꽃 협곡', sky1: '#ffb27a', sky2: '#ffd9a8', ground: '#a05a44', accent: '#ff6a3d', price: 460, desc: '불꽃이 타오르는 붉은 협곡.' },
    { id: 'theme_star', name: '무지개 성', sky1: '#cdb8f5', sky2: '#ffe1f2', ground: '#b9a4e0', accent: '#fff0a8', price: 560, desc: '무지개가 걸린 마지막 캠프. 마스터의 무대.' }
  ];
  function themeById(id) {
    for (var i = 0; i < CAMP_THEMES.length; i++) if (CAMP_THEMES[i].id === id) return CAMP_THEMES[i];
    return CAMP_THEMES[0];
  }

  /* ---------------- 캠프 꾸미기 아이템 10종 ---------------- */
  var CAMP_DECOR = [
    { id: 'decor_tent', name: '미니 텐트', emoji: '⛺', price: 120, desc: '파트너가 낮잠 자는 작은 텐트.' },
    { id: 'decor_fire', name: '모닥불', emoji: '🔥', price: 90, desc: '밤에도 따뜻한 캠프의 심장.' },
    { id: 'decor_flag', name: '응원 깃발', emoji: '🚩', price: 70, desc: '트레이너의 이름이 적힌 깃발.' },
    { id: 'decor_hammock', name: '해먹', emoji: '🛖', price: 140, desc: '나무 사이에 매단 흔들흔들 해먹.' },
    { id: 'decor_lamp', name: '별빛 랜턴', emoji: '🏮', price: 80, desc: '캠프를 은은하게 밝히는 랜턴.' },
    { id: 'decor_berry', name: '열매 화분', emoji: '🫐', price: 60, desc: '파트너 간식이 열리는 열매 화분.' },
    { id: 'decor_dummy', name: '연습 표적', emoji: '🎯', price: 110, desc: '한자 기술을 연습하는 나무 표적.' },
    { id: 'decor_badgecase', name: '배지 진열장', emoji: '🏅', price: 160, desc: '모은 배지를 반짝이게 보관하는 진열장.' },
    { id: 'decor_swing', name: '나무 그네', emoji: '🎠', price: 130, desc: '파트너가 신나서 타는 그네.' },
    { id: 'decor_fountain', name: '작은 분수', emoji: '⛲', price: 180, desc: '졸졸졸 물소리가 들리는 분수.' }
  ];
  function decorById(id) {
    for (var i = 0; i < CAMP_DECOR.length; i++) if (CAMP_DECOR[i].id === id) return CAMP_DECOR[i];
    return null;
  }

  /* ---------------- 캠프 배경 (등급별) ---------------- */
  var CAMP_SKY = {
    1: ['#ffe9c9', '#fff6df'], 2: ['#cfeeff', '#eafbe5'], 3: ['#bfe9ff', '#eafbe5'],
    4: ['#ffd9b8', '#ffeede'], 5: ['#b8d8ff', '#e2ecff'], 6: ['#e6ccff', '#ffe3f2']
  };

  function campSVG(opts) {
    opts = opts || {};
    var lv = Math.max(1, Math.min(6, opts.level || 1));
    var sky = CAMP_SKY[lv];
    var u = uid('camp');
    var out = '<defs><linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/></linearGradient></defs>' +
      '<rect x="0" y="0" width="360" height="220" rx="20" fill="url(#' + u + 'sky)"/>';
    out += '<circle cx="300" cy="48" r="24" fill="#fff3b0" opacity="0.9"/>';
    out += '<g fill="#ffffff" opacity="0.85"><ellipse cx="80" cy="46" rx="30" ry="12"/><ellipse cx="104" cy="40" rx="20" ry="10"/><ellipse cx="60" cy="40" rx="16" ry="9"/></g>';
    out += '<path d="M0 168 q60 -30 130 -12 q80 20 140 -6 q50 -20 90 2 v68 H0 z" fill="#8fd17a" opacity="0.55"/>';
    out += '<rect x="0" y="176" width="360" height="44" fill="' + (lv === 6 ? '#c3b0e8' : lv === 5 ? '#b7d6b0' : '#a8d98a') + '"/>';
    out += '<path d="M150 220 q14 -22 40 -30 q30 -8 46 -18" stroke="#e8d3a8" stroke-width="14" fill="none" stroke-linecap="round" opacity="0.75"/>';
    out += '<g><rect x="26" y="120" width="7" height="52" rx="3" fill="#8a5a3c"/><circle cx="30" cy="112" r="24" fill="#6fbe63"/><circle cx="14" cy="122" r="15" fill="#7fce72"/><circle cx="46" cy="122" r="14" fill="#5fae58"/></g>' +
      '<g><rect x="330" y="128" width="6" height="46" rx="3" fill="#8a5a3c"/><circle cx="333" cy="120" r="19" fill="#6fbe63"/><circle cx="318" cy="130" r="12" fill="#7fce72"/></g>' +
      '<ellipse cx="76" cy="182" rx="16" ry="9" fill="#7cc46e"/><ellipse cx="292" cy="186" rx="18" ry="9" fill="#7cc46e"/>';
    out += '<g fill="#fff6c8"><circle cx="60" cy="164" r="3"/><circle cx="74" cy="170" r="2.4"/><circle cx="300" cy="168" r="3"/><circle cx="316" cy="174" r="2.2"/></g>';

    if (lv === 1) {
      out += '<ellipse cx="180" cy="188" rx="78" ry="18" fill="#b98a55" opacity="0.55"/>' +
        '<ellipse cx="180" cy="176" rx="66" ry="24" fill="#d2a267"/>' +
        '<ellipse cx="180" cy="172" rx="54" ry="17" fill="#b9873f"/>' +
        '<g stroke="#e8c58c" stroke-width="2.4" fill="none" stroke-linecap="round">' +
        '<path d="M126 176 q14 -10 28 0 q14 10 28 0 q14 -10 28 0 q14 10 28 0"/>' +
        '<path d="M132 182 q14 -8 26 0 q14 8 26 0 q14 -8 26 0"/>' +
        '<path d="M140 168 l6 -8 M180 164 l4 -8 M216 170 l6 -7"/></g>' +
        '<ellipse cx="180" cy="150" rx="25" ry="31" fill="#fffaf0" stroke="#e2d2b4" stroke-width="2.4"/>' +
        '<path d="M162 146 q10 -8 20 -2 q8 5 16 0" stroke="#f0e2c8" stroke-width="2" fill="none"/>' +
        '<path d="M170 158 l8 6 7 -6" stroke="#e8d9c0" stroke-width="1.8" fill="none"/>' +
        '<circle cx="170" cy="140" r="4" fill="#ffffff" opacity="0.95"/>' +
        '<path d="M206 128 l2 5 5 1 -4 3 1 5 -4 -3 -4 3 1 -5 -4 -3 5 -1 z" fill="#fff3b0"/>';
    } else if (lv === 2) {
      out += '<path d="M120 178 l58 -66 58 66 z" fill="#ff9f7a" stroke="#e07850" stroke-width="3"/>' +
        '<path d="M120 178 h116 v-66 h-116 z" fill="#ffd9a8" opacity="0.55"/>' +
        '<path d="M180 112 v66" stroke="#e07850" stroke-width="3"/>' +
        '<circle cx="180" cy="116" r="5" fill="#fff6e1"/>' +
        '<ellipse cx="180" cy="184" rx="62" ry="10" fill="#7cbb6a" opacity="0.35"/>';
    } else if (lv === 3) {
      out += '<path d="M84 180 l58 -70 58 70 z" fill="#ff9f7a" stroke="#e07850" stroke-width="3"/>' +
        '<path d="M112 180 v-46 h60 v46" fill="#ffe7c4"/>' +
        '<path d="M142 180 v-24 h0" stroke="#e07850" stroke-width="2" opacity="0.4"/>' +
        '<g transform="translate(238 158)"><path d="M0 22 l10 -26 10 26 -10 -8 z" fill="#ff8a3d"/><path d="M4 22 l6 -16 6 16 -6 -5 z" fill="#ffd76e"/>' +
        '<path d="M-10 24 h40" stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"/></g>' +
        '<circle cx="250" cy="142" r="4" fill="#ffdf8a" opacity="0.8"/>';
    } else if (lv === 4) {
      out += '<path d="M70 182 l66 -82 66 82 z" fill="#ff9f7a" stroke="#e07850" stroke-width="3"/>' +
        '<path d="M98 182 v-56 h76 v56" fill="#ffe7c4"/>' +
        '<rect x="126" y="182" width="20" height="34" fill="#c98b5a"/>' +
        '<path d="M226 96 v76" stroke="#8a5a3c" stroke-width="4"/><path d="M226 96 l34 10 -34 10 z" fill="#ffd76e" stroke="#e0a92e" stroke-width="2"/>';
    } else if (lv === 5) {
      out += '<path d="M60 184 l76 -92 76 92 z" fill="#8fa6e8" stroke="#5f74b8" stroke-width="3"/>' +
        '<path d="M90 184 v-60 h92 v60" fill="#eef3ff"/>' +
        '<rect x="120" y="184" width="24" height="30" fill="#c98b5a"/>' +
        '<circle cx="176" cy="130" r="14" fill="#fff8d6" stroke="#e0a92e" stroke-width="2"/>' +
        '<path d="M176 120 l3.2 6.4 7 1 -5.2 4.8 1.4 7 -6.4 -3.6 -6.4 3.6 1.4 -7 -5.2 -4.8 7 -1 z" fill="#ffd76e"/>' +
        '<path d="M40 108 v70 M40 108 l26 8 -26 8 z" fill="#ff9fb8" stroke="#e0788a" stroke-width="2"/>';
    } else {
      out += '<path d="M58 186 l80 -104 80 104 z" fill="#b39bea" stroke="#7f68b8" stroke-width="3"/>' +
        '<path d="M86 186 v-66 h104 v66" fill="#fdfbff"/>' +
        '<circle cx="138" cy="82" r="10" fill="#ffd76e"/><circle cx="168" cy="82" r="10" fill="#ff9fb8"/><circle cx="198" cy="82" r="10" fill="#8fd3e2"/>' +
        '<rect x="122" y="186" width="30" height="26" fill="#c9a06b"/>' +
        '<path d="M104 150 h60" stroke="#e6dcf7" stroke-width="3"/>' +
        '<path d="M30 120 v72 M30 120 l22 7 -22 7 z" fill="#ffd76e" stroke="#e0a92e" stroke-width="2"/>' +
        '<path d="M330 120 v72 M330 120 l-22 7 22 7 z" fill="#ff9fb8" stroke="#e0788a" stroke-width="2"/>';
    }
    if (lv >= 4) {
      out += '<path d="M12 200 q30 -10 60 0 q30 10 60 0 q30 -10 60 0 q30 10 60 0 q30 -10 60 0" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.4"/>';
    }
    return '<svg class="camp-svg" viewBox="0 0 360 220" width="100%" role="img" aria-label="트레이너 캠프 Lv.' + lv + '">' + out + '</svg>';
  }

  /* 캠프 방 안(장면) — 테마 배경 + 파트너 + 꾸미기 */
  var SCENE_SPOTS = [[66, 186], [300, 186], [40, 152], [320, 150], [108, 140], [252, 140], [72, 166], [288, 166]];
  var SCENE_LEAD = [[180, 150, 1.0], [92, 166, 0.7], [270, 166, 0.7]];

  function campSceneSVG(opts) {
    opts = opts || {};
    var theme = themeById(opts.theme);
    var u = uid('scene');
    var out = '<defs><linearGradient id="' + u + 'sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + theme.sky1 + '"/><stop offset="1" stop-color="' + theme.sky2 + '"/></linearGradient></defs>' +
      '<rect x="0" y="0" width="360" height="220" fill="url(#' + u + 'sky)"/>';
    if (theme.id === 'theme_night') {
      for (var si = 0; si < 14; si++) {
        out += '<circle cx="' + (18 + si * 25) + '" cy="' + (18 + (si * 37) % 60) + '" r="' + (si % 3 === 0 ? 2 : 1.3) + '" fill="#fff" opacity="0.85"/>';
      }
      out += '<circle cx="300" cy="42" r="20" fill="#fff3b0" opacity="0.9"/><circle cx="292" cy="38" r="18" fill="' + theme.sky1 + '" opacity="0.85"/>';
    } else if (theme.id === 'theme_snow') {
      for (var sj = 0; sj < 12; sj++) out += '<circle cx="' + (16 + sj * 30) + '" cy="' + (20 + (sj * 29) % 70) + '" r="2" fill="#fff" opacity="0.8"/>';
    } else {
      out += '<circle cx="304" cy="42" r="22" fill="#fff3b0" opacity="0.9"/>';
      out += '<g fill="#ffffff" opacity="0.8"><ellipse cx="84" cy="44" rx="28" ry="11"/><ellipse cx="106" cy="38" rx="18" ry="9"/></g>';
    }
    out += '<path d="M0 150 q70 -24 140 -8 q80 18 140 -6 q50 -18 80 4 v100 H0 z" fill="' + theme.ground + '" opacity="0.75"/>';
    out += '<rect x="0" y="176" width="360" height="44" fill="' + theme.ground + '"/>';
    out += '<ellipse cx="180" cy="188" rx="132" ry="28" fill="#ffffff" opacity="0.18"/>';
    // 기본 캠프 세트 — 텐트 · 모닥불 · 표지판
    out += '<g transform="translate(52 178)"><path d="M-34 0 l34 -44 34 44 z" fill="#ffb08a" stroke="#d9784f" stroke-width="2.4"/><path d="M0 -44 v44" stroke="#d9784f" stroke-width="2.4"/><path d="M-10 0 l10 -18 10 18 z" fill="#ffe7c4"/></g>';
    out += '<g transform="translate(300 178)"><path d="M-4 2 l8 -22 8 22 -8 -6 z" fill="#ff8a3d"/><path d="M0 2 l6 -14 6 14 -6 -4 z" fill="#ffd76e"/><path d="M-14 4 h28" stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"/><circle cx="4" cy="-24" r="3" fill="#fff3b0" opacity="0.9"/></g>';

    if (theme.id === 'theme_star') {
      out += '<path d="M0 120 q90 -46 180 0 q90 46 180 0" stroke="#ffd76e" stroke-width="6" fill="none" opacity="0.5"/>' +
        '<path d="M0 132 q90 -46 180 0 q90 46 180 0" stroke="#ff9fb8" stroke-width="5" fill="none" opacity="0.45"/>';
    }
    // 꾸미기 소품
    var decor = opts.decor || [];
    for (var i = 0; i < decor.length && i < SCENE_SPOTS.length; i++) {
      var d = decorById(decor[i]);
      if (!d) continue;
      var sp = SCENE_SPOTS[i];
      out += '<g transform="translate(' + sp[0] + ' ' + sp[1] + ')">' + decorIcon(d.id) + '</g>';
    }
    // 파트너들 — 앞에 나온 파트너가 가운데
    var partners = opts.partners || [];
    for (var j = 0; j < partners.length && j < 3; j++) {
      var pid = partners[j];
      var ps = SCENE_LEAD[j];
      out += '<g transform="translate(' + (ps[0] - 60) + ' ' + (ps[1] - 60) + ') scale(' + ps[2] + ')">' +
        monsterInner(monsterById(pid), opts.stages && opts.stages[pid] ? opts.stages[pid] : 1, j === 0 ? 'happy' : 'joy', '') + '</g>';
    }
    return '<svg class="scene-svg" viewBox="0 0 360 220" width="100%" role="img" aria-label="트레이너 캠프 장면">' + out + '</svg>';
  }

  function decorIcon(id) {
    if (id === 'decor_tent') return '<path d="M-20 8 l20 -28 20 28 z" fill="#ff9f7a" stroke="#e07850" stroke-width="2"/><path d="M0 -20 v28" stroke="#e07850" stroke-width="2"/>';
    if (id === 'decor_fire') return '<path d="M0 4 l8 -20 8 20 -8 -6 z" fill="#ff8a3d"/><path d="M3 4 l5 -12 5 12 -5 -4 z" fill="#ffd76e"/><path d="M-12 6 h24" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/>';
    if (id === 'decor_flag') return '<path d="M0 8 v-30" stroke="#8a5a3c" stroke-width="3"/><path d="M0 -22 l20 5 -20 5 z" fill="#ff6a8a"/>';
    if (id === 'decor_hammock') return '<path d="M-18 -10 q9 14 18 0 q9 14 18 0" stroke="#8a5a3c" stroke-width="2" fill="none"/><path d="M-18 -10 v18 M18 -10 v18" stroke="#8a5a3c" stroke-width="2"/>';
    if (id === 'decor_lamp') return '<path d="M0 8 v-22" stroke="#8a5a3c" stroke-width="2"/><circle cx="0" cy="-16" r="7" fill="#fff3b0" stroke="#e0a92e" stroke-width="1.6"/>';
    if (id === 'decor_berry') return '<path d="M-8 8 h16 l-2 -12 h-12 z" fill="#e7a978" stroke="#c98b5a" stroke-width="1.6"/><circle cx="-4" cy="-8" r="3" fill="#7a8fe0"/><circle cx="4" cy="-10" r="3" fill="#9b7fd4"/>';
    if (id === 'decor_dummy') return '<circle cx="0" cy="-6" r="10" fill="#f6e3cb" stroke="#c9a06b" stroke-width="2"/><circle cx="0" cy="-6" r="3" fill="#e07850"/><path d="M-10 6 h20" stroke="#8a5a3c" stroke-width="3"/>';
    if (id === 'decor_badgecase') return '<rect x="-12" y="-14" width="24" height="20" rx="3" fill="#fffdf6" stroke="#c9a06b" stroke-width="2"/><circle cx="-5" cy="-4" r="3" fill="#ffd76e"/><circle cx="4" cy="-4" r="3" fill="#8fd3e2"/>';
    if (id === 'decor_swing') return '<path d="M-14 8 l6 -24 M14 8 l-6 -24" stroke="#8a5a3c" stroke-width="2"/><path d="M-10 -8 h20" stroke="#c98b5a" stroke-width="2"/>';
    if (id === 'decor_fountain') return '<ellipse cx="0" cy="8" rx="16" ry="5" fill="#a9dcec"/><path d="M0 6 v-14" stroke="#5aa9dd" stroke-width="2"/><circle cx="0" cy="-10" r="3" fill="#d8f4ff"/>';
    return '';
  }

  /* ---------------- 내보내기 ---------------- */
  window.MONSTERS = MONSTERS;
  window.PARTNERS = MONSTERS.map(function (m) {
    return { id: m.id, name: m.name, emoji: m.emoji, price: 0, desc: m.desc, attr: m.attr, skill: m.skill };
  });
  window.CAMP_DECOR = CAMP_DECOR;
  window.CAMP_THEMES = CAMP_THEMES;
  window.TRAINER_RANKS = TRAINER_RANKS;
  window.GYMS = GYMS;
  window.monsterById = monsterById;
  window.monsterSVG = monsterSVG;
  window.monsterStageName = stageName;
  window.trainerBustSVG = trainerBustSVG;
  window.badgeSVG = badgeSVG;
  window.ballSVG = ballSVG;
  window.rankInfo = rankInfo;
  window.themeById = themeById;
  window.decorById = decorById;
  window.campSVG = campSVG;
  window.campSceneSVG = campSceneSVG;
  window.gymByStage = gymByStage;
  window.gymByGrade = gymByGrade;
  window.PARTNER_SPOTS = SCENE_SPOTS;
  window.CAMP_SKY = CAMP_SKY;
})();
