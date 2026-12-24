// People: scanned, textured characters on one shared skeleton. The hero is posed on the CPU (so hands reach the
// handlebar and feet the pedals); the crowd plays the same motion baked into a texture.
import * as THREE from 'three';
import { surf, U } from './mats.js';
import { tx } from './tx.js';
const { sin, cos, min, max, floor, sqrt, acos, PI, abs, hypot, exp } = Math, NB = 52, STR = 3 + NB * 4;
export const A = { set: { m: {}, f: {} }, bones: null, I: {} };
export async function loadAnims() {
  if (A.bones) return; const b = await (await fetch('chars/anims.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  A.bones = H.bones; H.bones.forEach((k, i) => A.I[k] = i); for (const c of H.clips) { c.d = new Int16Array(b, 4 + n + c.off * 2, c.n * STR); c.dur = c.loop ? c.n / c.fps : (c.n - 1) / c.fps; A.set[c.set][c.name] = c; }
}
export const pose = () => ({ p: new Float32Array(3), q: new Float32Array(NB * 4) });
export function sample(c, t, o) {
  let f = t * c.fps; if (c.loop) { f %= c.n; if (f < 0) f += c.n; } else f = max(0, min(c.n - 1.001, f)); const i = floor(f), u = f - i, a = i * STR, b = (c.loop ? (i + 1) % c.n : min(c.n - 1, i + 1)) * STR, D = c.d;
  for (let k = 0; k < 3; k++) o.p[k] = (D[a + k] + (D[b + k] - D[a + k]) * u) / 10000;
  for (let k = 3; k < STR; k += 4) { const s = D[a + k] * D[b + k] + D[a + k + 1] * D[b + k + 1] + D[a + k + 2] * D[b + k + 2] + D[a + k + 3] * D[b + k + 3] < 0 ? -u : u, w = 1 - u, x = D[a + k] * w + D[b + k] * s, y = D[a + k + 1] * w + D[b + k + 1] * s, z = D[a + k + 2] * w + D[b + k + 2] * s, q = D[a + k + 3] * w + D[b + k + 3] * s, l = 1 / sqrt(x * x + y * y + z * z + q * q); o.q[k - 3] = x * l; o.q[k - 2] = y * l; o.q[k - 1] = z * l; o.q[k] = q * l; }
  return o;
}
/** o = o + (b - o) * w, bone by bone; m(k) may weigh single bones */
export function mix(o, b, w, m) {
  if (w <= .001) return o; const g = m ? m[0] * w : w; for (let k = 0; k < 3; k++) o.p[k] += (b.p[k] - o.p[k]) * g;
  for (let i = 0; i < NB; i++) { const k = i * 4, u = m ? m[i] * w : w; if (u <= 0) continue; const s = o.q[k] * b.q[k] + o.q[k + 1] * b.q[k + 1] + o.q[k + 2] * b.q[k + 2] + o.q[k + 3] * b.q[k + 3] < 0 ? -u : u, v = 1 - u, x = o.q[k] * v + b.q[k] * s, y = o.q[k + 1] * v + b.q[k + 1] * s, z = o.q[k + 2] * v + b.q[k + 2] * s, q = o.q[k + 3] * v + b.q[k + 3] * s, l = 1 / (sqrt(x * x + y * y + z * z + q * q) || 1); o.q[k] = x * l; o.q[k + 1] = y * l; o.q[k + 2] = z * l; o.q[k + 3] = q * l; }
  return o;
}
const qm = (a, i, b, j, o, k) => { const x = a[i], y = a[i + 1], z = a[i + 2], w = a[i + 3], X = b[j], Y = b[j + 1], Z = b[j + 2], W = b[j + 3]; o[k] = w * X + x * W + y * Z - z * Y; o[k + 1] = w * Y - x * Z + y * W + z * X; o[k + 2] = w * Z + x * Y - y * X + z * W; o[k + 3] = w * W - x * X - y * Y - z * Z; };
const T4 = new Float32Array(4), T5 = new Float32Array(4);
/** World rotations and joint positions in model space. */
export function fk(av, P, W) {
  const { q, p } = W; for (let i = 0; i < NB; i++) { const a = av.par[i], k = i * 4, j = i * 3; if (a < 0) { for (let n = 0; n < 4; n++) q[k + n] = P.q[k + n]; for (let n = 0; n < 3; n++) p[j + n] = P.p[n] * av.k; continue; }
    const A4 = a * 4, A3 = a * 3; qm(q, A4, P.q, k, q, k); const x = av.loc[i * 3], y = av.loc[i * 3 + 1], z = av.loc[i * 3 + 2], X = q[A4], Y = q[A4 + 1], Z = q[A4 + 2], w = q[A4 + 3], tx = 2 * (Y * z - Z * y), ty = 2 * (Z * x - X * z), tz = 2 * (X * y - Y * x); p[j] = p[A3] + x + w * tx + Y * tz - Z * ty; p[j + 1] = p[A3 + 1] + y + w * ty + Z * tx - X * tz; p[j + 2] = p[A3 + 2] + z + w * tz + X * ty - Y * tx; }
  return W;
}
export const world = () => ({ q: new Float32Array(NB * 4), p: new Float32Array(NB * 3) });
/** Skinning rows (3 x vec4 per bone) */
export function rows(av, W, o, at) {
  for (let i = 0; i < NB; i++) { const k = i * 4, j = i * 3; qm(W.q, k, av.bq, k, T4, 0); const [x, y, z, w] = T4, bx = av.bp[j], by = av.bp[j + 1], bz = av.bp[j + 2], a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), l = 1 - 2 * (x * x + y * y), n = at + i * 12; o[n] = a; o[n + 1] = b; o[n + 2] = c; o[n + 3] = W.p[j] - a * bx - b * by - c * bz; o[n + 4] = d; o[n + 5] = e; o[n + 6] = f; o[n + 7] = W.p[j + 1] - d * bx - e * by - f * bz; o[n + 8] = g; o[n + 9] = h; o[n + 10] = l; o[n + 11] = W.p[j + 2] - g * bx - h * by - l * bz; }
}
// ---- characters
const avs = {};
export function loadChar(id) {
  return avs[id] ||= (async () => {
    const b = await (await fetch(`chars/${id}.bin`)).arrayBuffer(), n = new DataView(b).getUint32(0, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), base = 4 + n, S = (k, T) => new T(b, base + J.sec[k][0], J.sec[k][1]), nv = J.nv;
    const av = { id, set: /Female/.test(id) ? 'f' : 'm', par: J.par, loc: new Float32Array(NB * 3), bq: new Float32Array(NB * 4), bp: new Float32Array(NB * 3), bind: pose() }; J.loc.forEach((l, i) => { av.loc.set(l.slice(0, 3), i * 3); av.bind.q.set(l.slice(3), i * 4); }); av.k = 1; av.bind.p.set(J.loc[0].slice(0, 3)); const W = fk(av, av.bind, world()); av.bp.set(W.p); for (let i = 0; i < NB; i++) { av.bq.set([-W.q[i * 4], -W.q[i * 4 + 1], -W.q[i * 4 + 2], W.q[i * 4 + 3]], i * 4); } av.k = J.loc[0][1] / (av.set === 'm' ? .895 : .917); av.hip = J.loc[0][1]; av.h = W.p[A.I.Head * 3 + 1] + .19;
    const uv = S('uv', Float32Array), U2 = new Float32Array(nv * 2), nr = S('n', Int8Array), N4 = new Int8Array(nv * 4), bl = S('bl', Int16Array), B4 = new Int16Array(nv * 4), cl = v => max(.002, min(.998, v)); for (let i = 0; i < nv; i++) { const u = cl(uv[i * 3]), v = cl(uv[i * 3 + 1]), k = uv[i * 3 + 2]; U2[i * 2] = k ? (2 + u) / 3 : u * 2 / 3; U2[i * 2 + 1] = k === 1 ? v / 2 : k === 2 ? .5 + v / 2 : v; for (let q = 0; q < 3; q++) { N4[i * 4 + q] = nr[i * 3 + q]; B4[i * 4 + q] = bl[i * 3 + q]; } }
    const at = { position: new THREE.BufferAttribute(S('p', Float32Array), 3), normal: new THREE.BufferAttribute(N4, 4, true), aUv: new THREE.BufferAttribute(U2, 2), aJ: new THREE.BufferAttribute(S('ji', Uint8Array), 4), aW: new THREE.BufferAttribute(S('jw', Uint8Array), 4, true), aBl: new THREE.BufferAttribute(B4, 4) };
    av.lod = [0, 1, 2].map(l => { const g = new THREE.BufferGeometry(); for (const k in at) if (k !== 'aBl' || !l) g.setAttribute(k, at[k]); g.setIndex(new THREE.BufferAttribute(S('i' + l, Uint16Array), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6); return g; }); return av;
  })();
}
const SKV = inst => `attribute vec2 aUv; attribute vec4 aJ,aW; ${inst ? 'attribute vec4 aAn; attribute vec4 aTi; varying vec4 vTi;' : 'attribute vec4 aBl; uniform float uBlink;'} uniform highp sampler2D uB; varying vec2 vU2; vec4 k0,k1,k2;
void bones(float r,float w){ int y=int(r+.5); for(int i=0;i<4;i++){ float g=aW[i]*w; if(g<=0.) continue; int x=int(aJ[i]+.5)*3; k0+=texelFetch(uB,ivec2(x,y),0)*g; k1+=texelFetch(uB,ivec2(x+1,y),0)*g; k2+=texelFetch(uB,ivec2(x+2,y),0)*g; } }
void skin(){ k0=k1=k2=vec4(0.); ${inst ? 'bones(aAn.x,1.-aAn.z); if(aAn.z>.01) bones(aAn.y,aAn.z);' : 'bones(0.,1.);'} vU2=aUv; }
vec3 sk(vec4 v){ return vec3(dot(k0,v),dot(k1,v),dot(k2,v)); }`;
export function skinMat(c, n, tb, { inst = false, blink = null, fp = null } = {}) {
  const uni = { tC: { value: c }, tNm: { value: n }, uB: { value: tb } }; if (!inst) { uni.uBlink = blink || { value: 0 }; uni.uFp = fp || { value: 0 }; }
  const m = surf({ side: THREE.DoubleSide, roughness: .8, alphaTest: .5, uniforms: uni, vp: SKV(inst), vn: ' skin(); objectNormal=sk(vec4(normal.xyz,0.));', vb: ` transformed=sk(vec4(position${inst ? '' : '+aBl.xyz*uBlink/20000.'},1.)); ${inst ? 'vTi=aTi;' : ''}`,
    fp: `varying vec2 vU2; uniform sampler2D tC,tNm; ${inst ? 'varying vec4 vTi;' : 'uniform float uFp;'} vec3 tbn(vec3 N,vec2 b){ vec3 dp=dFdx(vWP),dq=dFdy(vWP); vec2 du=dFdx(vU2),dv=dFdy(vU2); vec3 a=cross(dq,N),e=cross(N,dp); vec3 T=a*du.x+e*dv.x,B=a*du.y+e*dv.y; float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20)); return normalize(N+(T*b.x-B*b.y)*k); }`,
    main: ` vec4 c=texture2D(tC,vU2), nm=texture2D(tNm,vU2); diffuseColor.a=c.a; ${inst ? '' : 'if(uFp>.5&&vU2.x>.6667) discard;'} bool head=vU2.x>.6667&&vU2.y<.5, hair=vU2.x>.6667&&vU2.y>.5; sAlb=c.rgb*1.06; float mx=max(c.r,max(c.g,c.b)); float sk=smoothstep(1.25,1.7,c.r/max(c.b,.004))*smoothstep(1.08,1.25,c.r/max(c.g,.004))*smoothstep(.06,.18,c.r);
 ${inst ? 'if(!head&&!hair) sAlb=mix(sAlb,sAlb*vTi.rgb,(1.-sk)*.85);' : ''}
 vec3 N=sN; sN=tbn(N,(nm.xy*2.-1.)*${inst ? '.9' : '1.'}); sR=clamp(nm.b*.55+.42,.4,.95); if(head){ sR=mix(sR,.50,sk); } if(hair) sR=.6;
 vec3 V=normalize(cameraPosition-vWP); float f=pow(1.-max(dot(V,sN),0.),3.); sAlb+=sAlb*f*(head?vec3(.7,.25,.15):vec3(.8)); sAO=.55+.45*smoothstep(-.7,.6,N.y);` });
  m.alphaToCoverage = true; const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); d.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKV(inst)).replace('#include <begin_vertex>', `skin(); vec3 transformed=sk(vec4(position,1.)); ${inst ? 'vTi=aTi;' : ''}`); }; d.customProgramCacheKey = () => 'skd' + inst; return { m, d, uni };
}
// ---- the crowd's motion: every clip of one character, 15 frames a second, as rows of bones
const BAKE = ['walk', 'walkfast', 'walkcool', 'walkslow', 'idle', 'look', 'talk', 'listen', 'phone', 'text', 'sit', 'jog'];
export function bake(av, extra = []) {
  const C = A.set[av.set], T = {}; let n = 0; for (const k of BAKE) { const c = C[k]; T[k] = { r: n, n: Math.max(2, floor(c.n / 2)), sp: c.sp, dur: c.dur }; n += T[k].n; } const e0 = n; n += extra.length; const D = new Uint16Array(NB * 12 * n), f = new Float32Array(NB * 12), P = pose(), W = world(), H = THREE.DataUtils.toHalfFloat; const put = r => { rows(av, W, f, 0); for (let i = 0; i < f.length; i++) D[r * NB * 12 + i] = H(f[i]); };
  for (const k of BAKE) for (let i = 0; i < T[k].n; i++) { sample(C[k], i / T[k].n * C[k].dur, P); fk(av, P, W); put(T[k].r + i); } extra.forEach(([k, fn], i) => { fn(av, P, W); T[k] = { r: e0 + i, n: 1 }; put(e0 + i); });
  const t = new THREE.DataTexture(D, NB * 3, n, THREE.RGBAFormat, THREE.HalfFloatType); t.needsUpdate = true; return { t, T };
}
// ---- reaching: bends two bones so that the end meets a target
const v3 = () => new THREE.Vector3(), a_ = v3(), b_ = v3(), c_ = v3(), g_ = v3(), n_ = v3(), m_ = v3(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();
const gp = (W, i, o) => o.set(W.p[i * 3], W.p[i * 3 + 1], W.p[i * 3 + 2]), gq = (W, i, o) => o.set(W.q[i * 4], W.q[i * 4 + 1], W.q[i * 4 + 2], W.q[i * 4 + 3]);
const setLocal = (av, P, W, i, q) => { gq(W, av.par[i], Q3).invert().multiply(q); P.q[i * 4] = Q3.x; P.q[i * 4 + 1] = Q3.y; P.q[i * 4 + 2] = Q3.z; P.q[i * 4 + 3] = Q3.w; W.q.set([q.x, q.y, q.z, q.w], i * 4); };
export function reach(av, P, W, u, l, e, tgt, pole, endQ = null) {
  gp(W, u, a_); gp(W, l, b_); gp(W, e, c_); const L1 = a_.distanceTo(b_), L2 = b_.distanceTo(c_); g_.copy(tgt).sub(a_); let d = g_.length(); const D = min(d, (L1 + L2) * .998); g_.multiplyScalar(1 / (d || 1)); n_.copy(pole).addScaledVector(g_, -pole.dot(g_)).normalize(); const ca = max(-1, min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), sa = sqrt(1 - ca * ca);
  m_.copy(a_).addScaledVector(g_, L1 * ca).addScaledVector(n_, L1 * sa); const d1 = v3().copy(b_).sub(a_).normalize(), e1 = v3().copy(m_).sub(a_).normalize(), d2 = v3().copy(c_).sub(b_).normalize(), e2 = v3().copy(a_).addScaledVector(g_, D).sub(m_).normalize(); Q1.setFromUnitVectors(d1, e1); const oL = gq(W, l, new THREE.Quaternion()), oE = gq(W, e, new THREE.Quaternion()); setLocal(av, P, W, u, gq(W, u, Q2).premultiply(Q1)); Q1.setFromUnitVectors(d2, e2); setLocal(av, P, W, l, oL.premultiply(Q1)); setLocal(av, P, W, e, endQ || oE);
}
/** turn a bone around a model-space axis */
export function turn(av, P, W, i, axis, ang) { Q1.setFromAxisAngle(axis, ang); setLocal(av, P, W, i, gq(W, i, Q2).premultiply(Q1)); }
export const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
