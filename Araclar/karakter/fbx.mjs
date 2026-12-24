// samples a Rocketbox FBX clip: {fps,n,names,q:[n][b]xyzw local,p:[n][b]xyz local}
import fs from 'fs'; globalThis.window=globalThis; globalThis.document={createElementNS:()=>({}),createElement:()=>({})}; globalThis.self=globalThis;
import * as THREE from 'three'; import {FBXLoader} from 'three/examples/jsm/loaders/FBXLoader.js';
console.warn=()=>{};
export function sample(f,fps=30){ const b=fs.readFileSync(f),g=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''); const clip=g.animations.slice().sort((a,b)=>b.duration-a.duration)[0]; const bones=[]; g.traverse(o=>{ if(/^Bip01/.test(o.name)&&!/Footsteps|Nub/i.test(o.name)) bones.push(o); });
 const mx=new THREE.AnimationMixer(g); mx.clipAction(clip).play(); const n=Math.round(clip.duration*fps)+1,Q=[],P=[],W=[]; for(let i=0;i<n;i++){ mx.setTime(Math.min(clip.duration-1e-5,i/fps)); g.updateMatrixWorld(true); Q.push(bones.map(o=>o.quaternion.toArray())); P.push(bones.map(o=>o.position.toArray())); W.push(bones.map(o=>{const q=new THREE.Quaternion(),v=new THREE.Vector3(),s=new THREE.Vector3(); o.matrixWorld.decompose(v,q,s); return [...q.toArray(),...v.toArray()];})); }
 return {dur:clip.duration,n,fps,names:bones.map(o=>o.name),parents:bones.map(o=>o.parent?.name),Q,P,W,root:g}; }
