/* shop.js — 상점 카탈로그(반려동물 8 · 가구 10 · 집 업그레이드 5 · 벽지 5)와 구매·배치 규칙 */
(function () {
  'use strict';

  var CATS = [
    { key: 'all', label: '전체', emoji: '✦' },
    { key: 'pet', label: '반려동물', emoji: '🐾' },
    { key: 'furniture', label: '가구·소품', emoji: '🛋️' },
    { key: 'house', label: '집 업그레이드', emoji: '🏡' },
    { key: 'wall', label: '벽지 테마', emoji: '🎨' }
  ];

  var HOUSE_PRICE = { 2: 260, 3: 430, 4: 640, 5: 880, 6: 1250 };

  function buildItems() {
    var out = [];
    (window.PETS || []).forEach(function (p) {
      out.push({ id: p.id, cat: 'pet', name: p.name, emoji: p.emoji, price: p.price, desc: p.desc });
    });
    (window.FURNITURE || []).forEach(function (f) {
      out.push({ id: f.id, cat: 'furniture', name: f.name, emoji: f.emoji, price: f.price, desc: f.desc });
    });
    (window.HOUSE_LEVELS || []).forEach(function (h) {
      if (h.level === 1) return;
      out.push({
        id: h.id, cat: 'house', name: 'Lv.' + h.level + ' ' + h.name, emoji: '🏡',
        price: HOUSE_PRICE[h.level] || 300, desc: h.desc, level: h.level
      });
    });
    (window.WALLPAPERS || []).forEach(function (w) {
      if (!w.price) return;
      out.push({ id: w.id, cat: 'wall', name: w.name + ' 벽지', emoji: '🎨', price: w.price, desc: w.name + ' 빛깔로 방 분위기를 바꿔요.' });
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
    if (id === 'wall_cream' || id === 'house_lv1') return true;
    return !!(state.owned && state.owned[id]);
  }
  function activeSlot(state, id) {
    var it = item(id);
    if (!it) return null;
    if (it.cat === 'wall') return state.wallpaper === id ? 'wall' : null;
    if (it.cat === 'house') return (state.houseLevel || 1) === (it.level || 0) ? 'house' : null;
    if (it.cat === 'furniture') return state.placed && state.placed[id] ? 'furniture' : null;
    if (it.cat === 'pet') return state.pets && state.pets[id] ? 'pet' : null;
    return null;
  }
  function buy(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (it.cat === 'house') {
      var lv = it.level || 2;
      if (state.houseLevel >= lv) return { ok: false, msg: '이미 이 집에 살고 있어요.' };
      if (state.houseLevel !== lv - 1) return { ok: false, msg: 'Lv.' + (lv - 1) + ' 집을 먼저 업그레이드해 주세요.' };
    } else if (owns(state, id)) return { ok: false, msg: '이미 가지고 있어요.' };
    if (state.coins < it.price) return { ok: false, msg: '동전이 ' + (it.price - state.coins) + '개 부족해요. 문제를 풀어 모아 보세요!' };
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
    if (it.cat === 'wall') { state.wallpaper = id; return { ok: true, msg: it.name + '(으)로 바꿨어요!', slot: 'wall', item: it }; }
    if (it.cat === 'furniture') { state.placed[id] = 1; return { ok: true, msg: it.name + '을(를) 방에 놓았어요!', slot: 'furniture', item: it }; }
    if (it.cat === 'house') { return { ok: true, msg: '이미 우리 집이에요.', slot: 'house', item: it }; }
    if (it.cat === 'pet') {
      if (!state.pets[id]) return { ok: false, msg: '먼저 반려동물을 맞이해 주세요.' };
      return { ok: true, msg: it.name + '이(가) 방에서 기다려요!', slot: 'pet', item: it };
    }
    return { ok: false, msg: '적용할 수 없어요.' };
  }
  function togglePlace(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat !== 'furniture') return equip(state, id);
    if (state.placed[id]) {
      delete state.placed[id];
      return { ok: true, msg: it.name + '을(를) 방에서 잠시 뺐어요.' };
    }
    state.placed[id] = 1;
    return { ok: true, msg: it.name + '을(를) 방에 놓았어요!' };
  }

  window.SHOP_ITEMS = ITEMS;
  window.SHOP_CATS = CATS;
  window.shopItem = item;
  window.shopOwns = owns;
  window.shopActiveSlot = activeSlot;
  window.shopBuy = buy;
  window.shopEquip = equip;
  window.shopTogglePlace = togglePlace;
})();
