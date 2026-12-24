// Textures: ASTC on the phone (small in memory, sharp up close), WebP wherever that format is missing.
import * as THREE from 'three';
let ext = null, gl = null, aniso = 8; export const pending = []; const cache = {};
export function initTx(r, a) { gl = r.getContext(); ext = r.extensions.get('WEBGL_compressed_texture_astc'); aniso = a; if (ext && self.__noastc) ext = null; }
export const astc = () => !!ext;
const FMT = { 5: THREE.RGBA_ASTC_5x5_Format, 6: THREE.RGBA_ASTC_6x6_Format, 8: THREE.RGBA_ASTC_8x8_Format };
/** name -> texture; it is usable at once and fills in when the file arrives. srgb for colour maps. */
export function tx(name, { srgb = false, clamp = false } = {}) {
  if (cache[name]) return cache[name]; let done; const pr = new Promise(r => done = r); pending.push(pr); let t;
  if (ext) {
    t = new THREE.CompressedTexture([{ data: new Uint8Array(16), width: 1, height: 1 }], 1, 1, FMT[6]); t.minFilter = THREE.LinearFilter;
    fetch(`tx/${name}.tx`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); let o = 4 + n; const mm = H.l.map(([width, height, s]) => { const data = new Uint8Array(b, o, s); o += s; return { data, width, height }; }); t.dispose(); t.mipmaps = mm; t.image = { width: H.l[0][0], height: H.l[0][1] }; t.format = FMT[H.b]; t.minFilter = THREE.LinearMipmapLinearFilter; t.source = new THREE.Source(t.image); t.needsUpdate = true; t.onUpdate = () => { t.mipmaps = mm.map(m => ({ width: m.width, height: m.height, data: null })); t.onUpdate = null; }; done(); }).catch(e => { console.warn('tx', name, e); done(); });
  } else { t = new THREE.TextureLoader().load(`web/${name}.webp`, () => done(), undefined, () => { console.warn('no web/' + name); done(); }); t.flipY = false; t.premultiplyAlpha = false; }
  t.wrapS = t.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.name = name; t.ready = pr; return cache[name] = t;
}
export function dropTx(name) { const t = cache[name]; if (t) { t.dispose(); delete cache[name]; } }
