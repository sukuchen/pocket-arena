// Offline support for the whole console. Every game is stored on the device at first open.
importScripts('games.js');
const CACHE = self.CONSOLE_CACHE;
const ASSETS = ['./', './index.html', './games.js', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png', './favicon.png', './fx.js']
  .concat(...self.GAMES.map(g => ['./' + g.id + '/'].concat(g.files.map(f => './' + g.id + '/' + f))));

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Serve from the device first so flight mode works. When there is a connection,
// refresh the stored copy in the background so the next open has the newest version.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req, { ignoreSearch: true });
    const fresh = fetch(req).then(res => {
      if (res && res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(fresh); return cached; }
    const res = await fresh;
    if (res) return res;
    if (req.mode === 'navigate') {
      const u = new URL(req.url), dir = u.pathname.endsWith('/') ? u.pathname : u.pathname + '/';
      return (await cache.match(dir + 'index.html')) || (await cache.match('./index.html')) || Response.error();
    }
    return Response.error();
  })());
});
