// Where you really are: turns GPS and compass into a place and a heading in the city.
// Sources: the iPhone app (native bridge), the browser, or a rehearsal walk that imitates a noisy GPS.
import { CITIES } from './places.js';
import { native, send } from './native.js';
const { cos, sin, PI, min, max, hypot, atan2, sqrt } = Math, wrap = a => atan2(sin(a), cos(a)), RAD = PI / 180;

// metres east/south from latitude and longitude, matching each city's own survey
const mk = (la, lo, my = 111320) => ({ la, lo, o: [0, 0], ax: [111320 * cos(la * RAD), 0], ay: [0, -my] });
const PJ = { rome: mk(41.8960, 12.4823), florence: mk(43.7731, 11.2560, 111100), venice: { la: 45.4345, lo: 12.34, o: [103.5206, -52.1810], ax: [78216.148, 2588.945], ay: [3677.201, -111094.126] } };
export const toXZ = (id, lat, lon) => { const p = PJ[id], a = lat - p.la, b = lon - p.lo; return [p.o[0] + p.ax[0] * b + p.ay[0] * a, p.o[1] + p.ax[1] * b + p.ay[1] * a]; };
export const toLL = (id, x, z) => { const p = PJ[id], X = x - p.o[0], Z = z - p.o[1], d = p.ax[0] * p.ay[1] - p.ay[0] * p.ax[1]; return [p.la + (p.ax[0] * Z - p.ax[1] * X) / d, p.lo + (p.ay[1] * X - p.ay[0] * Z) / d]; };
export const NORTH = { rome: 0, florence: 0, venice: atan2(3677.201, 111094.126) }; // map grid against true north
const BOX = { rome: [-2560, -2560, 2560, 2560], florence: [-1650, -1550, 1950, 1450], venice: [-1900, -1700, 2500, 1500] };
export const cityAt = (lat, lon) => { for (const id in PJ) { const [x, z] = toXZ(id, lat, lon), b = BOX[id]; if (x > b[0] && z > b[1] && x < b[2] && z < b[3]) return id; } return null; };
/** kilometres on the globe */
export const kmTo = (la, lo, lb, lp) => { const a = sin((lb - la) * RAD / 2) ** 2 + cos(la * RAD) * cos(lb * RAD) * sin((lp - lo) * RAD / 2) ** 2; return 12742 * Math.asin(sqrt(a)); };

export class Where {
  constructor(app) { this.app = app; this.mode = null; this.follow = false; this.src = null; this.scale = 1; this.ask = 0; this.hd = null; this.acc = 0; this.last = 0; }
  get on() { return !!this.mode; }
  /** opens the tap; the first good fix decides what happens next */
  start() {
    this.err = null; this.waiting = true; this.t0 = performance.now(); this.clear();
    if (native) { this.src = 'native'; send({ t: 'loc', on: true }); return true; }
    if (!('geolocation' in navigator)) { this.fail('none'); return false; }
    this.src = 'web'; this.wid = navigator.geolocation.watchPosition(p => this.fix({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, speed: p.coords.speed, course: p.coords.heading, t: p.timestamp }), e => this.fail(e.code === 1 ? 'denied' : e.code === 3 ? 'slow' : 'none'), { enableHighAccuracy: true, maximumAge: 500, timeout: 20000 }); clearInterval(this.poll); this.poll = setInterval(() => { if (this.src !== 'web') { clearInterval(this.poll); return; } if (performance.now() - this.last > 3500) navigator.geolocation.getCurrentPosition(p => this.fix({ lat: p.coords.latitude, lon: p.coords.longitude, acc: p.coords.accuracy, speed: p.coords.speed, course: p.coords.heading, t: Date.now() }), () => { }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 6000 }); }, 2000);
    const D = window.DeviceOrientationEvent; if (D) { const go = () => { this.onOri ||= e => { const a = e.webkitCompassHeading ?? (e.absolute && e.alpha != null ? 360 - e.alpha : null); if (a != null) this.heading(a + (screen.orientation?.angle || 0), e.webkitCompassAccuracy ?? 15); }; addEventListener('deviceorientationabsolute', this.onOri); addEventListener('deviceorientation', this.onOri); }; if (D.requestPermission) D.requestPermission().then(r => r === 'granted' && go()).catch(() => { }); else go(); }
    return true;
  }
  stop() { if (native) { send({ t: 'loc', on: false }); send({ t: 'steps', on: false }); } if (this.onMo) { removeEventListener('devicemotion', this.onMo); this.onMo = null; } if (this.wid != null) navigator.geolocation.clearWatch(this.wid); this.wid = null; if (this.onOri) { removeEventListener('deviceorientationabsolute', this.onOri); removeEventListener('deviceorientation', this.onOri); } this.mode = null; this.follow = false; this.waiting = false; this.src = null; this.sim = null; this.clear(); this.app.player.ext = null; }
  clear() { this.k = null; this.m = null; this.leg = null; this.pos = null; this.hd = null; this.hdAcc = 99; this.jump = 0; this.walk = 0; this.lost = false; this.raw = null; this.prev = null; }
  fail(why) { this.err = why; if (this.wid != null) navigator.geolocation.clearWatch(this.wid); this.wid = null; this.waiting = false; this.app.onWhere('fail', why); }
  heading(deg, acc = 15) { if (acc < 0) return; const h = wrap(deg * RAD + NORTH[this.app.city?.id || 'rome']), t = performance.now(); if (this.hd === null || t - (this.th || 0) > 3000) this.hd = h; else { const d = wrap(h - this.hd); this.hd = wrap(this.hd + d * (Math.abs(d) > .5 ? .45 : .22)); } this.th = t; this.hdAcc = acc; }
  /** lifting the phone lifts the gaze (eye view only); a comfortable reading angle looks straight ahead */
  look(now) { return this.tilt != null && now - (this.tp || 0) < 1500 && this.app.rig.mode === 'eye' ? max(-.5, min(1, this.tilt + .55)) : null; }
  pitch(p) { this.tilt = this.tilt == null ? p : this.tilt + (p - this.tilt) * .25; this.tp = performance.now(); }
  step(m = .72) { const n = performance.now(), d = (n - (this.stepT || 0)) / 1000; this.stepT = n; this.stepV = d > 1.4 ? .8 : m / max(.32, d); } // one footfall
  /** browser only: count footfalls from the shake of the phone */
  shake() { const D = window.DeviceMotionEvent; if (!D || this.onMo) return; const go = () => { let lo = 9.8, up = 0, tl = 0; this.onMo = e => { const a = e.accelerationIncludingGravity; if (!a) return; const g = hypot(a.x || 0, a.y || 0, a.z || 0), n = performance.now(); lo += (g - lo) * .04; const k = g - lo; if (k > 1.15 && !up && n - tl > 300) { up = 1; tl = n; this.step(); } else if (k < .2) up = 0; }; addEventListener('devicemotion', this.onMo); }; if (D.requestPermission) D.requestPermission().then(r => r === 'granted' && go()).catch(() => { }); else go(); }

  fix(f) {
    if (!isFinite(f.lat) || !isFinite(f.lon)) return; this.raw = f; this.last = performance.now(); this.acc = f.acc = max(2, f.acc || 20); this.lost = false;
    if (this.waiting) { if (f.acc > 150 && performance.now() - this.t0 < 9000) return; this.waiting = false; const id = cityAt(f.lat, f.lon); this.city = id; this.app.onWhere(id ? 'inside' : 'outside', id || this.far(f)); return; }
    if (this.mode === 'real') this.track(f); else if (this.mode === 'as-if') this.stride(f);
  }
  far(f) { let b = null; for (const id in CITIES) { const d = kmTo(f.lat, f.lon, CITIES[id].lat, CITIES[id].lon); if (!b || d < b.d) b = { id, d }; } return b; }
  /** real place: you are inside this city */
  real() { const f = this.raw; this.clear(); this.mode = 'real'; this.follow = true; this.raw = f; this.last = performance.now(); if (f) this.track(f); }
  /** somewhere else on earth: your own steps move you here, from the spot you stand on now */
  asIf() { this.clear(); this.mode = 'as-if'; this.follow = true; const p = this.app.player; this.pos = [p.x, p.z]; this.sp = 0; if (native) send({ t: 'steps', on: true }); else this.shake(); }
  /** rehearsal: a walk along a street path, with the errors of a phone in narrow streets */
  rehearse(pts, id) { this.clear(); this.mode = 'real'; this.follow = true; this.src = 'sim'; this.city = id; let L = 0; const s = [0]; for (let i = 1; i < pts.length; i++) s.push(L += hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); this.sim = { pts, s, L, u: 0, t: 0, n: 0, ex: 0, ez: 0 }; }
  simAt(u) { const S = this.sim; let k = 1; while (k < S.s.length - 1 && S.s[k] < u) k++; const t = (u - S.s[k - 1]) / (S.s[k] - S.s[k - 1] || 1), a = S.pts[k - 1], b = S.pts[k]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, atan2(b[0] - a[0], -(b[1] - a[1]))]; }

  // --- a fix in the real city: smooth it, put it on the most believable street, then walk there
  track(f) {
    const id = this.app.city.id, net = this.app.walkNet, [x, z] = toXZ(id, f.lat, f.lon), t = (f.t || Date.now()) / 1000, a = f.acc; let K = this.k; const v = f.speed >= 0 ? f.speed : 1.2;
    if (!K || t - K.t > 20) K = this.k = { x, z, p: a * a, t }; else { const dt = max(.05, t - K.t); if (f.course >= 0 && v > .45) { const c = f.course * RAD + NORTH[id]; K.x += sin(c) * v * dt; K.z -= cos(c) * v * dt; } K.p += dt * (.9 + v * .5) ** 2; const g = K.p / (K.p + a * a); K.x += g * (x - K.x); K.z += g * (z - K.z); K.p *= 1 - g; K.t = t; }
    if (f.course >= 0 && v > .7) this.course = wrap(f.course * RAD + NORTH[id]); const sg = max(4, sqrt(K.p) * .8 + a * .35), C = net.cands(K.x, K.z, min(70, 14 + a * 1.6), 6), M = this.m; const N = this.app.nav.on && this.app.nav; let best = null, bs = 1e9;
    for (const c of C) { let s = c.d * c.d / (2 * sg * sg); if (M && t - M.t < 15) { const moved = hypot(K.x - M.kx, K.z - M.kz), q = c.e === M.c.e ? { L: Math.abs(c.u - M.c.u) } : (() => { const r = net.path(M.c, c, 160); return r && { L: len(r), r }; })(); if (!q) s += 6; else { s += Math.abs(q.L - moved) / 7; c.r = q.r; } } if (this.course != null && v > .7) { const p = net.at(c.e, c.u), q = Math.abs(p[2] * sin(this.course) - p[3] * cos(this.course)); s += (1 - q) * .9; } if (N) { let r = 99; for (let u = max(0, N.u - 25); u < N.u + 70; u += 4) { const q = N.g.at(u); r = min(r, hypot(q[0] - c.x, q[1] - c.z)); } if (r < 4) s -= 1.1; } if (s < bs) { bs = s; best = c; } }
    let gx = K.x, gz = K.z; if (best) { this.m = { c: best, t, kx: K.x, kz: K.z }; const w = best.d < 16 ? max(0, 1 - a / 22) * .85 : best.d > 45 ? 1 : 0; gx = best.x + (K.x - best.x) * w; gz = best.z + (K.z - best.z) * w; const c = this.app.city.collide(gx, gz, .5); if (hypot(c[0] - gx, c[1] - gz) > 3 || !this.app.city.landAt(c[0], c[1]) && !this.app.city.inBridge(c[0], c[1], 1)) { gx = best.x; gz = best.z; } else { gx = c[0]; gz = c[1]; } }
    this.goal = [gx, gz]; if (!this.pos) { this.pos = [gx, gz]; this.jump = 1; this.at0 = best; return; }
    const d = hypot(gx - this.pos[0], gz - this.pos[1]); if (d > 170) { this.pos = [gx, gz]; this.leg = null; this.jump = 1; return; } if (d < .6 + min(2.5, a * .06) && v < .5) return; // standing still: ignore the jitter
    let pts = [this.pos.slice(), [gx, gz]]; if (d > 5 && best) { const A = net.closest(this.pos[0], this.pos[1], 40), r = A && net.path(A, best, d * 3 + 60); if (r && len(r) < d * 3 + 40) pts = [this.pos.slice(), ...r.slice(1, -1), [gx, gz]]; } const L = len(pts), gap = min(2, max(.7, t - (this.pt || t - 1))); this.pt = t; this.leg = { pts, L, u: 0, v: min(L / gap, 30) };
  }
  // --- far away: speed from GPS or steps, direction from the compass
  stride(f) { const P = this.prev, t = (f.t || Date.now()) / 1000; let v = f.speed; if (!(v >= 0) && P) { const d = kmTo(P.lat, P.lon, f.lat, f.lon) * 1000; v = d > max(3, f.acc * .35) ? d / max(.5, t - P.t) : 0; } if (!P || t - P.t > .9) this.prev = { lat: f.lat, lon: f.lon, t }; if (performance.now() - (this.stepT || -1e9) > 6000) this.sp = f.acc > 45 ? 0 : min(9, v > .35 ? v : 0); if (f.course >= 0 && v > .8) this.course = f.course * RAD; }

  update(dt) {
    if (!this.mode) return; const p = this.app.player, now = performance.now(), S = this.sim;
    if (S) { S.u = min(S.L, S.u + dt * 1.35 * (this.simV || 1)); S.t += dt; const nz = () => (Math.random() + Math.random() + Math.random() - 1.5) * 2 * 6.5 * sqrt(2 * dt / 25); S.ex += -S.ex * dt / 25 + nz(); S.ez += -S.ez * dt / 25 + nz(); const q = this.simAt(S.u); this.hd = this.hd == null ? q[2] : this.hd + wrap(q[2] - this.hd) * min(1, dt * 2.5); this.hdAcc = 8; if (S.t - S.n > 1) { S.n = S.t; const [la, lo] = toLL(this.city, q[0] + S.ex + (Math.random() - .5) * 5, q[1] + S.ez + (Math.random() - .5) * 5); this.fix({ lat: la, lon: lo, acc: 9 + Math.random() * 7, speed: S.u < S.L ? 1.35 * (this.simV || 1) + (Math.random() - .5) * .5 : 0, course: ((q[2] - NORTH[this.city]) / RAD + (Math.random() - .5) * 36 + 720) % 360, t: (this.st = (this.st || Date.now()) + 1000) }); } if (S.u >= S.L && !S.done) { S.done = true; this.app.onWhere('sim-end'); } }
    if (this.mode === 'real' && now - this.last > 12000 && !this.lost && !S) { this.lost = true; this.app.onWhere('lost'); }
    if (this.mode === 'real' && this.leg && this.pos) { const G = this.leg; G.u = min(G.L, G.u + G.v * dt); let u = G.u, k = 1; while (k < G.pts.length - 1 && u > hypot(G.pts[k][0] - G.pts[k - 1][0], G.pts[k][1] - G.pts[k - 1][1])) { u -= hypot(G.pts[k][0] - G.pts[k - 1][0], G.pts[k][1] - G.pts[k - 1][1]); k++; } const a = G.pts[k - 1], b = G.pts[k], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, t = min(1, u / l); const x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; this.pos[0] = x; this.pos[1] = z; this.v = G.u < G.L ? G.v : 0; if (l > .4) this.dir = atan2(b[0] - a[0], -(b[1] - a[1])); if (G.u >= G.L) this.leg = null; } else if (this.mode === 'real') this.v = 0;
    if (!this.follow) { p.ext = null; return; }
    const fresh = this.hd !== null && now - (this.th || (S ? now : 0)) < 4000 && this.hdAcc < 45 || S && this.hd !== null; let yaw = fresh ? this.hd : this.v > .6 && this.dir != null ? this.dir : null; if (fresh && this.hdAcc > 25 && this.v > 1 && this.dir != null) yaw = this.dir;
    if (this.mode === 'real') { if (this.pos) p.ext = { x: this.pos[0], z: this.pos[1], v: this.v || 0, yaw, jump: this.jump, pitch: this.look(now) }; this.jump = 0; }
    else { const w = now - (this.stepT || -1e9); let v = this.sp || 0; if (w < 6000) { this.sv = (this.sv || 0) + ((w < 1300 ? min(2.6, this.stepV) : 0) - (this.sv || 0)) * min(1, dt * 5); v = this.sv; } p.ext = { drive: v * this.scale, yaw: yaw ?? (this.course ?? null), pitch: this.look(now) }; this.pos = [p.x, p.z]; }
  }
}
const len = p => { let L = 0; for (let i = 1; i < p.length; i++) L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
export { len };
