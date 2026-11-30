const CACHE_PREFIX = 'reading-room-26-static-';
const CACHE_NAME = CACHE_PREFIX + 'v4';
const BASE = new URL(self.registration.scope);
const INDEX_URL = new URL('./index.html', BASE).href;
const QT_SCRIPT = new URL('./qt-check.js', BASE);
const FRESH_QT_SCRIPT = new URL('?v=89495a4', QT_SCRIPT).href;

const REQUIRED_FILES = ['./qt-check.js', './manifest.json'].map(path => new URL(path, BASE).href);
const STATIC_URLS = new Set([
  ...REQUIRED_FILES,
  ...[
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-maskable-512.png',
    './icons/apple-touch-icon.png',
    './og-image.jpg',
  ].map(path => new URL(path, BASE).href),
]);

self.addEventListener('install', event => {
  // Cache the original HTML response, which contains only the encrypted reading data.
  event.waitUntil(caches.open(CACHE_NAME)
    .then(cache => cache.addAll([BASE.href, ...REQUIRED_FILES]))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  // Apps Script is cross-origin. All cross-origin requests and writes bypass this worker.
  if (request.method !== 'GET' || request.headers.has('range')) return;

  const url = new URL(request.url);
  if (url.origin !== BASE.origin) return;

  const isHome = request.mode === 'navigate' && (url.href === BASE.href || url.href === INDEX_URL);
  const isQtScript = url.pathname === QT_SCRIPT.pathname;
  const cacheKey = isHome ? BASE.href : isQtScript ? QT_SCRIPT.href : url.href;
  if (!isHome && !STATIC_URLS.has(cacheKey)) return;

  // Refresh the reading script even when the saved launcher requests its old version URL.
  event.respondWith(networkFirst(isQtScript ? FRESH_QT_SCRIPT : request, cacheKey));
});

async function networkFirst(request, cacheKey) {
  let response;
  try {
    response = await fetch(request);
  } catch (networkError) {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
    throw networkError;
  }

  if (response.ok && response.type === 'basic' && !response.redirected) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(cacheKey, response.clone());
    } catch (cacheError) {
      // A storage failure should not block a live response.
    }
  }
  return response;
}
