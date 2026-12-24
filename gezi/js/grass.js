// Blades of grass and clover around your feet wherever the map says lawn; placed entirely on the graphics chip.
import * as THREE from 'three';
import { surf, U } from './mats.js';
export class Grass {
  constructor(city, scene, n = 96) {
    const D = city.D, T = new Float32Array(D.gx * D.gz); for (let i = 0; i < T.length; i++) T[i] = D.terrain[i] * .1; const tx = new THREE.DataTexture(T, D.gx, D.gz, THREE.RedFormat, THREE.FloatType); tx.needsUpdate = true; this.uC = { value: new THREE.Vector2() }; const uni = { uT: { value: tx }, uTB: { value: new THREE.Vector4(D.bb[0], D.bb[1], D.cell, 0) }, uTS: { value: new THREE.Vector2(D.gx, D.gz) }, uG: this.uC, uN: { value: n } };
    const p = [], nn = [], c = [], ix = []; for (let b = 0; b < 7; b++) { const a = b * 2.4, r = .03 + .07 * ((b * 37 % 10) / 10), x = Math.cos(a) * r, z = Math.sin(a) * r, h = .10 + .10 * ((b * 53 % 10) / 10), w = .011, l = .05 + .05 * (b % 3), dx = Math.cos(a), dz = Math.sin(a), k = p.length / 3; p.push(x - dz * w, 0, z + dx * w, x + dz * w, 0, z - dx * w, x + dx * l * .4 - dz * w * .8, h * .6, z + dz * l * .4 + dx * w * .8, x + dx * l * .4 + dz * w * .8, h * .6, z + dz * l * .4 - dx * w * .8, x + dx * l, h, z + dz * l); for (let i = 0; i < 5; i++) { nn.push(dx * .35, .94, dz * .35); c.push(i < 2 ? 0 : i < 4 ? .6 : 1); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(c, 1)); g.setIndex(ix); g.instanceCount = n * n;
    const m = surf({ side: THREE.DoubleSide, roughness: .9, uniforms: uni, vp: `attribute float aH; varying float vH; varying float vS; uniform sampler2D uT,uA0,uA1; uniform vec4 uTB,uC0,uC1; uniform vec2 uTS,uG; uniform float uN,uTime;
float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gy(vec2 p){ vec2 u=clamp((p-uTB.xy)/uTB.z,vec2(0.),uTS-1.001); ivec2 i=ivec2(u); u-=vec2(i); float a=texelFetch(uT,i,0).r,b=texelFetch(uT,i+ivec2(1,0),0).r,c=texelFetch(uT,i+ivec2(0,1),0).r,d=texelFetch(uT,i+ivec2(1,1),0).r; return u.x+u.y<=1.?a+(b-a)*u.x+(c-a)*u.y:d+(c-d)*(1.-u.x)+(b-d)*(1.-u.y); }`,
      vn: ``, vb: ` float gi=float(gl_InstanceID); vec2 ce=floor(uG/.21)+vec2(mod(gi,uN),floor(gi/uN))-uN*.5; vec2 w=(ce+vec2(hh(ce),hh(ce+91.7)))*.21; vec2 cu=vec2((w.x-uC0.x)/uC0.z+.5,.5-(w.y-uC0.y)/uC0.z); vec4 mk=textureLod(uA0,cu,0.); float gr=smoothstep(.55,.85,mk.g)*(1.-smoothstep(.2,.5,mk.r)); float dd=distance(w,uG); float fd=1.-smoothstep(uN*.21*.34,uN*.21*.49,dd); float s=gr*fd*(.55+.9*hh(ce+13.)); 
 float an=hh(ce+5.)*6.283,ca=cos(an),sa=sin(an); vec3 q=vec3(ca*position.x-sa*position.z,position.y,sa*position.x+ca*position.z)*s; float wd=(sin(uTime*1.7+w.x*.9+w.y*.6)+.5*sin(uTime*4.1+w.x*3.))*.018*aH*aH; q.xz+=wd*s; vH=aH; vS=hh(ce+31.); transformed=s<.03?vec3(0.,-999.,0.):vec3(w.x+q.x,gy(w)+q.y-.01,w.y+q.z);`,
      fp: 'varying float vH; varying float vS;', main: ` sAlb=mix(vec3(.030,.040,.012),mix(vec3(.10,.145,.035),vec3(.19,.175,.075),smoothstep(.55,1.,vS)),vH); sN=normalize(vec3(sN.x*.6,1.,sN.z*.6)); sAO=.45+.55*vH; sEm+=sAlb*uFogSun*pow(max(dot(normalize(vWP-cameraPosition),uSunW),0.),4.)*.5*vH*(1.-uNight);` });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.receiveShadow = true; scene.add(this.m);
  }
  update(x, z) { this.uC.value.set(x, z); }
}
