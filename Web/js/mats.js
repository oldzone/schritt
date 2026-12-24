// Shared light state and every surface shader (ground, facades, roofs, stone, water).
import * as THREE from 'three';
import { tx } from './tx.js';
const C3 = (h) => new THREE.Color(h);

export const U = {               // uniforms shared by all materials
  uTime: { value: 0 }, uNight: { value: 0 }, uLit: { value: 0 }, uShop: { value: 0 }, uWet: { value: 0 },
  uSunV: { value: new THREE.Vector3(0, 1, 0) }, uSunW: { value: new THREE.Vector3(0, 1, 0) }, uFogSun: { value: C3('#ffffff') }, uHaze: { value: 0 },
  uFar: { value: null }, uFarM: { value: new THREE.Matrix4() }, uFarOn: { value: 0 },
  uA0: { value: null }, uA1: { value: null }, uA2: { value: null }, uB0: { value: null }, uB1: { value: null },
  uC0: { value: new THREE.Vector4(0, 0, 160, 0) }, uC1: { value: new THREE.Vector4(0, 0, 700, 0) }, uC2: { value: new THREE.Vector4(0, 0, 2800, 0) },
  uLampC: { value: C3('#ffcf9c') }, uBounce: { value: new THREE.Color(0, 0, 0) }, uXmas: { value: 1 },
};
const PARS = Object.keys(U).map(k => `uniform ${{ uFar: 'sampler2D', uFarM: 'mat4', uA0: 'sampler2D', uA1: 'sampler2D', uA2: 'sampler2D', uB0: 'sampler2D', uB1: 'sampler2D', uSunV: 'vec3', uSunW: 'vec3', uFogSun: 'vec3', uLampC: 'vec3', uBounce: 'vec3', uC0: 'vec4', uC1: 'vec4', uC2: 'vec4' }[k] || 'float'} ${k};`).join('\n');

// ---- global chunk edits: far shadow outside the near map, sun-tinted haze
const SC = THREE.ShaderChunk;
SC.fog_pars_vertex = `#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogP;\n#endif`;
SC.fog_vertex = `#ifdef USE_FOG\n vFogDepth=-mvPosition.z; vFogP=mvPosition.xyz;\n#endif`;
SC.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogP;\n #ifdef FOG_EXP2\n uniform float fogDensity;\n #else\n uniform float fogNear; uniform float fogFar;\n #endif\n#endif`;
SC.fog_fragment = `#ifdef USE_FOG
 { float fd=length(vFogP); float ff=1.-exp(-pow(fd*fogDensity,1.25));
 #ifdef HAS_U
  float fs=pow(max(dot(normalize(vFogP),uSunV),0.),6.); vec3 fc=mix(fogColor,uFogSun,fs*.5);
 #else
  vec3 fc=fogColor;
 #endif
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,ff); }
#endif`;
SC.lights_fragment_begin = SC.lights_fragment_begin.replace(/directionalShadowMap\[ i \],[^;]*;/, m => m + `
 #ifdef HAS_U
  { vec3 nc=vDirectionalShadowCoord[ i ].xyz/vDirectionalShadowCoord[ i ].w; directLight.color *= mix(1.,farShadow(),smoothstep(.44,.495,max(abs(nc.x-.5),abs(nc.y-.5)))); }
 #endif`);
const COMMON_V = `varying vec3 vWP; varying vec3 vWN;`;
const COMMON_F = `#define HAS_U\n${PARS}\nvarying vec3 vWP; varying vec3 vWN;
float farShadow(){ if(uFarOn<.5) return 1.; vec4 p=uFarM*vec4(vWP+vWN*.9,1.); vec3 q=p.xyz*.5+.5; if(q.x<.01||q.y<.01||q.x>.99||q.y>.99||q.z>1.) return 1.;
  float s=0.; vec2 t=vec2(1./2048.); for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.4; s+=step(q.z-.0016,texture2D(uFar,q.xy+o*t).r);} return s*.25; }
uint hU(uint a,uint b,uint c){ uint h=(a*73856093u)^(b*19349663u)^(c*83492791u); h^=h>>16; h*=0x85ebca6bu; h^=h>>13; h*=0xc2b2ae35u; h^=h>>16; return h; }
float h01(uint a,uint b,uint c){ return float(hU(a,b,c)&0xffffu)/65535.; }
float hf(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hf(i),hf(i+vec2(1,0)),f.x),mix(hf(i+vec2(0,1)),hf(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.5+vn(p*2.13+7.)*.3+vn(p*4.7+3.)*.2; }
vec2 cuv(vec4 c,vec2 p){ return vec2((p.x-c.x)/c.z+.5,.5-(p.y-c.y)/c.z); }
float ins(vec2 u){ vec2 d=abs(u-.5); return 1.-smoothstep(.44,.495,max(d.x,d.y)); }
vec4 clipA(vec2 p){ vec2 a=cuv(uC0,p),b=cuv(uC1,p),c=cuv(uC2,p); vec4 r=texture2D(uA2,c)*ins(c); r=mix(r,texture2D(uA1,b),ins(b)); return mix(r,texture2D(uA0,a),ins(a)); }
float dens(vec2 p){ vec2 b=cuv(uC1,p); return textureLod(uB1,b,4.5).g*ins(b); }
vec3 lampAt(vec3 p,vec3 n){ if(uNight<.01) return vec3(0.); float l=clipA(p.xz+n.xz*1.1).a; return uLampC*(1.-exp(-1.9*l-.075))*uNight*1.02; }
vec3 sAlb,sN,sEm; float sR,sAO,sMet;
`;
export const allMats = [], DEEP = { on: 1 };
/** MeshStandardMaterial whose surface comes from `main`: set sAlb, sR, sN (world), sEm, sAO. */
export function surf({ vp = '', vm = '', fp = '', main, uniforms = {}, lamp = 1, lampY = '1.', vb = '', vn = '', ...o }) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${COMMON_V}\n${vp}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vn}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vb}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\n { vec4 w=vec4(transformed,1.); vec3 wn=objectNormal;\n #ifdef USE_INSTANCING\n w=instanceMatrix*w; wn=mat3(instanceMatrix)*wn;\n #endif\n vWP=(modelMatrix*w).xyz; vWN=normalize(mat3(modelMatrix)*wn); }\n${vm}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${COMMON_F}\n${fp}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n sAlb=diffuseColor.rgb; sR=roughness; sN=normalize(vWN)*(gl_FrontFacing?1.:-1.); sEm=vec3(0.); sAO=1.; sMet=metalness;\n`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n sAlb=diffuseColor.rgb; {\n${main || ''}\n} diffuseColor.rgb=sAlb;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=clamp(sR,.04,1.);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor=sMet;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal=normalize((viewMatrix*vec4(sN,0.)).xyz);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance+=sEm;`)
      .replace('#include <aomap_fragment>', `{ vec3 bn=uBounce*(.55+1.5*(1.-sAO))*mix(1.,.55,step(.9,vWN.y))*mix(1.,1.25,clamp(-vWN.y,0.,1.)); { float l_=dot(reflectedLight.indirectDiffuse,vec3(.3,.5,.2)); reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,vec3(l_)*vec3(1.06,1.,.93),mix(.42,.62,step(.9,vWN.y))); } reflectedLight.indirectDiffuse*=sAO; reflectedLight.indirectSpecular*=sAO*sAO; reflectedLight.indirectDiffuse+=diffuseColor.rgb*bn; }\n ${lamp ? `{ float ly=vWP.y; reflectedLight.indirectDiffuse+=diffuseColor.rgb*lampAt(vWP,vWN)*LAMPY*${(+lamp).toFixed(2)}; }` : ''}`)
      .replace(/LAMPY/g, lampY);
  };
  m.customProgramCacheKey = () => hashStr(vp + vm + vb + vn + fp + main + lamp + lampY) + '|' + (vp + vb + main).length;
  allMats.push(m); return m;
}
function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; }

export { pending, dropTx } from './tx.js';
export const setAniso = () => { };
export const tex = (name, srgb = false, clamp = false) => tx(name, { srgb, clamp });
const pair = n => ({ c: { value: tex(n + '_c', true) }, n: { value: tex(n + '_n') } });

// ---------------------------------------------------------------- ground
export function groundMat(city) {
  const pv = pair({ rome: 'sampietrini', florence: 'serena', venice: 'istria' }[city]), as = pair('asphalt'), gr = pair('grass'), sl = pair(city === 'rome' ? 'serena' : 'gravel');
  const m_ = surf({
    uniforms: { tPc: pv.c, tPn: pv.n, tAc: as.c, tAn: as.n, tGc: gr.c, tGn: gr.n, tSc: sl.c, tSn: sl.n },
    fp: `uniform sampler2D tPc,tPn,tAc,tAn,tGc,tGn,tSc,tSn;
const mat2 RT=mat2(.86,.5,-.5,.86); vec2 toW(vec2 n){ return vec2(.86*n.x-.5*n.y,.5*n.x+.86*n.y); }`,
    main: `
 vec2 p=vWP.xz; vec4 k=clipA(p); vec2 b0=cuv(uC0,p),b1=cuv(uC1,p); float i0=ins(b0); float mk=mix(texture2D(uB1,b1).r*ins(b1),texture2D(uB0,b0).r,i0);
 float big=fb(p*.045),mid=fb(p*.31); vec3 toC=cameraPosition-vWP; float d=length(toC);
 float ce=max(1.-smoothstep(1250.,1500.,length(p+vec2(250.))),smoothstep(-1200.,-1300.,p.x)*smoothstep(-1300.,-1240.,p.y)*smoothstep(-380.,-460.,p.y));
 // stones: world -> turned stone space; close to the eye they get real depth
 vec2 q=vec2(.86*p.x+.5*p.y,-.5*p.x+.86*p.y); const float SZ=${city === 'rome' ? '1.55' : '4.2'}; vec2 u=q/SZ; vec2 gx=dFdx(u),gy=dFdy(u); { float b=mix(1.,1.9,smoothstep(4.,18.,d)); gx*=b; gy*=b; } float road=smoothstep(.35,.65,k.r);
 float grz=smoothstep(.10,.30,toC.y/d); 
 #ifdef DEEP
 if(d<11.&&grz>.01){ vec2 dir=vec2(.86*toC.x+.5*toC.z,-.5*toC.x+.86*toC.z)/max(toC.y,.35)*${city === 'rome' ? '.022' : '.010'}*(1.-smoothstep(6.,11.,d))*grz/SZ; float h=1.; vec2 st=dir/9.; for(int i=0;i<9;i++){ float t=textureGrad(tPn,u,gx,gy).a; if(t>h) break; h-=1./9.; u-=st; } }
 #endif
 vec4 pn=textureGrad(tPn,u,gx,gy); vec3 pc=textureGrad(tPc,u,gx,gy).rgb; float hgt=pn.a;
 { float f=smoothstep(5.,26.,d); if(f>0.){ vec3 c2=texture2D(tPc,p*vec2(1.,-1.)/(SZ*3.7)+.37,1.5).rgb,c3=textureLod(tPc,u*.5,9.).rgb; pc=mix(pc,mix(c3,sqrt(pc*c2)*1.04,mix(1.,.45,smoothstep(20.,70.,d))),f*.85); } }
 vec3 nr=pn.xyz; float turned=1.;
 ${city === 'rome' ? `{ vec2 su=p/3.4; float sq=(1.-ce)*.85*(1.-road); vec3 sc=texture2D(tSc,su).rgb*vec3(1.02,.98,.93); pc=mix(pc,sc,sq); nr=mix(nr,texture2D(tSn,su).xyz,sq); }` : ''}
 vec3 alb=pc*(.74+.52*big)*(.86+.28*mid)*(.62+.38*hgt); 
 vec3 ac=texture2D(tAc,p/4.).rgb*(.95+.7*big)*(.85+.3*mid), an=texture2D(tAn,p/4.).xyz;
 ${city === 'rome' ? `ac=mix(ac,pc*.80*(.8+.4*big)*(.62+.38*hgt),ce*.92); an=mix(an,pn.xyz,ce*.92);` : ''}
 alb=mix(alb,ac,road); nr=mix(nr,an,road);
 float curb=smoothstep(.12,.32,k.r)*(1.-smoothstep(.36,.50,k.r))*i0; alb=mix(alb,vec3(.36,.345,.32)*(.75+.5*mid),curb*.8); nr=mix(nr,vec3(.5,.5,.7),curb*.8);
 float gut=smoothstep(.45,.55,k.r)*(1.-smoothstep(.62,.8,k.r))*i0; alb*=1.-.5*gut;
 float g=smoothstep(.4,.6,k.g+(mid-.5)*.35); vec3 gc=texture2D(tGc,q/3.).rgb*vec3(.80,1.12,.62)*(.75+.6*big)*(.7+.6*texture2D(tGc,p/17.).g*4.); alb=mix(alb,gc,g); nr=mix(nr,texture2D(tGn,q/3.).xyz,g);
 // worn tracks, stains, grit gathered against the walls
 float st=smoothstep(.55,.78,fb(p*.9+11.)); alb*=1.-.22*st*(1.-g); 
 float mm=mk*(.45+.55*smoothstep(.3,.55,fb(p*2.3))); alb=mix(alb,vec3(.60,.59,.56),mm*.8*(1.-g));
 float nf=1./(1.+d*d*.0012); vec2 n2=toW((nr.xy*2.-1.))*nf*mix(1.05,.6,g); 
 float ao=1.-.55*k.b*k.b; float dn=dens(p); sAO=ao*mix(1.,.62,smoothstep(.15,.85,dn))*mix(1.,.55+.45*hgt,(1.-g)*nf);
 alb*=mix(1.,.70,k.b*.8);
 float wet=uWet*(1.-g*.7); float low=1.-hgt; float pud=smoothstep(.50,.62,fb(p*.42+3.)+.12*road-.1*k.b+.10*low)*wet; 
 sAlb=alb*mix(1.,.50,wet)*(1.+.6*uNight*road*(1.-g)); sR=mix(clamp(nr.z*.9+.12,.50,.97),.26,wet*.8); sR=mix(sR,.035,pud); n2*=1.-.95*pud; 
 if(uWet>.3){ float rt=floor(uTime*3.); n2+=pud*.05*vec2(hf(floor(p*14.)+rt)-.5,hf(floor(p*14.)-rt)-.5); }
 vec3 gn=normalize(vWN); sN=normalize(gn+vec3(n2.x,0.,n2.y));
` });
  if (DEEP.on) m_.defines = { ...m_.defines, DEEP: 1 }; return m_;
}

// ---------------------------------------------------------------- facades
// aUV: metres along wall / above street; aW: length dm, height dm, building seed, flags (bits 0-2 edge flag, 3-5 kind)
export function facadeMat(city) {
  const st = pair('stucco'), br = pair(city === 'venice' ? 'brick' : 'romanbrick'), tr = pair('travertine'), rb = pair('damaged'), bl = pair(city === 'florence' ? 'rubble' : 'blocks'), cv = { rome: 0, florence: 1, venice: 2 }[city];
  const fa = { fC: { value: tex('facade_c', true, true) }, fN: { value: tex('facade_n', false, true) }, fM: { value: tex('facade_m', false, true) } };
  return surf({
    side: THREE.FrontSide, vertexColors: true, lampY: '(1.0*exp(-pow((vWall.y-3.4)/5.2,2.))+.13)', lamp: 1.0,
    uniforms: { sC: st.c, sN_: st.n, bC: br.c, bN: br.n, tC: tr.c, tN: tr.n, rC: rb.c, rN: rb.n, kC: bl.c, kN: bl.n, ...fa },
    vp: `attribute vec2 aUV; attribute vec4 aW; varying vec2 vWall; flat out vec4 vW;`, vm: `vWall=aUV; vW=aW;`,
    fp: `varying vec2 vWall; flat in vec4 vW; uniform sampler2D sC,sN_,bC,bN,tC,tN,rC,rN,kC,kN,fC,fN,fM;
${FACADE_GLSL}
vec4 G(sampler2D t,vec2 u,vec2 dx,vec2 dy){ return textureGrad(t,u,dx,dy); }
vec3 room(vec2 uv,vec3 rd,vec2 size,float depth,float sd,bool shop){ // cheap interior mapping: uv in metres in the opening
  vec3 o=vec3(uv,0.); vec3 iv=1./max(abs(rd),vec3(1e-3)); vec3 s=sign(rd); vec3 lim=vec3(s.x>0.?size.x:0.,s.y>0.?size.y:0.,depth);
  vec3 t=vec3(abs(lim.x-o.x),abs(lim.y-o.y),depth)*iv; float m=min(t.x,min(t.y,t.z)); vec3 h=o+rd*m; vec3 c;
  if(m==t.z){ float sx=floor(h.x/.16),sy=floor(h.y/.34); float r=hf(vec2(sx+sd*37.,sy+sd*11.)); vec3 it=mix(vec3(.62,.50,.36),.45+.35*cos(6.28*(r*.6+vec3(.0,.10,.22))),.55); it*=.75+.5*smoothstep(.0,.5,fract(h.x/.16))*smoothstep(1.,.6,fract(h.x/.16)); float sh=step(.10,fract(h.y/.34))*step(fract(h.y/.34),.35+.6*hf(vec2(sx,sy+3.)))*step(.10,fract(h.x/.16)); c=shop?mix(vec3(.16,.10,.06),it*vec3(1.,.82,.6)*.75,sh*step(.25,r)):vec3(.62,.50,.36)*(.7+.3*hf(floor(h.xy*1.2)+sd)); }
  else if(m==t.y){ vec2 lp=abs(fract(h.xz/vec2(1.2,1.1))-.5); c=s.y>0.?vec3(.62,.55,.45)+vec3(5.,4.1,2.9)*smoothstep(.13,.06,length(lp)):vec3(.30,.22,.15)*(.8+.4*step(.5,fract(h.x*2.))); } else c=vec3(.52,.44,.34);
  return c*(1.-.45*h.z/depth); }
`,
    main: `
 uint seed=uint(vW.z); int fl=int(vW.w)&7, kind=(int(vW.w)>>3)&7; float L=vW.x*.1,H=vW.y*.1; vec2 q=vWall;
 vec3 N=normalize(vWN), T=normalize(vec3(-N.z,0.,N.x)); // T runs along +aUV.x
 vec2 dx=dFdx(q),dy=dFdy(q); float d=length(cameraPosition-vWP);
 vec3 tint=vColor.rgb; Lay y=layout_(seed,L,H,fl,kind); float hB=h01(seed,7u,1u),hC=h01(seed,3u,9u);
 vec2 su=q/3.3+hB*7.; vec3 a=texture2D(sC,su).rgb/.60, n=texture2D(sN_,su).xyz; float big=fb(vec2(q.x*.12+hB*40.,q.y*.10+vWP.y*.02));
 vec3 tn=mix(tint,vec3(dot(tint,vec3(.35,.45,.2))),.16); vec3 alb=tn*mix(vec3(1.),a,.85); float R=.93; vec2 nn=(n.xy*2.-1.)*.9;
 // old limewash: broad uneven tone, rain streaks, damp foot, sooty eaves
 float wash=fb(q*vec2(.55,.42)+hB*31.); alb*=.80+.42*wash; float streak=vn(vec2(q.x*2.1+hB*90.+vn(q*.7)*1.5,q.y*.13))*.55+vn(vec2(q.x*7.3+hB*20.,q.y*.31))*.25+vn(q*vec2(.5,.3)+hB*7.)*.2; streak=mix(.55,streak,smoothstep(.35,.75,vn(vec2(q.x*.33+hB*33.,3.)))); alb*=mix(1.,.62+.62*streak,.55); alb*=.82+.34*big;
 float foot=smoothstep(2.6,0.,q.y+big*1.6); alb=mix(alb,alb*vec3(.62,.60,.58),foot*.75); float top=smoothstep(1.7,0.,H-q.y); alb*=1.-.42*top*(.4+streak);
 float brick=0.;
 // flaking plaster: photographed edges, more of it low down and on poorer houses
 { float am=${cv === 2 ? 'smoothstep(.44,.62,fb(q*vec2(.30,.36)+hB*50.)+.22*foot-.05+.10*(hC-.5))' : cv === 0 ? 'smoothstep(.56,.72,fb(q*vec2(.30,.36)+hB*50.)+.16*foot+.10*(hC-.5))' : 'smoothstep(.60,.76,fb(q*vec2(.32,.38)+hB*50.)+.12*foot)'}; if(am>.01&&kind<3&&kind!=1){ vec2 ru=q/3.1+hB*5.; vec4 rn=texture2D(rN,ru); vec3 rc=texture2D(rC,ru).rgb; float bare=smoothstep(.75,.25,rn.a); vec3 pc=tn*rc/.36*(.80+.4*wash); vec3 bcx=rc*vec3(1.05,.95,.9); alb=mix(alb,mix(pc,bcx,bare),am); nn=mix(nn,(rn.xy*2.-1.)*1.25,am); } }
 ${cv === 2 ? 'brick=hC<.16?1.:0.;' : cv === 0 ? 'brick=hC<.05?1.:0.;' : ''}
 if(kind>=3) brick=1.; if(kind==1) brick=${cv === 2 ? 'step(hC,.75)' : cv === 1 ? '0.' : 'step(hC,.18)'};
 if(brick>.01){ vec2 bu=q/2.3; vec3 bc=texture2D(bC,bu).rgb,bn=texture2D(bN,bu).xyz; bc*=(.72+.55*big)*(1.-.3*foot); alb=mix(alb,bc,brick); nn=mix(nn,(bn.xy*2.-1.)*1.2,brick); }
 // stone base, string courses, rusticated ground floor
 float stone=0.; 
 if(kind<3){ 
  float gH=y.g; bool rust=h01(seed,5u,5u)<${cv === 1 ? '.34' : cv === 0 ? '.38' : '.10'}&&H>9.; 
  if(rust&&q.y<gH-.25){ float rw=${cv === 1 ? '.52' : '.46'}; float ry=q.y/rw; float j=floor(ry); float gx=(q.x+mod(j,2.)*.55)/1.1; float ey=min(fract(ry),1.-fract(ry))*rw, ex=min(fract(gx),1.-fract(gx))*1.1; float e=min(ey,${cv === 1 ? 'ex' : '9.'}); float gr=smoothstep(.045,.0,e); stone=${cv === 1 ? '1.' : 'step(.5,h01(seed,6u,2u))'}; vec3 sc=${cv === 1 ? 'mix(texture2D(kC,q/3.2).rgb*1.1,texture2D(tC,q/3.1).rgb*vec3(.72,.66,.58),.45)' : 'texture2D(tC,q/3.1).rgb*.95'}; alb=mix(alb,sc*(.8+.3*big)*(1.-.3*foot),stone); ${cv === 1 ? 'nn=mix(nn,(texture2D(kN,q/3.2).xy*2.-1.)*.8,stone);' : ''} alb*=1.-.62*gr; nn.y+=(fract(ry)<.5?-1.:1.)*smoothstep(.09,.02,ey)*.9; }
  float sc=smoothstep(.17,.15,abs(q.y-gH)); if(H<8.) sc=0.; if(sc>0.){ vec3 s=texture2D(tC,q/3.).rgb*${cv === 1 ? 'vec3(.70,.67,.62)' : cv === 2 ? 'vec3(1.25,1.3,1.34)' : 'vec3(1.12)'}; alb=mix(alb,s,sc); nn.y+=sc*clamp((q.y-gH)*7.,-1.,1.); }
  alb*=1.-.40*smoothstep(-.75,-.16,q.y-gH)*step(q.y,gH-.16)*step(8.,H);
  if(q.y<.55&&stone<.5){ vec3 s=texture2D(tC,q/2.6).rgb*${cv === 2 ? '1.15' : '.88'}; nn=mix(nn,texture2D(tN,q/2.6).xy*2.-1.,.85); alb=mix(alb,s*(1.-.4*foot),.85); }
 }
 float gl=0.; vec2 wm=vec2(0.); float ms=0.; vec2 cell=vec2(0.);
 if(y.n>0&&kind<3&&q.y<H-.35){ 
  float cu=q.x/y.bw; int ci=int(floor(cu)); float lx=(fract(cu)-.5)*y.bw; int f=q.y<y.g?-1:int(floor((q.y-y.g)/y.fh)); float vv=f<0?q.y/y.g:fract((q.y-y.g)/y.fh); 
  int mod_=module_(seed,ci,f,y,fl,kind); 
  if(mod_<15&&(f<0||f<y.nf)&&abs(lx)<1.58){ vec2 muv=vec2(lx/3.2+.5,vv); vec2 at=vec2(float(mod_&3)+muv.x,3.-float(mod_>>2)+muv.y)*.25; vec2 sc=vec2(.25/3.2,.25/(f<0?y.g:y.fh)); vec2 gx=dx*sc,gy=dy*sc;
   vec3 m=G(fM,at,gx,gy).rgb; vec3 c=G(fC,at,gx,gy).rgb; vec4 fn=G(fN,at,gx,gy); ms=m.r; gl=m.g; 
   if(altShut(seed,mod_)&&c.g>c.r*1.25&&c.g>c.b*1.1) c=vec3(c.g*1.25,c.g*.78,c.g*.52);
   float shade=mix(dot(c,vec3(.333))/.6,1.,ms); alb=mix(alb*clamp(shade,.2,1.05),c*(.85+.3*big),ms); fn.y=1.-fn.y; nn=mix(nn+(fn.xy*2.-1.)*1.1,(fn.xy*2.-1.)*1.35,ms); R=mix(R,fn.z,ms);
   if(gl>.05){ float hw=h01(seed,uint(ci+31),uint(f+5)); bool shop=f<0&&(mod_==8||mod_==12||mod_==13);
    float on=shop?step(hw,.86)*uShop:step(hw,uLit*(f<0?.5:1.)); 
    vec3 V=normalize(vWP-cameraPosition); vec3 rd=vec3(dot(V,T),V.y,-dot(V,N)); 
    vec2 sz=f<0?vec2(2.9,3.2):vec2(1.3,2.1); vec2 o=f<0?vec2(lx+1.45,q.y):vec2(lx+.65,vv*y.fh-.7); vec3 rc=room(o,rd,sz,shop?3.4:2.6,hw,shop);
    vec3 wc=mix(vec3(1.,.66,.33),mix(vec3(1.,.82,.58),vec3(.85,.92,1.),step(.93,h01(seed,uint(ci),9u))),h01(seed,uint(f+3),uint(ci)));
    float cur=f<0?1.:mix(1.,.45+.55*smoothstep(.12,.3,abs(lx)),step(.45,h01(seed,uint(ci+4),4u)));
    sEm+=rc*wc*on*gl*cur*(shop?1.35:.85)*(.16+.84*uNight+(shop?.10:0.)); alb=mix(alb,rc*.06+vec3(.012,.016,.02),gl*.96); R=mix(R,.06,gl); nn=mix(nn,vec2(hf(vec2(float(ci),float(f))+hB*9.)-.5,hf(vec2(float(f),float(ci))+hB*5.)-.5)*.05,gl);
   } } }
 float can=mix(.62,1.,smoothstep(0.,1.,q.y/max(H,9.))); float dn=dens(vWP.xz+N.xz*4.); sAO=mix(1.,can,smoothstep(.1,.6,dn))*(1.-.35*smoothstep(.9,0.,q.y))*(1.-.3*top);
 if(uWet>.0) R=mix(R,R*.6,uWet*foot);
 float nk=1./(1.+d*d*.00025); sAlb=alb; sR=R; sN=normalize(N+T*nn.x*nk+vec3(0,1,0)*nn.y*nk);
` });
}
/** Layout shared with city.js (see layoutJS / moduleJS). */
const FACADE_GLSL = `
struct Lay{ int n; float bw; float g; int nf; float fh; };
Lay layout_(uint s,float L,float H,int fl,int kind){ Lay y; y.n=0; y.bw=3.; y.g=3.9+h01(s,1u,1u)*.9; float t=2.75+h01(s,2u,2u)*.9; float f=3.25+h01(s,4u,4u)*.6; 
 if(H<6.5) y.g=min(H-.3,3.6); y.nf=int(max(0.,floor((H-y.g-.45)/f))); y.fh=y.nf>0?(H-y.g-.45)/float(y.nf):f; if(fl==1||fl==2||L<2.7||H<3.2) return y; y.n=int(floor((L-.1)/t)); if(y.n<1) y.n=1; y.bw=L/float(y.n); return y; }
bool altShut(uint s,int m){ return (m==0||m==4||m==6)&&h01(s,8u,3u)<CITYALT; }
int module_(uint s,int i,int f,Lay y,int fl,int kind){ float r=h01(s,uint(i+17),uint(f+3)),b=h01(s,9u,9u); 
 if(kind==1){ return (f==1&&(i%2)==0)?MCH:15; }
 if(f<0){ if(fl==4&&y.g>3.4){ if(y.n>=3&&i==y.n/2) return 9; if(b<COMM){ return r<.36?8:r<.60?12:r<.74?13:r<.82?10:r<.92?14:11; } return r<.30?11:r<.44?14:r<.56?10:r<.64?9:r<.80?11:15; } return r<.5?11:r<.62?14:15; }
 if(kind==2) return r<.62?0:2;
 GRAND
}`;
export function finishFacade(m, city) {   // city-specific window choice
  const o = m.onBeforeCompile, key = m.customProgramCacheKey;
  const G = { rome: ['.42', '.62', '1', 'if(f==0&&b<.40) return 1; return r<.16?2:0;'], florence: ['.18', '.58', '3', 'if(f==0&&b<.42) return 3; if(f==1&&b<.14) return 3; return r<.14?2:4;'], venice: ['.22', '.50', '5', 'if(f==0&&y.n>=3&&i==y.n/2&&b<.62) return 7; if(b<.30&&f<2) return 5; return r<.13?2:6;'] }[city];
  m.onBeforeCompile = s => { o(s); s.fragmentShader = s.fragmentShader.replace(/CITYALT/g, G[0]).replace(/COMM\)/g, G[1] + ')').replace(/MCH/g, G[2]).replace('GRAND', G[3]); };
  m.customProgramCacheKey = () => key() + city; return m;
}

// ---------------------------------------------------------------- roofs, stone, generic
export function roofMat() {   // color.a unused; aT: 0 tiles, 1 flat terrace, 2 eave timber/soffit, 3 plaster (chimney)
  const co = pair('coppi'), gv = pair('gravel');
  return surf({
    vertexColors: true, uniforms: { cC: co.c, cN: co.n, gC: gv.c, gN: gv.n }, vp: `attribute float aT; varying float vT;`, vm: `vT=aT;`, fp: `varying float vT; uniform sampler2D cC,cN,gC,gN;`, lamp: .35,
    side: THREE.DoubleSide,
    main: ` vec3 N=normalize(vWN); float d=length(cameraPosition-vWP); float big=fb(vWP.xz*.07); 
 if(vT<.5){ vec2 s=N.xz; float l=length(s); s=l>.02?s/l:vec2(1.,0.); vec2 u=vec2(dot(vWP.xz,vec2(-s.y,s.x)),-dot(vWP.xz,s)/max(N.y,.3))/2.1; vec3 c=texture2D(cC,u).rgb,n=texture2D(cN,u).xyz; sAlb=c*(.55+.9*vColor.rgb)*(.66+.6*big)*(.80+.4*fb(vWP.xz*.9)); sR=.9; vec2 k=(n.xy*2.-1.)/(1.+d*d*.0008); vec3 T=vec3(-s.y,0.,s.x),B=normalize(cross(T,N)); if(B.y<0.) B=-B; sN=normalize(N+T*k.x+B*k.y); sAO=.9; }
 else if(vT<1.5){ vec3 c=texture2D(gC,vWP.xz/3.).rgb; sAlb=c*vColor.rgb*(.75+.6*big); sR=.95; }
 else if(vT<2.5){ float u=abs(N.y)>.5?dot(vWP.xz,vec2(1.,1.)):vWP.y; sAlb=vColor.rgb*(.55+.45*step(.35,fract(u/.62))); sR=.85; sAO=.55; }
 else { sAlb=vColor.rgb*(.75+.4*big); sR=.95; }` });
}
/** Stone/plaster for landmarks: world-space triplanar texture, tinted by colour and vertex colour. */
const GF = { travertine: 1.24, marble: 1.17, istria: .78, serena: .94, romanbrick: .82, brick: .85, stucco: 1.2, coppi: .55, gravel: .5, grass: .6, asphalt: .4, sampietrini: .6 };
export function stoneMat(kind, color = '#ffffff', { scale = 3, bump = 1, gain = 1, rough = 0, lamp = 1, side = THREE.FrontSide, grime = 1, vc = false } = {}) {
  const t = pair(kind); gain *= GF[kind] || 1;
  return surf({
    color, side, vertexColors: vc, lamp, lampY: '(1.2*exp(-pow((vWP.y-uGy-3.4)/5.,2.))+.08)', uniforms: { mC: t.c, mN: t.n, uGy: { value: 0 } }, fp: `uniform sampler2D mC,mN; uniform float uGy;`,
    main: ` vec3 N=sN; vec3 w=abs(N); float big=fb(vWP.xz*.21+vWP.y*.17),st=fb(vec2(dot(vWP.xz,vec2(1.7,1.3)),vWP.y*.12)); vec2 u; vec3 T,B; 
 if(w.y>max(w.x,w.z)*1.1){ u=vWP.xz; T=vec3(1,0,0); B=vec3(0,0,1); } else { vec3 h=normalize(vec3(-N.z,0.,N.x)); if(length(N.xz)<.01) h=vec3(1,0,0); vec3 hd=w.x>w.z?vec3(0,0,-sign(N.x)):vec3(sign(N.z),0,0); u=vec2(dot(vWP,hd),vWP.y); T=hd; B=vec3(0,1,0); }
 u/=${scale.toFixed(2)}; vec3 c=texture2D(mC,u).rgb,n=texture2D(mN,u).xyz; float d=length(cameraPosition-vWP); float k=${bump.toFixed(2)}/(1.+d*d*.0005);
 sAlb*=c*${gain.toFixed(2)}*(.80+.36*big); sAlb*=1.-${(.30 * grime).toFixed(2)}*smoothstep(.46,.86,st*.6+big*.4)*(1.-.6*w.y); sR=clamp(n.z+${rough.toFixed(2)},.05,1.); vec2 q=(n.xy*2.-1.)*k; sN=normalize(N+T*q.x+B*q.y);
 sAO=mix(.55,1.,smoothstep(-.9,.35,N.y));` });
}
export const plain = (color, o = {}) => surf({ color, roughness: .8, ...o, main: o.main || '' });

// ---------------------------------------------------------------- water
export function waterMat(city) {
  const deep = { rome: '#2b3a2c', florence: '#3a4431', venice: '#1f4a47' }[city];
  const m = surf({
    color: deep, lamp: 0, transparent: false, uniforms: { wN: { value: tex('water_n') }, uRefl: { value: null }, uReflOn: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFlow: { value: city === 'venice' ? .0 : 1. } },
    fp: `uniform sampler2D wN,uRefl; uniform float uReflOn,uFlow; uniform vec2 uRes; vec3 wNr;`,
    main: ` vec2 p=vWP.xz; float t=uTime; vec2 fl=vec2(.0,.35)*uFlow*t; vec3 a=texture2D(wN,p/23.+vec2(t*.018,t*.011)+fl*.1).xyz*2.-1.,b=texture2D(wN,p/8.3+vec2(-t*.03,t*.021)+fl*.2).xyz*2.-1.,c=texture2D(wN,p/67.+vec2(t*.006,-t*.005)).xyz*2.-1.;
 float d=length(cameraPosition-vWP); vec2 n=(a.xy*.55+b.xy*.35+c.xy*.8)*${city === 'venice' ? '.17' : '.11'}; n/=1.+d*.004; wNr=normalize(vec3(n.x,1.,n.y)); sN=wNr; sR=.07; sAlb=sAlb*(.8+.5*fb(p*.05)); float l=clipA(p).a; sEm+=uLampC*l*uNight*.05; ` });
  const o = m.onBeforeCompile;
  m.onBeforeCompile = s => { o(s); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
 if(uReflOn>.5){ vec2 su=gl_FragCoord.xy/uRes; vec3 V=normalize(cameraPosition-vWP); float F=.03+.97*pow(1.-max(dot(V,normalize(mix(vec3(0,1,0),wNr,.6))),0.),4.2); float dd=length(cameraPosition-vWP);
  vec3 rf=texture2D(uRefl,clamp(vec2(su.x,1.-su.y)+wNr.xz*vec2(.32,-.55)*clamp(14./dd+.12,.12,1.),.002,.998)).rgb; outgoingLight=mix(diffuseColor.rgb*(reflectedLight.indirectDiffuse/max(diffuseColor.rgb,vec3(.001))*.9+.02),rf,F)+reflectedLight.directSpecular+reflectedLight.directDiffuse*.4; }
 #include <opaque_fragment>`); m.userData.s = s; };
  m.customProgramCacheKey = () => 'water' + city; return m;
}
