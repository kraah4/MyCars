/**
 * MyCars — Service Worker
 * Version: 3.22.1 · Build: 20261204-014
 *
 * Strategy: Cache-first for the app shell (HTML, JavaScript and manifest).
 * When an update activates, old app caches are purged and open pages
 * reload after the new worker takes control.
 *
 * Data lives in localStorage — the SW never touches it.
 * Network requests (Google Fonts) are handled with a
 * network-first + cache-fallback strategy so fonts work offline
 * after the first visit.
 */

const CACHE_NAME = 'mycars-v77';
const FONTS_CACHE = 'mycars-fonts-v1';
// Maximum age of a cached Google Fonts response before it must be re-validated
// from the network (mitigates serving a compromised cached asset indefinitely).
const FONTS_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

// Everything we want available offline
const APP_SHELL = [
  './MyCars.html',
  './mycars.js',
  './manifest.json',
];
const APP_ICONS = [
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

// ── Install: pre-cache app shell ─────────────────────────────
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      const request = path => new Request(new URL(path, self.location.href), { cache: 'reload' });
      await cache.addAll(APP_SHELL.map(request));
      // Icons can be fetched on demand if they were unavailable during this update.
      await Promise.allSettled(APP_ICONS.map(path => cache.add(request(path))));
      await self.skipWaiting();
    })
  );
});

// ── Activate: remove old cache versions ──────────────────────
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => /^mycars-v\d+$/.test(key) && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim()) // take control of open tabs
  );
});

// ── Fetch: serve from cache, fall back to network ────────────
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  // Google Fonts: network-first with bounded cache TTL.
  // Cached responses are tagged with a timestamp and discarded when older
  // than FONTS_MAX_AGE_MS to limit exposure to a potentially compromised
  // upstream font CDN.
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith((async () => {
      try {
        const response = await fetch(event.request);
        // Cache only non-opaque successful responses — opaque cross-origin
        // responses cannot be validated (status=0) and should not be stored.
        if (response && response.ok && response.type !== 'opaque') {
          const cache = await caches.open(FONTS_CACHE);
          // Tag with timestamp via custom header on a cloned response
          const headers = new Headers(response.headers);
          headers.set('x-sw-cached-at', String(Date.now()));
          const body = await response.clone().blob();
          const tagged = new Response(body, {
            status: response.status,
            statusText: response.statusText,
            headers,
          });
          cache.put(event.request, tagged);
        }
        return response;
      } catch {
        const cache = await caches.open(FONTS_CACHE);
        const cached = await cache.match(event.request);
        if (!cached) return Response.error();
        const ts = parseInt(cached.headers.get('x-sw-cached-at') || '0', 10);
        if (ts && (Date.now() - ts) > FONTS_MAX_AGE_MS) {
          // Stale beyond TTL — drop and fail closed
          cache.delete(event.request);
          return Response.error();
        }
        return cached;
      }
    })());
    return;
  }

  // App shell: cache-first
  event.respondWith(
    caches.open(CACHE_NAME).then(cache => cache.match(event.request))
      .then(cached => cached || fetch(event.request)
        .then(response => {
          // Cache any new same-origin resource we fetch
          if (response.ok && url.origin === self.location.origin) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
      )
  );
});
