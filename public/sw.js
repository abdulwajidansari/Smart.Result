const CACHE_NAME = 'smartresult-offline-dev';
const PRECACHE_ASSETS = /* __PRECACHE_START__ */ [
  '/',
  '/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
] /* __PRECACHE_END__ */;

// Install event - precache all local app shell, bundles, fonts, and icons
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_ASSETS.map(async (assetUrl) => {
          try {
            const request = new Request(assetUrl, { cache: 'reload' });
            const response = await fetch(request);
            if (response && response.ok) {
              await cache.put(assetUrl, response);
            }
          } catch (err) {
            // Ignore individual fetch errors in dev mode
          }
        })
      );
    })
  );
  self.skipWaiting();
});

// Activate event - clean up old caches and take control immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      )
    )
  );
  self.clients.claim();
});

// Fetch event - 100% offline-first for same-origin bundled assets
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Bypass service worker cache for Vite dev server endpoints
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(event.request, {
        ignoreSearch: event.request.mode === 'navigate',
      });

      if (cachedResponse) {
        if (url.pathname.startsWith('/assets/')) {
          return cachedResponse;
        }
        event.waitUntil(
          fetch(event.request)
            .then((networkResponse) => {
              if (networkResponse && networkResponse.ok) {
                return cache.put(event.request, networkResponse.clone());
              }
            })
            .catch(() => {})
        );
        return cachedResponse;
      }

      try {
        const networkResponse = await fetch(event.request);
        if (networkResponse && networkResponse.ok) {
          await cache.put(event.request, networkResponse.clone());
        }
        return networkResponse;
      } catch (err) {
        if (event.request.mode === 'navigate') {
          const fallback =
            (await cache.match('/index.html')) || (await cache.match('/'));
          if (fallback) return fallback;
        }
        return new Response('Offline', {
          status: 503,
          statusText: 'Service Unavailable',
        });
      }
    })()
  );
});
