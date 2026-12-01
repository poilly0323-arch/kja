/* shop.js — 포켓상점 카탈로그(간식 · 캠프 장식 10 · 캠프 테마 6 · 볼·배지 3 · 등급 5 · 파트너 8)와 구매 규칙
   그림은 characters.js 가 그리고, 여기서는 값·분류·설명과 상태 규칙만 다룹니다. */
(function () {
  'use strict';

  var CATS = [
    { key: 'all', label: '전체', emoji: '✦' },
    { key: 'snack', label: '간식', emoji: '🍪' },
    { key: 'decor', label: '캠프 장식', emoji: '⛺' },
    { key: 'item', label: '볼·배지', emoji: '🔴' },
    { key: 'theme', label: '캠프 테마', emoji: '🎨' },
    { key: 'rank', label: '등급', emoji: '🎖️' },
    { key: 'partner', label: '파트너', emoji: '🐾' }
  ];

  var SNACKS = [
    { id: 'snack_basic', name: '몬스터 간식', emoji: '🍪', price: 3, gain: 12, desc: '파트너가 좋아하는 바삭한 간식. 친밀도 +12.' },
    { id: 'snack_berry', name: '달콤 열매', emoji: '🍓', price: 12, gain: 22, desc: '새콤달콤 열매 한 줌. 친밀도 +22.' },
    { id: 'snack_star', name: '별사탕', emoji: '🍬', price: 30, gain: 40, desc: '반짝이는 별사탕. 친밀도 +40.' },
    { id: 'snack_gold', name: '황금 사과', emoji: '🍎', price: 60, gain: 70, desc: '전설의 황금 사과. 친밀도 +70.' }
  ];

  var BALLS = [
    { id: 'ball_red', name: '캡슐볼', emoji: '🔴', price: 0, tone: 'red', desc: '기본 캡슐볼. 빨간 뚜껑이 트레이너의 상징.' },
    { id: 'ball_blue', name: '블루 캡슐볼', emoji: '🔵', price: 90, tone: 'blue', desc: '물빛 뚜껑의 캡슐볼. 포획 연출이 파랗게 빛나요.' },
    { id: 'ball_gold', name: '골드 캡슐볼', emoji: '🟡', price: 180, tone: 'gold', desc: '반짝이는 황금 캡슐볼. 마스터의 볼.' }
  ];

  var RANK_PRICE = { 2: 200, 3: 340, 4: 520, 5: 720, 6: 980 };
  var PARTNER_PRICE = 220;

  function buildItems() {
    var out = [];
    SNACKS.forEach(function (s) { out.push({ id: s.id, cat: 'snack', name: s.name, emoji: s.emoji, price: s.price, desc: s.desc, gain: s.gain }); });
    (window.CAMP_DECOR || []).forEach(function (d) {
      out.push({ id: d.id, cat: 'decor', name: d.name, emoji: d.emoji, price: d.price, desc: d.desc });
    });
    BALLS.forEach(function (b) { out.push({ id: b.id, cat: 'item', name: b.name, emoji: b.emoji, price: b.price, desc: b.desc, tone: b.tone }); });
    (window.CAMP_THEMES || []).forEach(function (w) {
      if (!w.price) return;
      out.push({ id: w.id, cat: 'theme', name: w.name, emoji: '🎨', price: w.price, desc: w.desc });
    });
    (window.TRAINER_RANKS || []).forEach(function (h) {
      if (h.level === 1) return;
      out.push({ id: 'rank_' + h.level, cat: 'rank', name: 'Lv.' + h.level + ' ' + h.name, emoji: '🎖️', price: RANK_PRICE[h.level] || 300, desc: h.desc, level: h.level });
    });
    (window.MONSTERS || []).forEach(function (m) {
      out.push({ id: 'mon_' + m.id, cat: 'partner', name: m.names[0], emoji: m.emoji, price: PARTNER_PRICE, desc: m.desc, monsterId: m.id });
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
    if (id === 'ball_red' || id === 'theme_meadow' || id === 'rank_1') return true;
    if (id.indexOf('mon_') === 0) return !!(state.partners && state.partners[id.slice(4)]);
    return !!(state.owned && state.owned[id]);
  }

  // 지금 캠프에 놓여 있거나 적용 중이면 그 슬롯 이름을 돌려줍니다
  function activeSlot(state, id) {
    var it = item(id);
    var cat = it ? it.cat : null;
    if (!cat) return null;
    if (cat === 'theme') return state.theme === id ? 'theme' : null;
    if (cat === 'rank') {
      var lv = it.level || 0;
      return (state.rank || 1) === lv ? 'rank' : null;
    }
    if (cat === 'decor') return state.placed && state.placed[id] ? 'decor' : null;
    if (cat === 'item') return state.ballId === id ? 'item' : null;
    if (cat === 'partner') return state.activePartner === it.monsterId ? 'partner' : null;
    return null;
  }

  function buy(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (state.coins < it.price) return { ok: false, msg: '동전이 ' + (it.price - state.coins) + '개 부족해요.' };

    if (it.cat === 'snack') {
      var pid = state.activePartner;
      if (!pid || !state.partners || !state.partners[pid]) return { ok: false, msg: '먼저 파트너를 골라 주세요.' };
      var rec = state.partners[pid];
      state.coins -= it.price;
      rec.affinity = Math.min(100, (rec.affinity || 0) + it.gain);
      rec.feeds = (rec.feeds || 0) + 1;
      state.stats.feeds = (state.stats.feeds || 0) + 1;
      state.daily.fed = (state.daily.fed || 0) + 1;
      state.stats.purchases = (state.stats.purchases || 0) + 1;
      return { ok: true, msg: it.name + ' 냠냠! 친밀도 +' + it.gain + ' (지금 ' + rec.affinity + ')', item: it, snack: true };
    }

    if (owns(state, id) && it.cat !== 'rank') return { ok: false, msg: '이미 가지고 있어요.' };

    if (it.cat === 'rank') {
      var lv = it.level || 2;
      if (state.rank >= lv) return { ok: false, msg: '이미 이 등급이에요.' };
      if (state.rank !== lv - 1) return { ok: false, msg: 'Lv.' + (lv - 1) + ' 등급을 먼저 올려 주세요.' };
    }

    state.coins -= it.price;
    state.owned[id] = 1;
    state.stats.purchases = (state.stats.purchases || 0) + 1;

    if (it.cat === 'decor') {
      state.placed[id] = 1;
    } else if (it.cat === 'rank') {
      state.rank = it.level || 1;
    } else if (it.cat === 'theme') {
      state.theme = id;
    } else if (it.cat === 'item') {
      state.ballId = id;
    } else if (it.cat === 'partner') {
      var mid = it.monsterId;
      state.partners[mid] = { affinity: 20, feeds: 0, pats: 0, wins: 0 };
      state.activePartner = mid;
    }
    return { ok: true, msg: it.name + ' 구매 완료! −' + it.price + '🪙', item: it, coins: state.coins };
  }

  function equip(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (it.cat === 'snack') return { ok: false, msg: '간식은 사는 즉시 파트너가 먹어요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat === 'theme') { state.theme = id; return { ok: true, msg: it.name + ' 테마로 바꿨어요!', slot: 'theme', item: it }; }
    if (it.cat === 'decor') { state.placed[id] = 1; return { ok: true, msg: it.name + '을(를) 캠프에 놓았어요!', slot: 'decor', item: it }; }
    if (it.cat === 'rank') { return { ok: true, msg: '이미 이 등급이에요.', slot: 'rank', item: it }; }
    if (it.cat === 'item') { state.ballId = id; return { ok: true, msg: it.name + '으로 바꿨어요!', slot: 'item', item: it }; }
    if (it.cat === 'partner') {
      var mid = it.monsterId;
      if (!state.partners[mid]) return { ok: false, msg: '먼저 파트너를 맞이해 주세요.' };
      state.activePartner = mid;
      return { ok: true, msg: mid + ' 파트너가 앞에 나왔어요!', slot: 'partner', item: it };
    }
    return { ok: false, msg: '적용할 수 없어요.' };
  }

  function togglePlace(state, id) {
    var it = item(id);
    if (!it) return { ok: false, msg: '없는 아이템이에요.' };
    if (!owns(state, id)) return { ok: false, msg: '먼저 상점에서 사야 해요.' };
    if (it.cat !== 'decor') return equip(state, id);
    if (state.placed[id]) {
      delete state.placed[id];
      return { ok: true, msg: it.name + '을(를) 캠프에서 잠시 뺐어요.' };
    }
    state.placed[id] = 1;
    return { ok: true, msg: it.name + '을(를) 캠프에 놓았어요!' };
  }

  function toggle(state, id) {
    var slot = activeSlot(state, id);
    if (slot && slot === 'decor') return togglePlace(state, id);
    return equip(state, id);
  }

  window.SHOP_ITEMS = ITEMS;
  window.SHOP_CATS = CATS;
  window.SHOP_SNACKS = SNACKS;
  window.SHOP_BALLS = BALLS;
  window.shopItem = item;
  window.shopOwns = owns;
  window.shopActiveSlot = activeSlot;
  window.shopEquippedSlot = activeSlot;
  window.shopBuy = buy;
  window.shopEquip = equip;
  window.shopTogglePlace = togglePlace;
  window.shopToggle = toggle;
})();
