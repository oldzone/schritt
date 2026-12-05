#!/usr/bin/env node
// Dilbaz → kilit ekranı widget'ı kelime dosyaları: wv/<lang>_<LV>.json
// Kullanım: node src/wv_build.js [lang]   (repo kökünden; index.html içindeki PACK'ten okur)
// Kalıcı indeks: mevcut dosyadaki sıra korunur, yeni kelimeler sona eklenir (widget'taki "bilinen" listesi bozulmasın).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const LANG = process.argv[2] || 'de';
const LVS = ['A1', 'A2', 'B1', 'B2', 'C1'];
const ART = { de: /^(der |die |das |ein |eine )/i, en: /^(the |a |an |to )/i, fr: /^(le |la |l'|l’|les |un |une )/i, it: /^(il |lo |la |l'|l’|i |gli |le |un |uno |una |un')/i }[LANG];

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const at = html.indexOf(`window.PACK.${LANG}=function`);
if (at < 0) { console.error('PACK yok:', LANG); process.exit(1); }
const a = html.lastIndexOf('<script', at), b = html.indexOf('</script>', at);
global.window = global; window.PACK = {};
(0, eval)(html.slice(html.indexOf('>', a) + 1, b));
window.PACK[LANG]();

// Dilbaz'daki Hazine (BW) kurulumunun aynısı
const BW = [], seen = new Set(), lesson = new Map();
BANK.forEach(c => { c.t.trim().split('\n').forEach(l => { const x = l.split('|').map(s => s.trim()); if (x.length < 3 || !x[0] || seen.has(x[0])) return; seen.add(x[0]); BW.push({ w: x[0], tr: x[1], pr: x[2], lv: c.lv, cat: c.cat }); }); });
LV.forEach(l => l.units.forEach(u => u.w.forEach(x => {
  if (x[3] && !lesson.has(x[0])) lesson.set(x[0], [x[3], x[4] || '']);
  if (seen.has(x[0]) || x[0].includes('…')) return; seen.add(x[0]);
  BW.push({ w: x[0], tr: x[1], pr: x[2], lv: l.id, cat: u.t || 'Derslerden' });
})));

// Almanca Kursu sözlüğü (kurs/src/lex/*.txt: lv|konu|kelime|çoğul ya da fiil biçimleri|tr|örnek|örnek tr) — yalnız Almanca
const KEY = w => w.toLowerCase().replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
const KURS = new Map(), KURSL = [];
if (LANG === 'de') {
  const dir = path.join(ROOT, 'kurs/src/lex');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) for (const line of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) {
    const x = line.split('|').map(t => t.trim());
    if (x.length !== 7 || !x[2] || !x[4] || !LVS.includes(x[0])) continue;
    const e = { lv: x[0], cat: x[1], w: x[2], forms: x[3] === '-' ? '' : x[3], tr: x[4], ex: x[5], exTr: x[6] };
    if (!KURS.has(KEY(e.w))) { KURS.set(KEY(e.w), e); KURSL.push(e); }
  }
}
const known = new Set(BW.map(x => KEY(x.w)));
let added = 0;
for (const e of KURSL) if (!known.has(KEY(e.w))) { known.add(KEY(e.w)); BW.push({ w: e.w, tr: e.tr, pr: '', lv: e.lv, cat: e.cat }); added++; }
// Kalıplar destesi (KL): kalıp/deyim/edat kategorilerindeki çok kelimeli girdiler + kısa günlük konuşma kalıpları
const PHR = /kalıp|deyim|ifade|edat/i, ART2 = /^(der|die|das) /i, KL = [], klSeen = new Set();
const multi = w => /\s/.test(w.replace(ART2, '').replace(/\s*\(.*?\)/g, '').trim());
for (const x of BW) if (PHR.test(x.cat) && multi(x.w) && !klSeen.has(KEY(x.w))) { klSeen.add(KEY(x.w)); KL.push({ ...x, cat: x.cat.replace(/\s*\(.*?\)/, '') + ' · ' + x.lv }); }
if (LANG === 'de') {
  const ex = JSON.parse(fs.readFileSync(path.join(ROOT, 'kurs/src/extra.json'), 'utf8'));
  for (const [de, tr] of ex) if (de && tr && de.length <= 45 && !klSeen.has(KEY(de))) { klSeen.add(KEY(de)); KL.push({ w: de, tr, pr: '', lv: 'KL', cat: 'Günlük konuşma', sent: true }); }
}

// Örnek cümle havuzu: ders örnekleri, ders cümleleri (p), ek cümleler (X)
const SENT = [];
LV.forEach(l => l.units.forEach(u => { u.w.forEach(x => x[3] && SENT.push([x[3], x[4] || ''])); (u.p || []).forEach(p => SENT.push([p[0], p[1] || ''])); }));
Object.values(X || {}).forEach(arr => arr.forEach(x => SENT.push([x[0], x[1] || ''])));
// Kitaplar: çevirisiz cümleler (en son tercih)
const BOOKSENT = [];
(BOOKS || []).forEach(bk => (bk.p || []).forEach(pg => String(pg).replace(/<[^>]+>/g, ' ').split(/(?<=[.!?])\s+/).forEach(t => { t = t.trim(); if (t.length >= 12 && t.length <= 90 && !/[„“"«»]/.test(t)) BOOKSENT.push([t, '']); })));
const BOOK_OK = BOOKSENT.sort((p, q) => p[0].length - q[0].length);
const SENT_OK = SENT.filter(s => s[0] && s[0].length <= 110).sort((p, q) => p[0].length - q[0].length);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function example(word) {
  if (lesson.has(word)) return lesson.get(word);
  const k = KURS.get(KEY(word)); if (k && k.ex) return [k.ex, k.exTr];
  let core = word.replace(ART, '').replace(/\s*\(.*?\)\s*/g, ' ').split(/[,/;]/)[0].trim();
  if (core.length < 3) return ['', ''];
  const pats = [new RegExp('(^|[^\\p{L}])' + esc(core) + '(?![\\p{L}])', 'iu')];
  // fiil: arbeiten → arbeit(e|est|et|ete…) ; isim: Haus → Hauses/Häuser değil, sadece +e/+es/+en/+n/+s
  if (/^[a-zäöüß]+(en|n)$/.test(core) && core.length > 5) pats.push(new RegExp('(^|[^\\p{L}])' + esc(core.replace(/e?n$/, '')) + '\\p{Ll}{0,3}(?![\\p{L}])', 'u'));
  else if (/^\p{Lu}/u.test(core)) pats.push(new RegExp('(^|[^\\p{L}])' + esc(core) + '(e|es|en|n|s)?(?![\\p{L}])', 'u'));
  for (const re of pats) { const hit = SENT_OK.find(s => re.test(s[0])); if (hit) return [hit[0], hit[1]]; }
  for (const re of pats) { const hit = BOOK_OK.find(s => re.test(s[0])); if (hit) return [hit[0], hit[1]]; }
  return ['', ''];
}

const outDir = path.join(ROOT, 'wv'); fs.mkdirSync(outDir, { recursive: true });
let total = 0, withEx = 0;
for (const lv of [...LVS, 'KL']) {
  const fresh = lv === 'KL' ? KL : BW.filter(x => x.lv === lv);
  if (!fresh.length) continue;
  const file = path.join(outDir, `${LANG}_${lv}.json`);
  let order = [];
  if (fs.existsSync(file)) order = JSON.parse(fs.readFileSync(file, 'utf8')).w.map(r => r[0]);
  const byWord = new Map(fresh.map(x => [x.w, x]));
  const words = order.filter(w => byWord.has(w)).concat(fresh.map(x => x.w).filter(w => !order.includes(w)));
  const dropped = order.filter(w => !byWord.has(w));
  if (dropped.length) console.warn(`UYARI ${lv}: ${dropped.length} kelime veriden çıkmış; indeksler kayar →`, dropped.slice(0, 5));
  const idx = new Map(words.map((w, i) => [w, i]));
  const byCat = {};
  words.forEach(w => { const c = byWord.get(w).cat; (byCat[c] = byCat[c] || []).push(idx.get(w)); });
  const rows = words.map((w, i) => {
    const x = byWord.get(w), [ex, exTr] = x.sent ? ['', ''] : example(w);
    if (ex) withEx++;
    const sib = byCat[x.cat], p = sib.indexOf(i);
    const rel = [1, 2, 3].map(k => sib[(p + k) % sib.length]).filter(j => j !== i).slice(0, 3);
    const k = KURS.get(KEY(w));
    return [w, x.tr, x.pr || '', ex, exTr, x.cat, [...new Set(rel)], (k && k.forms && k.forms !== '(çoğulu nadir)' ? k.forms : '')];
  });
  fs.writeFileSync(file, JSON.stringify({ v: 1, lang: LANG, lv, n: rows.length, w: rows }));
  total += rows.length;
  console.log(lv, rows.length, 'kelime', (fs.statSync(file).size / 1024).toFixed(0) + ' KB');
}
console.log('Kurs sözlüğünden eklenen', added, '· kalıp destesi', KL.length);
console.log('toplam', total, '· örnekli', withEx, `(${(withEx / total * 100).toFixed(0)}%)`);
