// The person you play: blends real recorded motion by speed, leans, looks around, jumps, crouches, rides.
import * as THREE from 'three';
import * as C from './chars.js';
import { tx, dropTx } from './tx.js';
const { sin, cos, min, max, floor, PI, abs, exp, hypot, atan2, sqrt } = Math, wrap = a => atan2(sin(a), cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), st = (x, a, b) => { x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const CAST = [['Male_Adult_10', 'Deniz'], ['Male_Adult_12', 'Kerem'], ['Male_Adult_17', 'Luca'], ['Male_Adult_20', 'Matteo'], ['Male_Adult_02', 'Emre'], ['Female_Adult_07', 'Elif'], ['Female_Adult_05', 'Giulia'], ['Female_Adult_09', 'Chiara']];
const LO = ['walkslow', 'walk', 'walkfast', 'jog', 'run', 'sprint'];
const footAt = (av, name) => { const c = C.A.set[av.set][name], P = C.pose(), W = C.world(), i = C.A.I.LFoot * 3 + 2, j = C.A.I.RFoot * 3 + 2; let b = -9, k = 0; for (let f = 0; f < c.n; f++) { C.sample(c, f / c.fps, P); C.fk(av, P, W); const d = W.p[i] - W.p[j]; if (d > b) { b = d; k = f; } } return k / c.n; };
/** hand turned palm down over a bar, fingers closed around it */
function hold(av, P, W, side, at, pole, tilt = .35, curl = 1) {
  const I = C.A.I, s = side > 0 ? 'L' : 'R', h = I[s + 'Hand']; const b = av['g' + s] ||= (() => { const w = C.fk({ ...av, k: 1 }, av.bind, C.world()), p = k => V(w.p[I[s + k] * 3], w.p[I[s + k] * 3 + 1], w.p[I[s + k] * 3 + 2]); const f = p('Finger2').sub(p('Hand')).normalize(), a = p('Finger4').sub(p('Finger1')); a.addScaledVector(f, -a.dot(f)).normalize(); const n = V().crossVectors(f, a); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, a, n)).invert().multiply(new THREE.Quaternion(w.q[h * 4], w.q[h * 4 + 1], w.q[h * 4 + 2], w.q[h * 4 + 3])); })();
  const f = V(-side * .12, -sin(tilt), cos(tilt)).normalize(), a = V(side, 0, 0); a.addScaledVector(f, -a.dot(f)).normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(f, a, V().crossVectors(f, a))).multiply(b);
  const wrist = V().copy(at).addScaledVector(f, -.085 * av.k); wrist.y += .035 * av.k; C.reach(av, P, W, I[s + 'UpperArm'], I[s + 'Forearm'], h, wrist, pole, q); C.fk(av, P, W); for (const n of ['1', '2', '3', '4']) { C.turn(av, P, W, I[s + 'Finger' + n], a.clone().multiplyScalar(side), .75 * curl); C.turn(av, P, W, I[s + 'Finger' + n + '1'], a.clone().multiplyScalar(side), 1.75 * curl); C.turn(av, P, W, I[s + 'Finger' + n + '2'], a.clone().multiplyScalar(side), 2.5 * curl); } C.turn(av, P, W, I[s + 'Finger0'], a.clone().multiplyScalar(side), .5 * curl);
}
const SEAT = { bike: { y: 1.045, z: -.155, lean: .20, grip: [.287, 1.072, .505], ped: 1 }, vespa: { y: .925, z: -.27, lean: .04, grip: [.285, 1.042, .59], foot: [.115, .405, .10] } };
/** a sitting pose on two wheels; phi turns the pedals, steer the handlebar */
export function ride(av, P, W, kind, phi = 0, steer = 0, sway = 0) {
  const S = SEAT[kind], I = C.A.I, c = C.A.set[av.set].sit; C.sample(c, .5, P); P.p[0] = sway * .02; P.p[1] = S.y / av.k * (.5 + .5 * av.k); P.p[2] = S.z / av.k; C.fk(av, P, W); C.turn(av, P, W, I.Spine, C.X, S.lean); C.turn(av, P, W, I.Spine1, C.X, S.lean * 1.1); C.turn(av, P, W, I.Spine2, C.X, S.lean * 1.05); C.turn(av, P, W, I.Neck, C.X, S.lean * .3); C.turn(av, P, W, I.Head, C.X, -.02); C.fk(av, P, W);
  for (const s of [1, -1]) { const k = s > 0 ? 'L' : 'R', t = S.ped ? V(s * .125, .29 + cos(phi + (s > 0 ? 0 : PI)) * .17 + .105, .10 + sin(phi + (s > 0 ? 0 : PI)) * .17 - .085) : V(s * S.foot[0], S.foot[1], S.foot[2]); const fq = new THREE.Quaternion().setFromAxisAngle(C.X, S.ped ? .10 + .16 * sin(phi + (s > 0 ? 0 : PI)) : -.12); const w = av['f' + k] ||= (() => { const w = C.fk({ ...av, k: 1 }, av.bind, C.world()), i = I[k + 'Foot'] * 4; return new THREE.Quaternion(w.q[i], w.q[i + 1], w.q[i + 2], w.q[i + 3]); })(); C.reach(av, P, W, I[k + 'Thigh'], I[k + 'Calf'], I[k + 'Foot'], t, V(s * (S.ped ? .10 : .32), .25, 1).normalize(), fq.multiply(w)); }
  const cs = cos(steer), sn = sin(steer), px = S.ped ? .63 : .70; for (const s of [1, -1]) { const x = s * S.grip[0], z = S.grip[2] - px, X = x * cs + z * sn, Z = -x * sn + z * cs + px; hold(av, P, W, s, V(X, S.grip[1], Z), V(s * .75, -.65, -.25).normalize()); } C.fk(av, P, W);
}
export class Hero {
  constructor(scene) { this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; scene.add(this.root); this.P = C.pose(); this.Q = C.pose(); this.W = C.world(); this.D = new Float32Array(52 * 12); this.tb = new THREE.DataTexture(this.D, 156, 1, THREE.RGBAFormat, THREE.FloatType); this.blink = { value: 0 }; this.fp = { value: 0 }; this.ph = 0; this.s = 0; this.look = 0; this.lookP = 0; this.lean = 0; this.pit = 0; this.cr = 0; this.air = 0; this.t = 0; this.idle = 0; this.bl = 2; this.act = null; this.phi = 0; this.vis = 1; }
  attach(scene) { scene.add(this.root); }
  async set(id) {
    await C.loadAnims(); const av = await C.loadChar(id), c = tx(id + '_hc', { srgb: true, clamp: true }), n = tx(id + '_hn', { clamp: true }); await Promise.race([Promise.all([c.ready, n.ready]), new Promise(r => setTimeout(r, 9000))]); if (!av.off) { av.off = {}; for (const k of LO) av.off[k] = footAt(av, k); av.off.crouchwalk = footAt(av, 'crouchwalk'); }
    const { m, d } = C.skinMat(c, n, this.tb, { blink: this.blink, fp: this.fp }), old = this.me; this.me = new THREE.Mesh(av.lod[0], m); this.me.customDepthMaterial = d; this.me.castShadow = this.me.receiveShadow = true; this.me.frustumCulled = false; this.me.layers.enable(1); this.root.add(this.me); if (old) { this.root.remove(old); old.material.dispose(); if (this.id !== id) { dropTx(this.id + '_hc'); dropTx(this.id + '_hn'); } } this.av = av; this.id = id;
  }
  play(name, d = 0) { if (!this.av) return; const c = C.A.set[this.av.set][name]; if (c) this.act = { c, t: 0, d: d || c.dur, w: 0 }; }
  loco(v, dt, o) {
    const S = C.A.set[this.av.set], sc = this.av.k; let j = 0; while (j < LO.length - 2 && v > S[LO[j + 1]].sp * sc) j++; const a = S[LO[j]], b = S[LO[j + 1]], u = max(0, min(1, (v / sc - a.sp) / (b.sp - a.sp))), sp = (a.sp + (b.sp - a.sp) * u) * sc, du = a.dur + (b.dur - a.dur) * u; this.ph = (this.ph + dt / du * max(.55, min(1.45, v / sp))) % 1; C.sample(a, (this.ph + this.av.off[LO[j]]) * a.dur, o); if (u > .01) C.mix(o, C.sample(b, (this.ph + this.av.off[LO[j + 1]]) * b.dur, this.Q), u); return o;
  }
  /** s: {x,y,z,face,v,mode,view,pitch,vy,air,crouch,roll,steer,pedal,turn,acc} */
  update(dt, s) {
    const av = this.av; if (!av) return; this.t += dt; const S = C.A.set[av.set], P = this.P, W = this.W, I = C.A.I, two = s.mode === 'bike' || s.mode === 'vespa', K = r => 1 - exp(-dt * r); this.root.position.set(s.x, s.y, s.z); this.root.rotation.set(0, PI - s.face, two ? -(s.roll || 0) * .8 : 0);
    if (two) { if (s.pedal) this.phi += dt * s.v * 1.5; ride(av, P, W, s.mode, this.phi, -(s.steer || 0) * (s.mode === 'bike' ? .75 : .95), s.mode === 'bike' && s.pedal ? sin(this.phi) : 0); this.ph = 0; }
    else {
      this.s += (s.v - this.s) * K(14); const v = this.s; C.sample(S.idle, this.t, P);
      // standing about: now and then a look around, a stretch, a glance at the phone
      this.idle = v > .15 || s.air || s.crouch ? 0 : this.idle + dt; if (v > .2 && this.act && !this.act.keep) this.act.d = min(this.act.d, this.act.t + .2); if (this.idle > (this.nx || 7) && !this.act) { this.idle = 0; this.nx = 9 + Math.random() * 9; this.play(['look', 'text', 'look', 'stretch', 'look'][floor(Math.random() * 5)], 0); if (this.act) this.act.d = min(this.act.d, 6.5); }
      if (this.act) { const a = this.act; a.t += dt; const w = min(1, a.t / .35, max(0, (a.d - a.t) / .35)); if (a.t >= a.d) this.act = null; else C.mix(P, C.sample(a.c, a.t, this.Q), w); }
      const go = st(v, .05, .55); if (go > .01) { this.L ||= C.pose(); C.mix(P, this.loco(max(.5, v), dt, this.L), go); } else this.ph = 0;
      this.cr += ((s.crouch ? 1 : 0) - this.cr) * K(9); if (this.cr > .01) { const c = S.crouchwalk; C.sample(S.crouch2, this.t, this.Q); if (go > .02) { this.L2 ||= C.pose(); this.cp = ((this.cp || 0) + dt * v / max(.7, c.sp) / c.dur * .62) % 1; C.mix(this.Q, C.sample(c, this.cp * c.dur, this.L2), go); } C.mix(P, this.Q, this.cr); }
      // jump: push off, hang, land
      const tA = s.air ? 1 : 0; if (tA && !this.wasA) this.ja = 0; if (!tA && this.wasA) { this.jl = 0; } this.wasA = tA; this.air += (tA - this.air) * K(tA ? 16 : 9); if (this.air > .01 || (this.jl ?? 9) < .55) { if (tA) { this.ja += dt; const a = S.jump0; if (this.ja < .28) C.sample(a, .55 + this.ja, this.Q); else C.sample(S.jump1, this.ja, this.Q); this.Q.p[1] = max(this.Q.p[1], .80); C.mix(P, this.Q, this.air); } else { this.jl += dt; C.sample(S.jump2, min(1.2, this.jl * 1.5 + .08), this.Q); C.mix(P, this.Q, max(0, 1 - this.jl / .5) * (1 - .75 * go)); } }
      C.fk(av, P, W); // leaning into curves and out of a sprint start
      this.lean += (max(-.32, min(.32, -(s.turn || 0) * v * .035)) - this.lean) * K(6); this.pit += (max(-.22, min(.26, (s.acc || 0) * .035)) - this.pit) * K(5); if (abs(this.lean) + abs(this.pit) > .004) { C.turn(av, P, W, I.Spine, C.Z, this.lean * .6); C.fk(av, P, W); C.turn(av, P, W, I.Spine1, C.Z, this.lean * .7); C.fk(av, P, W); C.turn(av, P, W, I.Spine1, C.X, this.pit * .8); C.fk(av, P, W); }
    }
    { // the head follows what you look at
      let a = wrap(s.view - s.face); const far = abs(a) > 1.95; a = far ? 0 : max(-1.15, min(1.15, a)); const busy = this.act ? .25 : 1; this.look += (a * busy - this.look) * K(5); this.lookP += (max(-.5, min(.5, s.pitch || 0)) * (far ? 0 : busy) - this.lookP) * K(5); if (abs(this.look) + abs(this.lookP) > .01) { C.turn(av, P, W, I.Spine2, C.Y, -this.look * .18); C.fk(av, P, W); C.turn(av, P, W, I.Neck, C.Y, -this.look * .28); C.fk(av, P, W); C.turn(av, P, W, I.Head, C.Y, -this.look * .52); C.fk(av, P, W); const ax = V(cos(this.look), 0, sin(this.look)); C.turn(av, P, W, I.Head, ax, -this.lookP * .7); C.fk(av, P, W); }
    }
    this.bl -= dt; this.blink.value = this.bl < .14 ? sin(PI * min(1, max(0, this.bl) / .14)) : 0; if (this.bl < 0) this.bl = 1.6 + Math.random() * 3.6;
    C.rows(av, W, this.D, 0); this.tb.needsUpdate = true; const h = I.Head * 3; (this.head ||= V()).set(W.p[h], W.p[h + 1] + .07, W.p[h + 2] + .1).applyEuler(this.root.rotation).add(this.root.position);
  }
}
