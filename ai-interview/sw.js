/* sw.js — AI 면접 화상 연습 오프라인 캐시
   화면(HTML)은 네트워크 우선, 나머지 자원은 캐시 우선이라
   고친 내용이 바로 반영되면서도 오프라인에서도 열립니다.
   v3 — AI·인성 8문항 + 개발원 22문항 + 랜덤 3문항 모의면접 · 화상 녹화 · IndexedDB 보관함
   v4 — 자기소개 교체: a1(AI·인성)·j1(개발원)을 2027-01-01 승인한 40초 원문으로 (j1 목표 40초·"1분" 뺌) */
var CACHE = 'kja-ai-interview-v4';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=4',
  './data.js?v=4',
  './app.js?v=4',
  './manifest.webmanifest',
  './icon.svg',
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
