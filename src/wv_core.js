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
