const BASE = '/baby-goat-files/';
const SHELL_CACHE = 'bgf-shell-v2';
const VENDOR_CACHE = 'bgf-vendor-v1';
const OCR_CACHE = 'bgf-ocr-v1';
const SHARE_CACHE = 'bgf-share-target';
const SHARE_KEY = '/baby-goat-files/__shared_file__';

const PRECACHE_URLS = [
  BASE,
  `${BASE}index.html`,
  `${BASE}manifest.json`,
  `${BASE}icons/goat-icon.svg`,
  `${BASE}icons/icon-192.png`,
  `${BASE}icons/icon-512.png`,
  `${BASE}icons/icon-maskable.png`,
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const keep = new Set([SHELL_CACHE, VENDOR_CACHE, OCR_CACHE, SHARE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // 1. Android Web Share Target intercept (POST /baby-goat-files/share-target)
  if (event.request.method === 'POST' && url.pathname === `${BASE}share-target`) {
    event.respondWith(
      (async () => {
        try {
          const formData = await event.request.formData();
          const file = formData.get('file');
          if (file && typeof file !== 'string') {
            const cache = await caches.open(SHARE_CACHE);
            const headers = new Headers({
              'Content-Type': file.type || 'application/octet-stream',
              'X-Shared-Filename': encodeURIComponent(file.name || 'shared-file'),
            });
            await cache.put(SHARE_KEY, new Response(file, { headers }));
          }
        } catch {
          // Ignore malformed share payloads and still redirect to app
        }
        return Response.redirect(`${BASE}?shared=1`, 303);
      })()
    );
    return;
  }

  if (event.request.method !== 'GET' || url.origin !== self.location.origin) {
    return;
  }

  // 2. OCR assets: Cache explicitly only after first tap of "Read Text (OCR)"
  if (url.pathname.startsWith(`${BASE}ocr/`)) {
    event.respondWith(
      caches.open(OCR_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const fresh = await fetch(event.request);
        if (fresh.ok) {
          cache.put(event.request, fresh.clone());
        }
        return fresh;
      })
    );
    return;
  }

  // 3. Lazy-loaded viewer libraries & assets: Stale-While-Revalidate
  if (url.pathname.startsWith(`${BASE}assets/`)) {
    event.respondWith(
      caches.open(VENDOR_CACHE).then(async (cache) => {
        const cached = await cache.match(event.request);
        const networkFetch = fetch(event.request)
          .then((res) => {
            if (res.ok) cache.put(event.request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // 4. Navigation requests: Network-first with cached shell fallback for fresh deploys & offline reliability
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          if (res.ok && url.pathname === BASE) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(`${BASE}index.html`, copy));
          }
          return res;
        })
        .catch(() => caches.match(`${BASE}index.html`).then((r) => r || caches.match(BASE)))
    );
    return;
  }

  // 5. App Shell assets: Cache-First with network fallback
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(SHELL_CACHE).then((c) => c.put(event.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(`${BASE}index.html`));
    })
  );
});
