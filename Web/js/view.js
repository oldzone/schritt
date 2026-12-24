// What the camera can see right now, so nothing behind it costs the phone any work, and lighter shapes for things far away.
import * as THREE from 'three';
import { MeshoptSimplifier as MS } from './meshopt_simplifier.js';
const { hypot, abs } = Math, F = new THREE.Frustum(), M = new THREE.Matrix4(), P = new Float32Array(16), Q = new Float32Array(16);
export const batches = new Set();
/** the view this frame: four side planes, plus the mirrored view when water reflects */
export const view = {
  x: 0, y: 0, z: 0, all: 1, mir: 0, seen: null, n: 0,
  set(cam, wl = null, force) {
    cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, s = this.seen ||= new Float32Array(9); this.x = e[12]; this.y = e[13]; this.z = e[14]; this.mir = wl !== null ? 1 : 0;
    const now = [e[8], e[9], e[10], e[4], e[6], cam.fov * .02, e[12], e[13], e[14]]; let d = 0; for (let i = 0; i < 6; i++) d = Math.max(d, abs(now[i] - s[i])); const m = hypot(e[12] - s[6], e[13] - s[7], e[14] - s[8]); this.turn = force || d > .022 || m > .35; if (!this.turn) return false; s.set(now);
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, M.copy(cam.matrixWorld).invert())); for (let i = 0; i < 4; i++) { const p = F.planes[i]; P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.constant; if (wl !== null) { Q[i * 4] = p.normal.x; Q[i * 4 + 1] = -p.normal.y; Q[i * 4 + 2] = p.normal.z; Q[i * 4 + 3] = p.constant + 2 * wl * p.normal.y; } }
    return true;
  },
  has(x, y, z, r, mir) { if (this.all) return true; r += .5 + .035 * hypot(x - this.x, z - this.z); let ok = 1; for (let i = 0; i < 16; i += 4) if (P[i] * x + P[i + 1] * y + P[i + 2] * z + P[i + 3] < -r) { ok = 0; break; } if (ok || !mir || !this.mir) return !!ok; for (let i = 0; i < 16; i += 4) if (Q[i] * x + Q[i + 1] * y + Q[i + 2] * z + Q[i + 3] < -r) return false; return true; }
};
let ok = false; export const lodReady = MS.ready.then(() => { ok = true; }).catch(() => { });
/** the same shape with far fewer triangles; vertices are shared, only the index is new */
export function lighter(geo, keep = .16, floor_ = 24) {
  const pos = geo.attributes.position, ix = geo.index, n = ix ? ix.count : pos.count; if (!ok || n / 3 <= floor_ * 1.6 || pos.isInterleavedBufferAttribute) return null; const I = new Uint32Array(n); if (ix) I.set(ix.array.subarray(0, n)); else for (let i = 0; i < n; i++) I[i] = i;
  let want = Math.max(floor_, Math.round(n / 3 * keep)) * 3, out = null; try { const p = pos.array instanceof Float32Array ? pos.array : new Float32Array(pos.array); [out] = MS.simplifySloppy(I, p, pos.itemSize, null, want, .12); if (out.length < 9) return null; } catch { return null; }
  const g = new THREE.BufferGeometry(); for (const k in geo.attributes) if (!geo.attributes[k].isInstancedBufferAttribute) g.setAttribute(k, geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(pos.count > 65535 ? out : new Uint16Array(out), 1)); g.boundingSphere = geo.boundingSphere; return g;
}
