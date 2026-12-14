/* RO 倖存者 · 戰力榜 Service Worker
   策略：页面走网络优先（保证每天看到最新），失败回退缓存；静态资源缓存优先 */
const V = 'ro-rank-v166';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './wiki.html', './notice.html', './inspect.html'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => c.addAll(CORE).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then(r => {
          const cp = r.clone();
          // 按请求路径缓存：旧实现一律 put('./index.html')，任意导航都会
          // 覆盖首页缓存（离线回退时会拿到错页）；只缓存同源 http(s) 响应
          if (r.ok && /^https?:/.test(url.protocol)) {
            caches.open(V).then(c => c.put(req, cp)).catch(() => {});
          }
          return r;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true })
            .then(h => h || caches.match('./index.html'))
            .then(h => h || caches.match('./'))
        )
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      const cp = r.clone();
      caches.open(V).then(c => c.put(req, cp)).catch(() => {});
      return r;
    }).catch(() => hit))
  );
});
