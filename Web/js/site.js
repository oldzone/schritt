// Only on the web site: full screen from the Home Screen, playing without internet, and no swipe-back under the left thumb.
import { native } from './native.js';
const $ = q => document.querySelector(q), touch = matchMedia('(pointer:coarse)').matches, alone = navigator.standalone || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches, ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function site(astc) {
  if (native || !window.__site) return;
  document.addEventListener('touchstart', e => { const x = e.touches[0]?.clientX; if (e.target.id === 'view' && (x < 30 || x > innerWidth - 30)) e.preventDefault(); }, { passive: false });
  for (const k of ['gesturestart', 'dblclick']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
  const fit = () => { const a = screen.width, b = screen.height, full = innerHeight > innerWidth ? Math.max(a, b) : Math.min(a, b), gap = full - innerHeight, on = alone && ios && gap > 0 && gap <= 90, S = document.documentElement.style; window.__vh = on ? full : 0; if (on) { S.setProperty('--H', full + 'px'); S.setProperty('--sb', `calc(env(safe-area-inset-bottom,0px) - ${gap}px)`); } else { S.removeProperty('--H'); S.removeProperty('--sb'); } window.__app?.resize(); };
  fit(); addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 300));
  const box = document.createElement('div'); box.id = 'offl'; $('#load').after(box); const tip = document.createElement('p'); if (touch && !alone) { tip.textContent = ios ? 'Tam ekran için: Paylaş düğmesi, sonra “Ana Ekrana Ekle”.' : 'Tam ekran için tarayıcı menüsünden “Ana ekrana ekle”.'; box.append(tip); }
  if (!('serviceWorker' in navigator)) return; try { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; } catch { return; }
  let F; try { F = await (await fetch('files.json')).json(); } catch { return; } const L = F.files.filter(([p]) => astc ? !p.startsWith('web/') : !p.startsWith('tx/')), mb = L.reduce((s, f) => s + f[1], 0) / 1e6;
  const b = document.createElement('button'); b.type = 'button'; const label = () => { b.textContent = `İnternetsiz oynamak için indir (${Math.round(mb)} MB)`; }; box.prepend(b);
  const S = new URL('./', location.href).href, url = f => S + (f[0] === './' ? '' : f[0]) + (f[2] ? '?' + f[2] : ''), box_ = f => caches.open(f[2] ? 'gezi-dosya' : 'gezi-kod');
  const left = async () => { const h = new Set(); for (const n of ['gezi-dosya', 'gezi-kod']) for (const q of await (await caches.open(n)).keys()) h.add(q.url); return L.filter(f => !h.has(url(f))); };
  const done = () => { b.textContent = 'İndirildi, internetsiz açılır ✓'; b.disabled = true; }; (await left()).length ? label() : done();
  b.onclick = async () => { if (b.dataset.on) return; b.dataset.on = 1; navigator.storage?.persist?.().catch(() => { }); const q = await left(); let got = mb * 1e6 - q.reduce((s, f) => s + f[1], 0), bad = 0; const show = () => { b.textContent = `İndiriliyor: %${Math.min(99, Math.floor(got / mb / 1e4))}`; }; show();
    await Promise.all([0, 1, 2, 3].map(async () => { for (let f; f = q.shift();) { try { const r = await fetch(url(f)); if (!r.ok) throw r.status; await (await box_(f)).put(url(f), r); got += f[1]; } catch { bad++; } show(); } })); delete b.dataset.on; if (bad) b.textContent = 'Yarım kaldı, sürdürmek için dokun'; else { fetch('files.json').then(async r => (await caches.open('gezi-kod')).put(S + 'files.json', r)).catch(() => { }); done(); } };
}
