/* sw.js — 면접 암기 노트 오프라인 캐시
   화면(HTML)은 네트워크 우선, 나머지 자원은 캐시 우선이라
   고친 내용이 바로 반영되면서도 지하철에서도 열립니다.
   v12 — 「🤖 AI·인성」 메뉴(8문항) · 일정 가이드 카드 추가 — 세트 4개 */
var CACHE = 'kja-interview-prep-v12';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=12',
  './data.js?v=12',
  './app.js?v=12',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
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

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      })['catch'](function () {
        return caches.match('./index.html');
      })
    );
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
