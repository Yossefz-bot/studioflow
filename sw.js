/* Lets a display start again without a connection. The network always comes first, so updates are never held back. */
const CACHE = 'studioflow-display';
const FILES = ['display.html', 'styles.css', 'live.js', 'feeds.js', 'player.js', 'model.js', 'cloud.js', 'display.js', ...['heebo', 'assistant', 'rubik', 'secular-one', 'varela-round', 'suez-one', 'alef', 'frank-ruhl-libre'].flatMap(name => [`fonts/${name}-he.woff2`, `fonts/${name}-la.woff2`])];
self.addEventListener('install', event => { self.skipWaiting(); event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))); });
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try { const answer = await fetch(request); if (answer.ok) cache.put(url.origin + url.pathname, answer.clone()); return answer; }
    catch (error) { const old = await cache.match(url.origin + url.pathname); if (old) return old; throw error; }
  })());
});
