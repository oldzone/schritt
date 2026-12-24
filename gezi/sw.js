// Big files (textures, maps, people) come from the phone once they have been fetched; code is taken fresh when there is internet.
const C = 'gezi-68bd4bd2', BIG = /\/(tx|web|data|chars|fonts|img)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('gezi-') && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(C), key = u.pathname; if (BIG.test(key)) { const h = await c.match(key); if (h) return h; const r = await fetch(q); if (r.status === 200) e.waitUntil(c.put(key, r.clone()).catch(() => { })); return r; }
    try { const r = await Promise.race([fetch(q.url, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(n, 6000))]); if (r.status === 200) e.waitUntil(c.put(key, r.clone()).catch(() => { })); return r; } catch { return await c.match(key) || Response.error(); }
  })());
});
