// Zurich Nutrition OS service worker — saves the app on the phone so it opens with no internet.
const VERSION = 'zos-v1';
const FILES = ['./', 'styles.css', 'core.js', 'food.js', 'views.js', 'foods-db.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-64.png'];
const RUNTIME_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdn.jsdelivr.net', 'unpkg.com'];
const clean = res => (res && res.redirected ? res.blob().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : Promise.resolve(res));
const put = (name, key, res) => clean(res).then(r => caches.open(name).then(c => c.put(key, r)));
const pageKey = () => new URL('./', self.registration.scope).href;
const isPage = (req, url) => req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(() => Promise.all(FILES.map(f => fetch(f, { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error(f); return put(VERSION, f === './' ? pageKey() : new URL(f, self.registration.scope).href, res); })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== VERSION && x !== 'zos-runtime').map(x => caches.delete(x)))).then(() => self.clients.claim())); });
const fromCache = key => caches.open(VERSION).then(c => c.match(key, { ignoreSearch: true })).then(h => h || caches.match(key, { ignoreSearch: true }));
const race = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), ms))]);
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url), same = url.origin === location.origin;
  if (!same && !RUNTIME_HOSTS.includes(url.hostname)) return; // food search & barcode lookups always go live
  if (same && isPage(req, url)) {
    e.respondWith(race(fetch(pageKey(), { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error('bad'); put(VERSION, pageKey(), res.clone()); return clean(res); }), 4000)
      .catch(() => fromCache(pageKey()).then(h => h || new Response('<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:sans-serif;padding:24px"><h2>Zurich OS</h2><p>Open the app once with internet so it can save itself for offline use.</p>', { headers: { 'Content-Type': 'text/html' } }))));
    return;
  }
  if (same && /\.(js|css|webmanifest)$/.test(url.pathname)) {
    e.respondWith(race(fetch(req, { cache: 'no-cache' }).then(res => { if (!res.ok) throw new Error('bad'); put(VERSION, url.href, res.clone()); return clean(res); }), 4000).catch(() => fromCache(url.href).then(h => h || Response.error())));
    return;
  }
  e.respondWith(fromCache(same ? url.href : req.url).then(hit => hit || fetch(req).then(res => { if (res.ok || res.type === 'opaque') put(same ? VERSION : 'zos-runtime', same ? url.href : req, res.clone()); return clean(res); })).catch(() => Response.error()));
});
// notification buttons (+1 glass, Taken) go to the open app; a tap on the notification opens it
self.addEventListener('notificationclick', e => {
  const act = e.action; e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    if (act) { if (list.length) { list.forEach(c => c.postMessage({ type: 'zf-action', action: act })); return; } return self.clients.openWindow('./?action=' + encodeURIComponent(act)); }
    for (const c of list) if ('focus' in c) return c.focus();
    return self.clients.openWindow('./');
  }));
});
