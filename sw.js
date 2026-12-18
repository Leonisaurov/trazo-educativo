/* Trazo Service Worker — Offline-First with Controlled Updates */
const CACHE_PREFIX = 'trazo:' + self.registration.scope + ':';
const CACHE_VERSION = CACHE_PREFIX + '17.2.0';
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './src/styles.css',
  './src/i18n.js',
  './src/glyphs.js',
  './src/prewriting.js',
  './src/decorations.js',
  './src/templates.js',
  './src/model.js',
  './src/annotations.js',
  './src/layout.js',
  './src/renderer.js',
  './src/zip-writer.js',
  './src/pdf-writer.js',
  './src/docx-writer.js',
  './src/exporters.js',
  './src/storage.js',
  './src/practice.js',
  './src/render-client.js',
  './src/render-worker.js',
  './src/app.js',
  './src/learning.js',
  './icons/social-preview.png',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon-180.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_VERSION).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;

  event.respondWith(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') {
          try { await cache.put(req, res.clone()); } catch (_) { /* serve even if storage is full */ }
        }
        return res;
      } catch (_) {
        return req.mode === 'navigate' ? (await cache.match('./index.html') || Response.error()) : Response.error();
      }
    })
  );
});
