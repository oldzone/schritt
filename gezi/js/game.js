// The game on top of the walk: stamps, old coins to find, the Vespa courier, distance and levels. Saved on this device.
import * as THREE from 'three';
import { CITIES } from './places.js';
import { FOOD } from './food.js';
import { surf } from './mats.js';
import { load, save, buzz } from './native.js';
import { metres } from './nav.js';
const { hypot, sin, cos, PI, min, max, floor, round } = Math, $ = s => document.querySelector(s);
export const COIN = { rome: ['Denarius', 'Roma’nın gümüş parası'], florence: ['Florin', 'Floransa’nın altın parası'], venice: ['Duka', 'Venedik’in altın parası'] };
const LV = [[0, 'Turist'], [150, 'Gezgin'], [400, 'Kaşif'], [800, 'Sokak kurdu'], [1400, 'Mahalleli'], [2200, 'Fahri hemşehri'], [3200, 'İtalya ustası']], N = 36;
const blank = () => ({ xp: 0, st: {}, coin: { rome: [], florence: [], venice: [] }, km: {}, best: {}, hotel: {} });
export class Game {
  constructor(app) { this.app = app; this.s = { ...blank(), ...load('gezi-1', {}) }; this.s.coin = { ...blank().coin, ...this.s.coin }; this.s.hotel ||= {}; this.dirty = 0; }
  keep() { save('gezi-1', this.s); this.dirty = 0; }
  level() { let i = 0; while (i < LV.length - 1 && this.s.xp >= LV[i + 1][0]) i++; const a = LV[i][0], b = LV[i + 1]?.[0]; return { i, n: LV[i][1], k: b ? (this.s.xp - a) / (b - a) : 1, left: b ? b - this.s.xp : 0, next: LV[i + 1]?.[1] }; }
  xp(n) { const a = this.level().i; this.s.xp += n; const L = this.level(); if (L.i > a) { setTimeout(() => { this.app.ui.toast(`Yeni unvan: ${L.n}`, 5000); this.app.snd.fanfare(); buzz('success'); }, 1500); } this.keep(); }
  /** a stamp in the passport; gold when you really stood there */
  stamp(p, real) { const o = this.s.st[p.id] ||= {}, k = real ? 'g' : 'v'; if (o[k]) return false; o[k] = Date.now(); this.app.ui.stamp(p, real); this.app.snd.stamp(); buzz('heavy'); this.xp((p.food ? 15 : 40) * (real ? 3 : 1)); return true; }
  count(id) { const P = CITIES[id].places, F = FOOD[id], S = this.s.st; return { p: P.filter(q => S[q.id]).length, pn: P.length, g: P.filter(q => S[q.id]?.g).length + F.filter(q => S[q.id]?.g).length, f: F.filter(q => S[q.id]).length, fn: F.length, c: this.s.coin[id].length, cn: N }; }
  // ---- coins: always in the same corners, so a friend can hunt them too
  build(city, net, group) {
    this.id = city.id; let h = { rome: 7, florence: 91, venice: 233 }[city.id]; const R = () => (h = (h * 16807) % 2147483647) / 2147483647, base = [...CITIES[city.id].places.map(p => p.s), ...FOOD[city.id].map(p => p.s)], C = this.c = []; let g = 0; while (C.length < N && g++ < 900) { const b = base[R() * base.length | 0], a = R() * 2 * PI, d = 40 + R() * 230, q = net.closest(b[0] + cos(a) * d, b[1] + sin(a) * d, 45); if (q && !C.some(c => hypot(c.x - q.x, c.z - q.z) < 85)) C.push({ i: C.length, x: q.x, z: q.z, y: city.floor(q.x, q.z) }); }
    const geo = new THREE.CylinderGeometry(.30, .30, .055, 36).rotateX(PI / 2), rim = new THREE.TorusGeometry(.285, .032, 8, 36); this.m = [new THREE.InstancedMesh(geo, surf({ color: city.id === 'rome' ? '#d9d6cc' : '#f0b843', roughness: .24, metalness: .85, main: ' sEm+=sAlb*(.22+.8*uNight); float d=length(vWP.xz); sAlb*=.9;' }), 10), new THREE.InstancedMesh(rim, surf({ color: city.id === 'rome' ? '#f4f2ea' : '#ffd36b', roughness: .2, metalness: .85, main: ' sEm+=sAlb*(.25+.9*uNight);' }), 10)]; for (const m of this.m) { m.frustumCulled = false; m.castShadow = true; m.count = 0; group.add(m); }
  }
  // ---- courier: fetch from a kitchen, deliver to a sight, against the clock
  courier() {
    const a = this.app, p = a.player, id = a.city.id, boat = p.mode === 'gondola'; if (boat) a.setMode('walk'); const F = FOOD[id].filter(f => f.k !== 'b' && f.k !== 'k').map(f => [hypot(f.s[0] - p.x, f.s[1] - p.z), f]).sort((x, y) => x[0] - y[0]).slice(0, 6), f = F[Math.random() * F.length | 0]?.[1]; if (!f) return; const to = CITIES[id].places.filter(q => { const d = hypot(q.s[0] - f.s[0], q.s[1] - f.s[1]); return d > 280 && d < 1250; }), q = to[Math.random() * to.length | 0]; if (!q) return; a.endTour(); if (id !== 'venice') a.setMode('vespa'); else a.setMode('walk'); const r = a.walkNet.route(f.s[0], f.s[1], q.s[0], q.s[1]); let L = 0; for (let i = 1; r && i < r.length; i++) L += hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); if (!r) return; this.job = { f, q, L, leg: 0, t: 0, lim: round(L / (id === 'venice' ? 3.6 : 7.2) + 22) }; a.ui.closeAll(); a.navigate(f); a.ui.toast(`${f.n}: paketi al, ${q.n} durağına yetiştir.`, 6500); a.ui.job(this.job);
  }
  drop(msg) { if (!this.job) return; this.job = null; this.app.ui.job(null); if (msg) this.app.ui.toast(msg); }
  arrived(d) { const J = this.job; if (!J) return false; if (J.leg === 0 && d.id === J.f.id) { J.leg = 1; J.t = J.lim; buzz('success'); this.app.snd.coin(); this.app.navigate(J.q); this.app.ui.toast(`Paket sende. ${J.q.n} için ${J.lim} saniyen var.`, 5000); return true; } if (J.leg === 1 && d.id === J.q.id) { const s = J.t > J.lim * .4 ? 3 : J.t > J.lim * .15 ? 2 : 1, n = 30 + s * 25; this.s.best[this.id] = max(this.s.best[this.id] || 0, s); this.job = null; this.app.ui.job(null); this.app.snd.fanfare(); buzz('success'); this.app.ui.toast(`Teslim edildi: ${'★'.repeat(s)}${'☆'.repeat(3 - s)}  +${n} puan`, 6000); this.xp(n); return true; } return false; }
  update(dt, now) {
    const a = this.app, p = a.player, W = a.where, real = W.mode === 'real' && W.follow && W.src !== 'sim', R = real ? 13 : p.mode === 'walk' ? 2 : 2.7; let n = 0; const got = this.s.coin[this.id], t = a.t;
    if (p.dd && !p.auto) { const k = real ? 'real' : p.mode; this.s.km[k] = (this.s.km[k] || 0) + p.dd; if (++this.dirty > 900) this.keep(); }
    for (const c of this.c) { if (got.includes(c.i)) continue; const d = hypot(c.x - p.x, c.z - p.z); if (d > 120) continue; if (d < R) { got.push(c.i); a.snd.coin(); buzz('success'); a.ui.toast(`${COIN[this.id][0]} buldun: ${got.length}/${N}`, 3000); this.xp(got.length === N ? 200 : 10); continue; } if (n < 10) { const y = c.y + 1.15 + sin(t * 2 + c.i) * .07; M.makeRotationY(t * 2.2 + c.i).setPosition(c.x, y, c.z); this.m[0].setMatrixAt(n, M); this.m[1].setMatrixAt(n++, M); } } for (const m of this.m) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
    if (now - (this.ls || 0) > 500) { this.ls = now; const rr = real ? max(26, min(45, W.acc * 1.5)) : 30; for (const q of CITIES[this.id].places) { const o = this.s.st[q.id]; if (o?.g || (!real && o?.v)) continue; const d = min(hypot(q.s[0] - p.x, q.s[1] - p.z), hypot(q.t[0] - q.s[0], q.t[1] - q.s[1]) < 150 ? hypot(q.t[0] - p.x, q.t[1] - p.z) : 1e9); if (d < rr && (p.v < 7 || real)) { this.stamp(q, real); break; } } if (real) for (const q of FOOD[this.id]) if (!this.s.st[q.id]?.g && hypot(q.t[0] - p.x, q.t[1] - p.z) < max(12, W.acc)) { q.since = (q.since || 0) + 1; if (q.since > 240) this.stamp(q, true); } else q.since = 0; }
    const J = this.job; if (J?.leg === 1) { J.t -= dt; if (J.t <= 0) { buzz('warn'); this.drop('Süre bitti, pizza soğudu. Yeniden dene.'); a.nav.stop(); } } if (J) a.ui.job(J);
  }
}
const M = new THREE.Matrix4();
