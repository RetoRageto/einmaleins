// Brainstack offline. Programmdateien: zuerst das Netz, sonst die Kopie.
// Kartenbilder (bilder/, mini/): zuerst die Kopie (schnell), im Hintergrund auffrischen.
const CACHE = 'collector-v29', IMAGES = 'collector-bilder';
const FILES = ['./', 'index.html', 'karten.css', 'welten.js', 'cards.js', 'deck.js', 'aufgaben.js', 'theme.js', 'manifest.webmanifest',
  'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'fonts/bungee.woff2',
  '../config.js', '../core/base.css', '../core/logic.js', '../core/sync.js', '../core/engine.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('collector-') && k !== CACHE && k !== IMAGES).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.searchParams.has('uhr')) return;
  if (/\/(bilder|mini)\//.test(url.pathname)) {
    e.respondWith(caches.open(IMAGES).then(async c => {
      const hit = await c.match(e.request);
      const fresh = fetch(e.request).then(r => { if (r.ok && !r.redirected && r.type === 'basic') c.put(e.request, r.clone()); return r; });
      if (hit) { fresh.catch(() => {}); return hit; }
      return fresh;
    }));
    return;
  }
  // Nur echte Dateien speichern. Leitet der Server um (z. B. auf die Anmeldeseite von Cloudflare Access),
  // bekommt ein Seitenaufruf die Umleitung, alle anderen Dateien die gespeicherte Kopie.
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' }).then(r => {
      const good = r.ok && !r.redirected && r.type === 'basic';
      if (good) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      if (good || e.request.mode === 'navigate') return r;
      return caches.match(e.request, { ignoreSearch: true }).then(hit => hit || r);
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
