// node src/tests/twv.js — widget.js'i taklit Scriptable API'siyle çalıştırır, çekirdeğin uygulamayla aynı olduğunu kontrol eder
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..', '..');
const W = fs.readFileSync(path.join(R, 'wv/widget.js'), 'utf8');
const IDX = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const core = s => s.slice(s.indexOf('/*WV-CORE*/'), s.indexOf('/*WV-CORE-END*/'));
let fail = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fail++; };
ok(core(W) && core(W) === core(IDX), 'çekirdek widget.js ve index.html içinde birebir aynı');

// çekirdek birim testleri
const C = new Function(core(W) + ';return {wvSlot,wvPick,wvEnc,wvDec,wvNextChange,wvList,wvArt};')();
const ks = [0, 3, 7, 8, 100, 999]; ok(JSON.stringify(C.wvDec(C.wvEnc(ks))) === JSON.stringify(ks), 'bilinen kelime kodla/çöz');
ok(C.wvDec(C.wvEnc([])).length === 0, 'boş liste');
const t = new Date(2026, 11, 5, 23, 30).getTime(), t2 = new Date(2026, 11, 6, 6, 50).getTime(), t3 = new Date(2026, 11, 5, 21, 0).getTime();
ok(C.wvSlot(t, 1, true) === C.wvSlot(t2, 1, true) && C.wvSlot(t3, 1, true) !== C.wvSlot(t, 1, true), 'gece modu: 23:30 ile 06:50 aynı kelime');
ok(C.wvSlot(t, 1, false) !== C.wvSlot(t2, 1, false), 'gece modu kapalı: değişir');
const L = C.wvList(500, 'de', 'B1', [1, 2, 3]); ok(L.length === 497 && new Set(L).size === 497 && !L.includes(2), 'bilinenler atlanır, tekrar yok');
const nx = C.wvNextChange(t3, 3, true); ok(nx > t3 && C.wvSlot(nx, 3, true) !== C.wvSlot(t3, 3, true), 'sonraki değişim zamanı');
ok(C.wvArt('die Frist') === 'die' && C.wvArt('grau') === '', 'artikel');

// Scriptable taklidi
async function run(family, opts = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'scr'));
  const out = { texts: [], url: null, opened: null, alert: null };
  class Txt { constructor(s) { this.s = s; out.texts.push(this); } centerAlignText() { } }
  const mk = () => ({ addText: s => new Txt(s), addSpacer() { }, setPadding() { } });
  class ListWidget { constructor() { Object.assign(this, mk()); out.w = this; } async presentMedium() { out.presented = true; } set url(u) { out.url = u; } get url() { return out.url; } }
  const Font = new Proxy({}, { get: () => (n) => ({ n }) });
  class Color { constructor(h, a) { this.h = h; this.a = a; } static white() { return new Color('#fff'); } }
  class LinearGradient { }
  const FileManager = { local: () => ({
    documentsDirectory: () => dir, joinPath: (a, b) => path.join(a, b), fileExists: p => fs.existsSync(p), createDirectory: p => fs.mkdirSync(p),
    readString: p => fs.readFileSync(p, 'utf8'), writeString: (p, s) => fs.writeFileSync(p, s), modificationDate: p => fs.statSync(p).mtime }) };
  class Request { constructor(u) { this.u = u; } async loadJSON() { if (opts.offline) throw new Error('off'); const m = this.u.match(/wv\/(\w+_\w+)\.json$/); return JSON.parse(fs.readFileSync(path.join(R, 'wv', m[1] + '.json'), 'utf8')); } }
  class Alert { addAction() { } addCancelAction() { } async present() { out.alert = this; return 0; } }
  const Safari = { open: u => { out.opened = u; } };
  const Script = { setWidget: w => { out.set = w; }, complete: () => { } };
  const config = { widgetFamily: family, runsInWidget: !!family };
  const args = { queryParameters: opts.q || {}, widgetParameter: opts.param || null };
  if (opts.pre) opts.pre(dir);
  const fn = new (Object.getPrototypeOf(async function () { }).constructor)('ListWidget', 'Font', 'Color', 'LinearGradient', 'FileManager', 'Request', 'Alert', 'Safari', 'Script', 'config', 'args', W);
  await fn(ListWidget, Font, Color, LinearGradient, FileManager, Request, Alert, Safari, Script, config, args);
  out.dir = dir; return out;
}
(async () => {
  for (const f of ['accessoryRectangular', 'accessoryInline', 'accessoryCircular', 'small', 'medium', 'large']) {
    const o = await run(f, { param: 'B1,3' });
    ok(o.set && o.texts.length >= 1 && /\?lang=de&wv=B1:\d+&src=w$/.test(o.url), `${f}: ${o.texts.slice(0, 3).map(x => x.s).join(' | ')}`);
  }
  const kl = await run('accessoryRectangular', { param: 'KL,3' });
  ok(/wv=KL:\d+/.test(kl.url), 'kalıp destesi (KL,3): ' + kl.texts.slice(0, 2).map(x => x.s).join(' | '));
  const s = await run(null, { q: { lv: 'A2', h: '6', n: '1', k: C.wvEnc([1, 5]), ret: 'https://oldzone.github.io/schritt/?lang=de&tab=wv' } });
  const st = JSON.parse(fs.readFileSync(path.join(s.dir, 'dilbaz/state.json'), 'utf8'));
  ok(st.lv === 'A2' && st.h === 6 && JSON.stringify(st.known.A2) === '[1,5]' && s.opened && s.opened.includes('tab=wv'), 'eşitleme: ayarlar kaydedildi, Dilbaz\'a dönüldü');
  const off = await run('accessoryRectangular', { offline: true });
  ok(/internet/.test(off.texts[0].s), 'çevrimdışı + önbellek yok → açıklama');
  const off2 = await run('accessoryRectangular', { offline: true, pre: d => { fs.mkdirSync(path.join(d, 'dilbaz')); fs.copyFileSync(path.join(R, 'wv/de_A1.json'), path.join(d, 'dilbaz/de_A1.json')); fs.utimesSync(path.join(d, 'dilbaz/de_A1.json'), 0, 0); } });
  ok(/wv=A1:/.test(off2.url || ''), 'çevrimdışı + eski önbellek → kelime gösterilir');
  // uygulama ile widget aynı kelime mi
  const A2 = JSON.parse(fs.readFileSync(path.join(R, 'wv/de_A2.json'), 'utf8'));
  const exp = C.wvPick(A2.n, 'de', 'A2', C.wvSlot(Date.now(), 6, true), [1, 5]);
  const s2 = await run('accessoryRectangular', { pre: d => { fs.mkdirSync(path.join(d, 'dilbaz')); fs.writeFileSync(path.join(d, 'dilbaz/state.json'), JSON.stringify({ lv: 'A2', h: 6, night: true, known: { A2: [1, 5] } })); } });
  ok(s2.url.endsWith(`wv=A2:${exp}&src=w`), 'widget, uygulamanın hesapladığı kelimeyi gösteriyor');
  console.log(fail ? `${fail} HATA` : 'HEPSİ GEÇTİ'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
