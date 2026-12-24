// Big files (textures, maps, people) are kept once fetched, each until its own content changes; code is taken fresh when there is internet.
const V = /*@@*/{}, F = 'gezi-dosya', K = 'gezi-kod', BIG = /^(tx|web|data|chars|fonts|img)\//, S = self.registration.scope, key = p => S + p + '?' + V[p];
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  const c = await caches.open(F), good = new Set(Object.keys(V).map(key));
  try { if (await caches.has('gezi-68bd4bd2')) { const o = await caches.open('gezi-68bd4bd2'); for (const q of await o.keys()) { const p = q.url.slice(S.length); if (V[p] && !await c.match(key(p))) await c.put(key(p), await o.match(q)); await o.delete(q); } } } catch { }
  for (const q of await c.keys()) if (!good.has(q.url)) await c.delete(q); for (const n of await caches.keys()) if (n.startsWith('gezi-') && n !== F && n !== K) await caches.delete(n); await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET' || !u.href.startsWith(S)) return; const p = (u.origin + u.pathname).slice(S.length);
  e.respondWith((async () => {
    if (BIG.test(p) && V[p]) { const c = await caches.open(F), k = key(p), h = await c.match(k); if (h) return h; const r = await fetch(k); if (r.status === 200) e.waitUntil(c.put(k, r.clone()).catch(() => { })); return r; }
    const c = await caches.open(K), k = S + p; try { const r = await Promise.race([fetch(k, { cache: 'no-cache' }), new Promise((_, n) => setTimeout(n, 6000))]); if (r.status === 200) e.waitUntil(c.put(k, r.clone()).catch(() => { })); return r; } catch { return await c.match(k) || Response.error(); }
  })());
});
