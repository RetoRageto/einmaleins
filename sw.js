// 1×1 Studio offline: zuerst das Netz, sonst die gespeicherte Kopie.
// Der Ordner karten/ hat einen eigenen Service Worker.
const CACHE = 'einmaleins-v32';
const FILES = ['./', 'index.html', 'config.js', 'studio/style.css', 'studio/houses.js', 'studio/logic.js', 'studio/masse.js', 'studio/themen.js', 'studio/items.js',
  'core/sync.js', 'studio/app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('einmaleins-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/karten/')) return;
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
