// Slate - Practice Pad Service Worker
// Provides offline caching, navigation fallback, background sync, periodic sync, and push notifications.

const STATIC_CACHE = 'slate-static-v2';
const RUNTIME_CACHE = 'slate-runtime-v2';
const FONT_CACHE = 'slate-fonts-v2';

const PRECACHE_URLS = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icon.svg',
  '/favicon.ico',
  '/apple-touch-icon.png',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
];

const SYNC_DB_NAME = 'slate-sw-sync';
const SYNC_STORE_NAME = 'outbox';
const SYNC_TAG = 'slate-sync-queue';
const PERIODIC_SYNC_TAG = 'slate-refresh-shell';

// Minimal IndexedDB helper for Background Sync queue
function openSyncDb() {
  return new Promise((resolve, reject) => {
    if (!self.indexedDB) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = self.indexedDB.open(SYNC_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SYNC_STORE_NAME)) {
        db.createObjectStore(SYNC_STORE_NAME, { keyPath: 'id', autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function flushOutbox() {
  let db;
  try {
    db = await openSyncDb();
  } catch {
    return;
  }

  const items = await new Promise((resolve) => {
    const tx = db.transaction(SYNC_STORE_NAME, 'readonly');
    const req = tx.objectStore(SYNC_STORE_NAME).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });

  let syncedCount = 0;
  for (const item of items) {
    try {
      const res = await fetch(item.url, {
        method: item.method || 'POST',
        headers: item.headers || { 'Content-Type': 'application/json' },
        body: item.body,
      });
      if (res.ok || (res.status >= 400 && res.status < 500)) {
        await new Promise((resolve) => {
          const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
          tx.objectStore(SYNC_STORE_NAME).delete(item.id);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
        if (res.ok) syncedCount += 1;
      }
    } catch {
      // Leave item queued for the next sync opportunity
    }
  }

  const clients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of clients) {
    client.postMessage({ type: 'SYNC_COMPLETE', syncedCount });
  }
}

async function refreshAppShell() {
  const cache = await caches.open(STATIC_CACHE);
  await Promise.all(
    PRECACHE_URLS.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'no-cache' });
        if (res.ok) {
          await cache.put(url, res);
        }
      } catch {
        // Keep existing cached copy
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.all(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([STATIC_CACHE, RUNTIME_CACHE, FONT_CACHE]);
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => !validCaches.has(key)).map((key) => caches.delete(key))
      );
      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch {
          // Navigation preload unsupported or blocked
        }
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Cache Google Fonts stylesheets and webfont binaries
  if (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res.ok || res.type === 'opaque') {
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // Only intercept same-origin requests; bypass API and WebSocket endpoints
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/ws/')) return;
  if (url.pathname === '/sw.js') return;

  // Network-first for HTML page navigations, falling back to cached route or /offline.html
  if (req.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const preload = await event.preloadResponse;
          const res = preload || (await fetch(req));
          if (res && res.ok) {
            const cache = await caches.open(STATIC_CACHE);
            cache.put(req, res.clone());
          }
          return res;
        } catch {
          const cachedPage =
            (await caches.match(req)) || (await caches.match('/'));
          if (cachedPage) return cachedPage;
          const offlinePage = await caches.match('/offline.html');
          return (
            offlinePage ||
            new Response('Offline - Please check your internet connection.', {
              status: 503,
              headers: { 'Content-Type': 'text/plain; charset=utf-8' },
            })
          );
        }
      })()
    );
    return;
  }

  // Stale-while-revalidate for static same-origin assets (JS, CSS, images, manifest, icons)
  event.respondWith(
    caches.open(RUNTIME_CACHE).then(async (cache) => {
      const cached =
        (await cache.match(req)) || (await caches.match(req));

      const networkFetch = fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            cache.put(req, res.clone());
          }
          return res;
        })
        .catch(() => null);

      if (cached) {
        event.waitUntil(networkFetch);
        return cached;
      }

      const fresh = await networkFetch;
      return fresh || Response.error();
    })
  );
});

// Background Sync API: replay queued requests when connectivity returns
self.addEventListener('sync', (event) => {
  if (event.tag === SYNC_TAG) {
    event.waitUntil(flushOutbox());
  }
});

// Periodic Background Sync API: refresh cached app shell metadata
self.addEventListener('periodicsync', (event) => {
  if (event.tag === PERIODIC_SYNC_TAG) {
    event.waitUntil(refreshAppShell());
  }
});

// Push API: display native notifications sent from a push server
self.addEventListener('push', (event) => {
  let payload = {
    title: 'Slate - Practice Pad',
    body: 'Time to practice on your chalkboard!',
    url: '/',
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      data: { url: payload.url || '/' },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.location.origin) && 'focus' in client) {
            if ('navigate' in client && targetUrl !== '/') {
              client.navigate(targetUrl).catch(() => {});
            }
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'QUEUE_SYNC' && event.data.request) {
    event.waitUntil(
      openSyncDb()
        .then(
          (db) =>
            new Promise((resolve) => {
              const tx = db.transaction(SYNC_STORE_NAME, 'readwrite');
              tx.objectStore(SYNC_STORE_NAME).add(event.data.request);
              tx.oncomplete = () => resolve();
              tx.onerror = () => resolve();
            })
        )
        .then(() => {
          if (self.registration.sync) {
            return self.registration.sync.register(SYNC_TAG).catch(() => {});
          }
        })
        .catch(() => {})
    );
  } else if (event.data.type === 'CHECK_CACHE' && event.ports && event.ports[0]) {
    caches
      .keys()
      .then((keys) => event.ports[0].postMessage({ caches: keys, status: 'ready' }))
      .catch(() => event.ports[0].postMessage({ caches: [], status: 'unavailable' }));
  }
});
