// Network first, so a new version is never hidden; the cache is only for playing without a signal.
const CACHE = 'princesses-v5', N = ['luna-front.webp', 'moon-side.webp', 'fur-luna.webp', 'fur-moon.webp', 'pair.webp', ...Array.from({ length: 18 }, (_, i) => `m${i + 1}.jpg`)];
const FILES = ['./', 'style.css', ...['sim', 'levels', 'demos', 'code', 'art', 'sound', 'toybox', 'game'].map(f => `js/${f}.js`), ...N.map(f => 'img/' + f)];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('princesses-') && n !== CACHE).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET') return; e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); if (r.ok || r.type === 'opaque') caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }))); });
