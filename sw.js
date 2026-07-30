/* PLS Daily Job Log — service worker
   Caches the app shell so the form opens with zero bars. */

const CACHE = 'pls-log-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

/* Note: no skipWaiting() here on purpose. A new version waits until the
   foreman taps "Update", so a reload never lands mid-log. */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {}))
  );
});

self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                        // never cache uploads

  const url = new URL(req.url);
  if (url.hostname.indexOf('script.google') !== -1) return; // never cache the endpoint
  if (url.hostname.indexOf('open-meteo') !== -1) return;    // never cache weather

  // Cache-first for the shell: opens instantly, works with no signal.
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res && res.status === 200 && res.type === 'basic'){
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
