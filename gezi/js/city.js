// Turns a city file into meshes: buildings, roofs, ground, quays, bridges, plus the top-down "clip maps" the shaders read.
import * as THREE from 'three';
import { heightField, h01, hash } from './data.js';
import { U, groundMat, facadeMat, finishFacade, roofMat, stoneMat, waterMat } from './mats.js';
import { Geo } from './geo.js';

const PAL = { // limewash as it looks today: faded ochres, apricot, terracotta, cream, dusty rose
  rome: ['#c79a6b', '#bd835c', '#d2b48a', '#b67a5c', '#dcc8a6', '#c99e74', '#a96a52', '#d6bb94', '#c4aa88', '#b98d70', '#e0d0b4', '#c48866', '#b9a78e', '#cbb7a0'],
  florence: ['#dccba4', '#d2bd93', '#e2d4b6', '#cdb487', '#c5b08c', '#d9c49b', '#bea37a', '#e6dcc4', '#b5a287', '#dac79f', '#cfc2a8'],
  venice: ['#a9604c', '#b57660', '#c79c78', '#9a5241', '#d0b492', '#bc8570', '#cfa880', '#ab7460', '#d8c4a8', '#96584a', '#c79686', '#c9b8a2'],
};
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

/** JS twin of layout_() in mats.js */
export function layoutJS(s, L, H, fl) {
  let g = 3.9 + h01(s, 1, 1) * .9; const t = 2.75 + h01(s, 2, 2) * .9, f = 3.25 + h01(s, 4, 4) * .6; if (H < 6.5) g = Math.min(H - .3, 3.6);
  const nf = Math.max(0, Math.floor((H - g - .45) / f)), fh = nf ? (H - g - .45) / nf : f; let n = 0, bw = 3; if (!(fl === 1 || fl === 2 || L < 2.7 || H < 3.2)) { n = Math.max(1, Math.floor((L - .1) / t)); bw = L / n; } return { n, bw, g, nf, fh };
}
const COMM = { rome: .62, florence: .58, venice: .50 };
export function moduleJS(city, s, i, f, y, fl, kind) {
  const r = h01(s, i + 17, f + 3), b = h01(s, 9, 9);
  if (kind === 1) return f === 1 && i % 2 === 0 ? { rome: 1, florence: 3, venice: 5 }[city] : 15;
  if (f < 0) { if (fl === 4 && y.g > 3.4) { if (y.n >= 3 && i === (y.n >> 1)) return 9; if (b < COMM[city]) return r < .36 ? 8 : r < .60 ? 12 : r < .74 ? 13 : r < .82 ? 10 : r < .92 ? 14 : 11; return r < .30 ? 11 : r < .44 ? 14 : r < .56 ? 10 : r < .64 ? 9 : r < .80 ? 11 : 15; } return r < .5 ? 11 : r < .62 ? 14 : 15; }
  if (kind === 2) return r < .62 ? 0 : 2;
  if (city === 'rome') { if (f === 0 && b < .40) return 1; return r < .16 ? 2 : 0; }
  if (city === 'florence') { if (f === 0 && b < .42) return 3; if (f === 1 && b < .14) return 3; return r < .14 ? 2 : 4; }
  if (f === 0 && y.n >= 3 && i === (y.n >> 1) && b < .62) return 7; if (b < .30 && f < 2) return 5; return r < .13 ? 2 : 6;
}

export class City {
  constructor(D, Q) {
    this.D = D; this.Q = Q; this.id = D.city; this.group = new THREE.Group(); this.h = heightField(D); this.pal = PAL[D.city].map(lin);
    this.mFac = finishFacade(facadeMat(D.city), D.city); this.mRoof = roofMat(); this.mGround = groundMat(D.city);
    this.mq = { quay: stoneMat(D.city === 'venice' ? 'travertine' : 'travertine', D.city === 'venice' ? '#e9ebe4' : D.city === 'florence' ? '#b9ad93' : '#d8cdb4', { scale: 3, grime: 1.3 }), brick: stoneMat('brick', '#ffffff', { scale: 2 }), pale: stoneMat('travertine', '#eceae2', { scale: 2.6 }), deck: null };
    this.map = new THREE.Scene(); this.mapB = new THREE.Scene(); this.megas = []; this.queue = []; this.dirty = true;
    this.buildGround(); this.buildQuay(); this.bridges = D.bridges.map(b => ({ ...b, skip: b.n === 'Ponte di Rialto' })); this.buildBridges(); this.buildMapLayers(); this.buildCollision(); this.queueTiles();
  }
  // ---------------------------------------------------------------- ground
  buildGround() {
    const { bb, cell, gx, gz, groundMask: M, groundV: V, groundI: I, city } = this.D, h = this.h, p = [], idx = [], id = new Int32Array(gx * gz).fill(-1), nv = [];
    const N = (x, z) => { const e = 6, a = h(x - e, z) - h(x + e, z), b = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, b); nv.push(a / l, 2 * e / l, b / l); };
    const at = (i, j) => { const k = j * gx + i; if (id[k] < 0) { const x = bb[0] + i * cell, z = bb[1] + j * cell; id[k] = p.length / 3; p.push(x, h(x, z), z); N(x, z); } return id[k]; };
    for (let j = 0; j < gz - 1; j++) for (let i = 0; i < gx - 1; i++) { const k = j * (gx - 1) + i; if (M[k >> 3] >> (k & 7) & 1) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); idx.push(a, c, b, b, c, d); } }
    const o = p.length / 3; for (let i = 0; i < V.length; i += 2) { const x = V[i] * .1, z = V[i + 1] * .1; p.push(x, h(x, z), z); N(x, z); } 
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], s = (V[2 * b] - V[2 * a]) * (V[2 * c + 1] - V[2 * a + 1]) - (V[2 * c] - V[2 * a]) * (V[2 * b + 1] - V[2 * a + 1]); s > 0 ? idx.push(o + a, o + c, o + b) : idx.push(o + a, o + b, o + c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nv, 3)); const S = 260, bin = new Map(); for (let i = 0; i < idx.length; i += 3) { const a = idx[i] * 3, k = Math.floor(p[a] / S) + ',' + Math.floor(p[a + 2] / S); let l = bin.get(k); if (!l) bin.set(k, l = []); l.push(idx[i], idx[i + 1], idx[i + 2]); }
    const G = this.ground = new THREE.Group(), v = new THREE.Vector3(); this.group.add(G); for (const l of bin.values()) { const t = new THREE.BufferGeometry(); t.setAttribute('position', g.attributes.position); t.setAttribute('normal', g.attributes.normal); t.setIndex(new THREE.Uint32BufferAttribute(l, 1)); const B = new THREE.Box3(); for (const i of l) B.expandByPoint(v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2])); t.boundingBox = B; t.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(t, this.mGround); m.receiveShadow = true; m.matrixAutoUpdate = false; m.userData.gnd = 1; G.add(m); }
    const wm = this.mWater = waterMat(city), big = 9000, w = new THREE.Mesh(new THREE.PlaneGeometry(big, big, 1, 1).rotateX(-Math.PI / 2), wm); w.position.y = this.D.water; w.receiveShadow = city !== 'venice'; w.layers.set(2); this.group.add(w); this.water = w;
    if (city !== 'venice') { // land carries on past the mapped square
      const s = new Geo(), y0 = city === 'rome' ? 10 : 44, F = 7000; const B = bb, e = [[-F, -F, B[0], F], [B[2], -F, F, F], [B[0], -F, B[2], B[1]], [B[0], B[3], B[2], F]]; for (const [a, b, c, d] of e) s.quad([a, y0, d], [c, y0, d], [c, y0, b], [a, y0, b], [0, 1, 0]);
      const m2 = s.mesh(stoneMat('grass', '#ffffff', { scale: 26, gain: 1.5, grime: 0, lamp: 0 }), { cast: false }); this.group.add(m2);
      w.scale.set((bb[2] - bb[0]) / big, 1, (bb[3] - bb[1]) / big); w.position.x = (bb[0] + bb[2]) / 2; w.position.z = (bb[1] + bb[3]) / 2;
    }
  }
  inBridge(x, z, pad = 0, padL = pad) { for (const b of this.bridges) { const u = (x - b.x) * b.dx + (z - b.z) * b.dz, v = -(x - b.x) * b.dz + (z - b.z) * b.dx; if (Math.abs(u) <= b.L / 2 + padL && Math.abs(v) <= b.W / 2 + pad) return b; } return null; }
  buildQuay() {
    const q = this.D.quay, g = new Geo(), V = this.id === 'venice', wl = this.D.water, up = V ? .05 : 1.0, t = V ? .42 : .55;
    for (let i = 0; i < q.length; i += 4) {
      const x0 = q[i] * .1, z0 = q[i + 1] * .1, x1 = q[i + 2] * .1, z1 = q[i + 3] * .1, L = Math.hypot(x1 - x0, z1 - z0); if (L < .06) continue; const n = V ? 1 : Math.ceil(L / 9), dx = (x1 - x0) / L, dz = (z1 - z0) / L, ox = -dz * t / 2, oz = dx * t / 2;
      for (let k = 0; k < n; k++) {
        const a = k / n, b = (k + 1) / n, ax = x0 + (x1 - x0) * a, az = z0 + (z1 - z0) * a, bx = x0 + (x1 - x0) * b, bz = z0 + (z1 - z0) * b, br = this.D.bridges.length && this.inBridge2((ax + bx) / 2, (az + bz) / 2, V ? -.3 : 1); const u = br ? (V ? .0 : -.05) : up, ya = this.h(ax, az) + u, yb = this.h(bx, bz) + u, yl = wl - 2.2;
        g.quad([ax + ox, yl, az + oz], [bx + ox, yl, bz + oz], [bx + ox, yb, bz + oz], [ax + ox, ya, az + oz], [-dz, 0, dx]); g.quad([bx - ox, yl, bz - oz], [ax - ox, yl, az - oz], [ax - ox, ya, az - oz], [bx - ox, yb, bz - oz], [dz, 0, -dx]); g.quad([ax + ox, ya, az + oz], [bx + ox, yb, bz + oz], [bx - ox, yb, bz - oz], [ax - ox, ya, az - oz], [0, 1, 0]);
      }
    }
    if (g.p.length) { const m = g.mesh(this.mq.quay); m.material.side = THREE.DoubleSide; this.group.add(m); }
  }
  inBridge2(x, z, pad) { for (const b of this.D.bridges) { const u = (x - b.x) * b.dx + (z - b.z) * b.dz, v = -(x - b.x) * b.dz + (z - b.z) * b.dx; if (Math.abs(u) <= b.L / 2 + 1 && Math.abs(v) <= b.W / 2 + pad) return b; } return null; }
  bridgeY(b, u) { const t = Math.max(0, Math.min(1, u / b.L + .5)), y = b.y0 + (b.y1 - b.y0) * t; if (b.t === 1) return y + b.rise * Math.min(1, Math.min(t, 1 - t) / .40); return y + b.rise * 4 * t * (1 - t); }
  buildBridges() {
    const pale = new Geo(), brick = new Geo(), deck = new Geo(), wl = this.D.water, F = new Geo();
    for (const b of this.bridges) {
      if (b.skip) continue; const ang = Math.atan2(b.dz, b.dx) * 180 / Math.PI, L = b.L, W = b.W, hw = W / 2, Y = u => this.bridgeY(b, u); for (const g of [pale, brick, deck]) g.at(b.x, 0, b.z, ang);
      if (b.t === 1) {
        const r = L * .4, n = Math.max(3, Math.round(b.rise / .155)), us = [-L / 2]; // stepped deck
        for (let s = 0; s < 2; s++) for (let k = 0; k < n; k++) { const u0 = s ? L / 2 - r * k / n : -L / 2 + r * k / n, u1 = s ? u0 - r / n : u0 + r / n, base = s ? b.y1 : b.y0, y = base + b.rise * (k + 1) / n, ue = u1; const a = Math.min(u0, u1), c = Math.max(u0, u1); deck.quad([a, y, hw], [c, y, hw], [c, y, -hw], [a, y, -hw], [0, 1, 0]); const yb = base + b.rise * k / n; s ? pale.quad([u0, yb, hw], [u0, yb, -hw], [u0, y, -hw], [u0, y, hw], [1, 0, 0]) : pale.quad([u0, yb, -hw], [u0, yb, hw], [u0, y, hw], [u0, y, -hw], [-1, 0, 0]); const e = .09; pale.quad(...(s ? [[u0 - e, y + .005, hw], [u0, y + .005, hw], [u0, y + .005, -hw], [u0 - e, y + .005, -hw]] : [[u0, y + .005, hw], [u0 + e, y + .005, hw], [u0 + e, y + .005, -hw], [u0, y + .005, -hw]]), [0, 1, 0]); }
        deck.quad([-L / 2 + r, b.y0 + b.rise, hw], [L / 2 - r, b.y1 + b.rise, hw], [L / 2 - r, b.y1 + b.rise, -hw], [-L / 2 + r, b.y0 + b.rise, -hw], [0, 1, 0]);
        const K = 22, top = u => Y(u) - .02, spr = L * .40, arc = u => Math.abs(u) >= spr ? wl - 1.5 : wl + .1 + (Math.max(b.y0, b.y1) + b.rise - .48 - wl - .1) * Math.sqrt(Math.max(0, 1 - (u / spr) ** 2)), wood = W < 0;
        for (let k = 0; k < K; k++) { const u0 = -L / 2 + L * k / K, u1 = u0 + L / K, y0 = Math.min(arc(u0), top(u0)), y1 = Math.min(arc(u1), top(u1)); brick.quad([u0, y0, hw], [u1, y1, hw], [u1, top(u1), hw], [u0, top(u0), hw], [0, 0, 1]); brick.quad([u1, y1, -hw], [u0, y0, -hw], [u0, top(u0), -hw], [u1, top(u1), -hw], [0, 0, -1]); brick.quad([u0, y0, -hw], [u1, y1, -hw], [u1, y1, hw], [u0, y0, hw], [0, -1, 0]);
          for (const s of [1, -1]) { const z = s * hw, rib = .26; if (Math.abs(u0) < spr && Math.abs(u1) < spr) s > 0 ? pale.quad([u0, y0, z + .05], [u1, y1, z + .05], [u1, y1 + rib, z + .05], [u0, y0 + rib, z + .05], [0, 0, 1]) : pale.quad([u1, y1, z - .05], [u0, y0, z - .05], [u0, y0 + rib, z - .05], [u1, y1 + rib, z - .05], [0, 0, -1]); } }
        this.parapet(pale, b, .92, .24, 16, Y);
      } else {
        const n = b.t === 3 ? 3 : Math.max(1, Math.min(6, Math.round(L / 27))), K = Math.max(24, n * 14), pw = L > 140 ? 3 : 3.4, sp = (L - 6) / n, g = b.t === 3 ? brick : pale; g.color(1, 1, 1);
        const arc = u => { const q = (u + (L - 6) / 2) / sp, f = q - Math.floor(q), r = sp / 2 - pw / 2, d = (f - .5) * sp; if (q < 0 || q >= n || Math.abs(d) > r) return wl - 2; const top = Y(u) - 1.5; return wl + 1.0 + (top - wl - 1.0) * Math.sqrt(1 - (d / r) ** 2); };
        for (let k = 0; k < K; k++) { const u0 = -L / 2 + L * k / K, u1 = u0 + L / K, a = arc(u0 + .01), c = arc(u1 - .01), t0 = Y(u0) - .02, t1 = Y(u1) - .02; pale.quad([u0, a, hw], [u1, c, hw], [u1, t1, hw], [u0, t0, hw], [0, 0, 1]); pale.quad([u1, c, -hw], [u0, a, -hw], [u0, t0, -hw], [u1, t1, -hw], [0, 0, -1]); pale.quad([u0, a, -hw], [u1, c, -hw], [u1, c, hw], [u0, a, hw], [0, -1, 0]); deck.quad([u0, t0 + .02, hw], [u1, t1 + .02, hw], [u1, t1 + .02, -hw], [u0, t0 + .02, -hw], [0, 1, 0]); pale.quad([u0, t0 - .5, hw + .22], [u1, t1 - .5, hw + .22], [u1, t1 + .06, hw + .22], [u0, t0 + .06, hw + .22], [0, 0, 1]).quad([u1, t1 - .5, -hw - .22], [u0, t0 - .5, -hw - .22], [u0, t0 + .06, -hw - .22], [u1, t1 + .06, -hw - .22], [0, 0, -1]); }
        for (let k = 1; k < n; k++) { const u = -(L - 6) / 2 + sp * k; for (const s of [1, -1]) pale.lathe(u, s * hw, [[pw * .55, wl - 2], [pw * .55, wl + 3.2], [.05, wl + 4.6]], 10, s > 0 ? { a0: 0, a1: Math.PI } : { a0: Math.PI, a1: 2 * Math.PI }); }
        if (b.t === 2) this.parapet(pale, b, 1.0, .36, 28, Y);
      }
    }
    for (const [g, m] of [[pale, this.mq.pale], [brick, this.mq.brick], [deck, this.mGround]]) if (g.p.length) this.group.add(g.mesh(m));
  }
  parapet(g, b, H, t, K, Y) { const L = b.L + .4, hw = b.W / 2; for (let k = 0; k < K; k++) { const u0 = -L / 2 + L * k / K, u1 = u0 + L / K, a = Y(u0), c = Y(u1); for (const s of [1, -1]) { const zi = s * (hw - t), zo = s * hw, q = (p, w, e, f, n) => s > 0 ? g.quad(p, w, e, f, n) : g.quad(f, e, w, p, n); q([u0, a - .1, zo], [u1, c - .1, zo], [u1, c + H, zo], [u0, a + H, zo], [0, 0, s]); q([u1, c - .1, zi], [u0, a - .1, zi], [u0, a + H, zi], [u1, c + H, zi], [0, 0, -s]); q([u0, a + H, zo + s * .04], [u1, c + H, zo + s * .04], [u1, c + H, zi - s * .04], [u0, a + H, zi - s * .04], [0, 1, 0]); } } }
  // ---------------------------------------------------------------- buildings
  queueTiles() { const { ntx, ntz } = this.D; for (let j = 0; j < ntz; j++) for (let i = 0; i < ntx; i++) { const x = this.D.bb[0] + (i + .5) * 200, z = this.D.bb[1] + (j + .5) * 200; if (this.D.tileStart[j * ntx + i] === this.D.tileStart[j * ntx + i + 1]) continue; this.queue.push({ i, j, x, z }); } this.total = this.queue.length; }
  /** Build the closest `n` waiting tiles. Returns how many are left. */
  step(px, pz, n = 1) { if (!this.queue.length) return 0; this.queue.sort((a, b) => Math.hypot(b.x - px, b.z - pz) - Math.hypot(a.x - px, a.z - pz)); while (n-- && this.queue.length) this.buildMega(this.queue.pop()); this.dirty = true; return this.queue.length; }
  buildMega(q) {
    const D = this.D, { bIndex: BI, bInfo: IN, ringLen: RL, ringXZ: XZ, edgeFlag: EF, roofV: RV, roofI: RI, ntx, ntz, tileStart: TS } = D, h = this.h, list = [];
    for (let j = q.j; j < q.j + 1; j++) for (let i = q.i; i < q.i + 1; i++) { const t = j * ntx + i; for (let b = TS[t]; b < TS[t + 1]; b++) if (IN[b * 8 + 5] !== 9) list.push(b); }
    if (!list.length) return; let nw = 0, nr = 0; for (const b of list) { for (let v = BI[b * 4 + 1]; v < BI[b * 4 + 5]; v++) if (EF[v] !== 2) nw++; nr += BI[b * 4 + 7] - BI[b * 4 + 3]; }
    const wp = new Float32Array(nw * 12), wn = new Int8Array(nw * 16), wu = new Float32Array(nw * 8), ww = new Uint16Array(nw * 16), wc = new Uint8Array(nw * 16), wi = new Uint32Array(nw * 6), sk = new Float32Array(nw * 12), si = new Uint32Array(nw * 6);
    const cap = nr + nw * 12 + list.length * 60, rp = new Float32Array(cap * 3), rn = new Int8Array(cap * 4), rc = new Uint8Array(cap * 4), rt = new Uint8Array(cap); let w = 0, r = 0; const walls = [];
    const RT = (a, b, c, t, col, up) => { let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); const l = Math.hypot(nx, ny, nz); if (l < 1e-5 || r + 3 > cap) return; if (up && ny < 0) { [b, c] = [c, b]; nx = -nx; ny = -ny; nz = -nz; } nx /= l; ny /= l; nz /= l; for (const p of [a, b, c]) { rp[r * 3] = p[0]; rp[r * 3 + 1] = p[1]; rp[r * 3 + 2] = p[2]; rn[r * 4] = nx * 127; rn[r * 4 + 1] = ny * 127; rn[r * 4 + 2] = nz * 127; rc[r * 4] = col[0] * 255; rc[r * 4 + 1] = col[1] * 255; rc[r * 4 + 2] = col[2] * 255; rc[r * 4 + 3] = 255; rt[r] = t; r++; } };
    for (const b of list) {
      const k = IN[b * 8 + 5], H = IN[b * 8] * .1, bs = IN[b * 8 + 1] * .1, y0 = IN[b * 8 + 2] * .1, y1 = IN[b * 8 + 3] * .1, top = y1 + H, seed = hash(b, 5, 1) & 0xffff, a0 = h01(seed, 11, 3), v0 = BI[b * 4 + 1], v1 = BI[b * 4 + 5];
      let col = this.pal[(a0 * this.pal.length | 0) % this.pal.length]; const j = .9 + .2 * h01(seed, 12, 3); col = col.map(c => Math.min(1, c * j)); if (k === 1) col = this.id === 'rome' ? [.70, .60, .47] : this.id === 'florence' ? [.66, .56, .42] : [.68, .60, .52]; if (k === 2) { const m = (col[0] + col[1] + col[2]) / 3; col = col.map(c => Math.min(1, (c * .6 + m * .4) * 1.15)); }
      const area = ringArea(XZ, v0, RL[BI[b * 4]]), flat = k === 3 ? 2 : k === 4 ? 1 : (k === 2 && h01(seed, 13, 1) < .8) || (this.id === 'rome' && H > 23 && h01(seed, 13, 1) < .6) || area > 5200 ? 1 : 0;
      const slope = this.id === 'venice' ? .34 : .36, ov = flat ? 0 : (this.id === 'florence' ? .85 : .45) + .25 * h01(seed, 14, 1), OX = [], OZ = []; let v = v0;
      for (let ri = BI[b * 4]; ri < BI[b * 4 + 4]; ri++) {
        const n = RL[ri], E = [];
        for (let e = 0; e < n; e++) { const p = v + e, s = v + (e + 1) % n, ax = XZ[p * 2] * .1, az = XZ[p * 2 + 1] * .1, bx = XZ[s * 2] * .1, bz = XZ[s * 2 + 1] * .1, L = Math.hypot(bx - ax, bz - az) || 1e-3; E.push({ ax, az, bx, bz, L, dx: (bx - ax) / L, dz: (bz - az) / L, f: EF[p] }); }
        for (let e = 0; e < n; e++) { // mitred eave line
          const A = E[(e + n - 1) % n], B = E[e], oa = A.f === 1 || A.f === 2 ? 0 : ov, ob = B.f === 1 || B.f === 2 ? 0 : ov, nax = A.dz, naz = -A.dx, nbx = B.dz, nbz = -B.dx, cr = A.dx * B.dz - A.dz * B.dx; let x, z;
          if (Math.abs(cr) < .12) { const o = (oa + ob) / 2; x = nbx * o; z = nbz * o; } else { const px = nax * oa, pz = naz * oa, qx = nbx * ob, qz = nbz * ob, t = ((qx - px) * B.dz - (qz - pz) * B.dx) / cr; x = px + A.dx * t; z = pz + A.dz * t; const l = Math.hypot(x, z), mx = ov * 2; if (l > mx) { x *= mx / l; z *= mx / l; } } OX.push(x); OZ.push(z);
        }
        for (let e = 0; e < n; e++) {
          const B = E[e], { ax, az, bx, bz, L, dx, dz, f } = B; const gi = v - v0 + e, gj = v - v0 + (e + 1) % n;
          if (f !== 2) {
            let g = Math.min(h(ax, az), h(bx, bz)); if (Math.abs(g - y1) < .55) g = y1; const yt = flat === 1 ? top : top, yb = bs > .5 ? y1 + bs : Math.min(y0, g) - .7, HH = yt - g, fl = bs > .5 ? 1 : f; if (yt - yb < .1) { continue; }
            const P = [ax, yb, az, bx, yb, bz, bx, yt, bz, ax, yt, az], o = w * 4; wp.set(P, w * 12);
            for (let m = 0; m < 4; m++) { wn[(o + m) * 4] = dz * 127; wn[(o + m) * 4 + 2] = -dx * 127; wu[(o + m) * 2] = m === 1 || m === 2 ? L : 0; wu[(o + m) * 2 + 1] = P[m * 3 + 1] - g; ww[(o + m) * 4] = Math.min(65535, L * 10); ww[(o + m) * 4 + 1] = Math.max(0, HH * 10); ww[(o + m) * 4 + 2] = seed; ww[(o + m) * 4 + 3] = fl | k << 3; wc[(o + m) * 4] = col[0] * 255; wc[(o + m) * 4 + 1] = col[1] * 255; wc[(o + m) * 4 + 2] = col[2] * 255; wc[(o + m) * 4 + 3] = 255; }
            wi.set([o, o + 2, o + 1, o, o + 3, o + 2], w * 6);
            const sw = bs > .5 ? 0 : Math.min(2.6, 1 + HH * .12); sk.set([ax, 1, az, bx, 1, bz, bx + dz * sw, 0, bz - dx * sw, ax + dz * sw, 0, az - dx * sw], w * 12); si.set([o, o + 1, o + 2, o, o + 2, o + 3], w * 6); w++;
            if (fl !== 1 && L > 2.7 && k < 3) walls.push([ax, az, dx, dz, Math.floor(L * 10) / 10, Math.floor(HH * 10) / 10, g, seed, fl, k, yt]);
            if (!flat && f !== 1 && r + 12 < cap) { const yo = top - slope * ov, a = [ax, top - .04, az], c = [bx, top - .04, bz], d = [bx + OX[gj], yo, bz + OZ[gj]], q0 = [ax + OX[gi], yo, az + OZ[gi]], br = [.30, .20, .13]; RT(a, d, c, 2, br); RT(a, q0, d, 2, br); const u = .13, d2 = [d[0], d[1] + u, d[2]], q2 = [q0[0], q0[1] + u, q0[2]], gc = [.34, .21, .14]; RT(q0, q2, d2, 3, gc); RT(q0, d2, d, 3, gc); }
          }
        } v += n;
      }
      // roof faces
      const nO = v1 - v0, iv = BI[b * 4 + 2], T0 = 7.5, PT = i => { if (i < nO) { const p = v0 + i; return [XZ[p * 2] * .1 + (flat ? 0 : OX[i]), flat === 1 ? top - .9 : flat === 2 ? top : top - slope * ov + .13, XZ[p * 2 + 1] * .1 + (flat ? 0 : OZ[i])]; } const p = (iv + i - nO) * 3; return [RV[p] * .1, flat === 1 ? top - .9 : flat === 2 ? top - .3 * h01(b, i, 2) : top + slope * Math.min(T0, RV[p + 2] * .1) + .10, RV[p + 1] * .1]; };
      const tint = .82 + .32 * h01(seed, 15, 1), rcol = flat === 1 ? [.62, .56, .50] : flat === 2 ? [.40, .27, .19] : this.id === 'rome' ? [tint * .95, tint * .90, tint * .86] : this.id === 'florence' ? [tint, tint * .86, tint * .76] : [tint * .98, tint * .84, tint * .75]; rcol.forEach((c, i) => rcol[i] = Math.min(1, c));
      for (let i = BI[b * 4 + 3]; i < BI[b * 4 + 7]; i += 3) RT(PT(RI[i]), PT(RI[i + 1]), PT(RI[i + 2]), flat ? 1 : 0, rcol, true);
      // chimneys
      if (!flat && area > 60 && k !== 1 && BI[b * 4 + 6] > iv) for (let m = 0; m < 1 + (area > 200) + (area > 500); m++) { const p = (iv + hash(seed, m, 21) % (BI[b * 4 + 6] - iv)) * 3, x = RV[p] * .1, z = RV[p + 1] * .1, y = top + slope * Math.min(T0, RV[p + 2] * .1), s = .34, hh = 1.1 + h01(seed, m, 22) * .9, c = [col[0] * .9, col[1] * .88, col[2] * .86], X = [x - s, x + s, x + s, x - s], Z = [z - s, z - s, z + s, z + s]; for (let e = 0; e < 4; e++) { const f = (e + 1) % 4; RT([X[e], y - 1, Z[e]], [X[e], y + hh, Z[e]], [X[f], y + hh, Z[f]], 3, c); RT([X[e], y - 1, Z[e]], [X[f], y + hh, Z[f]], [X[f], y - 1, Z[f]], 3, c); } const t = y + hh, o = .12; RT([X[0] - o, t, Z[0] - o], [X[2] + o, t, Z[2] + o], [X[1] + o, t, Z[1] - o], 3, [.45, .24, .15], true); RT([X[0] - o, t, Z[0] - o], [X[3] - o, t, Z[3] + o], [X[2] + o, t, Z[2] + o], 3, [.45, .24, .15], true); }
    }
    const g = new THREE.BufferGeometry(), A = (n, a, s, nz) => g.setAttribute(n, new THREE.BufferAttribute(a, s, nz)); A('position', wp.subarray(0, w * 12), 3); A('normal', wn.subarray(0, w * 16), 4, true); A('aUV', wu.subarray(0, w * 8), 2); A('aW', ww.subarray(0, w * 16), 4); A('color', wc.subarray(0, w * 16), 4, true); g.setIndex(new THREE.BufferAttribute(wi.subarray(0, w * 6), 1)); g.computeBoundingSphere();
    const m1 = new THREE.Mesh(g, this.mFac); m1.castShadow = m1.receiveShadow = true;
    const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.BufferAttribute(rp.slice(0, r * 3), 3)); f.setAttribute('normal', new THREE.BufferAttribute(rn.slice(0, r * 4), 4, true)); f.setAttribute('color', new THREE.BufferAttribute(rc.slice(0, r * 4), 4, true)); f.setAttribute('aT', new THREE.BufferAttribute(rt.slice(0, r), 1)); f.computeBoundingSphere();
    const m2 = new THREE.Mesh(f, this.mRoof); m2.castShadow = m2.receiveShadow = true; for (const m of [m1, m2]) { m.matrixAutoUpdate = false; m.layers.enable(1); this.group.add(m); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.BufferAttribute(sk.subarray(0, w * 12), 3)); s.setIndex(new THREE.BufferAttribute(si.subarray(0, w * 6), 1)); const ms = new THREE.Mesh(s, MAPM.skirt); ms.frustumCulled = false; this.map.add(ms); const mf = new THREE.Mesh(f, MAPM.foot); mf.frustumCulled = false; this.mapB.add(mf);
    this.megas.push({ x: q.x, z: q.z, walls });
  }
  // ---------------------------------------------------------------- what the houses in front hide need not be drawn
  roofs() {
    const { bb, bIndex: BI, bInfo: IN, ringLen: RL, ringXZ: XZ, nb } = this.D, c = 5, W = Math.ceil((bb[2] - bb[0]) / c), H = Math.ceil((bb[3] - bb[1]) / c), G = new Float32Array(W * H).fill(-99);
    for (let b = 0; b < nb; b++) { const i = b * 8, top = (IN[i + 3] + IN[i]) * .1; if (IN[i + 1] > 5 || IN[i + 5] === 9 || IN[i + 5] === 3) continue; const v0 = BI[b * 4 + 1], v1 = BI[b * 4 + 5]; let z0 = 1e9, z1 = -1e9; for (let v = v0; v < v1; v++) { const z = XZ[v * 2 + 1] * .1; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      for (let j = Math.max(0, Math.ceil((z0 - bb[1]) / c - .5)); j < H; j++) { const z = bb[1] + (j + .5) * c; if (z > z1) break; const xs = []; let v = v0; for (let r = BI[b * 4]; r < BI[b * 4 + 4]; r++) { const n = RL[r]; for (let e = 0; e < n; e++) { const p = v + e, q = v + (e + 1) % n, az = XZ[p * 2 + 1] * .1, bz = XZ[q * 2 + 1] * .1; if ((az > z) !== (bz > z)) xs.push(XZ[p * 2] * .1 + (z - az) / (bz - az) * (XZ[q * 2] - XZ[p * 2]) * .1); } v += n; } xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.ceil((xs[k] - bb[0]) / c - .5)); x < W && bb[0] + (x + .5) * c < xs[k + 1]; x++) if (G[j * W + x] < top) G[j * W + x] = top; } }
    if (this.id === 'rome') { const C = Math.cos(-.12566), S = Math.sin(-.12566), y = this.h(836, 638) + 22; for (let j = (540 - bb[1]) / c | 0; j < (740 - bb[1]) / c; j++) for (let i = (735 - bb[0]) / c | 0; i < (940 - bb[0]) / c; i++) { const x = bb[0] + (i + .5) * c - 835.9, z = bb[1] + (j + .5) * c - 638.3, r = Math.hypot((C * x + S * z) / 94, (C * z - S * x) / 78); if (r > .74 && r < .95) G[j * W + i] = y; } }
    this.occ = { G, W, H, c };
  }
  cull(cam, on) {
    if (!this.occ) this.roofs(); const L = this.cl ||= [], g = this.group; if (this.cn !== g.children.length || this.queue.length) { this.cn = g.children.length; const B = new THREE.Box3(); g.updateMatrixWorld(); g.traverse(m => { if (!m.isMesh || m.userData.cl || m === this.water || m.isInstancedMesh || !m.geometry.attributes.position) return; m.userData.cl = 1; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); B.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); const r = Math.hypot(B.max.x - B.min.x, B.max.z - B.min.z) / 2; if (r > 600 || !(r >= 0)) return; L.push({ m, x: (B.max.x + B.min.x) / 2, z: (B.max.z + B.min.z) / 2, r, y: B.max.y, k: m.layers.mask }); }); }
    if (!on) { if (this.off) { for (const o of L) o.m.layers.mask = o.k; this.off = 0; } return; }
    const { G, W, H, c } = this.occ, { bb } = this.D, N = 288, R = [90, 140, 200, 300, 420, 600, 850, 1200, 1700, 2500], K = R.length, HZ = this.hz ||= new Float32Array(N * K), cx = cam.x, cy = cam.y, cz = cam.z;
    for (let a = 0; a < N; a++) { const t = (a + .5) / N * 2 * Math.PI, sx = Math.sin(t), sz = -Math.cos(t); let h = -9, prev = -99, k = 0; for (let r = 5; k < K; r += r < 300 ? 5 : r < 900 ? 9 : 16) { while (k < K && r > R[k]) HZ[a * K + k++] = h; const i = (cx + sx * r - bb[0]) / c | 0, j = (cz + sz * r - bb[1]) / c | 0; if (i < 0 || j < 0 || i >= W || j >= H) { while (k < K) HZ[a * K + k++] = h; break; } const y = G[j * W + i], q = Math.min(y, prev); prev = y; if (q > -50) { const e = (q - .6 - cy) / r; if (e > h) h = e; } } }
    this.off = 1; let n = 0; for (const o of L) { const dx = o.x - cx, dz = o.z - cz, d = Math.hypot(dx, dz), near = d - o.r; let hide = near > 420 && o.r / d < .007; if (!hide && near > 130) { let k = 0; while (k < K - 1 && R[k + 1] <= near) k++; const e = (o.y - cy) / (o.y > cy ? near : d + o.r), t = Math.atan2(dx, -dz), w = Math.asin(Math.min(1, o.r / d)) + .02, a0 = Math.floor((t - w) / (2 * Math.PI) * N), a1 = Math.ceil((t + w) / (2 * Math.PI) * N); hide = true; for (let a = a0; a <= a1; a++) if (HZ[((a % N) + N) % N * K + k] < e) { hide = false; break; } } o.m.layers.mask = hide ? 0 : o.k; n += hide; } this.hidden = n;
  }
  // ---------------------------------------------------------------- clip maps
  buildMapLayers() {
    const D = this.D, flat = (V, I, mat, scene) => { if (!I.length) return; const p = new Float32Array(V.length / 2 * 3); for (let i = 0; i < V.length / 2; i++) { p[i * 3] = V[i * 2] * .1; p[i * 3 + 2] = V[i * 2 + 1] * .1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); };
    flat(D.carV, D.carI, MAPM.car, this.map); flat(D.greenV, D.greenI, MAPM.green, this.map);
    const br = new Geo(), mk = new Geo(); for (const b of this.bridges) if (b.t === 2 && b.W > 15) { br.at(b.x, 0, b.z, Math.atan2(b.dz, b.dx) * 180 / Math.PI); const w = b.W / 2 - 2.6; br.quad([-b.L / 2 - 3, 0, w], [b.L / 2 + 3, 0, w], [b.L / 2 + 3, 0, -w], [-b.L / 2 - 3, 0, -w]); }
    const M = D.marks; for (let i = 0; i < M.length; i += 4) { const x0 = M[i] * .1, z0 = M[i + 1] * .1, x1 = M[i + 2] * .1, z1 = M[i + 3] * .1, l = Math.hypot(x1 - x0, z1 - z0) || 1, ox = -(z1 - z0) / l * .075, oz = (x1 - x0) / l * .075; mk.quad([x0 + ox, 0, z0 + oz], [x1 + ox, 0, z1 + oz], [x1 - ox, 0, z1 - oz], [x0 - ox, 0, z0 - oz], [0, 1, 0]); }
    const Z = D.zebra; for (let i = 0; i < Z.length; i += 4) { const a = Z[i + 2] / 1000, w = Z[i + 3] * .1 - .8; mk.at(Z[i] * .1, 0, Z[i + 1] * .1, a * 180 / Math.PI); for (let k = 0; k * 1.0 < w; k++) { const z = -w / 2 + k * 1.0 + .25; mk.quad([-1.9, 0, z + .5], [1.9, 0, z + .5], [1.9, 0, z], [-1.9, 0, z], [0, 1, 0]); } }
    for (const [g, m, s] of [[br, MAPM.car, this.map], [mk, MAPM.mark, this.mapB]]) if (g.p.length) { const x = new THREE.Mesh(g.build(), m); x.frustumCulled = false; s.add(x); }
    const La = D.lamps, n = La.length / 4, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), MAPM.lamp, n), m4 = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const wall = La[i * 4 + 2], a = La[i * 4 + 3] / 1000, o = wall ? 1.1 : 0, s = wall ? 16 : 18; m4.makeScale(s, 1, s).setPosition(La[i * 4] * .1 + Math.cos(a) * o, 0, La[i * 4 + 1] * .1 + Math.sin(a) * o); im.setMatrixAt(i, m4); } im.frustumCulled = false; this.map.add(im); this.lampMap = im;
  }
  extraLight(x, z, r) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), MAPM.lamp1); m.position.set(x, 0, z); m.frustumCulled = false; this.map.add(m); this.dirty = true; }
  // ---------------------------------------------------------------- collision: wall and quay segments in a hash grid
  buildCollision() {
    const { bIndex: BI, bInfo: IN, ringLen: RL, ringXZ: XZ, edgeFlag: EF, nb, quay, bb } = this.D, S = [], cs = this.cs = 12, W = this.cw = Math.ceil((bb[2] - bb[0]) / cs) + 1, G = this.grid = new Map();
    const add = (ax, az, bx, bz, k) => { const id = S.length / 5; S.push(ax, az, bx, bz, k); const i0 = Math.floor((Math.min(ax, bx) - bb[0] - 1) / cs), i1 = Math.floor((Math.max(ax, bx) - bb[0] + 1) / cs), j0 = Math.floor((Math.min(az, bz) - bb[1] - 1) / cs), j1 = Math.floor((Math.max(az, bz) - bb[1] + 1) / cs); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const key = j * W + i; let c = G.get(key); if (!c) G.set(key, c = []); c.push(id); } };
    for (let b = 0; b < nb; b++) { if (IN[b * 8 + 1] > 5) continue; let v = BI[b * 4 + 1]; for (let r = BI[b * 4]; r < BI[b * 4 + 4]; r++) { const n = RL[r]; for (let e = 0; e < n; e++) { const p = v + e, q = v + (e + 1) % n; add(XZ[p * 2] * .1, XZ[p * 2 + 1] * .1, XZ[q * 2] * .1, XZ[q * 2 + 1] * .1, IN[b * 8 + 5] === 3 ? 3 : 1); } v += n; } }
    for (let i = 0; i < quay.length; i += 4) add(quay[i] * .1, quay[i + 1] * .1, quay[i + 2] * .1, quay[i + 3] * .1, 2);
    this.segs = new Float32Array(S);
  }
  /** the inside of an open building: no lamp posts, trees or parked cars there */
  keepOut(x, z) { if (this.id === 'rome' && Math.hypot(x + 452.6, z + 279) < 27) return true; for (const r of this.rooms || []) if (Math.hypot(x - r.c[0], z - r.c[1]) < r.c[2] && (r.id === 'colosseo' ? r.has(x, z) : r.deep(x, z))) return true; return false; }
  /** a round pillar you cannot walk through */
  post(p, r) { const P = this.posts ||= new Map(), k = Math.floor(p[0] / 8) + ',' + Math.floor(p[1] / 8); let c = P.get(k); if (!c) P.set(k, c = []); c.push([p[0], p[1], r]); }
  /** Push a circle out of walls. mode 'land' or 'boat'. Returns [x,z,hit]. */
  collide(x, z, r, mode = 'land') {
    if (this.room && mode === 'land' && this.room.has(x, z)) return this.room.collide(x, z, r);
    const S = this.segs, { bb } = this.D; let hit = false; if (this.posts && mode === 'land') { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of this.posts.get((i + a) + ',' + (j + b)) || []) { const dx = x - q[0], dz = z - q[1], d = Math.hypot(dx, dz), R = r + q[2]; if (d < R && d > 1e-4) { x = q[0] + dx / d * R; z = q[1] + dz / d * R; hit = true; } } } const onB = mode === 'land' ? this.inBridge(x, z, .2, 1.4) : null;
    for (let it = 0; it < 3; it++) {
      const c = this.grid.get(Math.floor((z - bb[1]) / this.cs) * this.cw + Math.floor((x - bb[0]) / this.cs)); if (!c) break; let moved = false;
      for (const id of c) { const o = id * 5, k = S[o + 4]; if (onB && k === 2) continue; if (onB && onB.t !== 2 && k === 1 && onB.solidOff) continue; const ax = S[o], az = S[o + 1], dx = S[o + 2] - ax, dz = S[o + 3] - az, l = dx * dx + dz * dz; let t = l ? ((x - ax) * dx + (z - az) * dz) / l : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez), R = r + (k === 2 && mode === 'land' ? .22 : 0); if (d < R && d > 1e-5) { x += ex / d * (R - d); z += ez / d * (R - d); hit = moved = true; } }
      if (!moved) break;
    }
    if (onB) { const b = onB, u = (x - b.x) * b.dx + (z - b.z) * b.dz; let v = -(x - b.x) * b.dz + (z - b.z) * b.dx; const m = b.W / 2 - r - (b.t === 3 ? 4.2 : .26); if (Math.abs(u) < b.L / 2 + .2 && Math.abs(v) > m) { const nv = Math.sign(v) * Math.max(0, m); x += -b.dz * (nv - v); z += b.dx * (nv - v); hit = true; } }
    const e = 30; x = Math.max(bb[0] + e, Math.min(bb[2] - e, x)); z = Math.max(bb[1] + e, Math.min(bb[3] - e, z)); return [x, z, hit];
  }
  /** 0 open sky .. 1 narrow street: how closely walls crowd this point (drives the eye's adaptation) */
  density(x, z) { let n = 0; const S = this.segs, { bb } = this.D, seen = [16, 8]; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, dx = Math.cos(a), dz = Math.sin(a); let hit = 0; for (const r of [4, 9, 15]) { const c = this.grid.get(Math.floor((z + dz * r - bb[1]) / this.cs) * this.cw + Math.floor((x + dx * r - bb[0]) / this.cs)); if (!c) continue; for (const id of c) { const o = id * 5; if (S[o + 4] !== 1) continue; const ex = S[o + 2] - S[o], ez = S[o + 3] - S[o + 1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-6) continue; const t = ((S[o] - x) * ez - (S[o + 1] - z) * ex) / d, u = ((S[o] - x) * dz - (S[o + 1] - z) * dx) / d; if (t > 0 && t < 22 && u >= 0 && u <= 1) { hit = Math.max(hit, 1 - t / 22); } } if (hit) break; } n += hit; } return n / 12; }
  /** Walking height including bridges and stairs. */
  floor(x, z) { if (this.room) { const q = this.room.floor(x, z); if (q !== null) return q; } const b = this.inBridge(x, z, .1, .1); let y = this.h(x, z); if (b) y = Math.max(y, this.bridgeY(b, (x - b.x) * b.dx + (z - b.z) * b.dz)); if (this.pads) for (const p of this.pads) { const q = p(x, z); if (q !== null && q > y) y = q; } return y; }
}
function ringArea(XZ, v, n) { let a = 0; for (let i = 0; i < n; i++) { const p = v + i, q = v + (i + 1) % n; a += XZ[p * 2] * XZ[q * 2 + 1] - XZ[q * 2] * XZ[p * 2 + 1]; } return Math.abs(a) * .005; }

// flat-colour materials for the clip maps, blended with MAX so drawing order does not matter
const mm = (frag, o = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendEquationAlpha: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, vertexShader: `varying vec3 vP; varying vec2 vU; void main(){ vP=position; vU=uv*2.-1.; vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\n p=instanceMatrix*p;\n#endif\n gl_Position=projectionMatrix*modelViewMatrix*p; }`, fragmentShader: `varying vec3 vP; varying vec2 vU; void main(){ ${frag} }`, ...o });
const LAMP = `float d2=dot(vU,vU); float w=max(0.,1.-d2); gl_FragColor=vec4(0.,0.,0.,.46*w*w/(1.+6.5*d2));`, ADD = { blendEquation: THREE.AddEquation, blendEquationAlpha: THREE.AddEquation };
export const MAPM = { car: mm('gl_FragColor=vec4(1.,0.,0.,0.);'), green: mm('gl_FragColor=vec4(0.,1.,0.,0.);'), skirt: mm('gl_FragColor=vec4(0.,0.,vP.y,0.);'), foot: mm('gl_FragColor=vec4(0.,1.,0.,1.);'), mark: mm('gl_FragColor=vec4(1.,0.,0.,1.);'), lamp: mm(LAMP, ADD), lamp1: mm(LAMP, ADD) };

export class ClipMaps {
  constructor(renderer, size = 1024) {
    const rt = (n, s) => { const t = new THREE.WebGLRenderTarget(s, s, { depthBuffer: false, samples: n ? 0 : 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.texture.anisotropy = 8; return t; };
    this.r = renderer; this.lv = [{ c: U.uC0.value, a: rt(0, size), b: rt(0, size), step: 14 }, { c: U.uC1.value, a: rt(1, 1024), b: rt(1, 1024), step: 60 }, { c: U.uC2.value, a: rt(2, 1024), step: 260 }];
    U.uA0.value = this.lv[0].a.texture; U.uB0.value = this.lv[0].b.texture; U.uA1.value = this.lv[1].a.texture; U.uB1.value = this.lv[1].b.texture; U.uA2.value = this.lv[2].a.texture; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000); this.cam.up.set(0, 0, -1); this.first = true;
  }
  update(city, x, z, force) {
    const r = this.r, old = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()).clone(), ca = r.getClearAlpha(), sh = r.shadowMap.autoUpdate; let did = false; r.shadowMap.autoUpdate = false;
    for (const l of this.lv) { if (!(force || this.first || Math.hypot(l.c.x - x, l.c.y - z) > l.step)) continue; const t = l.c.z / l.a.width * 8; l.c.x = Math.round(x / t) * t; l.c.y = Math.round(z / t) * t; const s = l.c.z / 2; Object.assign(this.cam, { left: -s, right: s, top: s, bottom: -s }); this.cam.position.set(l.c.x, 2000, l.c.y); this.cam.lookAt(l.c.x, 0, l.c.y); this.cam.updateProjectionMatrix(); r.setClearColor(0x000000, 0); r.setRenderTarget(l.a); r.clear(); r.render(city.map, this.cam); if (l.b) { r.setRenderTarget(l.b); r.clear(); r.render(city.mapB, this.cam); } did = true; }
    this.first = false; r.setRenderTarget(old); r.setClearColor(cc, ca); r.shadowMap.autoUpdate = sh; return did;
  }
}
Object.assign(City.prototype, {
  /** distance along (dx,dz) to the first wall, or Infinity */
  across(x, z, dx, dz, max) { if (this.room?.has(x, z)) return this.room.across(x, z, dx, dz, max); const S = this.segs, { bb } = this.D; let best = Infinity; const seen = new Set(); for (let r = 0; r <= max; r += 5) { const cx = Math.floor((x + dx * r - bb[0]) / this.cs), cz = Math.floor((z + dz * r - bb[1]) / this.cs); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = this.grid.get((cz + j) * this.cw + cx + i); if (!c) continue; for (const id of c) { if (seen.has(id)) continue; seen.add(id); const o = id * 5; if (S[o + 4] !== 1) continue; const ex = S[o + 2] - S[o], ez = S[o + 3] - S[o + 1], d = dx * ez - dz * ex; if (Math.abs(d) < 1e-6) continue; const t = ((S[o] - x) * ez - (S[o + 1] - z) * ex) / d, u = ((S[o] - x) * dz - (S[o + 1] - z) * dx) / d; if (t > .4 && t < best && u >= 0 && u <= 1) best = t; } } } return best; },
  /** coarse lookup: is this point on ground (not water)? */
  landAt(x, z) { const { bb, cell, gx, gz, groundMask: M, groundV: V, groundI: I } = this.D, i = Math.floor((x - bb[0]) / cell), j = Math.floor((z - bb[1]) / cell); if (i < 0 || j < 0 || i >= gx - 1 || j >= gz - 1) return false; const k = j * (gx - 1) + i; if (M[k >> 3] >> (k & 7) & 1) return true; if (!this.edgeCells) { this.edgeCells = new Map(); for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2], cx = (V[2 * a] + V[2 * b] + V[2 * c]) / 30, cz = (V[2 * a + 1] + V[2 * b + 1] + V[2 * c + 1]) / 30, q = Math.floor((cz - bb[1]) / cell) * (gx - 1) + Math.floor((cx - bb[0]) / cell); let l = this.edgeCells.get(q); if (!l) this.edgeCells.set(q, l = []); l.push(t); } } const l = this.edgeCells.get(k); if (!l) return false; const X = x * 10, Z = z * 10; for (const t of l) { const a = I[t] * 2, b = I[t + 1] * 2, c = I[t + 2] * 2, s = (p, q) => (V[q] - V[p]) * (Z - V[p + 1]) - (V[q + 1] - V[p + 1]) * (X - V[p]), u = s(a, b), v = s(b, c), w = s(c, a); if ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) return true; } return false; },
  /** inside a car lane? */
  isRoad(x, z) { if (!this.roadGrid) { const G = this.roadGrid = new Map(), L = this.D.driveL, V = this.D.driveV; let o = 0; for (let e = 0; e < L.length; e++) { for (let k = 0; k < L[e] - 1; k++) { const i = (o + k) * 2, a = [V[i] * .1, V[i + 1] * .1, V[i + 2] * .1, V[i + 3] * .1], n = Math.ceil(Math.hypot(a[2] - a[0], a[3] - a[1]) / 15) + 1; for (let q = 0; q <= n; q++) { const key = Math.floor((a[0] + (a[2] - a[0]) * q / n) / 20) + ',' + Math.floor((a[1] + (a[3] - a[1]) * q / n) / 20); let c = G.get(key); if (!c) G.set(key, c = new Set()); c.add(a.join()); } } o += L[e]; } } const I = Math.floor(x / 20), J = Math.floor(z / 20); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const c = this.roadGrid.get((I + i) + ',' + (J + j)); if (c) for (const s of c) { const [ax, az, bx, bz] = s.split(',').map(Number), dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0; if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 4) return true; } } return false; },
});
