const CACHE = 'family-v3';
const CORE = ['./', 'icon-192.png', 'icon-512.png'];
const EXTRA = ["https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js", "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js", "https://raw.githubusercontent.com/aymanko77/family/main/sk.jpg"];
const HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'www.gstatic.com', 'raw.githubusercontent.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(async c => {
  await c.addAll(CORE);
  await Promise.allSettled(EXTRA.map(async u => c.put(u, await fetch(u, { mode: 'no-cors' }))));
  await self.skipWaiting();
})));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(k => Promise.all(k.filter(n => n.startsWith('family-') && n !== CACHE).map(n => caches.delete(n))))
  .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.pathname.endsWith('/manifest.json')) return;
  const scope = new URL(self.registration.scope);
  if (req.mode === 'navigate') {
    if (url.pathname !== scope.pathname && url.pathname !== scope.pathname + 'index.html') return;
    /* الصفحة: من النت أولًا عشان التحديثات، ولو مفيش نت من النسخة المحفوظة */
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put('./', copy))); }
      return res;
    }).catch(() => caches.match('./')));
    return;
  }
  const local = url.origin === scope.origin && url.pathname.startsWith(scope.pathname);
  if (!local && !HOSTS.includes(url.hostname)) return;
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(req);
    const net = fetch(req).then(res => { if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
