/* shop.js — 상점 카탈로그(반려동물 8 · 가구/소품 10 · 집 업그레이드 5 · 벽지 테마 5)와 구매·배치 규칙
   그림은 characters.js 가 그리고, 여기서는 값·분류·설명과 상태 규칙만 다룹니다. */
(function () {
  'use strict';

  var CATS = [
    { key: 'all', label: '전체', emoji: '✦' },
    { key: 'pet', label: '반려동물', emoji: '🐾' },
    { key: 'furniture', label: '가구·소품', emoji: '🛋️' },
    { key: 'house', label: '집 업그레이드', emoji: '🏡' },
    { key: 'wall', label: '벽지 테마', emoji: '🎨' }
  ];

  function buildItems() {
    var out = [];
    (window.PETS || []).forEach(function (p) {
      out.push({ id: p.id, cat: 'pet', name: p.name, emoji: p.emoji, price: p.price, desc: p.desc });
    });
    (window.FURNITURE || []).forEach(function (f) {
      out.push({ id: f.id, cat: 'furniture', name: f.name, emoji: f.emoji, price: f.price, desc: f.desc });
    });
    var housePrice = { 2: 220, 3: 380, 4: 560, 5: 780, 6: 1100 };
    (window.HOUSE_LEVELS || []).forEach(function (h) {
      if (h.level === 1) return;
      out.push({
        id: h.id, cat: 'house', name: 'Lv.' + h.level + ' ' + h.name, emoji: '🏡',
        price: housePrice[h.level] || 300, desc: h.desc, level: h.level
      });
    });
    (window.WALLPAPERS || []).forEach(function (w) {
      if (!w.price) return;
      out.push({ id: w.id, cat: 'wall', name: w.name, emoji: '🎨', price: w.price, desc: w.desc });
    });
    return out;
  }

  var ITEMS = buildItems();

  function item(id) {
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i];
    return null;
  }

  function owns(state, id) {
    if (!state) return false;
    if (id === 'wall_pastel' || id === 'house_lv1') return true;
    return !!(state.owned && state.owned[id]);
  }

  // 지금 집에 놓여 있거나 적용 중이면 그 슬롯 이름을 돌려줍니다
  function activeSlot(state, id) {
    var it = item(id);
    var cat = it ? it.cat : null;
    if (!cat) return null;
    if (cat === 'wall') return state.wallpaper === id ? 'wall' : null;
    if (cat === 'house') {
      var lv = it.level || 0;
      return (state.houseLevel || 1) === lv ? 'house' : null;
    }
    if (cat === 'furniture') return state.placed && state.placed[id] ? 'furniture' : null;
    if (cat === 'pet') return state.pets && state.pets[id] ? 'pet' : null;
    return null;
  }

  function buy(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (owns(state, id)) return { ok: false, msg: '이미 가지고 있어요.' };
    if (it.cat === 'house') {
      var lv = it.level || 2;
      if (state.houseLevel >= lv) return { ok: false, msg: '이미 이 집에 살고 있어요.' };
      if (state.houseLevel !== lv - 1) return { ok: false, msg: 'Lv.' + (lv - 1) + ' 집을 먼저 업그레이드해 주세요.' };
    }
    if (state.coins < it.price) return { ok: false, msg: '동전이 ' + (it.price - state.coins) + '개 부족해요.' };
    state.coins -= it.price;
    state.owned[id] = 1;
    state.stats.purchases = (state.stats.purchases || 0) + 1;
    if (it.cat === 'pet') {
      state.pets[id] = { affection: 0, feeds: 0, pats: 0 };
    } else if (it.cat === 'furniture') {
      state.placed[id] = 1;
    } else if (it.cat === 'house') {
      state.houseLevel = it.level || 1;
    } else if (it.cat === 'wall') {
      state.wallpaper = id;
    }
    return { ok: true, msg: it.name + ' 구매 완료! −' + it.price + '🪙', item: it, coins: state.coins };
  }

  function equip(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat === 'wall') { state.wallpaper = id; return { ok: true, msg: it.name + ' 테마로 바꿨어요!', slot: 'wall', item: it }; }
    if (it.cat === 'furniture') { state.placed[id] = 1; return { ok: true, msg: it.name + '을(를) 집에 놓았어요!', slot: 'furniture', item: it }; }
    if (it.cat === 'house') { return { ok: true, msg: '이미 우리 집이에요.', slot: 'house', item: it }; }
    if (it.cat === 'pet') {
      if (!state.pets[id]) return { ok: false, msg: '먼저 반려동물을 맞이해 주세요.' };
      return { ok: true, msg: it.name + '이(가) 집에서 기다려요!', slot: 'pet', item: it };
    }
    return { ok: false, msg: '적용할 수 없어요.' };
  }

  function unequip(state, slot) {
    if (slot === 'wall') { state.wallpaper = 'wall_pastel'; return { ok: true, msg: '기본 파스텔 벽지로 돌아갔어요.' }; }
    if (slot === 'furniture') return { ok: false, msg: '가구는 집에서 빼기로 정리해요.' };
    return { ok: false, msg: '해제할 수 없어요.' };
  }

  function togglePlace(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat !== 'furniture') return equip(state, id);
    if (state.placed[id]) {
      delete state.placed[id];
      return { ok: true, msg: it.name + '을(를) 집에서 잠시 뺐어요.' };
    }
    state.placed[id] = 1;
    return { ok: true, msg: it.name + '을(를) 집에 놓았어요!' };
  }

  function toggle(state, id) {
    var slot = activeSlot(state, id);
    if (slot && slot === 'furniture') return togglePlace(state, id);
    return equip(state, id);
  }

  window.SHOP_ITEMS = ITEMS;
  window.SHOP_CATS = CATS;
  window.shopItem = item;
  window.shopOwns = owns;
  window.shopActiveSlot = activeSlot;
  window.shopEquippedSlot = activeSlot;
  window.shopBuy = buy;
  window.shopEquip = equip;
  window.shopUnequip = unequip;
  window.shopTogglePlace = togglePlace;
  window.shopToggle = toggle;
})();
