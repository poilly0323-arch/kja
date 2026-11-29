/* shop.js — 해적 상점 카탈로그와 구매·착용 규칙
   아이템 그림 자체는 characters.js 의 CHAR_LAYERS 가 그립니다. 여기서는 값·분류·설명과 규칙만. */
(function () {
  'use strict';

  var CATS = [
    { key: 'all', label: '전체', emoji: '✦' },
    { key: 'pet', label: '동물 동료', emoji: '🐾' },
    { key: 'weapon', label: '무기', emoji: '⚔️' },
    { key: 'haki', label: '패기·오라', emoji: '🔥' },
    { key: 'outfit', label: '의상·모자', emoji: '👑' },
    { key: 'ship', label: '해적선', emoji: '🚢' }
  ];

  var ITEMS = [
    // ---- 동물 동료 ----
    { id: 'pet_lizard', cat: 'pet', name: '개코도마뱀', emoji: '🦎', price: 90, desc: '코끝이 반질반질, 갑판을 종종종 달리는 초록 점박이 도마뱀.' },
    { id: 'pet_chicken', cat: 'pet', name: '꼬꼬닭', emoji: '🐔', price: 70, desc: '아침을 알리는 흰 닭. 벼슬이 아주 자랑스럽습니다.' },
    { id: 'pet_dog', cat: 'pet', name: '강아지', emoji: '🐶', price: 80, desc: '꼬리를 흔들면 배가 출렁이는 충견. 이름은 아직 정하지 않았어요.' },
    { id: 'pet_parrot', cat: 'pet', name: '앵무새', emoji: '🦜', price: 110, desc: '선장의 말을 그대로 따라 하는 수다쟁이 항해사.' },
    { id: 'pet_turtle', cat: 'pet', name: '아기 거북이', emoji: '🐢', price: 100, desc: '느려도 끝까지 가는 등껍질 친구.' },
    { id: 'pet_cat', cat: 'pet', name: '검은 고양이', emoji: '🐱', price: 120, desc: '밤의 돛대 위에서 별을 세는 검은 고양이.' },
    { id: 'pet_panda', cat: 'pet', name: '아기 판다', emoji: '🐼', price: 160, desc: '대나무 대신 보물을 껴안고 자는 아기 판다.' },

    // ---- 무기 ----
    { id: 'weapon_sword', cat: 'weapon', name: '해적 명검', emoji: '🗡️', price: 140, desc: '바닷바람을 베는 한 자루 명검.' },
    { id: 'weapon_twin', cat: 'weapon', name: '쌍검', emoji: '⚔️', price: 200, desc: '양손에 하나씩. 회전 베기가 가능해집니다.' },
    { id: 'weapon_pistol', cat: 'weapon', name: '해적 권총', emoji: '🔫', price: 160, desc: '한 발에 소원 하나. 총구에 금빛 장식.' },
    { id: 'weapon_rifle', cat: 'weapon', name: '저격총', emoji: '🎯', price: 220, desc: '돛대 꼭대기까지 조준하는 긴 사거리 총.' },
    { id: 'weapon_trident', cat: 'weapon', name: '황금 삼지창', emoji: '🔱', price: 300, desc: '바다의 왕이 들었다는 세 갈래 창.' },
    { id: 'weapon_axe', cat: 'weapon', name: '해적 도끼', emoji: '🪓', price: 180, desc: '닻을 자르는 데도 쓰는 묵직한 도끼.' },

    // ---- 패기 ----
    { id: 'haki_buso', cat: 'haki', name: '무장색 패기', emoji: '🖤', price: 240, desc: '검붉은 금속 광택이 팔을 감싸는 무장색 패기.' },
    { id: 'haki_kenbun', cat: 'haki', name: '견문색 패기', emoji: '💙', price: 200, desc: '눈을 감아도 기척을 읽는 푸른 파동.' },
    { id: 'haki_haoshoku', cat: 'haki', name: '패왕색 패기', emoji: '⚡', price: 320, desc: '검붉은 번개가 갈라지는 왕의 기운. 간부만 쓸 수 있다는 전설의 패기.' },

    // ---- 의상·모자 ----
    { id: 'outfit_captain', cat: 'outfit', name: '선장 모자', emoji: '⛵', price: 180, desc: '해골 장식이 반짝이는 선장의 이각모.' },
    { id: 'outfit_bandana', cat: 'outfit', name: '해적 두건', emoji: '🧣', price: 90, desc: '바닷바람을 막아 주는 빨간 두건.' },
    { id: 'outfit_cape', cat: 'outfit', name: '보물 망토', emoji: '🧥', price: 260, desc: '금실로 테두리를 두른 붉은 망토.' },
    { id: 'outfit_flag', cat: 'outfit', name: '해적 깃발', emoji: '🏴‍☠️', price: 150, desc: '등 뒤에 꽂는 해골 깃발. 멀리서도 나를 알아본다.' },
    { id: 'outfit_compass', cat: 'outfit', name: '황금 나침반', emoji: '🧭', price: 130, desc: '어디서든 보물 쪽을 가리키는 목걸이.' },
    { id: 'outfit_crown', cat: 'outfit', name: '황금 왕관', emoji: '👑', price: 340, desc: '바다의 정점에 선 자만 쓸 수 있는 왕관.' },

    // ---- 해적선 업그레이드 ----
    { id: 'ship_brig', cat: 'ship', name: '삼단 돛대 범선', emoji: '⛵', price: 260, desc: '돛대를 세 개로 늘린 빠른 범선. 바람을 세 갈래로 받습니다.' },
    { id: 'ship_lion', cat: 'ship', name: '황금 사자 뱃머리', emoji: '🦁', price: 360, desc: '뱃머리에 금빛 사자를 세우고 난간을 황금으로 두른 배.' },
    { id: 'ship_dragon', cat: 'ship', name: '용머리 사황 전함', emoji: '🐉', price: 480, desc: '용머리와 비늘 장식, 붉은 돛을 단 사황의 전함.' },
    { id: 'ship_blackpearl', cat: 'ship', name: '흑진주 해적선', emoji: '🏴‍☠️', price: 420, desc: '검은 선체에 은빛 테두리, 흑진주를 얹은 밤의 해적선.' },
    { id: 'ship_golden', cat: 'ship', name: '패왕의 황금 기함', emoji: '👑', price: 620, desc: '황금 선체와 왕관 뱃머리, 금빛 물결을 가르는 기함.' }
  ];

  var SLOT_OF = { pet: 'pet', weapon: 'weapon', haki: 'haki', outfit: 'outfit', ship: 'ship' };

  function item(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }

  function isArr(v) { return Object.prototype.toString.call(v) === '[object Array]'; }

  function owns(state, id) { return !!(state.owned && state.owned[id]); }

  /* 🐾 동료는 여러 마리 함께 태웁니다 — equip.pets 배열이 진짜 목록이고,
     equip.pet 은 예전 저장본·예전 코드가 읽는 대표 한 마리(pets[0])입니다. */
  function petIds(equip) {
    var out = [];
    if (!equip) return out;
    var arr = equip.pets;
    var i;
    if (isArr(arr)) {
      for (i = 0; i < arr.length; i++) {
        var id = arr[i];
        var it = typeof id === 'string' ? item(id) : null;
        if (it && it.cat === 'pet' && out.indexOf(id) < 0) out.push(id);
      }
    }
    if (!out.length && typeof equip.pet === 'string') {
      var one = item(equip.pet);
      if (one && one.cat === 'pet') out.push(equip.pet);
    }
    return out;
  }

  function setPets(state, list) {
    if (!state.equip) state.equip = {};
    state.equip.pets = list;
    state.equip.pet = list[0] || null;
    return list;
  }

  function petsOf(state) { return petIds(state && state.equip); }

  function equippedSlot(state, id) {
    var it = item(id);
    if (!it) return null;
    if (it.cat === 'pet') return petsOf(state).indexOf(id) >= 0 ? 'pet' : null;
    var slot = SLOT_OF[it.cat];
    return state.equip && state.equip[slot] === id ? slot : null;
  }

  function buy(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (owns(state, id)) return { ok: false, msg: '이미 가지고 있어요.' };
    if (state.coins < it.price) return { ok: false, msg: '동전이 ' + (it.price - state.coins) + '개 부족해요.' };
    state.coins -= it.price;
    state.owned[id] = 1;
    state.stats.purchases = (state.stats.purchases || 0) + 1;
    return { ok: true, msg: it.name + ' 구매 완료! −' + it.price + '🪙', item: it, coins: state.coins };
  }

  function equip(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat === 'pet') {
      // 같은 동료를 또 태우지 않고, 앞서 산 동료는 그대로 둔 채 한 마리를 더합니다
      var list = petsOf(state).slice();
      if (list.indexOf(id) >= 0) return { ok: false, msg: it.name + '은(는) 이미 함께 타고 있어요.' };
      list.push(id);
      setPets(state, list);
      return { ok: true, msg: it.name + ' 착용! 동료 ' + list.length + '마리', slot: 'pet', item: it, count: list.length };
    }
    var slot = SLOT_OF[it.cat];
    state.equip[slot] = id;
    return { ok: true, msg: it.name + ' 착용!', slot: slot, item: it };
  }

  // slot 만 주면 그 부위를 비우고, 동료(pet)는 id 를 주면 그 한 마리만 내립니다
  function unequip(state, slot, id) {
    if (!state.equip) return { ok: false, msg: '착용 중인 게 없어요.' };
    if (slot === 'pet') {
      var list = petsOf(state);
      if (id) {
        var i = list.indexOf(id);
        if (i < 0) return { ok: false, msg: '함께 타고 있지 않은 동료예요.' };
        list.splice(i, 1);
        setPets(state, list);
        var one = item(id);
        return { ok: true, msg: (one ? one.name : '동료') + ' 해제했어요.', slot: 'pet', left: list.length };
      }
      if (!list.length) return { ok: false, msg: '착용 중인 게 없어요.' };
      setPets(state, []);
      return { ok: true, msg: '동료 ' + list.length + '마리를 모두 내렸어요.', slot: 'pet', left: 0 };
    }
    if (!state.equip[slot]) return { ok: false, msg: '착용 중인 게 없어요.' };
    var it = item(state.equip[slot]);
    state.equip[slot] = null;
    return { ok: true, msg: (it ? it.name : '아이템') + ' 해제했어요.' };
  }

  function toggle(state, id) {
    var slot = equippedSlot(state, id);
    if (slot) return unequip(state, slot, slot === 'pet' ? id : undefined);
    return equip(state, id);
  }

  window.SHOP_ITEMS = ITEMS;
  window.SHOP_CATS = CATS;
  window.shopItem = item;
  window.shopPetIds = petIds;
  window.shopPets = petsOf;
  window.shopIsPet = function (id) { var it = item(id); return !!(it && it.cat === 'pet'); };
  window.shopOwns = owns;
  window.shopEquippedSlot = equippedSlot;
  window.shopBuy = buy;
  window.shopEquip = equip;
  window.shopUnequip = unequip;
  window.shopToggle = toggle;
  window.SHOP_SLOT = SLOT_OF;
})();
