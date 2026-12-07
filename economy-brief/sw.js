/* sw.js — 아침 경제 브리핑 오프라인 캐시
   · 화면(index.html)과 오늘의 내용(briefing_data.js)은 '네트워크 우선'
     → 아침 9:40에 예약 작업이 내용을 갱신하면 바로 새 브리핑이 보입니다.
   · 스타일·스크립트·아이콘은 '캐시 우선' → 지하철에서도 빠르게 열립니다. */
var CACHE = 'kja-economy-brief-v21';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=17',
  './briefing_data.js?v=22',
  './portfolio_data.js?v=17',
  './app.js?v=17',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-512-maskable.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS)['catch'](function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function networkFirst(req, fallbackUrl) {
  return fetch(req).then(function (res) {
    var copy = res.clone();
    caches.open(CACHE).then(function (c) { c.put(req, copy); });
    return res;
  })['catch'](function () {
    return caches.match(req).then(function (hit) {
      return hit || (fallbackUrl ? caches.match(fallbackUrl) : undefined);
    });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  var url = req.url || '';

  if (req.mode === 'navigate') {
    e.respondWith(networkFirst(req, './index.html'));
    return;
  }

  /* 오늘의 내용과 내 종목은 항상 새 것을 먼저 시도합니다 */
  if (url.indexOf('briefing_data.js') !== -1 || url.indexOf('portfolio_data.js') !== -1) {
    e.respondWith(networkFirst(req));
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      });
    })
  );
});
