// Which streets you have walked: painted gold on the map, counted, remembered. And how narrow each street is.
import { load, save } from './native.js';
const { min, max, hypot, round } = Math;
const enc = a => { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }, dec = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
export class Explore {
  constructor(app) { this.app = app; }
  open(id, net) {
    this.id = id; this.net = net; const n = net.e.length; this.key = `gezi-walk-${id}-${n}`; let b = null; try { b = load(this.key, null); } catch { } this.bits = b ? dec(b) : new Uint8Array((n >> 3) + 1); if (this.bits.length !== (n >> 3) + 1) this.bits = new Uint8Array((n >> 3) + 1); this.list = []; this.km = 0; this.total = 0; net.e.forEach((e, i) => { if (!net.main || net.main.has(e.a)) this.total += e.len; if (this.has(i)) { this.list.push(i); this.km += e.len; } }); this.fresh = 0; this.streak = 0; this.v = 0;
  }
  has(e) { return this.bits[e >> 3] >> (e & 7) & 1; }
  /** wall to wall, metres */
  width(e) { const W = this.w ||= new Map(); if (this.wid !== this.id) { this.wid = this.id; W.clear(); } let w = W.get(e); if (w === undefined) { const n = this.net, p = n.at(e, n.e[e].len / 2), c = this.app.city; w = min(30, c.across(p[0], p[1], -p[3], p[2], 15)) + min(30, c.across(p[0], p[1], p[3], -p[2], 15)); if (!(w < 60)) w = 40; W.set(e, w); } return w; }
  update(now, p) {
    if (!this.net || p.mode === 'gondola' || now - (this.t || 0) < 260) return; this.t = now; const q = this.net.closest(p.x, p.z, 8); if (!q || this.has(q.e)) return; const E = this.net.e[q.e]; if (E.len > 14 && this.on !== q.e) { this.on = q.e; this.u0 = q.u; return; } if (E.len > 14 && Math.abs(q.u - this.u0) < min(18, E.len * .4)) return;
    this.bits[q.e >> 3] |= 1 << (q.e & 7); this.list.push(q.e); this.km += E.len; this.v++; this.app.game.xp(E.len > 12 ? 1 : 0); const w = this.width(q.e); if (w < 6.5 && E.len > 14) { this.al = (this.al || 0) + 1; if (this.al % 8 === 0) this.app.ui.toast(`${this.al} ara sokak keşfettin. Haritada altın renginde.`, 3500); } if (++this.fresh > 14) this.keep();
  }
  keep() { if (!this.net || !this.fresh) return; this.fresh = 0; save(this.key, enc(this.bits)); }
  /** streets already walked, drawn with any canvas transform */
  draw(g, X, Y, s, bb, w = 4) { g.beginPath(); for (const i of this.list) { const v = this.net.e[i].v; if (bb && (v[0] < bb[0] || v[0] > bb[2] || v[1] < bb[1] || v[1] > bb[3])) continue; g.moveTo(X(v[0]), Y(v[1])); for (let k = 2; k < v.length; k += 2) g.lineTo(X(v[k]), Y(v[k + 1])); } g.lineCap = g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = w + 2; g.stroke(); g.strokeStyle = '#e9a11b'; g.lineWidth = w; g.stroke(); }
}
