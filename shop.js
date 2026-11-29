/* =========================================================
   shop.js — 🛍️ 모찌 꾸미기 상점
   50가지 아이템을 5가지 자리(모자·얼굴·옷·소품·배경)로 나눠요.
   모든 아이템은 캐릭터와 같은 120×120 좌표계의 SVG 조각이라서
   어느 캐릭터에게나 그대로 얹혀 깔끔하게 그려집니다.
   ========================================================= */
(function () {
  'use strict';

  /* ---------------- 작은 도형 도우미 ---------------- */
  function star(cx, cy, r, fill, stroke) {
    var p = '';
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + (Math.PI / 5) * i;
      var rad = i % 2 === 0 ? r : r * 0.45;
      p += (i === 0 ? 'M' : 'L') + (cx + Math.cos(a) * rad).toFixed(2) + ' ' + (cy + Math.sin(a) * rad).toFixed(2) + ' ';
    }
    return '<path d="' + p + 'Z" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="1"' : '') + '/>';
  }

  function heart(cx, cy, s, fill, stroke, sw) {
    var d = 'M' + cx + ' ' + (cy - s * 0.35) +
      ' C' + (cx - s) + ' ' + (cy - s * 1.05) + ' ' + (cx - s * 1.2) + ' ' + (cy + s * 0.3) + ' ' + cx + ' ' + (cy + s * 0.95) +
      ' C' + (cx + s * 1.2) + ' ' + (cy + s * 0.3) + ' ' + (cx + s) + ' ' + (cy - s * 1.05) + ' ' + cx + ' ' + (cy - s * 0.35) + 'Z';
    return '<path d="' + d + '" fill="' + fill + '"' +
      (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1.2) + '"' : '') + '/>';
  }

  function flower(cx, cy, r, c1, c2) {
    var out = '';
    for (var i = 0; i < 5; i++) {
      var a = -Math.PI / 2 + i * (Math.PI * 2 / 5);
      out += '<circle cx="' + (cx + Math.cos(a) * r * 0.7).toFixed(2) + '" cy="' +
        (cy + Math.sin(a) * r * 0.7).toFixed(2) + '" r="' + (r * 0.6).toFixed(2) + '" fill="' + c1 + '"/>';
    }
    out += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.42).toFixed(2) + '" fill="' + c2 + '"/>';
    return out;
  }

  function cloud(cx, cy, s) {
    return '<g transform="translate(' + cx + ' ' + cy + ') scale(' + s + ')" fill="#FFFFFF" stroke="#DCEBF7" stroke-width="1.6">' +
      '<ellipse cx="0" cy="0" rx="16" ry="10"/>' +
      '<ellipse cx="-12" cy="4" rx="10" ry="7"/>' +
      '<ellipse cx="13" cy="3" rx="11" ry="7.5"/>' +
      '</g>';
  }

  function petal(cx, cy, rot, fill) {
    return '<path d="M0 0 q6 -7 0 -12 q-6 5 0 12Z" fill="' + fill + '" opacity="0.95" transform="translate(' +
      cx + ' ' + cy + ') rotate(' + rot + ')"/>';
  }

  /* ---------------- 자리(슬롯) ---------------- */
  var SLOTS = [
    { id: 'hat', name: '모자·머리', ico: '👑', desc: '머리에 얹는 귀여운 것들' },
    { id: 'face', name: '안경·얼굴', ico: '😎', desc: '눈과 볼을 꾸며요' },
    { id: 'outfit', name: '옷·목도리', ico: '🧣', desc: '몸에 걸치는 포근한 것들' },
    { id: 'prop', name: '소품', ico: '🎈', desc: '손에 들고 다니는 친구들' },
    { id: 'bg', name: '배경·이펙트', ico: '✨', desc: '캐릭터 뒤로 반짝이는 배경' }
  ];

  /* ---------------- 아이템 50종 ---------------- */
  var ITEMS = [

    /* ===== 모자·머리 : 12 ===== */
    {
      id: 'hat-strawberry', name: '딸기 베레모', slot: 'hat', price: 40,
      art: '<path d="M29 26 Q31 6 60 6 Q89 6 91 26 Q60 33 29 26Z" fill="#F2687F" stroke="#D2475F" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M60 7 q-3 -6 3 -7 q2 5 -3 7Z" fill="#5FB783" stroke="#4EA268" stroke-width="1.1"/>' +
        '<path d="M60 9 q8 -6 11 1 q-7 4 -11 -1Z" fill="#8AD9A6" stroke="#4EA268" stroke-width="1.2"/>' +
        '<circle cx="43" cy="17" r="1.4" fill="#FFE9B8"/><circle cx="55" cy="22" r="1.4" fill="#FFE9B8"/>' +
        '<circle cx="70" cy="16" r="1.4" fill="#FFE9B8"/><circle cx="81" cy="23" r="1.3" fill="#FFE9B8"/>' +
        '<circle cx="35" cy="24" r="1.3" fill="#FFE9B8"/>'
    },
    {
      id: 'hat-crown', name: '반짝 왕관', slot: 'hat', price: 200,
      art: '<path d="M36 25 L33 8 L45 16 L52 4 L60 14 L68 4 L75 16 L87 8 L84 25 Z" fill="#FFD25F" stroke="#D9A32B" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M35 24.5 Q60 30 85 24.5" fill="none" stroke="#D9A32B" stroke-width="2"/>' +
        '<circle cx="60" cy="20" r="2.4" fill="#EF6D95"/><circle cx="45" cy="21" r="1.6" fill="#8EC9F0"/>' +
        '<circle cx="75" cy="21" r="1.6" fill="#8EC9F0"/>' +
        star(33, 7, 2.8, '#FFF3C4') + star(52, 3.4, 2.8, '#FFF3C4') +
        star(68, 3.4, 2.8, '#FFF3C4') + star(87, 7, 2.8, '#FFF3C4')
    },
    {
      id: 'hat-bunny', name: '토끼 귀', slot: 'hat', price: 80,
      art: '<ellipse cx="46" cy="15" rx="7" ry="14" fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.8" transform="rotate(-9 46 15)"/>' +
        '<ellipse cx="74" cy="15" rx="7" ry="14" fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.8" transform="rotate(9 74 15)"/>' +
        '<ellipse cx="46" cy="16" rx="3.4" ry="9.6" fill="#FFC2D2" transform="rotate(-9 46 16)"/>' +
        '<ellipse cx="74" cy="16" rx="3.4" ry="9.6" fill="#FFC2D2" transform="rotate(9 74 16)"/>' +
        '<path d="M38 24 Q60 31 82 24" fill="none" stroke="#EFA9BE" stroke-width="3.2" stroke-linecap="round"/>'
    },
    {
      id: 'hat-chick', name: '병아리 모자', slot: 'hat', price: 60,
      art: '<path d="M28 24 Q31 5 60 5 Q89 5 92 24 Q60 31 28 24Z" fill="#FFE47A" stroke="#E8C74E" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M60 5 q-3 -5 3 -5" fill="none" stroke="#E8C74E" stroke-width="2.2" stroke-linecap="round"/>' +
        '<circle cx="49" cy="16" r="2.2" fill="#5B4A42"/><circle cx="71" cy="16" r="2.2" fill="#5B4A42"/>' +
        '<path d="M56 20 h8 l-4 5Z" fill="#FFA94D" stroke="#EF9438" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<ellipse cx="38" cy="21" rx="4" ry="2.6" fill="#FFC2CF" opacity="0.8"/>' +
        '<ellipse cx="82" cy="21" rx="4" ry="2.6" fill="#FFC2CF" opacity="0.8"/>'
    },
    {
      id: 'hat-wizard', name: '마법사 모자', slot: 'hat', price: 120,
      art: '<path d="M34 25 Q52 24 64 1 Q78 12 86 25 Q60 30 34 25Z" fill="#8E7BE8" stroke="#6B57C9" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M29 25 q31 9 62 0 q-1 8 -31 8 q-30 0 -31 -8Z" fill="#A796F2" stroke="#6B57C9" stroke-width="1.6" stroke-linejoin="round"/>' +
        star(60, 13, 4.6, '#FFE47A', '#E8C74E') + star(48, 19, 2.4, '#FFF3C4') + star(72, 18, 2.2, '#FFF3C4')
    },
    {
      id: 'hat-sprout', name: '새싹 핀', slot: 'hat', price: 40,
      art: '<path d="M60 18 q-2 -9 -9 -12 q-2 9 9 12Z" fill="#8AD9A6" stroke="#5FB783" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M60 18 q2 -9 9 -12 q2 9 -9 12Z" fill="#A5E5BC" stroke="#5FB783" stroke-width="1.3" stroke-linejoin="round"/>' +
        '<path d="M60 19 v-8" stroke="#5FB783" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="60" cy="19" r="2.3" fill="#FFD166" stroke="#E8B94A" stroke-width="1"/>'
    },
    {
      id: 'hat-ribbon', name: '리본 헤어핀', slot: 'hat', price: 40,
      art: '<g transform="translate(82 20) rotate(16)">' +
        '<path d="M0 0 q-12 -7 -14 2 q2 9 14 4Z" fill="#FFB3C7" stroke="#E4869F" stroke-width="1.3"/>' +
        '<path d="M0 0 q12 -7 14 2 q-2 9 -14 4Z" fill="#FFC9D8" stroke="#E4869F" stroke-width="1.3"/>' +
        '<circle cx="0" cy="2" r="3" fill="#EF6D95"/>' +
        '</g>'
    },
    {
      id: 'hat-helmet', name: '우주 헬멧', slot: 'hat', price: 160,
      art: '<circle cx="60" cy="45" r="39" fill="#DCF2FF" fill-opacity="0.3" stroke="#9FD3F2" stroke-width="2.4"/>' +
        '<path d="M33 26 q-7 14 0 27" fill="none" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="3.6" stroke-linecap="round"/>' +
        '<path d="M88 60 q5 -12 1 -22" fill="none" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="2.6" stroke-linecap="round"/>' +
        '<rect x="31" y="81" width="58" height="7" rx="3.5" fill="#C9E8F8" stroke="#8EC9F0" stroke-width="1.6"/>' +
        '<circle cx="85" cy="33" r="2.2" fill="#8EC9F0" opacity="0.75"/>'
    },
    {
      id: 'hat-flower', name: '꽃화관', slot: 'hat', price: 60,
      art: '<path d="M34 24 Q44 11 60 10 Q76 11 86 24" fill="none" stroke="#9BD9AE" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M40 17 q-3 -5 -8 -4 q1 5 8 4Z" fill="#B8E6C8"/><path d="M80 17 q3 -5 8 -4 q-1 5 -8 4Z" fill="#B8E6C8"/>' +
        flower(36, 22, 4.2, '#FFC2D2', '#FFF1A8') +
        flower(48, 14, 4.6, '#FFE1A8', '#FFF9E0') +
        flower(60, 11, 4.8, '#D9C7FA', '#FFF1A8') +
        flower(72, 14, 4.6, '#FFC2D2', '#FFF9E0') +
        flower(84, 22, 4.2, '#FFD3B6', '#FFF1A8')
    },
    {
      id: 'hat-cat', name: '고양이 귀', slot: 'hat', price: 60,
      art: '<path d="M35 25 L38 6 L55 18 Z" fill="#F7C6D6" stroke="#E39FB4" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M85 25 L82 6 L65 18 Z" fill="#F7C6D6" stroke="#E39FB4" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M41 21 L43 12 L50 18 Z" fill="#FFF3F7"/>' +
        '<path d="M79 21 L77 12 L70 18 Z" fill="#FFF3F7"/>' +
        '<path d="M36 24 Q60 30 84 24" fill="none" stroke="#E39FB4" stroke-width="3" stroke-linecap="round"/>'
    },
    {
      id: 'hat-chef', name: '셰프 모자', slot: 'hat', price: 80,
      art: '<path d="M32 26 C23 24 23 11 34 9 C36 1 49 0 53 6 C59 -2 71 0 73 6 C83 3 93 8 90 15 C99 20 92 27 87 26 Z" fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M32 21 q28 6 55 0" fill="none" stroke="#EFE2D6" stroke-width="2"/>' +
        '<path d="M33 25 q27 6 54 0" fill="none" stroke="#EFE2D6" stroke-width="1.4"/>'
    },
    {
      id: 'hat-explorer', name: '탐험가 모자', slot: 'hat', price: 80,
      art: '<path d="M39 24 q0 -15 21 -15 q21 0 21 15 q-21 5 -42 0Z" fill="#E3C39A" stroke="#B98F5E" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<ellipse cx="60" cy="26" rx="36" ry="6.5" fill="#D8B285" stroke="#B98F5E" stroke-width="1.8"/>' +
        '<path d="M39 21 q21 4 42 0" fill="none" stroke="#8E6B44" stroke-width="3"/>'
    },

    /* ===== 안경·얼굴 : 10 ===== */
    {
      id: 'face-heartglasses', name: '하트 선글라스', slot: 'face', price: 80,
      art: heart(50, 46, 8.4, '#EF6D95', '#C64B72', 1.3) +
        heart(72, 46, 8.4, '#EF6D95', '#C64B72', 1.3) +
        '<path d="M58.4 44 q1.6 -2 3.2 0" stroke="#C64B72" stroke-width="1.6" fill="none"/>' +
        '<path d="M41.6 41.6 q-3 -1 -4 1 M80.4 41.6 q3 -1 4 1" stroke="#C64B72" stroke-width="1.4" stroke-linecap="round" fill="none"/>'
    },
    {
      id: 'face-roundglasses', name: '동글 안경', slot: 'face', price: 40,
      art: '<circle cx="50" cy="47" r="10" fill="#EAF6FF" fill-opacity="0.3" stroke="#6F5D54" stroke-width="2"/>' +
        '<circle cx="72" cy="47" r="10" fill="#EAF6FF" fill-opacity="0.3" stroke="#6F5D54" stroke-width="2"/>' +
        '<path d="M60 47 h2" stroke="#6F5D54" stroke-width="2"/>' +
        '<path d="M40 44 l-4 -2 M82 44 l4 -2" stroke="#6F5D54" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M45 42 q3 -3 6 -1 M67 42 q3 -3 6 -1" stroke="#FFFFFF" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
    },
    {
      id: 'face-starlight', name: '별빛 안경', slot: 'face', price: 60,
      art: star(50, 45, 9.6, '#FFD166', '#E0AC33') +
        star(72, 45, 9.6, '#FFD166', '#E0AC33') +
        '<path d="M59 44 h3" stroke="#E0AC33" stroke-width="2"/>' +
        '<path d="M40 40 l-4 -2 M82 40 l4 -2" stroke="#E0AC33" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="48" cy="43" r="1.1" fill="#FFFFFF" opacity="0.85"/><circle cx="70" cy="43" r="1.1" fill="#FFFFFF" opacity="0.85"/>'
    },
    {
      id: 'face-blush', name: '홍조 스티커', slot: 'face', price: 40,
      art: '<ellipse cx="38" cy="59" rx="8" ry="5.2" fill="#FF9DB6" opacity="0.9"/>' +
        '<ellipse cx="84" cy="59" rx="8" ry="5.2" fill="#FF9DB6" opacity="0.9"/>' +
        '<path d="M34 57 l3 4 M39 56 l3 4 M44 57 l3 4" stroke="#FFF0F5" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>' +
        '<path d="M80 57 l3 4 M85 56 l3 4 M90 57 l3 4" stroke="#FFF0F5" stroke-width="1.4" stroke-linecap="round" opacity="0.9"/>' +
        heart(30, 48, 2.4, '#FFC2D2') + heart(92, 48, 2.4, '#FFC2D2')
    },
    {
      id: 'face-bandage', name: '반창고', slot: 'face', price: 40,
      art: '<g transform="rotate(-14 78 57)">' +
        '<rect x="68" y="52" width="21" height="10" rx="3" fill="#FFE0C2" stroke="#E2B489" stroke-width="1.4"/>' +
        '<rect x="76.5" y="52" width="5" height="10" fill="#FFF3E4" opacity="0.95"/>' +
        '<circle cx="71" cy="56" r="0.9" fill="#E2B489"/><circle cx="73.4" cy="58.6" r="0.9" fill="#E2B489"/>' +
        '<circle cx="70.4" cy="59" r="0.8" fill="#E2B489"/>' +
        '</g>'
    },
    {
      id: 'face-mustache', name: '멋쟁이 수염', slot: 'face', price: 60,
      art: '<path d="M60 56 q-7 -5 -13 -1 q-7 5 1 8 q9 3 15 -3 q6 6 15 3 q8 -3 1 -8 q-6 -4 -13 1Z" fill="#7A5C4B" stroke="#5F4638" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<path d="M60 55.4 q-2 2.6 0 4.6" stroke="#5F4638" stroke-width="1" fill="none"/>'
    },
    {
      id: 'face-butterfly', name: '나비 가면', slot: 'face', price: 120,
      art: '<path fill-rule="evenodd" d="M27 42 Q33 32 60 36 Q87 32 93 42 Q92 59 60 60 Q28 59 27 42 Z ' +
        'M41 46 a9 8 0 1 0 18 0 a9 8 0 1 0 -18 0 Z M63 46 a9 8 0 1 0 18 0 a9 8 0 1 0 -18 0 Z" ' +
        'fill="#CDB8F7" stroke="#9C86D9" stroke-width="1.5" opacity="0.95"/>' +
        '<path d="M93 43 q9 -5 13 2 q-9 4 -13 0Z" fill="#CDB8F7" stroke="#9C86D9" stroke-width="1.3"/>' +
        '<path d="M93 47 q7 3 9 8 q-8 0 -9 -8Z" fill="#B9A2F2" stroke="#9C86D9" stroke-width="1.3"/>' +
        star(60, 37.5, 3.2, '#FFD166')
    },
    {
      id: 'face-monocle', name: '모노클', slot: 'face', price: 100,
      art: '<circle cx="72" cy="47" r="11" fill="#EAF6FF" fill-opacity="0.35" stroke="#C9A227" stroke-width="2.4"/>' +
        '<path d="M61 47 h-3" stroke="#C9A227" stroke-width="1.6"/>' +
        '<path d="M83 53 q7 7 5 16" fill="none" stroke="#C9A227" stroke-width="1.4"/>' +
        '<circle cx="88" cy="70" r="1.6" fill="#C9A227"/>' +
        '<path d="M66 41 q4 -2 8 0" fill="none" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.9"/>'
    },
    {
      id: 'face-freckles', name: '주근깨 스티커', slot: 'face', price: 40,
      art: '<g fill="#D9A05B" opacity="0.9">' +
        '<circle cx="41" cy="59" r="1.2"/><circle cx="45.5" cy="62" r="1"/><circle cx="37" cy="62" r="1"/>' +
        '<circle cx="42" cy="65" r="0.9"/><circle cx="35" cy="58" r="0.8"/>' +
        '<circle cx="79" cy="59" r="1.2"/><circle cx="83.5" cy="62" r="1"/><circle cx="75" cy="62" r="1"/>' +
        '<circle cx="78" cy="65" r="0.9"/><circle cx="85" cy="58" r="0.8"/>' +
        '</g>' +
        '<path d="M32 54 q3 -3 6 -1 M82 54 q3 -3 6 -1" stroke="#F0B98A" stroke-width="1.3" fill="none" stroke-linecap="round"/>'
    },
    {
      id: 'face-whiskers', name: '고양이 수염', slot: 'face', price: 40,
      art: '<path d="M27 54 h13 M26 60 h14 M27 66 h13 M93 54 h-13 M94 60 h-14 M93 66 h-13" ' +
        'stroke="#A08C80" stroke-width="1.8" stroke-linecap="round" fill="none"/>' +
        '<path d="M57 52.5 h6 l-3 5Z" fill="#FF9FBB" stroke="#E4869F" stroke-width="0.8" stroke-linejoin="round"/>'
    },

    /* ===== 옷·목도리 : 12 ===== */
    {
      id: 'outfit-scarf', name: '빨간 목도리', slot: 'outfit', price: 60,
      art: '<path d="M31 66 q29 13 58 0 l3 10 q-32 15 -64 0Z" fill="#F2687F" stroke="#D2475F" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M61 78 q10 3 11 13 q1 7 -7 7 q-7 0 -6 -7 q1 -8 2 -13Z" fill="#F2687F" stroke="#D2475F" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M38 69 q2 7 1 10 M46 71 q2 7 1 10 M72 71 q-2 7 -1 10 M80 69 q-2 7 -1 10" stroke="#FF97A9" stroke-width="2" stroke-linecap="round" fill="none"/>' +
        '<path d="M56 88 q2 6 1 8 M65 88 q2 6 1 8" stroke="#FF97A9" stroke-width="1.8" stroke-linecap="round" fill="none"/>'
    },
    {
      id: 'outfit-bowtie', name: '나비넥타이', slot: 'outfit', price: 40,
      art: '<g transform="translate(60 72)">' +
        '<path d="M0 0 q-11 -7 -13 1 q2 8 13 4Z" fill="#8EC9F0" stroke="#5FA7DA" stroke-width="1.4"/>' +
        '<path d="M0 0 q11 -7 13 1 q-2 8 -13 4Z" fill="#9FD3F2" stroke="#5FA7DA" stroke-width="1.4"/>' +
        '<circle cx="0" cy="2.4" r="3.2" fill="#5FA7DA"/>' +
        '</g>'
    },
    {
      id: 'outfit-cape', name: '작은 망토', slot: 'outfit', price: 120, depth: 'back',
      art: '<path d="M24 66 q36 16 72 0 q8 22 6 40 q-42 14 -84 0 q-2 -18 6 -40Z" fill="#B7A2F0" stroke="#8E7BE8" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M30 96 q30 9 60 0" fill="none" stroke="#CDBEF7" stroke-width="2"/>' +
        '<circle cx="60" cy="70" r="3.2" fill="#FFD166" stroke="#D9A32B" stroke-width="1.2"/>'
    },
    {
      id: 'outfit-apron', name: '포근 앞치마', slot: 'outfit', price: 80,
      art: '<path d="M45 76 q15 -4 30 0 q3 20 -1 28 q-14 5 -28 0 q-4 -8 -1 -28Z" fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M45 77 q-7 -1 -9 -9 M75 77 q7 -1 9 -9" fill="none" stroke="#E7D9C9" stroke-width="1.8" stroke-linecap="round"/>' +
        '<path d="M49 88 h22 v8 q-11 3 -22 0Z" fill="#FFF3E6" stroke="#E7D9C9" stroke-width="1.2" stroke-linejoin="round"/>' +
        heart(60, 91, 3.2, '#FFB3C7')
    },
    {
      id: 'outfit-sailor', name: '세일러 카라', slot: 'outfit', price: 80,
      art: '<path d="M32 67 q28 12 56 0 q3 8 -5 13 q-23 8 -46 0 q-8 -5 -5 -13Z" fill="#F4FAFF" stroke="#9FD3F2" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M40 72 q10 12 20 14 q10 -2 20 -14" fill="none" stroke="#9FD3F2" stroke-width="2"/>' +
        '<path d="M60 84 l-6 8 h12Z" fill="#EF6D95" stroke="#D9567F" stroke-width="1.1" stroke-linejoin="round"/>'
    },
    {
      id: 'outfit-flowerneck', name: '꽃 목걸이', slot: 'outfit', price: 60,
      art: '<path d="M36 70 q24 22 48 0" fill="none" stroke="#9BD9AE" stroke-width="2.4"/>' +
        flower(44, 77, 4, '#FFC2D2', '#FFF1A8') +
        flower(52, 82, 3.6, '#D9C7FA', '#FFF9E0') +
        flower(60, 84, 4.2, '#FFE1A8', '#FFF1A8') +
        flower(68, 82, 3.6, '#D9C7FA', '#FFF9E0') +
        flower(76, 77, 4, '#FFC2D2', '#FFF1A8')
    },
    {
      id: 'outfit-hood', name: '별 후드', slot: 'outfit', price: 120, depth: 'back',
      art: '<circle cx="60" cy="48" r="42" fill="#8EC9F0" stroke="#5FA7DA" stroke-width="2"/>' +
        star(60, 8, 5, '#FFF3C4') + star(21, 44, 4, '#FFF3C4') + star(99, 44, 4, '#FFF3C4') +
        '<path d="M18 62 q42 20 84 0 q2 22 -6 34 q-36 14 -72 0 q-8 -12 -6 -34Z" fill="#8EC9F0" stroke="#5FA7DA" stroke-width="2" stroke-linejoin="round"/>'
    },
    {
      id: 'outfit-wings', name: '천사 날개', slot: 'outfit', price: 160, depth: 'back',
      art: '<g fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.7" stroke-linejoin="round">' +
        '<path d="M34 62 q-18 -10 -26 8 q-6 16 6 26 q4 -10 12 -12 q-4 10 6 14 q-2 -12 6 -16 q-4 -14 -4 -20Z"/>' +
        '<path d="M86 62 q18 -10 26 8 q6 16 -6 26 q-4 -10 -12 -12 q4 10 -6 14 q2 -12 -6 -16 q4 -14 4 -20Z"/>' +
        '</g>' +
        '<path d="M34 66 q-8 6 -10 16 M86 66 q8 6 10 16" fill="none" stroke="#F2E4D8" stroke-width="1.4"/>'
    },
    {
      id: 'outfit-bell', name: '방울 목걸이', slot: 'outfit', price: 40,
      art: '<path d="M34 69 q26 19 52 0" fill="none" stroke="#EF6D95" stroke-width="3.4" stroke-linecap="round"/>' +
        '<circle cx="60" cy="80" r="5.2" fill="#FFD166" stroke="#D9A32B" stroke-width="1.6"/>' +
        '<path d="M56.6 81.6 h6.8" stroke="#D9A32B" stroke-width="1.4"/>' +
        '<circle cx="60" cy="84.2" r="1.3" fill="#B9873F"/>' +
        '<circle cx="58.4" cy="78" r="1.3" fill="#FFF4C6"/>'
    },
    {
      id: 'outfit-sweater', name: '포근 니트', slot: 'outfit', price: 100,
      art: '<path d="M29 74 q31 13 62 0 q5 17 -2 30 q-29 9 -58 0 q-7 -13 -2 -30Z" fill="#FFD3B6" stroke="#E8A276" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M36 83 q24 8 48 0 M35 93 q25 8 50 0" stroke="#F3BE9C" stroke-width="1.8" fill="none"/>' +
        '<path d="M48 76 q12 5 24 0" fill="none" stroke="#E8A276" stroke-width="2"/>' +
        heart(60, 90, 3.6, '#FFF1E6')
    },
    {
      id: 'outfit-overall', name: '멜빵 바지', slot: 'outfit', price: 80,
      art: '<path d="M30 78 q30 12 60 0 q3 19 -2 27 q-28 9 -56 0 q-5 -8 -2 -27Z" fill="#9FD3F2" stroke="#5FA7DA" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M44 70 v9 M76 70 v9" stroke="#5FA7DA" stroke-width="3" stroke-linecap="round"/>' +
        '<rect x="43" y="84" width="16" height="11" rx="2.4" fill="#CDE9F9" stroke="#5FA7DA" stroke-width="1.2"/>' +
        '<circle cx="44" cy="71" r="1.8" fill="#FFD166"/><circle cx="76" cy="71" r="1.8" fill="#FFD166"/>'
    },
    {
      id: 'outfit-fairy', name: '요정 드레스', slot: 'outfit', price: 140,
      art: '<path d="M42 73 q18 -6 36 0 q3 4 0 7 q-18 6 -36 0 q-3 -3 0 -7Z" fill="#D9C7FA" stroke="#9C86D9" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<path d="M34 96 q8 -9 12 -16 h28 q4 7 12 16 q-26 11 -52 0Z" fill="#C9B6F5" stroke="#9C86D9" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M46 90 q14 6 28 0" fill="none" stroke="#E2D6FB" stroke-width="1.8"/>' +
        star(60, 79, 2.6, '#FFF3C4') + star(50, 90, 2, '#FFF3C4') + star(70, 90, 2, '#FFF3C4')
    },

    /* ===== 소품 : 10 ===== */
    {
      id: 'prop-candy', name: '딸기 사탕', slot: 'prop', price: 40,
      art: '<g transform="translate(103 70)">' +
        '<path d="M0 8 v20" stroke="#E7D9C9" stroke-width="3.2" stroke-linecap="round"/>' +
        '<circle cx="0" cy="-2" r="10.5" fill="#FFC2D2" stroke="#E4869F" stroke-width="1.7"/>' +
        '<path d="M0 -2 q7 0 7 -6 q-9 -3 -9 6 q0 8 9 6" fill="none" stroke="#FFF6F9" stroke-width="2.2" stroke-linecap="round"/>' +
        '</g>'
    },
    {
      id: 'prop-balloon', name: '하트 풍선', slot: 'prop', price: 60,
      art: '<path d="M104 78 q-3 14 1 22" fill="none" stroke="#E7D9C9" stroke-width="1.5"/>' +
        '<ellipse cx="104" cy="64" rx="11" ry="13" fill="#FF9DB6" stroke="#E4869F" stroke-width="1.7"/>' +
        '<path d="M104 77 l-2.4 4.4 h4.8Z" fill="#E4869F"/>' +
        '<ellipse cx="100" cy="59" rx="2.6" ry="4" fill="#FFFFFF" opacity="0.55" transform="rotate(-20 100 59)"/>'
    },
    {
      id: 'prop-wand', name: '반짝 마법봉', slot: 'prop', price: 80,
      art: '<g transform="translate(101 66) rotate(16)">' +
        '<path d="M0 30 V12" stroke="#E8C7A0" stroke-width="3.6" stroke-linecap="round"/>' +
        star(0, 4, 9, '#FFE47A', '#E8C74E') +
        star(12, -4, 3, '#FFF3C4') + star(-10, 14, 2.6, '#FFF3C4') +
        '</g>'
    },
    {
      id: 'prop-coffee', name: '커피 한 잔', slot: 'prop', price: 60,
      art: '<g transform="translate(102 84)">' +
        '<path d="M-9 -8 h18 l-2 16 q-7 4 -14 0Z" fill="#FFFDF8" stroke="#E7D9C9" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M9 -4 q7 2 0 8" fill="none" stroke="#E7D9C9" stroke-width="2"/>' +
        '<ellipse cx="0" cy="-8" rx="9" ry="2.6" fill="#8A5A3B"/>' +
        '<path d="M-3 -13 q2 -4 0 -8 M3 -12 q2 -4 0 -7" stroke="#E0CFC2" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
        '</g>'
    },
    {
      id: 'prop-pencil', name: '연필', slot: 'prop', age: 0, price: 40,
      art: '<g transform="translate(100 76) rotate(18)">' +
        '<rect x="-4" y="-20" width="8" height="30" fill="#FFD166" stroke="#D9A32B" stroke-width="1.4"/>' +
        '<path d="M-4 10 L0 18 L4 10Z" fill="#F0C8A0" stroke="#D9A32B" stroke-width="1.2" stroke-linejoin="round"/>' +
        '<path d="M-1.4 15.4 L0 18 L1.4 15.4Z" fill="#5B4A42"/>' +
        '<rect x="-4" y="-22" width="8" height="5" fill="#FFB3C7" stroke="#E4869F" stroke-width="1.2"/>' +
        '</g>'
    },
    {
      id: 'prop-globe', name: '미니 지구본', slot: 'prop', price: 80,
      art: '<g transform="translate(102 74)">' +
        '<path d="M0 12 v6 M-5 19 h10" stroke="#C0AA98" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="0" cy="0" r="12" fill="#9FD3F2" stroke="#5FA7DA" stroke-width="1.7"/>' +
        '<path d="M-7 -4 q4 3 8 0 q3 4 -2 6 q-6 2 -6 -6Z" fill="#9BD9AE"/>' +
        '<path d="M3 1 q5 -1 5 4 q-4 4 -6 0Z" fill="#9BD9AE"/>' +
        '<path d="M-11 0 h22" fill="none" stroke="#DCF2FF" stroke-width="1.2" opacity="0.9"/>' +
        '<ellipse cx="-4" cy="-6" rx="3.4" ry="5" fill="#FFFFFF" opacity="0.4" transform="rotate(-20 -4 -6)"/>' +
        '</g>'
    },
    {
      id: 'prop-clover', name: '네잎클로버', slot: 'prop', price: 40,
      art: '<g transform="translate(102 76)">' +
        '<path d="M0 0 q-2 -9 -9 -9 q-6 1 -3 8 q2 4 9 3Z" fill="#8AD9A6" stroke="#5FB783" stroke-width="1.2"/>' +
        '<path d="M0 0 q2 -9 9 -9 q6 1 3 8 q-2 4 -9 3Z" fill="#A5E5BC" stroke="#5FB783" stroke-width="1.2"/>' +
        '<path d="M0 0 q-9 1 -8 8 q1 6 8 2 q3 -2 1 -8Z" fill="#9BE0B2" stroke="#5FB783" stroke-width="1.2"/>' +
        '<path d="M0 0 q9 1 8 8 q-1 6 -8 2 q-3 -2 -1 -8Z" fill="#B4EBC6" stroke="#5FB783" stroke-width="1.2"/>' +
        '<path d="M0 0 q1 8 -3 14" fill="none" stroke="#5FB783" stroke-width="2" stroke-linecap="round"/>' +
        '</g>'
    },
    {
      id: 'prop-mic', name: '노래 마이크', slot: 'prop', price: 60,
      art: '<g transform="translate(100 76) rotate(-12)">' +
        '<rect x="-5.4" y="-15" width="10.8" height="17" rx="5.4" fill="#C9B6F5" stroke="#9C86D9" stroke-width="1.6"/>' +
        '<path d="M-8 -5 q8 10 16 0" fill="none" stroke="#8A7A70" stroke-width="1.9"/>' +
        '<path d="M0 5 v9" stroke="#8A7A70" stroke-width="2.2"/>' +
        '<path d="M-4.4 15 h8.8" stroke="#8A7A70" stroke-width="2.4" stroke-linecap="round"/>' +
        '<path d="M-2 -11 v6 M2 -11 v6" stroke="#E2D6FB" stroke-width="1.2" opacity="0.9"/>' +
        '</g>'
    },
    {
      id: 'prop-book', name: '그림책', slot: 'prop', price: 60,
      art: '<g transform="translate(102 82) rotate(-8)">' +
        '<path d="M-11 -9 h9 q2 0 2 2 v18 q0 -2 -2 -2 h-9Z" fill="#FFD3B6" stroke="#E8A276" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M11 -9 h-9 q-2 0 -2 2 v18 q0 -2 2 -2 h9Z" fill="#FFE9D8" stroke="#E8A276" stroke-width="1.4" stroke-linejoin="round"/>' +
        '<path d="M-7 -4 h6 M-7 0 h6 M2 -4 h6 M2 0 h6" stroke="#F0B98A" stroke-width="1.1" stroke-linecap="round"/>' +
        heart(0, -12, 2.6, '#FFB3C7') +
        '</g>'
    },
    {
      id: 'prop-teddy', name: '곰 인형', slot: 'prop', price: 80,
      art: '<g transform="translate(101 86)">' +
        '<ellipse cx="0" cy="6" rx="6.4" ry="5" fill="#E3C39A" stroke="#B98F5E" stroke-width="1.3"/>' +
        '<circle cx="-5.4" cy="-11" r="3.6" fill="#E3C39A" stroke="#B98F5E" stroke-width="1.3"/>' +
        '<circle cx="5.4" cy="-11" r="3.6" fill="#E3C39A" stroke="#B98F5E" stroke-width="1.3"/>' +
        '<circle cx="0" cy="-5" r="7.4" fill="#EBCFA8" stroke="#B98F5E" stroke-width="1.4"/>' +
        '<ellipse cx="0" cy="-2" rx="3.2" ry="2.6" fill="#FFF3E0"/>' +
        '<circle cx="-2.6" cy="-6.4" r="1" fill="#5B4A42"/><circle cx="2.6" cy="-6.4" r="1" fill="#5B4A42"/>' +
        '<ellipse cx="0" cy="-1.6" rx="1" ry="0.8" fill="#5B4A42"/>' +
        '<path d="M-1.4 1 q1.4 1.4 2.8 0" fill="none" stroke="#5B4A42" stroke-width="0.9" stroke-linecap="round"/>' +
        '</g>'
    },

    /* ===== 배경·이펙트 : 6 ===== */
    {
      id: 'bg-stars', name: '반짝이 별', slot: 'bg', price: 60, depth: 'back',
      art: star(16, 24, 5.2, '#FFE47A', '#E8C74E') + star(104, 20, 4.4, '#FFD166', '#E8C74E') +
        star(108, 92, 5.4, '#FFC2D2') + star(14, 90, 4.8, '#9FD3F2') +
        star(24, 58, 3, '#FFE9B8') + star(96, 58, 3.2, '#FFE9B8') + star(60, 6, 3.2, '#FFF3C4') +
        '<g fill="#FFF0F5"><circle cx="30" cy="14" r="1.6"/><circle cx="90" cy="10" r="1.4"/>' +
        '<circle cx="114" cy="66" r="1.5"/><circle cx="7" cy="44" r="1.4"/><circle cx="46" cy="112" r="1.3"/></g>'
    },
    {
      id: 'bg-rainbow', name: '무지개', slot: 'bg', price: 100, depth: 'back',
      art: '<g fill="none" stroke-width="7" stroke-linecap="round" opacity="0.6">' +
        '<path d="M-8 112 a68 68 0 0 1 136 0" stroke="#FFB3C6"/>' +
        '<path d="M1 112 a59 59 0 0 1 118 0" stroke="#FFD166"/>' +
        '<path d="M10 112 a50 50 0 0 1 100 0" stroke="#B8E6C8"/>' +
        '<path d="M19 112 a41 41 0 0 1 82 0" stroke="#9FD3F2"/>' +
        '</g>' +
        star(22, 20, 4.2, '#FFE9B8') + star(98, 16, 4.6, '#FFE9B8') +
        '<circle cx="12" cy="106" r="6" fill="#FFFFFF" opacity="0.75"/><circle cx="108" cy="106" r="6" fill="#FFFFFF" opacity="0.75"/>'
    },
    {
      id: 'bg-blossom', name: '벚꽃 잎', slot: 'bg', price: 80, depth: 'back',
      art: petal(18, 30, -24, '#FFC9D8') + petal(100, 24, 32, '#FFD8E3') +
        petal(12, 74, 8, '#FFC9D8') + petal(108, 80, -30, '#FFD8E3') +
        petal(34, 106, 46, '#FFDDE7') + petal(88, 104, -46, '#FFC9D8') +
        petal(30, 12, 60, '#FFD8E3') + petal(106, 52, 12, '#FFE3EB') +
        '<g fill="#FFF0F5"><circle cx="46" cy="16" r="1.3"/><circle cx="76" cy="14" r="1.2"/>' +
        '<circle cx="20" cy="102" r="1.3"/><circle cx="118" cy="40" r="1.2"/></g>'
    },
    {
      id: 'bg-hearts', name: '하트 오라', slot: 'bg', price: 80, depth: 'back',
      art: heart(18, 34, 5.4, '#FFB3C7', '#F090AA', 1) + heart(102, 28, 4.6, '#FFC2D2') +
        heart(12, 82, 4.4, '#FFC2D2') + heart(108, 86, 5, '#FFB3C7', '#F090AA', 1) +
        heart(32, 12, 3.6, '#FFD8E3') + heart(88, 10, 3.4, '#FFD8E3') +
        heart(58, 114, 3.2, '#FFD8E3') + heart(4, 58, 3, '#FFD8E3') + heart(116, 56, 3, '#FFD8E3')
    },
    {
      id: 'bg-clouds', name: '솜사탕 구름', slot: 'bg', price: 60, depth: 'back',
      art: cloud(22, 26, 0.9) + cloud(98, 40, 0.75) + cloud(16, 84, 0.7) + cloud(104, 96, 0.85) +
        '<g fill="#FFFFFF" opacity="0.6"><circle cx="52" cy="10" r="3"/><circle cx="70" cy="120" r="2.6"/></g>'
    },
    {
      id: 'bg-moon', name: '달빛', slot: 'bg', price: 100, depth: 'back',
      art: '<path d="M30 6 q-17 7 -15 23 q2 13 15 15 q-13 -9 -11 -21 q2 -11 11 -17Z" fill="#FFE47A" stroke="#F0C93F" stroke-width="1.4" stroke-linejoin="round"/>' +
        star(88, 18, 5, '#FFF3C4', '#E8C74E') + star(104, 46, 3.4, '#FFE9B8') +
        star(16, 62, 3, '#FFE9B8') + star(96, 100, 3.6, '#FFF3C4') +
        '<circle cx="60" cy="118" r="26" fill="#FFF3C4" opacity="0.18"/>' +
        '<g fill="#FFF0C8"><circle cx="48" cy="26" r="1.4"/><circle cx="76" cy="40" r="1.2"/>' +
        '<circle cx="110" cy="76" r="1.3"/><circle cx="10" cy="30" r="1.2"/></g>'
    }
  ];

  /* ---------------- 조회/그리기 ---------------- */
  var MAP = {};
  for (var i = 0; i < ITEMS.length; i++) MAP[ITEMS[i].id] = ITEMS[i];

  function byId(id) { return (id && MAP[id]) || null; }
  function list() { return ITEMS.slice(); }
  function count() { return ITEMS.length; }
  function slotOf(id) { var it = byId(id); return it ? it.slot : null; }
  function priceOf(id) { var it = byId(id); return it ? it.price : 0; }
  function nameOf(id) { var it = byId(id); return it ? it.name : ''; }

  function slotMeta(slot) {
    for (var i = 0; i < SLOTS.length; i++) if (SLOTS[i].id === slot) return SLOTS[i];
    return null;
  }

  /* 착용한 아이템을 캐릭터 앞/뒤 레이어로 나눠요 */
  var FRONT_ORDER = ['outfit', 'prop', 'face', 'hat'];
  function layers(eq) {
    var back = '', front = '';
    if (!eq) return { back: back, front: front };
    function piece(it) { return '<g data-item="' + it.id + '">' + it.art + '</g>'; }

    var bg = byId(eq.bg);
    if (bg && bg.slot === 'bg') back += piece(bg);

    FRONT_ORDER.forEach(function (slot) {
      var it = byId(eq[slot]);
      if (!it || it.slot !== slot) return;
      if (it.depth === 'back') back += piece(it);
      else front += piece(it);
    });
    return { back: back, front: front };
  }

  window.Shop = {
    SLOTS: SLOTS,
    list: list,
    count: count,
    byId: byId,
    art: function (id) { var it = byId(id); return it ? it.art : ''; },
    nameOf: nameOf,
    priceOf: priceOf,
    slotOf: slotOf,
    slotMeta: slotMeta,
    layers: layers
  };
})();
