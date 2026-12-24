// Passers-by: walking, chatting in pairs, on the phone, sitting at café tables, riding scooters.
import * as THREE from 'three';
import { Net } from './life.js';
import * as C from './chars.js';
import { ride } from './hero.js';
import { tx } from './tx.js';
import { view } from './view.js';
const { cos, sin, PI, min, max, hypot, atan2, floor, random: R, exp, abs } = Math, M4 = new THREE.Matrix4(), V = new THREE.Vector3(), COL = new THREE.Color();
export const FOLK = ['Male_Adult_17', 'Male_Adult_12', 'Male_Adult_20', 'Male_Adult_02', 'Male_Adult_03', 'Male_Adult_05', 'Male_Adult_07', 'Male_Adult_08', 'Male_Adult_13', 'Business_Male_02', 'Female_Adult_04', 'Female_Adult_05', 'Female_Adult_07', 'Female_Adult_09', 'Female_Adult_14', 'Female_Adult_06', 'Business_Female_02', 'Male_Child_01'];
const TINT = ['#ffffff', '#ffffff', '#c9b79c', '#8f9bb0', '#b08a78', '#6f7d72', '#d8cdbb', '#7a6a86', '#a9b4b0', '#5f6570'], KID = FOLK.length - 1;
export async function loadPeople(n = FOLK.length) {
  await C.loadAnims(); const ids = n >= FOLK.length ? FOLK : FOLK.filter((_, i) => i % 2 === 0); const avs = await Promise.all(ids.map(C.loadChar));
  const v = []; for (const av of avs) { const b = C.bake(av, [['bike', (a, P, W) => ride(a, P, W, 'bike', 1)], ['vespa', (a, P, W) => ride(a, P, W, 'vespa')]]); const mt = C.skinMat(tx(av.id + '_c', { srgb: true, clamp: true }), tx(av.id + '_n', { clamp: true }), b.t, { inst: true }); v.push({ av, T: b.T, ...mt }); if (v.length % 4 === 0) await new Promise(r => setTimeout(r)); }
  return { v };
}
const share = g => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) if (k !== 'aBl') o.setAttribute(k, g.attributes[k]); o.setIndex(g.index); o.userData.keep = 1; return o; };
const pick = w => { let s = 0; for (const k in w) s += w[k]; s *= R(); for (const k in w) if ((s -= w[k]) <= 0) return k; };
export class Crowd {
  constructor(city, scene, ppl, Q) {
    this.city = city; this.net = new Net(city.D, 'walk'); this.a = []; this.Q = Q; this.v = ppl.v; this.b = [];
    ppl.v.forEach((v, i) => v.av.lod.forEach((g, l) => { const cap = l === 0 ? 5 : l === 1 ? 10 : 22, me = new THREE.InstancedMesh(share(g), v.m, cap); me.customDepthMaterial = v.d; me.count = 0; me.frustumCulled = false; me.castShadow = l < 2; me.receiveShadow = true; const at = {}; for (const k of ['aAn', 'aTi']) { me.geometry.setAttribute(k, at[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4)); at[k].setUsage(THREE.DynamicDrawUsage); } scene.add(me); this.b[i * 3 + l] = { me, at, n: 0, cap }; }));
  }
  who() { return R() < .05 && this.v.length === FOLK.length ? KID : R() * (this.v.length - (this.v.length === FOLK.length ? 1 : 0)) | 0; }
  dress(a) { COL.set(TINT[R() * TINT.length | 0]); a.c = [COL.r, COL.g, COL.b, 1]; a.s = .96 + R() * .08; return a; }
  spawn(x, z, r0, r1) {
    const k = pick({ walk: 5, walkfast: 2.4, walkcool: 2, walkslow: 1.6 }), a = this.dress({ v: this.who(), ph: R() * 20, k, off: (R() - .5) * 2.4 }), n = this.net.near(x, z, r0, r1); if (!n) return null; a.sp = this.v[a.v].T[k].sp * this.v[a.v].av.k * (.92 + R() * .2);
    if (R() < .34) { const g = R() * 2 * PI, d = 1 + R() * 5; let X = n.p[0] + cos(g) * d, Z = n.p[1] + sin(g) * d; const c = this.city.collide(X, Z, .8); X = c[0]; Z = c[1]; if (this.city.id !== 'venice' ? this.city.isRoad(X, Z) : !this.city.landAt(X, Z)) return null; Object.assign(a, { mode: 1, x: X, z: Z, ang: R() * 2 * PI, k: pick({ phone: 2, text: 3, look: 2, idle: 1 }) }); if (a.v === KID) a.k = 'idle';
      if (R() < .55) { const t = a.ang, q = this.dress({ v: this.who(), ph: R() * 6, mode: 1, k: 'listen', x: X + sin(t) * 1.02, z: Z + cos(t) * 1.02, ang: t + PI + (R() - .5) * .5 }); a.k = 'talk'; if (!this.city.collide(q.x, q.z, .4)[2]) this.a.push(q); } }
    else { Object.assign(a, { mode: 0, e: n.e, u: n.u, d: R() < .5 ? 1 : -1, x: n.p[0], z: n.p[1], ang: 0 }); if (R() < .28) { const q = this.dress({ ...a, v: this.who(), ph: R() * 20, off: a.off + (a.off > 0 ? -.85 : .85) }); this.a.push(q); } } return a;
  }
  put(a, x, y, z, ang, k, t) {
    const d = hypot(x - this.cx, z - this.cz); if (d > 18 && !view.has(x, y + 1, z, 1.3)) return; const l = d < 9 ? 0 : d < 26 ? 1 : 2; let b = this.b[a.v * 3 + l]; if (b.n >= b.cap) { b = this.b[a.v * 3 + min(2, l + 1)]; if (b.n >= b.cap) return; } const T = this.v[a.v].T, c = T[k], f = ((t % 1) + 1) % 1 * c.n, r = floor(f), i = b.n++, A = b.at.aAn.array; let r0 = c.r + r, r1 = c.r + (r + 1) % c.n, u = l > 1 ? 0 : f - r; if (a.lk !== k) { if (a.lk) { a.fr = a.lr; a.fw = 1; } a.lk = k; } if (a.fw > 0) { r1 = a.fr; u = a.fw; } a.lr = r0;
    M4.makeRotationY(ang).scale(V.set(a.s, a.s, a.s)).setPosition(x, y, z); b.me.setMatrixAt(i, M4); A[i * 4] = r0; A[i * 4 + 1] = r1; A[i * 4 + 2] = u; b.at.aTi.array.set(a.c, i * 4);
  }
  update(dt, px, pz, seats, hour, cx = px, cz = pz) {
    this.cx = cx; this.cz = cz; const Q = this.Q, night = hour < 6.5 || hour > 23.6 ? .22 : hour < 8 || hour > 21.5 ? .6 : 1, want = Q.people * night | 0, FAR = Q.peopleR; this.a = this.a.filter(a => hypot(a.x - px, a.z - pz) < FAR + 14); let tries = 0; while (this.a.length < want && tries++ < 6) { const s = this.spawn(px, pz, this.warm ? FAR * .45 : 4, FAR); if (s) this.a.push(s); } if (this.a.length > want + 4) this.a.pop(); if (this.a.length >= want - 6) this.warm = 1; for (const b of this.b) b.n = 0;
    for (const a of this.a) {
      a.ph += dt; if (a.fw > 0) a.fw -= dt * 4; const T = this.v[a.v].T; if (a.mode === 1) { const dd = hypot(a.x - px, a.z - pz); if (dd < 1.0) { const c = this.city.collide(a.x + (a.x - px) * dt * 2.4, a.z + (a.z - pz) * dt * 2.4, .3); a.x = c[0]; a.z = c[1]; } this.put(a, a.x, this.city.floor(a.x, a.z), a.z, a.ang, a.k, a.ph / T[a.k].dur); continue; }
      const p = this.net.at(a.e, a.u); let hx = p[2] * a.d, hz = p[3] * a.d; a.u += a.d * a.sp * dt * (a.slow || 1); const L = this.net.e[a.e].len; if (a.u < 0 || a.u > L) { const q = this.net.next(a.e, a.d, hx, hz); if (q) { const over = a.d > 0 ? a.u - L : -a.u; a.e = q[0]; a.d = q[1]; a.u = q[1] > 0 ? over : this.net.e[q[0]].len - over; } else { a.d *= -1; a.u = max(0, min(L, a.u)); } }
      let tx_ = p[0] - hz * a.off, tz = p[1] + hx * a.off; const ddx = tx_ - px, ddz = tz - pz, dd = hypot(ddx, ddz); if (dd < 1.4) { const s = (1.4 - dd) / (dd || 1); tx_ += ddx * s; tz += ddz * s; } if (dd < 45) { const c = this.city.collide(tx_, tz, .32); tx_ = c[0]; tz = c[1]; }
      const k = 1 - exp(-dt * 6), ox = a.x, oz = a.z; a.x += (tx_ - a.x) * k; a.z += (tz - a.z) * k; const mx = a.x - ox, mz = a.z - oz, v = hypot(mx, mz) / max(dt, .001); if (v > .15) { let da = atan2(mx, mz) - a.ang; da = atan2(sin(da), cos(da)); a.ang += da * (1 - exp(-dt * 6)); } const c = T[a.k]; a.cy = (a.cy ?? a.ph) + min(v, 2.4) * dt / (max(.6, c.sp) * this.v[a.v].av.k * a.s * c.dur); this.put(a, a.x, this.city.floor(a.x, a.z), a.z, a.ang, a.k, a.cy);
    }
    for (const a of this.guests || []) { a.ph += dt; if (hypot(a.x - px, a.z - pz) > .7) this.put(a, a.x, this.city.floor(a.x, a.z), a.z, a.ang, a.k, a.ph / this.v[a.v].T[a.k].dur); }
    if (seats && hour > 8 && hour < 23.5) { this.seat ||= new Map(); for (let i = 0; i < seats.length && i < 60; i++) { const [x, z] = seats[i]; if (hypot(x - px, z - pz) > min(FAR, 60)) continue; const key = floor(x * 10) + ',' + floor(z * 10); let S = this.seat.get(key); if (!S) { S = [0, 1].map(() => R() < .62 ? this.dress({ v: R() * (this.v.length - 1) | 0, ph: R() * 6, k: R() < .7 ? 'sit' : 'sit' }) : null); this.seat.set(key, S); } const ry = seats[i][3] ?? 0; S.forEach((A, q) => { if (!A) return; A.ph += dt; const an = [.4, 3.6][q], X = x + (cos(an) * cos(ry) + sin(an) * sin(ry)) * .74, Z = z + (-cos(an) * sin(ry) + sin(an) * cos(ry)) * .74; this.put(A, X, this.city.floor(X, Z) - .10, Z, atan2(x - X, z - Z), 'sit', A.ph / this.v[A.v].T.sit.dur); }); } if (this.seat.size > 400) this.seat.clear(); }
  }
  /** visitors standing about in a church or the arena */
  visit(r) { this.guests = r?.folk?.map(([a, b, t], i) => { const [x, z] = r.W(a, b); return this.dress({ v: (i * 7 + 3) % (this.v.length - 1), ph: i * 1.7, x, z, ang: t, k: ['look', 'idle', 'phone', 'look', 'text', 'idle'][i % 6] }); }) || null; }
  flush() { for (const b of this.b) { b.me.count = b.n; b.me.visible = b.n > 0; if (!b.n) continue; b.me.instanceMatrix.needsUpdate = true; b.at.aAn.needsUpdate = b.at.aTi.needsUpdate = true; } }
  near(x, z, r) { for (const a of this.a) if (hypot(a.x - x, a.z - z) < r) return a; return null; }
}
const RD = new Map();
export function riders(crowd, tr) { let n = 0; for (const [x, z, a, y] of tr.riders || []) { const boat = tr.v; let A = RD.get(n); if (!A) RD.set(n, A = crowd.dress({ v: n * 5 % 10, ph: 0 })); n++; A.v %= crowd.v.length; A.s = 1; A.fw = 0; const f = boat ? -3.5 : 0; crowd.put(A, x + sin(a) * f, y + (boat ? .62 : 0), z + cos(a) * f, a, boat ? 'idle' : 'vespa', boat ? performance.now() / 2700 : 0); } }
