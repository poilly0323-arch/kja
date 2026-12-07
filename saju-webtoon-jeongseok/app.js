/* app.js — 「해는 낮은 곳부터 데운다」 화면 그리기 + 읽기 진행/화 이동 */
(function () {
  'use strict';

  var storiesRoot = document.getElementById('stories');
  var barEp = document.getElementById('barEp');
  var progressBar = document.getElementById('progressBar');
  var chapbar = document.getElementById('chapbar');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chap'));

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 화 그리기 ── */
  var html = '';

  STORIES.forEach(function (ep, i) {
    var next = STORIES[i + 1];
    var nextLabel = next ? (next.age + ' · ' + next.title) : '맺음말';
    var nextHref = next ? '#ep' + next.n : '#ending';
    var future = ep.tag && ep.tag.indexOf('앞날') >= 0;

    html += '<article class="ep" id="ep' + ep.n + '" data-ep="' + ep.n + '" style="--ep:' + ep.hue + '">';

    /* 머리 */
    html += '<header class="ep-head reveal">'
      + '<div class="ep-top"><span class="ep-no">' + esc(ep.dec) + '</span>'
      + '<span class="ep-tag' + (future ? ' future' : '') + '">' + esc(ep.tag) + '</span></div>'
      + '<h2 class="ep-title">' + esc(ep.title) + '</h2>'
      + '<div class="ep-chips">'
      + '<span class="chip age">' + esc(ep.age) + '</span>'
      + '<span class="chip ganji">' + esc(ep.ganji) + ' 대운</span>'
      + '<span class="chip">' + esc(ep.range) + '</span>'
      + '<span class="chip">' + esc(ep.years) + '</span>'
      + '</div></header>';

    /* 컷 */
    html += '<figure class="panel">'
      + '<img src="' + esc(ep.img) + '" alt="' + esc(ep.alt) + '" width="800" height="1200"'
      + (i === 0 ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async" data-ep="' + ep.n + '">'
      + '<figcaption class="narration">' + esc(ep.narration) + '</figcaption>';

    (ep.bubbles || []).forEach(function (b) {
      html += '<div class="bubble ' + esc(b.pos || 'br') + '">'
        + '<span class="b-who">' + esc(b.who) + '</span>'
        + '<p>' + esc(b.text) + '</p></div>';
    });

    html += '</figure>';

    /* 본문 */
    html += '<div class="ep-body">';
    ep.story.forEach(function (p) { html += '<p>' + esc(p) + '</p>'; });

    if (ep.say) {
      html += '<div class="say reveal"><span class="s-who">' + esc(ep.say.who) + '</span>'
        + '<p>' + esc(ep.say.text) + '</p></div>';
    }

    html += '<div class="saju-note reveal"><p class="sn-head">사주 한 컷</p><dl>';
    ep.points.forEach(function (pt) {
      html += '<div class="sn-row"><dt>' + esc(pt[0]) + '</dt><dd>' + esc(pt[1]) + '</dd></div>';
    });
    html += '</dl></div>';

    if (ep.wealth) {
      html += '<div class="wealth reveal">'
        + '<p class="w-head"><span class="w-ico" aria-hidden="true">💰</span>' + esc(ep.wealth.head) + '</p>'
        + '<p class="w-body">' + esc(ep.wealth.body) + '</p></div>';
    }

    if (ep.quote) html += '<blockquote class="quote reveal">' + esc(ep.quote) + '</blockquote>';
    if (ep.close) html += '<p class="close">' + esc(ep.close) + '</p>';

    html += '</div>';

    /* 다음 화 */
    html += '<a class="next" href="' + nextHref + '">'
      + '<span>' + (next ? '다음 화' : '마지막') + '</span>'
      + '<b>' + esc(nextLabel) + '</b><i>→</i></a>';

    html += '</article>';
  });

  storiesRoot.innerHTML = html;

  /* ── 이미지 로드 표시 ── */
  var imgs = Array.prototype.slice.call(document.querySelectorAll('.panel img'));
  window.__imgStatus = imgs.map(function (img) {
    return { src: img.getAttribute('src'), ok: false };
  });

  function markLoaded(img, ok) {
    var idx = imgs.indexOf(img);
    if (idx >= 0 && window.__imgStatus[idx]) window.__imgStatus[idx].ok = ok;
    if (ok) {
      img.classList.add('loaded');
    } else {
      window.__errs.push('img:' + img.getAttribute('src'));
      img.style.opacity = '1';
      img.alt = '이미지를 불러오지 못했어요.';
    }
  }

  imgs.forEach(function (img) {
    if (img.complete && img.naturalWidth > 0) markLoaded(img, true);
    img.addEventListener('load', function () { markLoaded(img, true); });
    img.addEventListener('error', function () { markLoaded(img, false); });
  });

  /* ── 등장 애니메이션 ── */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if ('IntersectionObserver' in window) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          ro.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ── 읽은 화 표시 ── */
  var READ_KEY = 'saju-webtoon-jeongseok.read.v1';
  var read = {};
  try {
    read = JSON.parse(localStorage.getItem(READ_KEY) || '{}') || {};
  } catch (e) { read = {}; }

  function paintRead() {
    chips.forEach(function (a) {
      var id = a.getAttribute('data-target');
      if (read[id]) a.classList.add('done');
    });
  }
  paintRead();

  /* ── 현재 화 따라가기 ── */
  var sections = [{ id: 'cover', label: '표지' }];
  STORIES.forEach(function (ep) { sections.push({ id: 'ep' + ep.n, label: ep.dec.slice(1) }); });

  var activeId = 'cover';

  function setActive(id, label) {
    if (id === activeId && barEp.textContent === label) return;
    activeId = id;
    barEp.textContent = label;
    chips.forEach(function (a) {
      var on = a.getAttribute('data-target') === id;
      a.classList.toggle('on', on);
      if (on) {
        a.setAttribute('aria-current', 'true');
        keepChipVisible(a);
      } else {
        a.removeAttribute('aria-current');
      }
    });
    if (id.indexOf('ep') === 0) {
      read[id] = 1;
      try { localStorage.setItem(READ_KEY, JSON.stringify(read)); } catch (e) {}
      paintRead();
    }
  }

  function keepChipVisible(a) {
    var box = chapbar.querySelector('.chapbar-in');
    if (!box) return;
    var left = a.offsetLeft - 12;
    var right = a.offsetLeft + a.offsetWidth + 12;
    if (left < box.scrollLeft) box.scrollTo({ left: left - 12, behavior: 'smooth' });
    else if (right > box.scrollLeft + box.clientWidth) box.scrollTo({ left: right - box.clientWidth + 12, behavior: 'smooth' });
  }

  /* 스크롤 위치로 현재 화 판단 (안정적) */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      var y = window.scrollY + 120;
      var cur = sections[0];
      for (var i = 0; i < sections.length; i++) {
        var el = document.getElementById(sections[i].id);
        if (el && el.offsetTop <= y) cur = sections[i];
      }
      var all = document.documentElement.scrollHeight - window.innerHeight;
      var p = all > 0 ? Math.min(1, Math.max(0, window.scrollY / all)) : 0;
      progressBar.style.width = (p * 100).toFixed(1) + '%';
      setActive(cur.id, cur.label);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* 화 칩 클릭 — 부드럽게 이동 */
  chips.forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('data-target');
      var el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', '#' + id);
    });
  });

  /* 스크롤 진행률을 화 칩 진행 표시로도 사용 */
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) onScroll();
  });
})();
