// Dilbaz · Kelime widget'ı (Scriptable)
// Kurulum: Scriptable → + → bu metni yapıştır → adını "Dilbaz" yap.
// Kilit ekranı / ana ekran → widget ekle → Scriptable → Script: Dilbaz.
// İsteğe bağlı Parametre: "B1,3" (seviye, kaç saatte bir); kalıp ve günlük cümleler için "KL,3". Boş bırakırsan Dilbaz'daki "Eşitle" ayarı kullanılır.
// icon-color: purple; icon-glyph: book-open;
const BASE = "https://oldzone.github.io/schritt/";
const LANG = "de";
/*WV-CORE*/
// Dilbaz widget ortak çekirdeği — uygulama ve Scriptable script'inde BİREBİR aynı olmalı (tests/twv.js kontrol eder).
const WV_LVS = ["A1", "A2", "B1", "B2", "C1", "KL"];
const wvLab = lv => lv === "KL" ? "Kalıp" : lv;
function wvHash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function wvRng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function wvOrder(n, seed) { const r = wvRng(seed), a = []; for (let i = 0; i < n; i++) a.push(i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
// Yerel saate göre dilim; gece modu açıkken 23:00–07:00 arası 22:59'daki kelime sabit kalır.
function wvSlot(now, h, night) {
  let d = new Date(now);
  if (night) { const hr = d.getHours(); if (hr >= 23 || hr < 7) { d = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (hr < 7 ? 1 : 0), 22, 59, 0, 0); } }
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / (h * 3600000));
}
function wvNextChange(now, h, night) {
  const s = wvSlot(now, h, night); let t = now - (now % 60000) + 60000;
  for (let k = 0; k < 24 * 60 + 5; k++, t += 60000) if (wvSlot(t, h, night) !== s) return t;
  return now + h * 3600000;
}
function wvList(n, lang, lv, known) { const K = new Set(known || []); const o = wvOrder(n, wvHash(lang + lv)).filter(i => !K.has(i)); return o.length ? o : wvOrder(n, wvHash(lang + lv)); }
function wvPick(n, lang, lv, slot, known, ahead) { const o = wvList(n, lang, lv, known); return o[((slot + (ahead || 0)) % o.length + o.length) % o.length]; }
// bilinen indeksler <-> base64url bit dizisi (1000 kelime ≈ 170 karakter)
function wvEnc(idx) { const m = idx.length ? Math.max.apply(null, idx) : -1, b = new Array((m >> 3) + 1).fill(0); idx.forEach(i => { b[i >> 3] |= 1 << (i & 7); }); let s = ""; const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"; for (let i = 0; i < b.length; i += 3) { const v = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0); s += A[v >> 18 & 63] + A[v >> 12 & 63] + A[v >> 6 & 63] + A[v & 63]; } return m < 0 ? "" : s; }
function wvDec(s) { const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", out = []; let byte = 0; for (let i = 0; i < s.length; i += 4) { let v = 0; for (let k = 0; k < 4; k++) v = (v << 6) | Math.max(0, A.indexOf(s[i + k] || "A")); [v >> 16 & 255, v >> 8 & 255, v & 255].forEach(x => { for (let bit = 0; bit < 8; bit++) if (x & (1 << bit)) out.push(byte * 8 + bit); byte++; }); } return out; }
function wvArt(w) { const m = /^(der|die|das) /i.exec(w); return m ? m[1].toLowerCase() : ""; }
const WV_COL = { der: "#0a84ff", die: "#ff375f", das: "#30d158", "": "#7c5cff" };
/*WV-CORE-END*/

const fm = FileManager.local();
const DIR = fm.joinPath(fm.documentsDirectory(), "dilbaz");
if (!fm.fileExists(DIR)) fm.createDirectory(DIR);
const ST = fm.joinPath(DIR, "state.json");
const rd = (p, d) => { try { return fm.fileExists(p) ? JSON.parse(fm.readString(p)) : d; } catch (e) { return d; } };
let st = rd(ST, { lv: "A1", h: 3, night: true, known: {} });
st.known = st.known || {};

// 1) Dilbaz'dan "Eşitle" ile gelindiyse ayarları kaydet
const q = args.queryParameters || {};
let synced = false;
if (q.lv && WV_LVS.includes(q.lv)) {
  st.lv = q.lv; st.h = +q.h || st.h; st.night = q.n !== "0";
  if (q.k !== undefined) st.known[q.lv] = wvDec(q.k || "");
  fm.writeString(ST, JSON.stringify(st)); synced = true;
}

// 2) Widget parametresi ("B1,3") öncelikli
const wp = String(args.widgetParameter || "").split(",").map(s => s.trim().toUpperCase());
const LV = WV_LVS.includes(wp[0]) ? wp[0] : st.lv;
const H = [1, 2, 3, 4, 6, 8, 12, 24].includes(+wp[1]) ? +wp[1] : st.h;

// 3) Kelimeler: önbellek 7 gün, internet yoksa eski dosya
async function words(lv) {
  const f = fm.joinPath(DIR, `${LANG}_${lv}.json`);
  const old = fm.fileExists(f) ? fm.modificationDate(f).getTime() : 0;
  if (Date.now() - old > 7 * 864e5 || synced) {
    try { const r = new Request(`${BASE}wv/${LANG}_${lv}.json`); r.timeoutInterval = 8; const j = await r.loadJSON(); if (j && j.w && j.w.length) { fm.writeString(f, JSON.stringify(j)); return j; } } catch (e) { }
  }
  return rd(f, null);
}
const F = await words(LV);

const fam = config.widgetFamily || "medium";
const W = new ListWidget();
const now = Date.now();

if (!F) {
  const t = W.addText(fam.startsWith("accessory") ? "Dilbaz: internetle bir kez aç" : "Dilbaz\nKelimeleri indirmek için bir kez internetle aç.");
  t.font = Font.mediumSystemFont(12); W.refreshAfterDate = new Date(now + 15 * 60000);
} else {
  const slot = wvSlot(now, H, st.night !== false);
  const known = st.known[LV] || [];
  const i = wvPick(F.n, LANG, LV, slot, known);
  const w = F.w[i], art = wvArt(w[0]);
  W.url = `${BASE}?lang=${LANG}&wv=${LV}:${i}&src=w`;
  W.refreshAfterDate = new Date(wvNextChange(now, H, st.night !== false));
  const T = (s, font, op, lines) => { const x = W.addText(s); x.font = font; if (op) x.textOpacity = op; x.lineLimit = lines || 1; x.minimumScaleFactor = 0.6; return x; };

  if (fam === "accessoryInline") {
    T(`${w[0]} — ${w[1]}`, Font.systemFont(12));
  } else if (fam === "accessoryRectangular") {
    W.addAccessoryWidgetBackground = false;
    const long = w[0].length > 24;
    T(w[0], Font.boldRoundedSystemFont(long ? 14 : 16), 1, long ? 2 : 1);
    T(w[1], Font.systemFont(long ? 12 : 13));
    if (!long) T((w[2] ? `/${w[2]}/ · ` : "") + wvLab(LV), Font.systemFont(11), 0.7);
  } else if (fam === "accessoryCircular") {
    W.addAccessoryWidgetBackground = true;
    const a = T(art || (LV === "KL" ? "💬" : "🔤"), Font.boldRoundedSystemFont(art ? 17 : 20)); a.centerAlignText();
    const l = T(LV === "KL" ? "Kalıp" : LV, Font.systemFont(10), 0.8); l.centerAlignText();
  } else {
    const c = new Color(WV_COL[art]), dark = new Color("#1c1c1e");
    const g = new LinearGradient(); g.colors = [c, new Color(WV_COL[art], 0.55)]; g.locations = [0, 1];
    W.backgroundColor = dark; W.backgroundGradient = g; W.setPadding(14, 14, 14, 14);
    const white = Color.white();
    const head = T(`${wvLab(LV)} · ${w[5]}`, Font.semiboldSystemFont(10), 0.85); head.textColor = white;
    W.addSpacer(4);
    const big = T(w[0], Font.boldRoundedSystemFont(fam === "small" ? 20 : 24), 1, 2); big.textColor = white;
    const tr = T(w[1], Font.mediumSystemFont(fam === "small" ? 13 : 15), 0.95, 2); tr.textColor = white;
    if (fam !== "small") {
      if (w[2]) { const p = T(`/${w[2]}/`, Font.systemFont(11), 0.8); p.textColor = white; }
      if (w[7] && fam !== "medium") { const fo = T(w[7], Font.systemFont(11), 0.8); fo.textColor = white; }
      if (w[3]) { W.addSpacer(6); const e = T(w[3], Font.italicSystemFont(12), 0.95, 2); e.textColor = white; }
      if (fam !== "medium" && w[4]) { const et = T(w[4], Font.systemFont(11), 0.8, 2); et.textColor = white; }
      if (fam === "large" || fam === "extraLarge") {
        W.addSpacer(10);
        const s = T("Sıradaki", Font.semiboldSystemFont(10), 0.75); s.textColor = white;
        [1, 2].forEach(k => { const n = F.w[wvPick(F.n, LANG, LV, slot, known, k)]; const r = T(`${n[0]} — ${n[1]}`, Font.systemFont(12), 0.9); r.textColor = white; });
      }
    }
    W.addSpacer();
  }
}

if (config.runsInWidget) Script.setWidget(W);
else if (synced) {
  const al = new Alert(); al.title = "Dilbaz widget'ı eşitlendi ✓";
  al.message = `Deste ${wvLab(st.lv)} · ${st.h} saatte bir · ${(st.known[st.lv] || []).length} bilinen kelime atlanacak.`;
  al.addAction("Dilbaz'a dön"); al.addCancelAction("Kapat");
  const r = await al.present();
  if (r === 0) Safari.open(q.ret || BASE);
} else await W.presentMedium();
Script.complete();
