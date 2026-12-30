// TOPAÇ Service Worker — cache-first for static media, network-first for app shell/code
const CACHE_NAME = 'topac-pwa-v1';
const PRECACHE_ASSETS = [
  './manifest.json',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
];

const STATIC_EXT_RE = /\.(?:png|webp|jpe?g|svg|wav|mp3|ogg|woff2|glb|gltf|wasm)$/i;
const APP_SHELL_RE = /\.(?:html?|m?js|css|json)$/i;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for static icons, SVGs, images, and WAV audio tracks
  if (STATIC_EXT_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const fresh = await fetch(req);
        if (fresh && fresh.ok && fresh.status === 200) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      })
    );
    return;
  }

  // Network-first for HTML/JS/CSS/manifest so dev updates are always fresh
  if (req.mode === 'navigate' || url.pathname === '/' || APP_SHELL_RE.test(url.pathname)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy).catch(() => {}));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
  }
});
