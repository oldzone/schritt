// Small mesh writer used by the city and the landmark builders.
import * as THREE from 'three';
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; this.col = [1, 1, 1]; this.m = null; this.hasC = false; }
  color(r, g, b) { if (g === undefined) { const c = new THREE.Color(r); this.col = [c.r, c.g, c.b]; } else this.col = [r, g, b]; this.hasC = true; return this; }
  /** Local frame: origin + rotation so that local +x points along `ang` degrees (x east, z south). */
  at(x, y, z, ang = 0, s = 1) { const a = ang * Math.PI / 180, c = Math.cos(a), k = Math.sin(a); this.m = (p, isN) => isN ? [c * p[0] - k * p[2], p[1], k * p[0] + c * p[2]] : [x + s * (c * p[0] - k * p[2]), y + s * p[1], z + s * (k * p[0] + c * p[2])]; return this; }
  v(p, n) { if (this.m) { p = this.m(p); n = this.m(n, 1); } this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(...this.col); return this.p.length / 3 - 1; }
  tri(a, b, c, n) { n ||= nrm(a, b, c); this.i.push(this.v(a, n), this.v(b, n), this.v(c, n)); return this; }
  quad(a, b, c, d, n) { n ||= nrm(a, b, c); const k = this.v(a, n); this.v(b, n); this.v(c, n); this.v(d, n); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this; }
  /** box centred on x,z standing on y */
  box(x, y, z, w, h, d, { bottom = false, top = true } = {}) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.quad([a, y, f], [b, y, f], [b, t, f], [a, t, f]).quad([b, y, e], [a, y, e], [a, t, e], [b, t, e]).quad([b, y, f], [b, y, e], [b, t, e], [b, t, f]).quad([a, y, e], [a, y, f], [a, t, f], [a, t, e]);
    if (top) this.quad([a, t, f], [b, t, f], [b, t, e], [a, t, e]); if (bottom) this.quad([a, y, e], [b, y, e], [b, y, f], [a, y, f]); return this;
  }
  /** surface of revolution: prof = [[r,y],...] bottom to top; smooth shading unless flat */
  lathe(x, z, prof, seg = 24, { a0 = 0, a1 = Math.PI * 2, flat = false, inside = false, sx = 1, sz = 1 } = {}) {
    const sg = inside ? -1 : 1;
    for (let k = 0; k < prof.length - 1; k++) {
      const [r0, y0] = prof[k], [r1, y1] = prof[k + 1]; if (r0 === r1 && y0 === y1) continue; const dr = r1 - r0, dy = y1 - y0, l = Math.hypot(dr, dy), ny = -dr / l, nr = dy / l;
      let nyA = ny, nrA = nr, nyB = ny, nrB = nr;
      if (!flat) { const nb = (q, w) => { if (!q || !w) return null; const a = w[0] - q[0], b = w[1] - q[1], m = Math.hypot(a, b); if (m < 1e-6) return null; const N = [b / m, -a / m]; return N[0] * nr + N[1] * ny > .75 ? N : null; }; const A = nb(prof[k - 1], prof[k]), B = nb(prof[k + 1], prof[k + 2]); if (A) { nrA = (nr + A[0]) / 2; nyA = (ny + A[1]) / 2; } if (B) { nrB = (nr + B[0]) / 2; nyB = (ny + B[1]) / 2; } }
      for (let j = 0; j < seg; j++) {
        const t0 = a0 + (a1 - a0) * j / seg, t1 = a0 + (a1 - a0) * (j + 1) / seg, P = (t, r, y) => [x + Math.cos(t) * r * sx, y, z + Math.sin(t) * r * sz];
        const N = (t, a, b) => [Math.cos(t) * a * sg, b * sg, Math.sin(t) * a * sg], tm = (t0 + t1) / 2, T0 = flat ? tm : t0, T1 = flat ? tm : t1;
        const q = [this.v(P(t0, r0, y0), N(T0, nrA, nyA)), this.v(P(t0, r1, y1), N(T0, nrB, nyB)), this.v(P(t1, r1, y1), N(T1, nrB, nyB)), this.v(P(t1, r0, y0), N(T1, nrA, nyA))];
        inside ? this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]) : this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      }
    } return this;
  }
  column(x, y, z, h, r, { seg = 12, cap = 'cor', base = true } = {}) {
    const b = base ? r * .55 : 0, c = cap === 'cor' ? r * 2.1 : r * .9; if (base) { this.box(x, y, z, r * 2.7, b * .45, r * 2.7); this.lathe(x, z, [[r * 1.3, y + b * .45], [r * 1.32, y + b * .7], [r * 1.08, y + b]], seg); }
    this.lathe(x, z, [[r, y + b], [r * 1.0, y + h * .35], [r * .84, y + h - c]], seg);
    if (cap === 'cor') this.lathe(x, z, [[r * .92, y + h - c], [r * .9, y + h - c * .72], [r * 1.18, y + h - c * .62], [r * 1.0, y + h - c * .55], [r * 1.42, y + h - c * .18]], seg); else this.lathe(x, z, [[r * .84, y + h - c], [r * 1.25, y + h - c * .3]], seg);
    this.box(x, y + h - (cap === 'cor' ? c * .18 : c * .3), z, r * 2.75, cap === 'cor' ? c * .18 : c * .3, r * 2.75, { bottom: true }); return this;
  }
  /** extrude polygon [[x,y]...] (ccw seen from +z) along z from z0 to z1 */
  prism(poly, z0, z1, { caps = true, holes = [] } = {}) {
    const S = poly.map(p => new THREE.Vector2(p[0], p[1])), Hs = holes.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
    if (THREE.ShapeUtils.isClockWise(S)) S.reverse(); Hs.forEach(h => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
    if (caps) { const T = THREE.ShapeUtils.triangulateShape(S, Hs), A = S.concat(...Hs); for (const [a, b, c] of T) { this.tri([A[a].x, A[a].y, z1], [A[b].x, A[b].y, z1], [A[c].x, A[c].y, z1], [0, 0, 1]); this.tri([A[c].x, A[c].y, z0], [A[b].x, A[b].y, z0], [A[a].x, A[a].y, z0], [0, 0, -1]); } }
    for (const R of [S, ...Hs]) for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; this.quad([a.x, a.y, z1], [a.x, a.y, z0], [b.x, b.y, z0], [b.x, b.y, z1], nn([b.y - a.y, a.x - b.x, 0])); } return this;
  }
  /** wall in the local xy plane at depth z..z+t with arched openings [{x,w,y,h,arch}] */
  arcade(x0, x1, y0, y1, z, t, ops) {
    const holes = [], poly = [[x0, y0]]; const arch = (o, n = 12) => { const r = o.w / 2, yc = o.y + o.h - r * (o.k ?? 1), P = [[o.x + r, o.y], [o.x + r, yc]]; if (o.flat) { P.push([o.x + r, o.y + o.h], [o.x - r, o.y + o.h]); } else for (let i = 1; i < n; i++) { const a = Math.PI * i / n; P.push([o.x + r * Math.cos(a), yc + r * (o.k ?? 1) * Math.sin(a)]); } P.push([o.x - r, yc], [o.x - r, o.y]); return P; };
    const gs = ops.filter(o => o.y <= y0 + 1e-3).sort((a, b) => a.x - b.x); for (const o of gs) poly.push(...arch(o).reverse()); for (const o of ops) if (o.y > y0 + 1e-3) holes.push(arch(o)); poly.push([x1, y0], [x1, y1], [x0, y1]);
    return this.prism(poly, z, z + t, { holes });
  }
  add(g, m) { const p = g.attributes.position, n = g.attributes.normal, k = this.p.length / 3, v = new THREE.Vector3(), nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); const P = v.toArray(); v.fromBufferAttribute(n, i); if (nm) v.applyMatrix3(nm).normalize(); this.v(P, v.toArray()); } if (g.index) for (const i of g.index.array) this.i.push(i + k); else for (let i = 0; i < p.count; i++) this.i.push(k + i); return this; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g; }
  mesh(mat, { cast = true, recv = true } = {}) { const m = new THREE.Mesh(this.build(), mat); m.castShadow = cast; m.receiveShadow = recv; return m; }
}
export const nn = v => { const l = Math.hypot(...v) || 1; return v.map(q => q / l); };
export const nrm = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return nn([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); };
