// 최소 서비스 워커 — ‘홈 화면에 추가 / 앱 설치’가 되도록 fetch 처리기만 둡니다.
// 캐시를 끼워 넣지 않아 ?v= 로 붙이는 새 버전 파일이 항상 그대로 내려받아집니다.
const VERSION = 'v44';   // index.html 의 ?v=44 과 함께 올립니다

const OFFLINE = () => new Response(
  '인터넷에 연결되면 다시 열 수 있어요.',
  { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(req).catch(() => OFFLINE()));
});
