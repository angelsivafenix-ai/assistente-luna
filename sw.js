/* Luna - Service Worker para funcionamento offline */
const APP_VERSION = '2.6.20';
const CACHE_NAME = `luna-v${APP_VERSION}`;
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './version.json',
  './push-config.json',
  './icon-192.png',
  './icon-512.png',
  './avatar-luna.svg'
];

// ---------- Helpers ----------
function isNavigationRequest(req) {
  if (req.mode === 'navigate') return true;
  const accept = req.headers.get('accept') || '';
  return accept.includes('text/html');
}

function offlineResponse() {
  return new Response('', {
    status: 504,
    statusText: 'Offline',
    headers: { 'Content-Type': 'text/plain' }
  });
}

// Só abre URLs da mesma origem; evita que um payload de push malicioso
// direciona o app para sites externos ao clicar na notificação.
function safeNotificationUrl(raw) {
  const fallback = './';
  const value = String(raw || '').trim();
  if (!value) return fallback;
  try {
    const target = new URL(value, self.location.href);
    if (target.origin !== self.location.origin) return fallback;
    return target.href;
  } catch (e) {
    return fallback;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// ---------- Push notifications (Web Push / VAPID) ----------
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (e) {
    payload = { body: event.data ? event.data.text() : '' };
  }

  const title = payload.title || 'Luna 🌙';
  const options = {
    body: payload.body || 'Você tem um recado da Luna.',
    icon: payload.icon || 'icon-192.png',
    badge: 'icon-192.png',
    tag: payload.tag || 'luna',
    renotify: true,
    requireInteraction: false,
    data: { url: payload.url || './', type: payload.type || 'push' },
    vibrate: [80, 40, 80]
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = safeNotificationUrl(event.notification.data && event.notification.data.url);

  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of all) {
      if ('focus' in client) {
        try { await client.focus(); } catch (e) { /* ignore */ }
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow(target);
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;
  const navigation = isNavigationRequest(req);

  const offlineFallback = () => caches.match(req).then((cached) => {
    if (cached) return cached;
    // Navegação offline: devolve o app shell cacheado em vez de página em branco.
    if (navigation && isSameOrigin) {
      return caches.match('./index.html').then((shell) => shell || offlineResponse());
    }
    return offlineResponse();
  });

  // For external fonts/etc: network first, fallback to cache
  if (!isSameOrigin) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => offlineFallback())
    );
    return;
  }

  // App shell: network first (updates land right away), cache fallback when offline
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.ok && res.type !== 'opaque') {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => offlineFallback())
  );
});
