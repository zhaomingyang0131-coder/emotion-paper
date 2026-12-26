/* 情绪小纸条 PWA service worker
   策略：优先网络拿新版，离线时用缓存兜底。
   只缓存本站静态核心文件；私密输入只在页面内存里，从不经过网络，也不进缓存。 */
const CACHE = 'emotion-paper-v9';
const CORE = [
  './',
  './index.html',
  './style.css',
  './script.js',
  './faraway.js',
  './world-data.js',
  './steps-data.js',
  './manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(CORE.map(u=>new Request(u,{cache:'reload'}))))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 跨域请求（电台直播流、外部原文等）不拦截、不缓存
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req,{cache:'no-cache'})
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => {
          if (hit) return hit;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return new Response('', { status: 504, statusText: 'offline' });
        })
      )
  );
});
