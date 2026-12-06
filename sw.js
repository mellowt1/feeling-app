// Offline cache. No network calls are made except to fetch the app's own files.
const CACHE = 'feeling-v77';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-512.png'];
// Tokyo's three clips (460 KB together) are fetched with the app, so the place sounds the same offline.
// They are tried after the app's own files and never hold up an install; one that fails is stored on first play instead.
const SOUNDS = ['./sounds/tokyo-charge.mp3', './sounds/tokyo-breath.mp3', './sounds/tokyo-roar.mp3'];

self.addEventListener('install', (e) => {
  // The page is fetched with the cache name as a query so the GitHub Pages CDN (10 min cache) cannot hand back the previous version.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => f.endsWith('.html') || f === './' ? new Request(f + '?' + CACHE, { cache: 'reload' }) : f))
    .then(() => Promise.all(SOUNDS.map((f) => c.add(f).catch(() => {}))))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Cache first, then network. Only the app's own files are handled here: the circle Worker and the hub
// go straight to the network and are never stored. A file that was not in the cache is stored the first
// time it is fetched, if it is a plain 200 without a query string (a query would add a new entry each time).
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.status === 200 && res.type === 'basic' && !url.search) {
        const copy = res.clone();   // taken now: once the page starts reading the answer it can no longer be copied
        e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {}));
      }
      return res;
    }))
  );
});

// Check-ins: one line when someone in the circle puts up a face. The evening nudge ("How was today?", Feeling 77)
// keeps its own tag so it never replaces a friend's check-in.
self.addEventListener('push', (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) {}
  const title = data.title || 'How are you feeling?';
  const options = { icon: './icon-180.png', badge: './icon-180.png', tag: data.tag === 'evening' ? 'evening' : 'checkin', data: { url: './' } };
  if (data.body) options.body = data.body;
  e.waitUntil(self.registration.showNotification(title, options));
});

// A tap opens Feeling on Today: a fresh window starts there; an open one is told to go there (it may sit on Export).
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.postMessage({ open: 'today' }); return c.focus(); }
    return self.clients.openWindow('./');
  }));
});
