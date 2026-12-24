// Offline play. The page (src/ui/offline.js) saves the game's files in the cache below and writes a list of them;
// this worker only hands them out. It is installed only when a player taps "Save the game" in Menu → Play offline,
// so everyone else plays straight from the web as before.
// The list ("active") maps each address to its saved copy. A new version is saved next to the old one and the list
// is swapped in one go at the end, so a player never gets half an old game and half a new one.
const CACHE = 'dotm-offline', ACTIVE = '/__offline/active.json';

let active = null; // Promise<{ files: { path: cacheKey } } | null>
const load = () => active || (active = caches.open(CACHE).then(c => c.match(ACTIVE)).then(r => (r ? r.json() : null)).catch(() => null)
  .then(a => { if (!a) active = null; return a; })); // nothing saved yet: look again next time

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => { if (e.data === 'refresh') active = null; });

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  // ?dl= is the download itself: always the real file from the web
  if (r.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('dl')) return;
  e.respondWith((async () => {
    try {
      const a = await load(), k = a && a.files[decodeURIComponent(u.pathname)];
      const hit = k && await (await caches.open(CACHE)).match(k, { ignoreVary: true });
      if (hit) return hit;
    } catch { /* no saved copy we can read: try the web */ }
    return fetch(r);
  })());
});
