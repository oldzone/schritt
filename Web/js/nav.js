// Turn by turn: reads the bends out of a street route, says them in Turkish, and finds a new way when you leave it.
import { Guide } from './player.js';
import { say, buzz } from './native.js';
const { sin, cos, min, max, hypot, atan2, round, abs, PI } = Math, wrap = a => atan2(sin(a), cos(a));
export const metres = d => d < 1000 ? `${d < 30 ? max(5, round(d / 5) * 5) : round(d / 10) * 10} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
const spoken = d => d < 1000 ? `${max(10, round(d / 10) * 10)} metre` : `${(d / 1000).toFixed(1).replace('.', ',')} kilometre`;
const PACE = { walk: 1.25, bike: 4.2, vespa: 6.5 };

export class Nav {
  constructor(app) { this.app = app; this.on = false; }
  start(dest, { quiet = false } = {}) {
    const p = this.app.player, r = this.app.walkNet.route(p.x, p.z, dest.s[0], dest.s[1]); if (!r) return false; this.dest = dest; this.on = true; this.arrived = false; this.set(r); this.t0 = performance.now(); this.off = 0; if (!quiet) say(`${dest.n} için yol tarifi başladı. ${spoken(this.g.L)}.`); return true;
  }
  set(r) {
    this.pts = r; this.g = new Guide(r); this.u = 0; this.i = 0; this.told = {}; this.app.setRoute(r); const g = this.g, J = this.app.junctions(), S = this.steps = []; let prev = null;
    const near = (x, z, R) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of J.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) if (hypot(q[0] - x, q[1] - z) < R) return true; return false; };
    const bend = u => { const a = g.at(u - 10), b = g.at(u - 2), c = g.at(u + 2), d = g.at(u + 10); return wrap(atan2(d[0] - c[0], -(d[1] - c[1])) - atan2(b[0] - a[0], -(b[1] - a[1]))); };
    for (let u = 8; u < g.L - 8; u += 2) { const t = bend(u); if (abs(t) < .62) { prev = null; continue; } if (prev && Math.sign(prev.t) === Math.sign(t)) { if (abs(t) > abs(prev.t)) { prev.t = t; prev.u = u; } } else S.push(prev = { t, u }); }
    // two bends of the same sign close together are one corner; a bend without a side street is just the road
    for (let i = 1; i < S.length; i++) if (S[i].u - S[i - 1].u < 13 && Math.sign(S[i].t) === Math.sign(S[i - 1].t)) { S[i - 1].t = wrap(S[i - 1].t + S[i].t * .5); S.splice(i--, 1); }
    this.steps = S.filter(s => { const q = g.at(s.u); s.x = q[0]; s.z = q[1]; return near(q[0], q[1], 11) || abs(s.t) > 1.15; }).map(s => { const d = abs(s.t) * 180 / PI, side = s.t > 0 ? 'sağa' : 'sola', q = g.at(min(g.L, s.u + 16)); s.k = d < 58 ? 'slight' : d > 140 ? 'sharp' : 'turn'; s.R = s.t > 0; s.txt = d < 58 ? `Hafif ${side} dön` : d > 140 ? `Keskin ${side} dön` : `${side[0].toUpperCase() + side.slice(1)} dön`; s.st = this.app.streetAt(q[0], q[1]); return s; });
    let inB = null; for (let u = 0; u < g.L; u += 5) { const q = g.at(u), b = this.app.city.inBridge(q[0], q[1], .3); if (b && b !== inB && (this.app.city.id !== 'venice' || b.n)) this.steps.push({ u, k: 'bridge', txt: b.n ? `${b.n} üzerinden geç` : 'Köprüden geç', x: q[0], z: q[1] }); inB = b; } this.steps.sort((a, b) => a.u - b.u); this.steps.push({ u: g.L, k: 'end', txt: this.dest.n, x: r[r.length - 1][0], z: r[r.length - 1][1] });
  }
  stop() { this.on = false; this.dest = null; this.app.setRoute(null); }
  /** point on the route `d` metres ahead */
  ahead(d) { return this.g.at(this.u + d); }
  get left() { return max(0, this.g.L - this.u); }
  minutes(mode, real) { return max(1, round(this.left / (real ? PACE.walk : PACE[mode] || 1.25) / 60)); }
  update(dt) {
    if (!this.on) return; const p = this.app.player, g = this.g; let bu = this.u, bd = 1e9; for (let u = max(0, this.u - 25); u <= min(g.L, this.u + 70); u += 2) { const q = g.at(u), d = hypot(q[0] - p.x, q[1] - p.z) + abs(u - this.u) * .012; if (d < bd) { bd = d; bu = u; } } if (bu > this.u || bd < 9) this.u = bu; this.dev = bd;
    const real = this.app.where.on && this.app.where.follow, lim = real ? max(20, this.app.where.acc * 1.1) : 19; if (bd > lim) { this.off += dt; if (this.off > (real ? 3.5 : 1.4)) { this.off = 0; const r = this.app.walkNet.route(p.x, p.z, this.dest.s[0], this.dest.s[1]); if (r) { this.set(r); buzz('warn'); say('Rota yenilendi.', true); this.app.ui.toast('Rota yenilendi.'); } } } else this.off = max(0, this.off - dt * 2);
    while (this.i < this.steps.length - 1 && this.steps[this.i].u < this.u - 3) this.i++; const s = this.steps[this.i], d = max(0, s.u - this.u), v = max(1.2, p.v), far = min(160, max(45, v * 8)), nearD = min(45, max(12, v * 3)); this.d = d; this.s = s; const T = this.told, key = Math.round(s.u);
    if (s.k !== 'end') { if (d < nearD && !T[key + 'n']) { T[key + 'n'] = T[key + 'f'] = 1; buzz(s.k === 'bridge' ? 'light' : s.R ? 'right' : 'left'); say((s.k === 'bridge' ? '' : 'Şimdi ') + s.txt.toLowerCase() + (s.st ? `, ${s.st}` : '') + '.', true); } else if (d < far && d > nearD + 14 && !T[key + 'f']) { T[key + 'f'] = 1; say(`${spoken(d)} sonra ${s.txt.toLowerCase()}.`); } }
    else if (d < 60 && !T.end) { T.end = 1; if (g.L > 90) say('Hedefe yaklaştın.'); }
    const e = this.steps[this.steps.length - 1]; if (hypot(e.x - p.x, e.z - p.z) < (real ? max(14, min(24, this.app.where.acc * 1.3)) : 9) && !this.arrived) { this.arrived = true; const D = this.dest; this.stop(); this.app.onArrive(D); }
  }
}
export const ARROW = { slight: 'M12 21v-8l5-5M17 13V8h-5', turn: 'M7 21v-9a3 3 0 0 1 3-3h8M14 5l4 4-4 4', sharp: 'M7 21V8l10 9M17 11v6h-6', bridge: 'M3 17c3-7 15-7 18 0M3 13h18M8 13v2M16 13v2', end: 'M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0C18.500 15 12 21 12 21zM12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z', go: 'M12 21V4M6 10l6-6 6 6' };
