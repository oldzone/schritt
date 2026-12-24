// Real sun position for the city and date, painted sky, light colours, environment map and shadows.
import * as THREE from 'three';
import { U, surf } from './mats.js';
const RAD = Math.PI / 180, S = (a) => { const c = new THREE.Color(a[0], a[1], a[2]); return c; };

/** Sun direction in world axes (x east, y up, z south) and elevation in degrees. t = Date (UTC). */
export function sunAt(t, lat, lon) {
  const d = t / 864e5 + 2440587.5 - 2451545, g = (357.529 + .98560028 * d) * RAD, q = 280.459 + .98564736 * d, L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * RAD, e = (23.439 - 36e-8 * d) * RAD;
  const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), gm = (18.697374558 + 24.06570982441908 * d) * 15 * RAD, H = gm + lon * RAD - ra, la = lat * RAD;
  const y = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H), x = -Math.cos(dec) * Math.sin(H), n = Math.sin(dec) * Math.cos(la) - Math.cos(dec) * Math.cos(H) * Math.sin(la);
  return { dir: new THREE.Vector3(x, y, -n), el: Math.asin(y) / RAD };
}
// elevation, zenith, horizon, horizon near the sun, sun colour, sun power, ambient power, exposure, haze colour
const K = [
  [-18, [.0085, .0135, .031], [.036, .040, .062], [.040, .042, .062], [.50, .60, .86], .34, 1.0, 2.9],
  [-10, [.018, .029, .066], [.054, .058, .092], [.080, .065, .088], [.50, .60, .86], .30, 1.0, 2.8],
  [-6, [.030, .055, .135], [.10, .11, .19], [.36, .20, .18], [.55, .60, .82], .14, 1.0, 2.5],
  [-3, [.065, .12, .27], [.27, .24, .32], [1.05, .50, .30], [1., .45, .22], .10, 1.0, 2.2],
  [0, [.12, .21, .42], [.52, .44, .46], [2.0, .98, .48], [1., .43, .18], 1.6, 1.0, 1.84],
  [3, [.17, .30, .56], [.78, .66, .58], [2.3, 1.42, .78], [1., .56, .28], 5.0, 1.0, 1.48],
  [8, [.21, .38, .72], [.90, .88, .86], [1.95, 1.55, 1.1], [1., .74, .49], 8.5, 1.0, 1.38],
  [18, [.22, .42, .85], [.84, .95, 1.10], [1.55, 1.45, 1.28], [1., .87, .69], 11, 1.0, 1.16],
  [40, [.20, .41, .90], [.78, .95, 1.18], [1.25, 1.28, 1.25], [1., .95, .86], 13, 1.0, 1.02],
];
const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
export function palette(el) { let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = Math.max(0, Math.min(1, (el - a[0]) / (b[0] - a[0]))); return a.map((v, k) => mix(v, b[k], t)); }

const SKYF = `varying vec3 vD; uniform vec3 uZen,uHor,uGlow,uSunC,uDir,uMoon,uGnd; uniform float uEl,uCloud,uT,uEnv,uStar,uFlash; uniform vec3 uFlashC;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; mat2 m=mat2(1.6,1.2,-1.2,1.6); for(int i=0;i<6;i++){ s+=a*n(p); p=m*p+3.1; a*=.5; } return s; }
void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float mu=dot(d,uDir); 
 vec3 c=mix(uHor,uZen,1.-exp(-y*4.2)); vec2 hd=normalize(d.xz+1e-5),hs=normalize(uDir.xz+1e-5); float az=pow(max(dot(hd,hs)*.5+.5,0.),3.); c=mix(c,uGlow,az*exp(-y*(uEl<4.?6.5:4.8))*.80);
 float antis=pow(max(-dot(hd,hs)*.5+.5,0.),3.)*smoothstep(8.,-1.,uEl)*smoothstep(-8.,-1.,uEl); c=mix(c,vec3(.46,.33,.42),antis*exp(-pow((y-.13)*9.,2.))*.55);
 float sg=pow(max(mu,0.),18.)*.35+pow(max(mu,0.),180.)*1.2; c+=uSunC*sg*smoothstep(-4.,4.,uEl)*(uEnv>.5?.5:1.);
 if(uEnv<.5){ c+=uSunC*smoothstep(.99994,.99998,mu)*60.*smoothstep(-1.2,.2,uEl);
  float mm=dot(d,uMoon); if(uStar>.01){ vec2 q=vec2(atan(d.z,d.x)*160.,asin(clamp(d.y,-1.,1.))*160.); vec2 i=floor(q); float r=h(i); vec2 o=vec2(h(i+7.),h(i+13.))*.7+.15; float s=smoothstep(.13,.0,length(fract(q)-o))*step(.968,r); c+=vec3(.8,.88,1.)*s*uStar*(.10+.5*fract(r*917.))*(.75+.25*sin(uT*3.+r*900.))*smoothstep(.02,.3,y); float md=smoothstep(.99986,.99990,mm); c=mix(c,vec3(.95,.93,.86)*(.75+.35*fbm(d.xy*90.)),md*uStar); } }
 c+=vec3(.55,.65,.9)*(pow(max(dot(d,uMoon),0.),350.)*.10+pow(max(dot(d,uMoon),0.),30.)*.012)*uStar;
 if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.15+vec2(uT*.0035,uT*.0012); float f=fbm(p+fbm(p*.7)*.6); float cv=smoothstep(1.-uCloud*.72,1.24-uCloud*.50,f+.12); float lt=fbm(p+uDir.xz*.22); float dens=clamp((f-lt)*3.2+.55,0.,1.);
  vec3 cb=mix(uHor*.55+uZen*.35,uHor*1.05,.5), ct=uSunC*(uEl>-5.?1.:0.)*mix(1.25,2.1,smoothstep(12.,0.,uEl))*smoothstep(-6.,3.,uEl)+uHor*.75; vec3 cc=mix(cb,ct,dens*(1.-uCloud*.55)); cc+=uSunC*pow(max(mu,0.),24.)*.8*smoothstep(-3.,3.,uEl)*(1.-cv*.8); cc=mix(cc,uHor*(.75+.2*f),smoothstep(.75,1.,uCloud)); c=mix(c,cc,cv*smoothstep(.015,.16,d.y)*.94); }
 c+=uFlashC*uFlash*(.10+.90*exp(-y*4.))*.45;
 if(d.y<0.) c=mix(c,uGnd,smoothstep(0.,uEnv>.5?-.05:-.02,d.y)*(uEnv>.5?1.:.0));
 if(uEnv>.5){ float l=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(l),.38)*1.18; } else c*=mix(1.,.74,smoothstep(-4.,6.,uEl));
 gl_FragColor=vec4(c,1.); }`;

export class Sky {
  constructor(renderer, scene, Q) {
    this.r = renderer; this.scene = scene; this.Q = Q; const u = this.u = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3() }, uMoon: { value: new THREE.Vector3(.4, .5, -.6).normalize() }, uGnd: { value: new THREE.Color() }, uEl: { value: 0 }, uCloud: { value: .35 }, uT: { value: 0 }, uEnv: { value: 0 }, uStar: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Color('#ffd9a0') } };
    const geo = new THREE.SphereGeometry(1, 32, 24), mk = env => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...u, uEnv: { value: env } }, vertexShader: `varying vec3 vD; void main(){ vD=(modelMatrix*vec4(position,0.)).xyz; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*vD,1.); gl_Position=p.xyww; }`, fragmentShader: SKYF });
    this.dome = new THREE.Mesh(geo, mk(0)); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.layers.enable(1); scene.add(this.dome);
    this.envScene = new THREE.Scene(); const ed = new THREE.Mesh(geo, mk(1)); ed.frustumCulled = false; this.envScene.add(ed); this.pm = new THREE.PMREMGenerator(renderer);
    const L = this.sun = new THREE.DirectionalLight('#fff', 5); L.castShadow = true; const c = L.shadow.camera; this.half = Q.shadowHalf; Object.assign(c, { left: -this.half, right: this.half, top: this.half, bottom: -this.half, near: 1, far: 700 }); L.shadow.mapSize.set(Q.shadow, Q.shadow); L.shadow.bias = -.0004; L.shadow.normalBias = .06; L.shadow.radius = 2.2; scene.add(L, L.target);
    scene.fog = new THREE.FogExp2('#aabbcc', .0009); this.lastEnv = 1e9; this.far = null; this.lp = new THREE.Vector3();
    this.farRT = new THREE.WebGLRenderTarget(2048, 2048, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.UnsignedByteType }); this.farRT.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType); this.farRT.depthTexture.minFilter = this.farRT.depthTexture.magFilter = THREE.NearestFilter; this.farCam = new THREE.OrthographicCamera(-620, 620, 620, -620, 1, 2600); this.farMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }); this.farAt = new THREE.Vector3(1e9, 0, 0); this.farDir = new THREE.Vector3();
  }
  set(date, lat, lon, cloud, night) {
    const s = sunAt(date, lat, lon), P = palette(s.el), u = this.u, over = Math.max(0, (cloud - .6) / .4); this.el = s.el; this.dir = s.dir; const grey = (c, k) => { const m = (c[0] + c[1] + c[2]) / 3; return c.map(v => v * (1 - k) + m * k * .92); };
    u.uZen.value.setRGB(...grey(P[1], over * .85)); u.uHor.value.setRGB(...grey(P[2], over * .8)); u.uGlow.value.setRGB(...grey(P[3], over * .8)).multiplyScalar(1 - over * .5); u.uSunC.value.setRGB(...P[4]); u.uDir.value.copy(s.dir); u.uEl.value = s.el; u.uCloud.value = cloud; u.uStar.value = THREE.MathUtils.smoothstep(-s.el, 4, 11) * (1 - over); this.exposure = P[7] * (1 - .15 * THREE.MathUtils.smoothstep(s.el, 3, 13));
    const md = sunAt(+date + 864e5 * 13.2 + 3.6e6 * 1.5, lat, lon).dir; const moon = u.uMoon.value.set(-s.dir.x * .8 + .35, Math.max(.32, -s.dir.y * .9 + .1), -s.dir.z * .7 - .2).normalize();
    const day = s.el > -3.2, dir = day ? s.dir : moon; this.lightDir = dir; this.sun.color.setRGB(...P[4]); this.sun.intensity = P[5] * (1 - over * .93) * (day ? THREE.MathUtils.smoothstep(s.el, -2.6, 1.5) : THREE.MathUtils.smoothstep(-s.el, 3.4, 7)) * (day ? 1 : 1);
    const hor = u.uHor.value; u.uGnd.value.copy(hor).multiplyScalar(.28).lerp(new THREE.Color(.30, .25, .19).multiplyScalar(Math.max(0, P[5]) * .055), .45); this.scene.fog.color.copy(hor).multiplyScalar(.96).lerp(u.uZen.value, .12); U.uFogSun.value.copy(u.uGlow.value).multiplyScalar(.75); this.scene.fog.density = .00030 + .0011 * over + .00016 * THREE.MathUtils.smoothstep(12 - s.el, 0, 14); U.uSunW.value.copy(s.dir);
    U.uBounce.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * .040 * (day ? 1 : .3)).multiply(new THREE.Color(1.0, .86, .68)).add(new THREE.Color().copy(hor).multiplyScalar(.10));
    this.scene.environmentIntensity = 1 + .55 * THREE.MathUtils.smoothstep(s.el, -1, 9) * (1 - .4 * over); this.exposure *= 1 - .05 * THREE.MathUtils.smoothstep(s.el, 2, 10);
    const nt = U.uNight.value = THREE.MathUtils.smoothstep(-s.el, -3.0, 4); U.uBounce.value.r += .115 * nt; U.uBounce.value.g += .082 * nt; U.uBounce.value.b += .058 * nt; // glow of a lit city
  }
  updateEnv(force) { const k = this.el * 1.0 + this.u.uCloud.value * 40; if (!force && Math.abs(k - this.lastEnv) < (this.el < 6 && this.el > -8 ? .7 : 2.2)) return false; this.lastEnv = k; const old = this.env; this.env = this.pm.fromScene(this.envScene, 0, .1, 10); this.scene.environment = this.env.texture; old?.dispose(); return true; }
  /** centre the near shadow map on the player, snapped to its texels */
  follow(p, fwd) {
    const L = this.sun, d = this.lightDir, h = this.half, c = new THREE.Vector3().copy(p).addScaledVector(fwd, h * .55), up = Math.abs(d.y) > .98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), rx = new THREE.Vector3().crossVectors(up, d).normalize(), ry = new THREE.Vector3().crossVectors(d, rx), t = 2 * h / this.Q.shadow, a = Math.round(c.dot(rx) / t) * t, b = Math.round(c.dot(ry) / t) * t, e = c.dot(d); c.set(0, 0, 0).addScaledVector(rx, a).addScaledVector(ry, b).addScaledVector(d, e); L.target.position.copy(c); L.position.copy(c).addScaledVector(d, 330); L.target.updateMatrixWorld(); L.updateMatrixWorld();
  }
  /** wide static shadow map for the rest of the city, redrawn only when it matters */
  farDue(p, force) { return this.sun.intensity >= .05 ? force || this.farAt.distanceTo(p) >= 90 || this.farDir.dot(this.lightDir) <= .9996 : (U.uFarOn.value = 0, false); }
  farShadow(city, p, force) {
    if (this.sun.intensity < .05) { U.uFarOn.value = 0; return false; } const d = this.lightDir; if (!force && this.farAt.distanceTo(p) < 90 && this.farDir.dot(d) > .9996) return false; this.farAt.copy(p); this.farDir.copy(d); const c = this.farCam; c.position.copy(p).addScaledVector(d, 1300); c.lookAt(p); c.updateMatrixWorld(); c.updateProjectionMatrix(); U.uFarM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const r = this.r, old = r.getRenderTarget(), bg = this.scene.background; c.layers.set(1); this.scene.overrideMaterial = this.farMat; const sh = r.shadowMap.autoUpdate, env = this.scene.environment; r.shadowMap.autoUpdate = false; this.dome.visible = false; r.setRenderTarget(this.farRT); r.clear(); r.render(this.scene, c); r.setRenderTarget(old); this.scene.overrideMaterial = null; this.dome.visible = true; r.shadowMap.autoUpdate = sh; U.uFar.value = this.farRT.depthTexture; U.uFarOn.value = 1; return true;
  }
}
